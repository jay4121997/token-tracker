# Security Policy

## Supported versions

Security fixes are handled on the latest version in the `main` branch.

## Reporting a vulnerability

If you find a security issue, please do not open a public issue with exploit details or private logs.

Use GitHub's private vulnerability reporting if it is enabled on the repository. If it is not enabled yet, open a minimal public issue that says you have a security report and avoid sharing sensitive details until a private channel is available.

## Security model

Token Tracker is a local desktop app. It reads local Claude Code and Codex logs from configured folders and displays usage summaries.

Important boundaries:

- The app should not upload local logs.
- The renderer should not get direct Node.js access.
- Source paths should be selected intentionally by the user.
- Parser failures should not execute content from logs.
- Build artifacts and local logs should not be committed.

## Sensitive data

Claude Code and Codex logs may contain private prompts, paths, project names, command output, or other sensitive information. Do not share real logs in issues, pull requests, or fixtures.
