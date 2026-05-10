# Contributing

Thanks for considering a contribution to Token Tracker.

## Good first contributions

- Improve parser support for new Claude Code or Codex log fields
- Improve source health diagnostics
- Improve dashboard accessibility
- Add tests or fixtures for parser behavior
- Improve packaging for macOS or Linux
- Improve documentation

## Development setup

```powershell
npm install
npm start
```

Parser check:

```powershell
npm run check
```

Portable Windows build:

```powershell
npm run dist
```

## Pull request checklist

Before opening a pull request:

- Keep changes focused.
- Avoid committing `node_modules/`, `dist/`, local logs, screenshots with private paths, or app settings.
- Run `npm run check`.
- Run syntax checks for changed JavaScript files.
- Update documentation when behavior changes.
- Mention any known parser limitations.

## Parser changes

Token Tracker reads local usage logs from third-party tools. Those log formats can change. Parser changes should be defensive:

- Ignore unknown record types.
- Do not crash on malformed JSONL lines.
- Treat optional metadata as optional.
- Prefer exact token fields when present.
- Keep source-specific parsing isolated where possible.

## Privacy expectations

Please do not attach real private Claude Code or Codex logs to issues or pull requests. If a fixture is needed, create a minimal synthetic JSONL example with no secrets, private paths, customer names, or proprietary code.

## Code style

This project currently uses plain JavaScript, HTML, and CSS with no framework build step. Keep dependencies minimal unless there is a clear benefit.
