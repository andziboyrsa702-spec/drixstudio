const { contextBridge, ipcRenderer } = require("electron");

const trustedOriginArg = process.argv.find(value => value.startsWith("--drix-trusted-origin="));
const trustedOrigin = trustedOriginArg?.slice("--drix-trusted-origin=".length);
let currentOrigin = "";
try { currentOrigin = window.location.origin; } catch {}
if (trustedOrigin && currentOrigin === trustedOrigin) {
contextBridge.exposeInMainWorld("drixDesktop", {
  isDesktop: true,
  platform: process.platform,
  getDesktopState: () => ipcRenderer.invoke("drix:desktop-state"),
  chooseWorkspaceFolder: () => ipcRenderer.invoke("drix:choose-workspace"),
  openRecentProject: route => ipcRenderer.invoke("drix:open-recent-project", route),
  chooseMediaFiles: () => ipcRenderer.invoke("drix:choose-media"),
  openLocalFolder: folder => ipcRenderer.invoke("drix:open-local-folder", folder),
  openExternalUrl: url => ipcRenderer.invoke("drix:open-external-url", url),
  updatePreferences: preferences => ipcRenderer.invoke("drix:update-preferences", preferences),
  checkForUpdates: () => ipcRenderer.invoke("drix:check-updates"),
  onUpdateStatus: callback => { const listener = (_event, message) => callback(message); ipcRenderer.on("drix:update-status", listener); return () => ipcRenderer.removeListener("drix:update-status", listener); },
  getAudioEngineStatus: () => ipcRenderer.invoke("drix:audio-engine-status"),
  startAudioEngine: () => ipcRenderer.invoke("drix:audio-engine-start"),
  sendAudioEngineCommand: (command, args) => ipcRenderer.invoke("drix:audio-engine-command", command, args),
  stopAudioEngine: () => ipcRenderer.invoke("drix:audio-engine-stop"),
  getNetworkMixerStatus: () => ipcRenderer.invoke("drix:network-mixer-status"),
  connectNetworkMixer: options => ipcRenderer.invoke("drix:network-mixer-connect", options),
  disconnectNetworkMixer: () => ipcRenderer.invoke("drix:network-mixer-disconnect"),
  refreshNetworkMixer: () => ipcRenderer.invoke("drix:network-mixer-refresh"),
  setNetworkMixerFader: (channel, value) => ipcRenderer.invoke("drix:network-mixer-set-fader", channel, value),
  setNetworkMixerMute: (channel, muted) => ipcRenderer.invoke("drix:network-mixer-set-mute", channel, muted),
  onNetworkMixerEvent: callback => { const listener = (_event, message) => callback(message); ipcRenderer.on("drix:network-mixer-event", listener); return () => ipcRenderer.removeListener("drix:network-mixer-event", listener); },
  onAudioEngineStatus: callback => { const listener = (_event, message) => callback(message); ipcRenderer.on("drix:audio-engine-status", listener); return () => ipcRenderer.removeListener("drix:audio-engine-status", listener); },
  startRtspBridge: rtspUrl => ipcRenderer.invoke("drix:start-rtsp-bridge", rtspUrl),
  stopRtspBridge: () => ipcRenderer.invoke("drix:stop-rtsp-bridge"),
  startRtmpOutput: (ingestUrl, options) => ipcRenderer.invoke("drix:start-rtmp-output", ingestUrl, options),
  startRtmpDestinations: (destinations, options) => ipcRenderer.invoke("drix:start-rtmp-destinations", destinations, options),
  writeRtmpDestinationChunk: chunk => ipcRenderer.send("drix:rtmp-destination-chunk", chunk),
  stopRtmpDestinations: () => ipcRenderer.invoke("drix:stop-rtmp-destinations"),
  onRtmpDestinationStatus: callback => {
    const listener = (_event, message) => callback(message);
    ipcRenderer.on("drix:rtmp-destination-status", listener);
    return () => ipcRenderer.removeListener("drix:rtmp-destination-status", listener);
  },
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
}
