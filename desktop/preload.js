const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("drixDesktop", {
  isDesktop: true,
  platform: process.platform,
  startRtspBridge: rtspUrl => ipcRenderer.invoke("drix:start-rtsp-bridge", rtspUrl),
  stopRtspBridge: () => ipcRenderer.invoke("drix:stop-rtsp-bridge")
});
