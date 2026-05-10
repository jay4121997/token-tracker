# Codex Instructions

You are working on Token Tracker, a local-first Electron app.

## Product Intent

Help users understand Claude Code and Codex usage from local logs without sending usage data anywhere.

## Engineering Defaults

- Prefer small, understandable plain JavaScript changes.
- Keep renderer code framework-free unless the project intentionally adopts a build step.
- Keep main process filesystem/dialog work behind IPC handlers.
- Keep `preload.js` narrow and explicit.
- Keep parser changes defensive and source-aware.
- Avoid adding dependencies unless they clearly reduce risk or complexity.

## Privacy Defaults

- Assume logs can contain sensitive data.
- Do not add telemetry, remote analytics, crash reporting, cloud sync, or auto-upload features.
- Do not commit private logs, screenshots with real paths, local settings, or build output.
- Update `PRIVACY.md` and `SECURITY.md` when data handling changes.

## Verification

Minimum validation for code changes:

```powershell
npm run check
node --check src/main.js
node --check src/preload.js
node --check src/usage-reader.js
node --check src/renderer/renderer.js
```

For UI changes, run the app and inspect the affected screen.

For release/package changes, run `npm run dist`.
