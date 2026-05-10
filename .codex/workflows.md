# Workflows

## Local Development

```powershell
npm install
npm start
```

## Parser Validation

```powershell
npm run check
```

This command should pass even on machines without Claude Code or Codex logs.

## Syntax Validation

```powershell
node --check src/main.js
node --check src/preload.js
node --check src/usage-reader.js
node --check src/renderer/renderer.js
```

## UI Change Checklist

- Start the app with `npm start`.
- Check Overview, Sessions, Sources, and Settings.
- Verify range switching does not break graphs.
- Verify native folder picker opens from Settings after a full app restart.
- Verify no normal dashboard text is selectable unless it is a real input/control.

## Parser Change Checklist

- Keep malformed JSONL lines non-fatal.
- Ignore unknown records.
- Preserve Claude Code and Codex parser boundaries.
- Add synthetic fixtures if a parser test suite is introduced.
- Do not commit real logs.

## Release Checklist

```powershell
npm run check
npm run dist
```

Then verify:

- `dist/Token-Tracker-0.1.0-Windows.exe` starts.
- Settings paths load.
- Reset defaults works after a full app restart.
- Source health is visible.

## GitHub Publishing

- Confirm `.gitignore` excludes `node_modules/`, `dist/`, local settings, logs, and env files.
- Commit source and docs only.
- Create the GitHub repo as public if publishing as open source.
- Push `main`.
- Add repository description, topics, and private vulnerability reporting if available.
- Attach the portable `.exe` to a GitHub Release instead of committing it.
