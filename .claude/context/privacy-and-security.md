# Privacy And Security

Token Tracker reads local Claude Code and Codex logs. These logs can include sensitive paths, project names, branch names, prompts, command output, and internal tool names.

## Rules

- Never commit real usage logs.
- Never add automatic uploads.
- Never add telemetry by default.
- Never expose raw filesystem APIs to renderer code.
- Do not put private paths in docs, screenshots, fixtures, or issue examples.
- Update `PRIVACY.md` and `SECURITY.md` when data handling changes.

## Review Trigger

Run a privacy/security review for changes that touch parsing, settings, diagnostics, exports, screenshots, release packaging, or network behavior.
