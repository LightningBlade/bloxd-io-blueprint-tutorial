const { app, BrowserWindow, dialog } = require("electron");
const path = require("node:path");
const { autoUpdater } = require("electron-updater");

let mainWindow;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 940, minWidth: 900, minHeight: 650,
    backgroundColor: "#0b1020", title: "Bloxd Blueprint", autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  mainWindow.loadFile(path.join(__dirname, "..", "index.html"));
}
app.whenReady().then(() => {
  createWindow();
  if (app.isPackaged) {
    autoUpdater.autoDownload = false;
    // Register listeners before starting the network check so a fast response cannot be missed.
    autoUpdater.on("update-available", async info => {
      const result = await dialog.showMessageBox(mainWindow, {
        type: "info", buttons: ["Download update", "Later"], defaultId: 0, cancelId: 1,
        title: "Bloxd Blueprint update", message: "Version " + info.version + " is available.",
        detail: "Download the latest version now?"
      });
      if (result.response === 0) autoUpdater.downloadUpdate();
    });
    autoUpdater.on("update-downloaded", async () => {
      const result = await dialog.showMessageBox(mainWindow, {
        type: "info", buttons: ["Restart and install", "Later"], defaultId: 0, cancelId: 1,
        title: "Update ready", message: "The update has downloaded.",
        detail: "Restart the app to install it."
      });
      if (result.response === 0) autoUpdater.quitAndInstall();
    });
    autoUpdater.on("error", e => console.warn("Updater error:", e.message));
    autoUpdater.checkForUpdates().catch(e => console.warn("Update check failed:", e.message));
  }
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
