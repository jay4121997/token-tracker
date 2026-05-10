import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const home = os.homedir();

export const DEFAULT_SOURCES = [
  {
    id: "claude",
    name: "Claude Code",
    root: path.join(home, ".claude", "projects"),
    pattern: ".jsonl"
  },
  {
    id: "codex",
    name: "Codex",
    root: path.join(home, ".codex", "sessions"),
    pattern: ".jsonl"
  }
];

const DEFAULT_RANGE = "all";
const DEFAULT_REFRESH_SECONDS = 10;

export function defaultTrackerSettings() {
  return {
    refreshSeconds: DEFAULT_REFRESH_SECONDS,
    defaultRange: DEFAULT_RANGE,
    sources: Object.fromEntries(
      DEFAULT_SOURCES.map((source) => [
        source.id,
        {
          enabled: true,
          root: source.root
        }
      ])
    )
  };
}

export function normalizeTrackerSettings(settings = {}) {
  const defaults = defaultTrackerSettings();
  const next = {
    refreshSeconds: clampNumber(settings.refreshSeconds, 5, 300, defaults.refreshSeconds),
    defaultRange: ["today", "7", "14", "30", "all"].includes(String(settings.defaultRange))
      ? String(settings.defaultRange)
      : defaults.defaultRange,
    sources: {}
  };

  for (const source of DEFAULT_SOURCES) {
    const configured = settings.sources?.[source.id] || {};
    next.sources[source.id] = {
      enabled: configured.enabled !== false,
      root: typeof configured.root === "string" && configured.root.trim()
        ? configured.root.trim()
        : source.root
    };
  }

  return next;
}

