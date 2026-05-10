const state = {
  snapshot: null,
  settings: null,
  sessionFilter: "",
  selectedSessionId: null,
  selectedRange: "all",
  refreshSeconds: 10,
  refreshTimer: null,
  nextRefreshAt: null,
  countdownTimer: null
};

const formatNumber = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0
});

const formatCompact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1
});

const els = {
  lastUpdated: document.querySelector("#lastUpdated"),
  metricTotal: document.querySelector("#metricTotal"),
  metricInput: document.querySelector("#metricInput"),
  metricCached: document.querySelector("#metricCached"),
  metricOutput: document.querySelector("#metricOutput"),
  heroTotal: document.querySelector("#heroTotal"),
  heroSubtitle: document.querySelector("#heroSubtitle"),
  heroEvents: document.querySelector("#heroEvents"),
  heroSessions: document.querySelector("#heroSessions"),
  heroSources: document.querySelector("#heroSources"),
  autoRefreshLabel: document.querySelector("#autoRefreshLabel"),
  toolAnalytics: document.querySelector("#toolAnalytics"),
  dailyChart: document.querySelector("#dailyChart"),
  trendTitle: document.querySelector("#trendTitle"),
  trendSubtitle: document.querySelector("#trendSubtitle"),
  chartMeta: document.querySelector("#chartMeta"),
  chartTooltip: document.querySelector("#chartTooltip"),
  sourceBreakdown: document.querySelector("#sourceBreakdown"),
  sessionsTable: document.querySelector("#sessionsTable"),
  sessionDetail: document.querySelector("#sessionDetail"),
  sessionCount: document.querySelector("#sessionCount"),
  sessionToolCalls: document.querySelector("#sessionToolCalls"),
  sessionAgentSignals: document.querySelector("#sessionAgentSignals"),
  sessionHooks: document.querySelector("#sessionHooks"),
  sourcesList: document.querySelector("#sourcesList"),
  refreshButton: document.querySelector("#refreshButton"),
  sessionSearch: document.querySelector("#sessionSearch"),
  sidebarRefreshText: document.querySelector("#sidebarRefreshText"),
  claudePathValue: document.querySelector("#claudePathValue"),
  claudePathButton: document.querySelector("#claudePathButton"),
  claudeEnabledInput: document.querySelector("#claudeEnabledInput"),
  codexPathValue: document.querySelector("#codexPathValue"),
  codexPathButton: document.querySelector("#codexPathButton"),
  codexEnabledInput: document.querySelector("#codexEnabledInput"),
  defaultRangeSelect: document.querySelector("#defaultRangeSelect"),
  refreshSecondsInput: document.querySelector("#refreshSecondsInput"),
  settingsStatus: document.querySelector("#settingsStatus"),
  saveSettingsButton: document.querySelector("#saveSettingsButton"),
  resetSettingsButton: document.querySelector("#resetSettingsButton")
};

function fmt(value) {
  return formatNumber.format(value || 0);
}

