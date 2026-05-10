# Release Check Command

Before release:

```powershell
npm run check
npm run dist
```

Verify:

- portable executable starts
- settings folder picker works after restart
- source health renders
- no private files are staged
- release notes mention unsigned Windows executable behavior
