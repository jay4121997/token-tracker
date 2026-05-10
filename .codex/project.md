# Project Context

Token Tracker is an Electron desktop app that reads local Claude Code and Codex JSONL session logs and renders usage analytics.

## Runtime Shape

- `src/main.js`: Electron main process, window creation, settings persistence, native dialogs, IPC handlers
- `src/preload.js`: `contextBridge` API exposed to renderer
- `src/usage-reader.js`: filesystem walk, JSONL parsing, token aggregation, session metadata extraction
- `src/renderer/index.html`: app shell and views
- `src/renderer/renderer.js`: dashboard state, rendering, graph interactions, settings UI
- `src/renderer/styles.css`: visual system and desktop UI styling

## Data Sources

Default source folders:

- Claude Code: `%USERPROFILE%\.claude\projects`
- Codex: `%USERPROFILE%\.codex\sessions`

Users can change source folders in Settings. The app reads `.jsonl` files and aggregates token usage by source, day, hour, month, model, and session.

## Product Principles

- Local-first by default.
- No API keys required.
- No analytics or telemetry.
- Useful without manual refresh.
- Desktop-app feel, not a website.
- Settings should use native OS affordances where possible.

## Known Limitations

- Currently packaged as a Windows portable executable.
- Parser accuracy depends on upstream log formats.
- Session metadata is best-effort.
- There is no custom app icon yet.
