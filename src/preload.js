const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("tokenTracker", {
  refreshUsage: () => ipcRenderer.invoke("usage:refresh"),
  getSettings: () => ipcRenderer.invoke("settings:get"),
  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings),
  resetSettings: () => ipcRenderer.invoke("settings:reset"),
  selectFolder: (currentPath) => ipcRenderer.invoke("settings:selectFolder", currentPath),
  openPath: (targetPath) => ipcRenderer.invoke("usage:openPath", targetPath)
});
