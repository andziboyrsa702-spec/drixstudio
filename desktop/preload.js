const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("drixDesktop", {
  isDesktop: true,
  platform: process.platform,
  startRtspBridge: rtspUrl => ipcRenderer.invoke("drix:start-rtsp-bridge", rtspUrl),
  stopRtspBridge: () => ipcRenderer.invoke("drix:stop-rtsp-bridge"),\n  startRtmpOutput: ingestUrl => ipcRenderer.invoke("drix:start-rtmp-output", ingestUrl),\n  writeRtmpChunk: chunk => ipcRenderer.send("drix:rtmp-chunk", chunk),\n  stopRtmpOutput: () => ipcRenderer.invoke("drix:stop-rtmp-output"),
  onRtmpStatus: callback => {
    const listener = (_event, message) => callback(message);
    ipcRenderer.on("drix:rtmp-status", listener);
    return () => ipcRenderer.removeListener("drix:rtmp-status", listener);
  }
});