function configuredSources(settings = {}) {
  const normalized = normalizeTrackerSettings(settings);
  return DEFAULT_SOURCES
    .map((source) => ({
      ...source,
      enabled: normalized.sources[source.id]?.enabled !== false,
      root: normalized.sources[source.id]?.root || source.root
    }))
    .filter((source) => source.enabled);
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

const EMPTY_USAGE = {
  input: 0,
  cachedInput: 0,
  output: 0,
  reasoningOutput: 0,
  total: 0,
  events: 0
};

function cloneUsage() {
  return { ...EMPTY_USAGE };
}

function addUsage(target, usage) {
  target.input += usage.input || 0;
  target.cachedInput += usage.cachedInput || 0;
  target.output += usage.output || 0;
  target.reasoningOutput += usage.reasoningOutput || 0;
  target.total += usage.total || 0;
  target.events += usage.events || 0;
}

function usageFromClaude(raw) {
  const usage = raw?.message?.usage;
  if (!usage || typeof usage !== "object") return null;

  const input = numberValue(usage.input_tokens);
  const cacheCreate = numberValue(usage.cache_creation_input_tokens);
  const cacheRead = numberValue(usage.cache_read_input_tokens);
  const output = numberValue(usage.output_tokens);
  const total = input + cacheCreate + cacheRead + output;

  if (total <= 0) return null;

  return {
    input,
    cachedInput: cacheCreate + cacheRead,
    output,
    reasoningOutput: 0,
    total,
    events: 1
  };
}

function usageFromCodex(raw) {
  if (raw?.payload?.type !== "token_count") return null;
  const usage = raw?.payload?.info?.last_token_usage;
  if (!usage || typeof usage !== "object") return null;

  const input = numberValue(usage.input_tokens);
  const cachedInput = numberValue(usage.cached_input_tokens);
  const output = numberValue(usage.output_tokens);
  const reasoningOutput = numberValue(usage.reasoning_output_tokens);
  const total = numberValue(usage.total_tokens) || input + output;

  if (total <= 0) return null;

  return {
    input,
    cachedInput,
    output,
    reasoningOutput,
    total,
    events: 1
  };
}

function numberValue(value) {
  return Number.isFinite(value) ? value : 0;
}

function getTimestamp(raw, fallbackMs) {
  const timestamp =
    raw?.timestamp ||
    raw?.message?.created_at ||
    raw?.message?.timestamp ||
    raw?.created_at;

  const parsed = timestamp ? Date.parse(timestamp) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : fallbackMs;
}

function getModel(raw, sourceId) {
  if (sourceId === "claude") return raw?.message?.model || "Unknown model";
  return raw?.payload?.model || raw?.model || "Codex";
}

function localDayKey(ms) {
  const date = new Date(ms);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function localHourKey(ms) {
  const date = new Date(ms);
  return `${localDayKey(ms)}T${String(date.getHours()).padStart(2, "0")}`;
}

function createSessionMeta() {
  return {
    messages: 0,
    userMessages: 0,
    assistantMessages: 0,
    toolCalls: 0,
    toolResults: 0,
    customToolCalls: 0,
    functionCalls: 0,
    hooks: 0,
    sidechains: 0,
    agentSignals: 0,
    tools: new Map(),
    plugins: new Map(),
    cwd: null,
    gitBranch: null,
    entrypoint: null,
    firstSeen: null,
    lastSeen: null
  };
}

function incrementMap(map, key) {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + 1);
}

function plainTop(map, limit = 8) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function sessionIdFromFile(file) {
  return Buffer.from(file, "utf8").toString("base64url");
}

function markSessionMeta(meta, raw, sourceId, eventTime) {
  meta.firstSeen = meta.firstSeen ? Math.min(meta.firstSeen, eventTime) : eventTime;
  meta.lastSeen = meta.lastSeen ? Math.max(meta.lastSeen, eventTime) : eventTime;

  if (raw?.cwd && !meta.cwd) meta.cwd = raw.cwd;
  if (raw?.gitBranch && !meta.gitBranch) meta.gitBranch = raw.gitBranch;
  if (raw?.entrypoint && !meta.entrypoint) meta.entrypoint = raw.entrypoint;

  if (raw?.isSidechain) meta.sidechains += 1;
  if (raw?.type === "user" || raw?.message?.role === "user" || raw?.payload?.role === "user") {
    meta.messages += 1;
    meta.userMessages += 1;
  }
  if (raw?.type === "assistant" || raw?.message?.role === "assistant" || raw?.payload?.role === "assistant") {
    meta.messages += 1;
    meta.assistantMessages += 1;
  }

  const payloadType = raw?.payload?.type;
  if (payloadType === "function_call") {
    meta.toolCalls += 1;
    meta.functionCalls += 1;
    incrementMap(meta.tools, raw.payload.name);
  }
  if (payloadType === "custom_tool_call") {
    meta.toolCalls += 1;
    meta.customToolCalls += 1;
    incrementMap(meta.tools, raw.payload.name);
  }
  if (payloadType === "function_call_output" || payloadType === "custom_tool_call_output") {
    meta.toolResults += 1;
  }

  const content = raw?.message?.content;
  if (Array.isArray(content)) {
    for (const item of content) {
      if (item?.type === "tool_use") {
        meta.toolCalls += 1;
        incrementMap(meta.tools, item.name);
      }
      if (item?.type === "tool_result") meta.toolResults += 1;
    }
  }

  const hookInfos = raw?.hookInfos || raw?.attachment?.hookInfos || raw?.attachment?.response?.hookInfos;
  if (Array.isArray(hookInfos)) {
    meta.hooks += hookInfos.length;
    for (const hook of hookInfos) {
      const command = hook?.command || "";
      const pluginMatch = command.match(/plugins?[\\/](cache[\\/])?([^\\/"]+)/i);
      if (pluginMatch?.[2]) incrementMap(meta.plugins, pluginMatch[2]);
      const hookName = command.match(/"([^"]+:[^"]+)"/)?.[1];
      if (hookName) incrementMap(meta.tools, hookName);
    }
  }

  const name = raw?.payload?.name || raw?.name || "";
  if (/agent/i.test(name) || /subagent/i.test(JSON.stringify(raw).slice(0, 1200))) {
    meta.agentSignals += 1;
  }

  if (sourceId === "codex") {
    const toolName = raw?.payload?.name;
    if (toolName?.startsWith("mcp__")) {
      const plugin = toolName.split("__")[1];
      incrementMap(meta.plugins, plugin);
    }
  }
}

function finalizeSessionMeta(meta, usage, file) {
  const durationMs = meta.firstSeen && meta.lastSeen ? Math.max(0, meta.lastSeen - meta.firstSeen) : 0;
  const activeMinutes = durationMs ? Math.max(1, Math.round(durationMs / 60000)) : null;
  const toolDensity = usage.events ? Math.round((meta.toolCalls / usage.events) * 100) : 0;

  return {
    id: sessionIdFromFile(file),
    messages: meta.messages,
    userMessages: meta.userMessages,
    assistantMessages: meta.assistantMessages,
    toolCalls: meta.toolCalls,
    toolResults: meta.toolResults,
    customToolCalls: meta.customToolCalls,
    functionCalls: meta.functionCalls,
    hooks: meta.hooks,
    sidechains: meta.sidechains,
    agentSignals: meta.agentSignals,
    tools: plainTop(meta.tools),
    plugins: plainTop(meta.plugins),
    cwd: meta.cwd,
    gitBranch: meta.gitBranch,
    entrypoint: meta.entrypoint,
    activeMinutes,
    avgTokensPerEvent: usage.events ? Math.round(usage.total / usage.events) : 0,
    toolDensity
  };
}

function decodeProject(filePath, source) {
  if (source.id === "claude") {
    const marker = `${path.sep}projects${path.sep}`;
    const index = filePath.indexOf(marker);
    if (index >= 0) {
      const relative = filePath.slice(index + marker.length);
      const first = relative.split(path.sep)[0];
      return first ? first.replaceAll("--", ":\\").replaceAll("-", " ") : "Unknown project";
    }
  }

  return path.basename(filePath).replace(/\.jsonl$/i, "");
}

async function walkFiles(root, pattern) {
  const files = [];
  if (!fs.existsSync(root)) return files;

  const stack = [root];
  while (stack.length > 0) {
    const current = stack.pop();
    let entries = [];
    try {
      entries = await fs.promises.readdir(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(pattern)) {
        files.push(fullPath);
      }
    }
  }

  return files;
}

async function parseSource(source) {
  const files = await walkFiles(source.root, source.pattern);
  const sourceTotal = cloneUsage();
  const byDay = new Map();
  const byHour = new Map();
  const byModel = new Map();
  const sessions = [];
  let lastSeen = null;
  let parsedFiles = 0;

  for (const file of files) {
    let stat;
    try {
      stat = await fs.promises.stat(file);
    } catch {
      continue;
    }

    const sessionUsage = cloneUsage();
    const sessionMeta = createSessionMeta();
    const project = decodeProject(file, source);
    let sessionLastSeen = stat.mtimeMs;
    let sessionModel = "Unknown model";

    try {
      const stream = fs.createReadStream(file, { encoding: "utf8" });
      const lines = readline.createInterface({ input: stream, crlfDelay: Infinity });

      for await (const line of lines) {
        if (!line.trim()) continue;

        let raw;
        try {
          raw = JSON.parse(line);
        } catch {
          continue;
        }

        const eventTime = getTimestamp(raw, stat.mtimeMs);
        markSessionMeta(sessionMeta, raw, source.id, eventTime);

        const usage = source.id === "claude" ? usageFromClaude(raw) : usageFromCodex(raw);
        if (!usage) continue;

        const dayKey = localDayKey(eventTime);
        const hourKey = localHourKey(eventTime);
        const model = getModel(raw, source.id);

        addUsage(sourceTotal, usage);
        addUsage(sessionUsage, usage);
        addUsageMap(byDay, dayKey, usage);
        addUsageMap(byHour, hourKey, usage);
        addUsageMap(byModel, model, usage);

        sessionLastSeen = Math.max(sessionLastSeen, eventTime);
        sessionModel = model;
        lastSeen = Math.max(lastSeen || 0, eventTime);
      }

      if (sessionUsage.total > 0) {
        parsedFiles += 1;
        sessions.push({
          source: source.id,
          sourceName: source.name,
          project,
          file,
          model: sessionModel,
          lastSeen: new Date(sessionLastSeen).toISOString(),
          usage: sessionUsage,
          meta: finalizeSessionMeta(sessionMeta, sessionUsage, file)
        });
      }
    } catch {
      continue;
    }
  }

  return {
    id: source.id,
    name: source.name,
    root: source.root,
    files: files.length,
    parsedFiles,
    lastSeen: lastSeen ? new Date(lastSeen).toISOString() : null,
    usage: sourceTotal,
    byDay: mapToRows(byDay),
    byHour: mapToRows(byHour),
    byModel: mapToRows(byModel),
    sessions: sessions.sort((a, b) => Date.parse(b.lastSeen) - Date.parse(a.lastSeen)).slice(0, 80)
  };
}

function addUsageMap(map, key, usage) {
  if (!map.has(key)) map.set(key, cloneUsage());
  addUsage(map.get(key), usage);
}

function mapToRows(map) {
  return [...map.entries()]
    .map(([key, usage]) => ({ key, usage }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function recentDailyRows(sources, days = 14) {
  const daily = new Map();
  const now = new Date();

  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - i);
    daily.set(localDayKey(day.getTime()), cloneUsage());
  }

  for (const source of sources) {
    for (const row of source.byDay) {
      if (daily.has(row.key)) addUsage(daily.get(row.key), row.usage);
    }
  }

  return mapToRows(daily);
}

export async function readUsageSnapshot(settings = {}) {
  const sources = await Promise.all(configuredSources(settings).map(parseSource));
  const total = cloneUsage();
  const sessions = [];

  for (const source of sources) {
    addUsage(total, source.usage);
    sessions.push(...source.sessions);
  }

  return {
    generatedAt: new Date().toISOString(),
    total,
    sources,
    daily: recentDailyRows(sources),
    allDaily: mapToRows(sources.reduce((daily, source) => {
      for (const row of source.byDay) addUsageMap(daily, row.key, row.usage);
      return daily;
    }, new Map())),
    allHourly: mapToRows(sources.reduce((hourly, source) => {
      for (const row of source.byHour) addUsageMap(hourly, row.key, row.usage);
      return hourly;
    }, new Map())),
    sessions: sessions.sort((a, b) => Date.parse(b.lastSeen) - Date.parse(a.lastSeen)).slice(0, 120)
  };
}

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectRun && process.argv.includes("--check")) {
  readUsageSnapshot()
    .then((snapshot) => {
      console.log(JSON.stringify({
        generatedAt: snapshot.generatedAt,
        total: snapshot.total,
        sources: snapshot.sources.map((source) => ({
          id: source.id,
          files: source.files,
          parsedFiles: source.parsedFiles,
          total: source.usage.total
        }))
      }, null, 2));
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