function compact(value) {
  return formatCompact.format(value || 0);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function animateNumber(el, value, options = {}) {
  const next = Number(value || 0);
  const previous = Number(el.dataset.value || 0);
  const duration = options.duration || 720;
  const formatter = options.formatter || compact;
  const suffix = options.suffix || "";
  const start = performance.now();

  if (previous === next) {
    el.textContent = `${formatter(next)}${suffix}`;
    return;
  }

  el.dataset.value = String(next);
  el.classList.remove("number-pop");
  void el.offsetWidth;
  el.classList.add("number-pop");

  function tick(now) {
    const progress = Math.min(1, (now - start) / duration);
    const current = previous + (next - previous) * easeOutCubic(progress);
    el.textContent = `${formatter(current)}${suffix}`;
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

function percent(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

function relativeTime(iso) {
  if (!iso) return "Never";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function cloneUsage() {
  return { input: 0, cachedInput: 0, output: 0, reasoningOutput: 0, total: 0, events: 0 };
}

function addUsage(target, usage) {
  target.input += usage?.input || 0;
  target.cachedInput += usage?.cachedInput || 0;
  target.output += usage?.output || 0;
  target.reasoningOutput += usage?.reasoningOutput || 0;
  target.total += usage?.total || 0;
  target.events += usage?.events || 0;
}

function filteredDailyRows(snapshot) {
  const rows = snapshot.allDaily || snapshot.daily || [];
  if (state.selectedRange === "today") return hourlyRows(snapshot.allHourly || [], rows);
  if (state.selectedRange === "all") return monthlyRows(rows);

  const days = Number(state.selectedRange);
  const visible = new Map();
  const now = new Date();

  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - i);
    visible.set(localDayKey(day), cloneUsage());
  }

  for (const row of rows) {
    if (visible.has(row.key)) addUsage(visible.get(row.key), row.usage);
  }

  return [...visible.entries()].map(([key, usage]) => ({ key, usage }));
}

function hourlyRows(rows, dailyRows = []) {
  const visible = new Map();
  const now = new Date();
  const todayKey = localDayKey(now);

  for (let hour = 0; hour < 24; hour += 1) {
    visible.set(`${todayKey}T${String(hour).padStart(2, "0")}`, cloneUsage());
  }

  for (const row of rows) {
    if (visible.has(row.key)) addUsage(visible.get(row.key), row.usage);
  }

  const total = [...visible.values()].reduce((sum, usage) => sum + usage.total, 0);
  if (total === 0) {
    const todayDaily = dailyRows.find((row) => row.key === todayKey);
    if (todayDaily?.usage?.total) {
      const currentHour = `${todayKey}T${String(now.getHours()).padStart(2, "0")}`;
      addUsage(visible.get(currentHour), todayDaily.usage);
    }
  }

  return [...visible.entries()].map(([key, usage]) => ({ key, usage }));
}

function monthlyRows(rows) {
  const months = new Map();

  for (const row of rows) {
    const monthKey = row.key.slice(0, 7);
    if (!months.has(monthKey)) months.set(monthKey, cloneUsage());
    addUsage(months.get(monthKey), row.usage);
  }

  return [...months.entries()]
    .map(([key, usage]) => ({ key, usage }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function localDayKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function rangeSnapshot(snapshot) {
  if (state.selectedRange === "all") return snapshot;

  const cutoff = new Date();
  const days = state.selectedRange === "today" ? 1 : Number(state.selectedRange);
  cutoff.setDate(cutoff.getDate() - days + 1);
  cutoff.setHours(0, 0, 0, 0);

  const total = cloneUsage();
  const sources = snapshot.sources.map((source) => {
    const usage = cloneUsage();
    for (const row of source.byDay || []) {
      if (localDateFromDayKey(row.key).getTime() >= cutoff.getTime()) addUsage(usage, row.usage);
    }

    const sessions = source.sessions.filter((session) => Date.parse(session.lastSeen) >= cutoff.getTime());
    return {
      ...source,
      usage,
      parsedFiles: sessions.length,
      sessions
    };
  });

  for (const source of sources) addUsage(total, source.usage);

  const sessions = snapshot.sessions.filter((session) => Date.parse(session.lastSeen) >= cutoff.getTime());
  return { ...snapshot, total, sources, sessions };
}

function rangeLabel() {
  if (state.selectedRange === "all") return "All time";
  if (state.selectedRange === "today") return "Today";
  return `Last ${state.selectedRange} days`;
}

function localDateFromDayKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function localDateFromHourKey(key) {
  const [day, hour] = key.split("T");
  const date = localDateFromDayKey(day);
  date.setHours(Number(hour), 0, 0, 0);
  return date;
}

function renderMetrics(snapshot, scoped) {
  animateNumber(els.metricTotal, scoped.total.total);
  animateNumber(els.metricInput, scoped.total.input);
  animateNumber(els.metricCached, scoped.total.cachedInput);
  animateNumber(els.metricOutput, scoped.total.output);
  animateNumber(els.heroTotal, scoped.total.total, { suffix: " tokens tracked" });
  els.heroSubtitle.textContent = `Last scan: ${new Date(snapshot.generatedAt).toLocaleString()}. Data stays local on this machine.`;
  animateNumber(els.heroEvents, scoped.total.events, { formatter: fmt, duration: 560 });
  animateNumber(els.heroSessions, scoped.sessions.length, { formatter: fmt, duration: 560 });
  animateNumber(els.heroSources, scoped.sources.length, { formatter: fmt, duration: 560 });
  updateCountdown();
}

function renderDaily(snapshot) {
  const rows = filteredDailyRows(snapshot);
  const max = Math.max(1, ...rows.map((row) => row.usage.total));
  const total = rows.reduce((sum, row) => sum + row.usage.total, 0);
  const peak = rows.reduce((best, row) => (row.usage.total > best.usage.total ? row : best), { key: "", usage: { total: 0 } });
  els.trendTitle.textContent = rangeLabel();
  els.trendSubtitle.textContent = state.selectedRange === "all"
    ? "Monthly token volume across all local session records."
    : state.selectedRange === "today"
      ? "Hourly token volume for today."
    : `Daily token volume for the last ${state.selectedRange} days.`;
  const defaultMeta = `
    <span>Total ${compact(total)}</span>
    <span>Peak ${compact(peak.usage.total)}</span>
  `;
  els.chartMeta.innerHTML = defaultMeta;
  if (total === 0) {
    els.dailyChart.className = "chart empty-chart";
    els.dailyChart.style.gridTemplateColumns = "";
    els.dailyChart.innerHTML = `
      <div class="chart-empty-state">
        <strong>No usage in this range</strong>
        <span>The graph will populate when Claude Code or Codex logs token events for this period.</span>
      </div>
    `;
    return;
  }

  els.dailyChart.classList.toggle("hourly", state.selectedRange === "today");
  els.dailyChart.classList.toggle("all-time", state.selectedRange === "all");
  els.dailyChart.classList.remove("empty-chart");
  els.dailyChart.style.gridTemplateColumns = "";
  const ticks = [max, max / 2, 0];
  const plotColumns = `repeat(${Math.max(1, rows.length)}, minmax(${state.selectedRange === "today" ? 18 : 24}px, 1fr))`;
  const bars = rows
    .map((row) => {
      const height = row.usage.total ? Math.max(4, Math.round((row.usage.total / max) * 100)) : 0;
      const date = state.selectedRange === "today"
        ? localDateFromHourKey(row.key)
        : state.selectedRange === "all"
        ? localDateFromDayKey(`${row.key}-01`)
        : localDateFromDayKey(row.key);
      const label = state.selectedRange === "today"
        ? date.toLocaleTimeString(undefined, { hour: "numeric" })
        : state.selectedRange === "all"
        ? date.toLocaleDateString(undefined, { month: "short", year: "2-digit" })
        : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      const axisLabel = state.selectedRange === "today"
        ? hourAxisLabel(date.getHours())
        : state.selectedRange === "all"
        ? date.toLocaleDateString(undefined, { month: "short" })
        : dayAxisLabel(date, rows.length);
      const barLabel = row.usage.total ? compact(row.usage.total) : "0";
      const eventLabel = `${fmt(row.usage.events || 0)} events`;
      return `
        <div class="bar-wrap ${row.usage.total ? "" : "empty"}" data-label="${label}" data-tokens="${fmt(row.usage.total)}" data-events="${eventLabel}" aria-label="${label}, ${fmt(row.usage.total)} tokens">
          <div class="bar" style="height: ${height}%"></div>
          <div class="bar-data-label">${row.usage.total ? barLabel : ""}</div>
          <div class="bar-label">${axisLabel}</div>
        </div>
      `;
    })
    .join("");

  els.dailyChart.innerHTML = `
    <div class="chart-y-axis">
      ${ticks.map((tick) => `<span>${compact(tick)}</span>`).join("")}
    </div>
    <div class="chart-plot">
      <div class="grid-line top"></div>
      <div class="grid-line middle"></div>
      <div class="grid-line bottom"></div>
      <div class="bar-grid" style="grid-template-columns: ${plotColumns}">
        ${bars}
      </div>
    </div>
  `;
  bindChartHover(defaultMeta);
}

function hourAxisLabel(hour) {
  if (hour === 0) return "12a";
  if (hour === 6) return "6a";
  if (hour === 12) return "12p";
  if (hour === 18) return "6p";
  if (hour === 23) return "11p";
  return "";
}

function dayAxisLabel(date, rowCount) {
  if (rowCount <= 14) return date.getDate();
  const index = date.getDate();
  return index === 1 || index % 5 === 0 ? date.getDate() : "";
}

function bindChartHover(defaultMeta) {
  document.querySelectorAll(".bar-wrap").forEach((bar) => {
    bar.tabIndex = 0;
    bar.addEventListener("mouseenter", () => showChartTooltip(bar));
    bar.addEventListener("mousemove", (event) => moveChartTooltip(event));
    bar.addEventListener("focus", () => showChartTooltip(bar));
    bar.addEventListener("mouseleave", () => {
      hideChartTooltip();
    });
    bar.addEventListener("blur", () => {
      hideChartTooltip();
    });
  });
}

function showChartTooltip(bar) {
  els.chartTooltip.innerHTML = `
    <strong>${bar.dataset.label}</strong>
    <span>${bar.dataset.tokens} tokens</span>
    <small>${bar.dataset.events}</small>
  `;
  els.chartTooltip.classList.add("visible");
  els.chartTooltip.setAttribute("aria-hidden", "false");

  const rect = bar.getBoundingClientRect();
  positionChartTooltip(rect.left + rect.width / 2, rect.top + 20);
}

function moveChartTooltip(event) {
  positionChartTooltip(event.clientX, event.clientY);
}

function positionChartTooltip(x, y) {
  const tooltip = els.chartTooltip;
  const offset = 14;
  const rect = tooltip.getBoundingClientRect();
  const left = Math.min(window.innerWidth - rect.width - 12, Math.max(12, x - rect.width / 2));
  const top = Math.max(12, y - rect.height - offset);
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

function hideChartTooltip() {
  els.chartTooltip.classList.remove("visible");
  els.chartTooltip.setAttribute("aria-hidden", "true");
}

function renderSources(snapshot) {
  const total = Math.max(1, snapshot.total.total);
  const leader = [...snapshot.sources].sort((a, b) => b.usage.total - a.usage.total)[0];
  const busiestSession = snapshot.sessions[0];

  els.sourceBreakdown.innerHTML = snapshot.sources
    .map((source) => {
      const sourcePercent = percent(source.usage.total, total);
      return `
        <article class="insight-item">
          <span>${source.name} share</span>
          <strong>${sourcePercent}%</strong>
          <div class="breakdown-meter"><span style="width: ${sourcePercent}%"></span></div>
          <p>${fmt(source.usage.total)} tokens, ${fmt(source.usage.events)} events</p>
        </article>
      `;
    })
    .join("") + `
      <article class="insight-item highlight">
        <span>Dominant tool</span>
        <strong>${leader?.name || "None"}</strong>
        <p>${leader ? `${percent(leader.usage.total, total)}% of tracked usage` : "No token usage found yet"}</p>
      </article>
      <article class="insight-item">
        <span>Newest active session</span>
        <strong>${busiestSession ? compact(busiestSession.usage.total) : "0"}</strong>
        <p>${busiestSession ? `${busiestSession.sourceName} - ${relativeTime(busiestSession.lastSeen)}` : "No sessions found"}</p>
      </article>
    `;

  els.toolAnalytics.innerHTML = snapshot.sources
    .map((source) => {
      const sourcePercent = percent(source.usage.total, total);
      const avgSession = source.parsedFiles ? Math.round(source.usage.total / source.parsedFiles) : 0;
      const outputRatio = percent(source.usage.output, source.usage.total);
      const cachedRatio = percent(source.usage.cachedInput, source.usage.total);
      const reasoningLine = source.usage.reasoningOutput
        ? `<div><span>Reasoning</span><strong>${compact(source.usage.reasoningOutput)}</strong></div>`
        : "";

      return `
        <article class="tool-card ${source.id}">
          <div class="tool-card-head">
            <div>
              <span class="tool-kicker">${source.name}</span>
              <h2>${compact(source.usage.total)} tokens</h2>
            </div>
            <div class="tool-share">${sourcePercent}%</div>
          </div>
          <div class="tool-meter"><span style="width: ${sourcePercent}%"></span></div>
          <div class="tool-stat-grid">
            <div><span>Input</span><strong>${compact(source.usage.input)}</strong></div>
            <div><span>Cached</span><strong>${compact(source.usage.cachedInput)}</strong></div>
            <div><span>Output</span><strong>${compact(source.usage.output)}</strong></div>
            ${reasoningLine}
            <div><span>Events</span><strong>${fmt(source.usage.events)}</strong></div>
            <div><span>Files</span><strong>${fmt(source.parsedFiles)}</strong></div>
          </div>
          <footer>
            <span>${compact(avgSession)} avg tokens/file</span>
            <span>${cachedRatio}% cached</span>
            <span>${outputRatio}% output</span>
            <span>${relativeTime(source.lastSeen)}</span>
          </footer>
        </article>
      `;
    })
    .join("");

  els.sourcesList.innerHTML = snapshot.sources
    .map((source) => `
      <article class="source-item">
        <div class="source-top">
          <div>
            <strong>${source.name}</strong>
            <div class="source-path">${source.root}</div>
          </div>
          <span class="tag">${fmt(source.usage.total)}</span>
        </div>
        <p class="muted">${source.files} JSONL files found, ${source.parsedFiles} with token usage. Last token event: ${relativeTime(source.lastSeen)}.</p>
      </article>
    `)
    .join("");
}

function renderSessions(snapshot) {
  const filter = state.sessionFilter.trim().toLowerCase();
  const rows = snapshot.sessions.filter((session) => {
    if (!filter) return true;
    const toolNames = (session.meta?.tools || []).map((tool) => tool.name).join(" ");
    const pluginNames = (session.meta?.plugins || []).map((plugin) => plugin.name).join(" ");
    return `${session.sourceName} ${session.project} ${session.model} ${session.file} ${toolNames} ${pluginNames}`.toLowerCase().includes(filter);
  });

  const getSessionId = (session) => session.meta?.id || session.file;

  if (!rows.some((session) => getSessionId(session) === state.selectedSessionId)) {
    state.selectedSessionId = rows[0] ? getSessionId(rows[0]) : null;
  }

  const aggregate = rows.reduce(
    (acc, session) => {
      acc.toolCalls += session.meta?.toolCalls || 0;
      acc.agentSignals += (session.meta?.agentSignals || 0) + (session.meta?.sidechains || 0);
      acc.hooks += session.meta?.hooks || 0;
      return acc;
    },
    { toolCalls: 0, agentSignals: 0, hooks: 0 }
  );

  animateNumber(els.sessionCount, rows.length, { formatter: fmt, duration: 520 });
  animateNumber(els.sessionToolCalls, aggregate.toolCalls, { formatter: fmt, duration: 520 });
  animateNumber(els.sessionAgentSignals, aggregate.agentSignals, { formatter: fmt, duration: 520 });
  animateNumber(els.sessionHooks, aggregate.hooks, { formatter: fmt, duration: 520 });

  els.sessionsTable.innerHTML = rows
    .map((session) => `
      <button class="session-row ${getSessionId(session) === state.selectedSessionId ? "active" : ""}" data-session-id="${getSessionId(session)}" title="${session.file}">
        <div class="session-row-main">
          <span class="tag">${session.sourceName}</span>
          <strong>${session.project}</strong>
          <small>${session.model}</small>
        </div>
        <div class="session-row-stats">
          <span>${compact(session.usage.total)} tokens</span>
          <span>${fmt(session.meta?.toolCalls || 0)} tools</span>
          <span>${fmt((session.meta?.agentSignals || 0) + (session.meta?.sidechains || 0))} agents</span>
          <span>${relativeTime(session.lastSeen)}</span>
        </div>
      </button>
    `)
    .join("");

  document.querySelectorAll(".session-row").forEach((row) => {
    row.addEventListener("click", () => {
      state.selectedSessionId = row.dataset.sessionId;
      renderSessions(snapshot);
    });
  });

  const selected = rows.find((session) => getSessionId(session) === state.selectedSessionId);
  renderSessionDetail(selected);
}

function renderPills(items, emptyLabel) {
  if (!items?.length) return `<span class="detail-empty">${emptyLabel}</span>`;
  return items.map((item) => `<span class="detail-pill">${item.name}<b>${item.count}</b></span>`).join("");
}

function renderSessionDetail(session) {
  if (!session) {
    els.sessionDetail.innerHTML = `
      <div class="empty-detail">
        <h2>No matching session</h2>
        <p>Change the search or range filter to inspect session details.</p>
      </div>
    `;
    return;
  }

  const meta = session.meta || {};
  const agentSignals = (meta.agentSignals || 0) + (meta.sidechains || 0);
  const tokenParts = [
    ["Input", session.usage.input],
    ["Cached", session.usage.cachedInput],
    ["Output", session.usage.output],
    ["Reasoning", session.usage.reasoningOutput]
  ];

  els.sessionDetail.innerHTML = `
    <div class="detail-header">
      <span class="tag">${session.sourceName}</span>
      <h2>${session.project}</h2>
      <p>${session.model}</p>
    </div>

    <div class="detail-metrics">
      <div><span>Total</span><strong>${compact(session.usage.total)}</strong></div>
      <div><span>Events</span><strong>${fmt(session.usage.events)}</strong></div>
      <div><span>Avg/event</span><strong>${compact(meta.avgTokensPerEvent || 0)}</strong></div>
      <div><span>Active time</span><strong>${meta.activeMinutes ? `${meta.activeMinutes}m` : "n/a"}</strong></div>
    </div>

    <div class="token-composition">
      ${tokenParts.map(([label, value]) => `
        <div>
          <span>${label}</span>
          <strong>${compact(value)}</strong>
          <i style="width:${percent(value, session.usage.total)}%"></i>
        </div>
      `).join("")}
    </div>

    <div class="detail-section">
      <h3>Activity signals</h3>
      <div class="signal-grid">
        <div><span>Tool calls</span><strong>${fmt(meta.toolCalls || 0)}</strong></div>
        <div><span>Tool results</span><strong>${fmt(meta.toolResults || 0)}</strong></div>
        <div><span>Agent signals</span><strong>${fmt(agentSignals)}</strong></div>
        <div><span>Hooks</span><strong>${fmt(meta.hooks || 0)}</strong></div>
      </div>
    </div>

    <div class="detail-section">
      <h3>Tools used</h3>
      <div class="detail-pill-list">${renderPills(meta.tools, "No tool names detected")}</div>
    </div>

    <div class="detail-section">
      <h3>Plugins / MCP signals</h3>
      <div class="detail-pill-list">${renderPills(meta.plugins, "No plugin names detected")}</div>
    </div>

    <div class="detail-section context-block">
      <h3>Context</h3>
      <p><span>Path</span>${session.file}</p>
      <p><span>CWD</span>${meta.cwd || "Not recorded"}</p>
      <p><span>Branch</span>${meta.gitBranch || "Not recorded"}</p>
      <p><span>Entrypoint</span>${meta.entrypoint || "Not recorded"}</p>
    </div>
  `;
}

function render(snapshot) {
  const scoped = rangeSnapshot(snapshot);
  renderMetrics(snapshot, scoped);
  renderDaily(snapshot);
  renderSources(scoped);
  renderSessions(scoped);
}

function clampRefreshSeconds(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 10;
  return Math.min(300, Math.max(5, Math.round(number)));
}

function setActiveRange(range) {
  state.selectedRange = range || "all";
  document.querySelectorAll(".range-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.range === state.selectedRange);
  });
}

function applySettings(settings) {
  state.settings = settings;
  state.refreshSeconds = clampRefreshSeconds(settings?.refreshSeconds);
  setActiveRange(settings?.defaultRange || "all");
  renderSettings();
  renderRefreshCopy();
}

function renderRefreshCopy() {
  if (els.sidebarRefreshText) {
    els.sidebarRefreshText.textContent = `Refreshes every ${state.refreshSeconds} seconds from configured Claude Code and Codex logs.`;
  }
}

function renderSettings() {
  const settings = state.settings;
  if (!settings) return;

  els.claudePathValue.textContent = settings.sources?.claude?.root || "Not set";
  els.claudePathValue.dataset.path = settings.sources?.claude?.root || "";
  els.claudeEnabledInput.checked = settings.sources?.claude?.enabled !== false;
  els.codexPathValue.textContent = settings.sources?.codex?.root || "Not set";
  els.codexPathValue.dataset.path = settings.sources?.codex?.root || "";
  els.codexEnabledInput.checked = settings.sources?.codex?.enabled !== false;
  els.defaultRangeSelect.value = settings.defaultRange || "all";
  els.refreshSecondsInput.value = String(clampRefreshSeconds(settings.refreshSeconds));
}

function settingsFromForm() {
  return {
    refreshSeconds: clampRefreshSeconds(els.refreshSecondsInput.value),
    defaultRange: els.defaultRangeSelect.value || "all",
    sources: {
      claude: {
        enabled: els.claudeEnabledInput.checked,
        root: els.claudePathValue.dataset.path || ""
      },
      codex: {
        enabled: els.codexEnabledInput.checked,
        root: els.codexPathValue.dataset.path || ""
      }
    }
  };
}

async function chooseSourceFolder(sourceId) {
  const valueEl = sourceId === "claude" ? els.claudePathValue : els.codexPathValue;
  const buttonEl = sourceId === "claude" ? els.claudePathButton : els.codexPathButton;
  buttonEl.disabled = true;
  els.settingsStatus.textContent = "Choose a folder from the system dialog.";

  try {
    const selected = await window.tokenTracker.selectFolder(valueEl.dataset.path || "");
    if (selected) {
      valueEl.textContent = selected;
      valueEl.dataset.path = selected;
      valueEl.classList.remove("folder-value-updated");
      void valueEl.offsetWidth;
      valueEl.classList.add("folder-value-updated");
      els.settingsStatus.textContent = "Folder selected. Save settings to apply it.";
    } else {
      els.settingsStatus.textContent = "Folder selection cancelled.";
    }
  } catch (error) {
    els.settingsStatus.textContent = settingsErrorMessage("Folder selection", error);
  } finally {
    buttonEl.disabled = false;
  }
}

function settingsErrorMessage(action, error) {
  if (String(error?.message || "").includes("No handler registered")) {
    return `${action} needs an app restart. Close Token Tracker and open it again so the new settings backend loads.`;
  }

  return `${action} failed: ${error.message}`;
}

function startRefreshTimer() {
  if (state.refreshTimer) clearInterval(state.refreshTimer);
  state.refreshTimer = setInterval(refresh, state.refreshSeconds * 1000);
  scheduleNextRefresh();
}

async function saveSettingsFromForm() {
  els.saveSettingsButton.disabled = true;
  els.settingsStatus.textContent = "Saving settings...";

  try {
    const settings = await window.tokenTracker.saveSettings(settingsFromForm());
    applySettings(settings);
    startRefreshTimer();
    await refresh();
    els.settingsStatus.textContent = "Saved. Dashboard refreshed with the new settings.";
  } catch (error) {
    els.settingsStatus.textContent = settingsErrorMessage("Save", error);
  } finally {
    els.saveSettingsButton.disabled = false;
  }
}

async function resetSettings() {
  els.resetSettingsButton.disabled = true;
  els.settingsStatus.textContent = "Resetting settings...";

  try {
    const settings = await window.tokenTracker.resetSettings();
    applySettings(settings);
    startRefreshTimer();
    await refresh();
    els.settingsStatus.textContent = "Defaults restored.";
  } catch (error) {
    els.settingsStatus.textContent = settingsErrorMessage("Reset", error);
  } finally {
    els.resetSettingsButton.disabled = false;
  }
}

function updateCountdown() {
  if (!state.nextRefreshAt) {
    els.autoRefreshLabel.textContent = "Auto-refresh on";
    els.lastUpdated.textContent = "Waiting for data";
    return;
  }

  const secondsLeft = Math.max(0, Math.ceil((state.nextRefreshAt - Date.now()) / 1000));
  els.autoRefreshLabel.textContent = `Auto-refresh in ${secondsLeft}s`;
  if (state.snapshot) {
    els.lastUpdated.textContent = `Updated ${new Date(state.snapshot.generatedAt).toLocaleTimeString()}`;
  }
}

function scheduleNextRefresh() {
  state.nextRefreshAt = Date.now() + state.refreshSeconds * 1000;
  updateCountdown();
}

async function refresh() {
  els.refreshButton.disabled = true;
  els.refreshButton.textContent = "Refreshing";

  try {
    const snapshot = await window.tokenTracker.refreshUsage();
    state.snapshot = snapshot;
    render(snapshot);
    scheduleNextRefresh();
  } catch (error) {
    els.lastUpdated.textContent = `Refresh failed: ${error.message}`;
  } finally {
    els.refreshButton.disabled = false;
    els.refreshButton.textContent = "Refresh";
  }
}

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`#${button.dataset.view}`).classList.add("active");
  });
});

document.querySelectorAll(".range-button").forEach((button) => {
  button.addEventListener("click", () => {
    setActiveRange(button.dataset.range);
    if (state.snapshot) render(state.snapshot);
  });
});

els.refreshButton.addEventListener("click", refresh);
els.saveSettingsButton.addEventListener("click", saveSettingsFromForm);
els.resetSettingsButton.addEventListener("click", resetSettings);
els.claudePathButton.addEventListener("click", () => chooseSourceFolder("claude"));
els.codexPathButton.addEventListener("click", () => chooseSourceFolder("codex"));
els.sessionSearch.addEventListener("input", (event) => {
  state.sessionFilter = event.target.value;
  if (state.snapshot) renderSessions(rangeSnapshot(state.snapshot));
});

async function init() {
  try {
    applySettings(await window.tokenTracker.getSettings());
  } catch (error) {
    els.settingsStatus.textContent = settingsErrorMessage("Settings load", error);
    setActiveRange("all");
    renderRefreshCopy();
  }

  await refresh();
  startRefreshTimer();
  state.countdownTimer = setInterval(updateCountdown, 1000);
}

init();
