# Check Command

Run the standard validation sequence:

```powershell
npm run check
node --check src/main.js
node --check src/preload.js
node --check src/usage-reader.js
node --check src/renderer/renderer.js
```

For UI changes, also run `npm start` and inspect the affected view.
