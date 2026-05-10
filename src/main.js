import { app, BrowserWindow, Menu, dialog, ipcMain, shell } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultTrackerSettings, normalizeTrackerSettings, readUsageSnapshot } from "./usage-reader.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let cachedSettings = null;

function settingsFilePath() {
  return path.join(app.getPath("userData"), "settings.json");
}

async function loadSettings() {
  if (cachedSettings) return cachedSettings;

  try {
    const raw = await fs.readFile(settingsFilePath(), "utf8");
    cachedSettings = normalizeTrackerSettings(JSON.parse(raw));
  } catch {
    cachedSettings = defaultTrackerSettings();
  }

  return cachedSettings;
}

async function saveSettings(settings) {
  const normalized = normalizeTrackerSettings(settings);
  await fs.mkdir(path.dirname(settingsFilePath()), { recursive: true });
  await fs.writeFile(settingsFilePath(), JSON.stringify(normalized, null, 2));
  cachedSettings = normalized;
  return normalized;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: "Token Tracker",
    backgroundColor: "#0b1020",
    titleBarStyle: "hiddenInset",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("usage:refresh", async () => readUsageSnapshot(await loadSettings()));

ipcMain.handle("settings:get", async () => loadSettings());

ipcMain.handle("settings:save", async (_event, settings) => saveSettings(settings));

ipcMain.handle("settings:reset", async () => saveSettings(defaultTrackerSettings()));

ipcMain.handle("settings:selectFolder", async (_event, currentPath) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Select usage log folder",
    defaultPath: currentPath || undefined,
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle("usage:openPath", async (_event, targetPath) => {
  if (!targetPath) return false;
  const result = await shell.openPath(targetPath);
  return result === "";
});
