# Token Tracker

Token Tracker is a local desktop dashboard for inspecting Claude Code and Codex token usage from log files already stored on your computer.

It is designed for people who use coding agents heavily and want a clean way to understand usage patterns without sending their logs, prompts, or session data to another service.

## Features

- Local-first Electron desktop app
- Claude Code and Codex usage in one dashboard
- Separate Claude Code and Codex source breakdowns
- Today, 7 day, 14 day, 30 day, and all-time views
- Hourly, daily, and monthly usage graphs
- Total, input, cached input, output, reasoning output, and event counts
- Session explorer with token composition and activity diagnostics
- Tool call, hook, plugin/MCP, agent signal, cwd, branch, and entrypoint signals when available in logs
- Configurable Claude Code and Codex log folders
- Automatic refresh with countdown
- Native folder picker for source paths
- Portable Windows build through Electron Builder

## Privacy

Token Tracker reads local files only. It does not require API keys, does not call Claude, Codex, OpenAI, Anthropic, or any analytics endpoint, and does not upload usage data.

The app may display local paths, project names, branch names, tool names, plugin names, and summary metadata found in your local logs. Treat screenshots and exported issue reports as potentially sensitive.

For more detail, see [PRIVACY.md](PRIVACY.md).

## Supported Sources

Default folders:

| Source | Default path |
| --- | --- |
| Claude Code | `%USERPROFILE%\.claude\projects` |
| Codex | `%USERPROFILE%\.codex\sessions` |

You can change both paths in **Settings**.

Token Tracker parses JSONL records. If a source changes its internal log format, some stats may become unavailable until the parser is updated.

## Install From Source

Requirements:

- Windows 10/11
- Node.js 20 or newer
- npm

Run locally:

```powershell
npm install
npm start
```

Run the parser check:

```powershell
npm run check
```

Build a portable Windows executable:

```powershell
npm run dist
```

The portable executable is written to:

```text
dist/Token-Tracker-0.1.0-Windows.exe
```

## First Run

1. Open Token Tracker.
2. Go to **Settings**.
3. Confirm or choose your Claude Code and Codex folders.
4. Click **Save settings**.
5. Return to **Overview**.

If no usage appears, open **Sources** and check whether files are being found and parsed.

## Development

Common commands:

```powershell
npm install
npm start
npm run check
npm run dist
```

Project structure:

```text
src/main.js                 Electron main process and settings IPC
src/preload.js              Safe renderer bridge
src/usage-reader.js         Local JSONL usage parser
src/renderer/index.html     App UI markup
src/renderer/renderer.js    Dashboard rendering and interactions
src/renderer/styles.css     App styling
```

Before opening a pull request, run:

```powershell
npm run check
node --check src/main.js
node --check src/preload.js
node --check src/renderer/renderer.js
```

## Limitations

- Currently packaged for Windows portable builds.
- Token accuracy depends on the local log format exposed by Claude Code and Codex.
- Session metadata is best-effort. Some tools, plugins, or agent signals may not be present in every log.
- The app is not affiliated with Anthropic, Claude, OpenAI, or Codex.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request.

Security concerns should follow [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).
