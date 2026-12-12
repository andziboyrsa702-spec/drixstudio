const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("drixDesktop", {
  isDesktop: true,
  platform: process.platform,
  startRtspBridge: rtspUrl => ipcRenderer.invoke("drix:start-rtsp-bridge", rtspUrl),
  stopRtspBridge: () => ipcRenderer.invoke("drix:stop-rtsp-bridge"),
  startRtmpOutput: (ingestUrl, options) => ipcRenderer.invoke("drix:start-rtmp-output", ingestUrl, options),
  writeRtmpChunk: chunk => ipcRenderer.send("drix:rtmp-chunk", chunk),
  stopRtmpOutput: () => ipcRenderer.invoke("drix:stop-rtmp-output"),
  startNdiOutput: sourceName => ipcRenderer.invoke("drix:start-ndi-output", sourceName),
  sendNdiFrame: (frame, width, height) => ipcRenderer.send("drix:ndi-frame", frame, width, height),
  sendNdiAudio: (frame, sampleRate, channels, samples) => ipcRenderer.send("drix:ndi-audio", frame, sampleRate, channels, samples),
  stopNdiOutput: () => ipcRenderer.invoke("drix:stop-ndi-output"),
  onNdiStatus: callback => {
    const listener = (_event, message) => callback(message);
    ipcRenderer.on("drix:ndi-status", listener);
    return () => ipcRenderer.removeListener("drix:ndi-status", listener);
  },
  onRtmpStatus: callback => {
    const listener = (_event, message) => callback(message);
    ipcRenderer.on("drix:rtmp-status", listener);
    return () => ipcRenderer.removeListener("drix:rtmp-status", listener);
  }
});
