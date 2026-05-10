# Release Check Prompt

Use this prompt before publishing a GitHub release:

```text
Review this Token Tracker release for open-source readiness.

Check:
- README accuracy
- Privacy and security docs
- No committed node_modules, dist, local settings, logs, or secrets
- package.json metadata
- GitHub templates and CI
- Parser and syntax checks
- Windows portable build output
- Known limitations clearly documented

Return blockers first, then recommended improvements.
```
