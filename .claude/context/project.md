# Project Context

Token Tracker is a local-first Electron desktop app that helps users analyze Claude Code and Codex token usage from local JSONL logs.

The app has no backend server. It runs on the user's machine and reads configured local folders.

## Main Files

- `src/main.js`: Electron main process, settings, dialogs, IPC
- `src/preload.js`: safe bridge between main and renderer
- `src/usage-reader.js`: log discovery and parser
- `src/renderer/`: UI markup, rendering logic, styles

## Views

- Overview: token metrics and graphs
- Sessions: session explorer and details
- Sources: source health
- Settings: source folders, toggles, refresh interval, default view

## Important Docs

- `README.md`
- `PRIVACY.md`
- `SECURITY.md`
- `CONTRIBUTING.md`
- `docs/DEVELOPMENT.md`
- `docs/RELEASE.md`
