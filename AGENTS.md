# Agent Guide

This file is the root entrypoint for AI coding agents working in this repository.

Token Tracker is a local-first Electron desktop app for reading Claude Code and Codex usage logs from the user's machine. Treat privacy and local-file safety as core product requirements, not optional polish.

## Start Here

- Project context: `.codex/project.md`
- Workflows: `.codex/workflows.md`
- Privacy/security review: `.codex/agents/privacy-reviewer.md`
- Release checklist: `.codex/prompts/release-check.md`
- Human-facing docs: `README.md`, `PRIVACY.md`, `SECURITY.md`, `docs/DEVELOPMENT.md`, `docs/RELEASE.md`

## Non-Negotiables

- Do not upload or exfiltrate local logs.
- Do not commit `node_modules/`, `dist/`, local settings, real logs, screenshots with private paths, or secrets.
- Keep Electron renderer isolated from direct Node.js access.
- Keep parser logic defensive: malformed JSONL and unknown record shapes must not crash the app.
- Prefer source-specific parser helpers over broad fragile heuristics.
- Preserve the desktop-app feel: no webby text-selection behavior outside real inputs, no unnecessary browser-style UI.

## Verification

Run the relevant checks before claiming work is complete:

```powershell
npm run check
node --check src/main.js
node --check src/preload.js
node --check src/usage-reader.js
node --check src/renderer/renderer.js
```

For UI or packaging changes, also run:

```powershell
npm start
npm run dist
```
