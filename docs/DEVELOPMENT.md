# Development Notes

## Architecture

Token Tracker has three main parts:

- Electron main process in `src/main.js`
- Renderer bridge in `src/preload.js`
- Local parser in `src/usage-reader.js`
- Dashboard UI in `src/renderer/`

The main process owns filesystem-adjacent actions that should not be exposed directly to the renderer:

- loading and saving settings
- opening native folder dialogs
- opening local paths with the OS
- reading usage snapshots

The renderer receives a narrow API through `contextBridge`.

## Settings

Settings are stored in Electron's user data folder as `settings.json`.

Current settings:

- Claude Code source root
- Codex source root
- enabled/disabled state for each source
- refresh interval
- default dashboard range

Settings are normalized before use so missing or invalid values fall back to safe defaults.

## Parser behavior

The parser walks configured source folders and reads `.jsonl` files line by line. Malformed JSON lines are skipped. Unknown record shapes are ignored.

Claude Code usage is read from `message.usage` when available.

Codex usage is read from `payload.type === "token_count"` and `payload.info.last_token_usage` when available.

Session metadata is best-effort and should remain defensive. Do not assume every log contains tool, plugin, cwd, branch, or entrypoint fields.

## Manual verification

Run:

```powershell
npm run check
node --check src/main.js
node --check src/preload.js
node --check src/usage-reader.js
node --check src/renderer/renderer.js
```

Then run:

```powershell
npm start
```

Check:

- Overview loads
- Settings opens
- Choose folder opens a native dialog
- Save settings refreshes the dashboard
- Reset defaults works after a full app restart
- Sources shows parsed files
- Sessions can be selected
