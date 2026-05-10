# Release Notes

## Windows portable build

Build:

```powershell
npm install
npm run check
npm run dist
```

Output:

```text
dist/Token-Tracker-0.1.0-Windows.exe
```

Before publishing a release:

1. Start from a clean git working tree.
2. Run parser and syntax checks.
3. Run the app locally.
4. Verify Settings folder selection.
5. Verify the portable executable starts.
6. Create a GitHub release.
7. Attach the portable executable from `dist/`.

## Versioning

Update `version` in `package.json` before a release.

For early versions, use simple semantic versions:

- patch for bug fixes
- minor for new features
- major for breaking changes

## Notes for unsigned builds

Windows may warn users about unsigned executables. This is expected for a small open-source Electron app unless code signing is configured. Document this clearly in release notes.
