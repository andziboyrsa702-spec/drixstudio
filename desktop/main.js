const { outputProtocol, outputMuxArgs, desktopVideoArgs, probeDesktopEncoder } = require("./live-output");
const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  desktopCapturer,
  ipcMain,
  nativeImage,
  session,
  shell
} = require("electron");
const http = require("node:http");
const https = require("node:https");
const net = require("node:net");
const tls = require("node:tls");
const path = require("node:path");
const fs = require("node:fs");
const { execFile, spawn } = require("node:child_process");
let autoUpdater = null;
try { ({ autoUpdater } = require("electron-updater")); } catch { /* updater is optional in development */ }
const {
  isTrustedAppUrl,
  isAllowedAuthUrl,
  isAllowedAppNavigation,
  isAllowedMediaPermission,
  isSafeExternalUrl,
  isTrustedIpcFrame
} = require("./security-policy");
const { createAudioEngineBridge } = require("./audio-engine-bridge");
const { createNetworkMixerBridge } = require("./network-mixer-bridge");
const {
  nextRtmpRetryDelay,
  shouldRetryRtmpDestination,
  selectRtmpReplayChunks
} = require("./rtmp-retry");

// Dedicated desktop port range (43110+) so the desktop app never conflicts with the web server on port 3000/4000/4001.
const DEFAULT_PORT = Number(process.env.DRIX_PORT || 43110);
let activeServerPort = DEFAULT_PORT;
let activeTargetUrl = process.env.DRIX_STUDIO_URL || `http://127.0.0.1:${DEFAULT_PORT}`;

let mainWindow = null;
let serverProcess = null;
let lastServerError = "";
let rtspProcess = null;
let rtmpProcess = null;
const rtmpDestinationProcesses = new Map();
let rtmpDestinationFirstChunk = null;
const rtmpDestinationRecentChunks = [];
const audioEngine = createAudioEngineBridge({
  app,
  onStatus: status => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("drix:audio-engine-status", status);
  }
});
const networkMixer = createNetworkMixerBridge({
  onEvent: event => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("drix:mixer-event", event);
  }
});
let ndiProcess = null;
const DESKTOP_STATE_FILE = () => path.join(app.getPath("userData"), "desktop-state.json");
const DEFAULT_DESKTOP_STATE = { setupCompleted: false, recentWorkspaces: [], recentProjects: [], preferences: { launchAtLogin: false, checkForUpdates: true } };

function isValidEditorRoute(route) {
  return typeof route === "string" && route.startsWith("/editor/") && /^[a-zA-Z0-9_-]+$/.test(route.slice("/editor/".length));
}

function readDesktopState() {
  try {
    const value = JSON.parse(fs.readFileSync(DESKTOP_STATE_FILE(), "utf8"));
    return { ...DEFAULT_DESKTOP_STATE, ...value, preferences: { ...DEFAULT_DESKTOP_STATE.preferences, ...(value.preferences || {}) }, recentWorkspaces: Array.isArray(value.recentWorkspaces) ? value.recentWorkspaces.filter(item => typeof item === "string").slice(0, 12) : [], recentProjects: Array.isArray(value.recentProjects) ? value.recentProjects.filter(item => item && typeof item.route === "string" && isValidEditorRoute(item.route)).slice(0, 12) : [] };
  } catch { return { ...DEFAULT_DESKTOP_STATE, preferences: { ...DEFAULT_DESKTOP_STATE.preferences }, recentWorkspaces: [], recentProjects: [] }; }
}

function writeDesktopState(next) {
  const current = readDesktopState();
  const safe = { ...current, ...next, preferences: { ...current.preferences, ...(next.preferences || {}) } };
  fs.mkdirSync(app.getPath("userData"), { recursive: true });
  const file = DESKTOP_STATE_FILE();
  const temp = file + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(safe, null, 2), { mode: 0o600 });
  fs.renameSync(temp, file);
  return safe;
}

function addRecentProject(route, name) {
  const state = readDesktopState();
  const recent = [{ route, name: String(name || "Recent project").slice(0, 100), lastOpenedAt: new Date().toISOString() }, ...state.recentProjects.filter(item => item.route !== route)].slice(0, 12);
  const saved = writeDesktopState({ recentProjects: recent });
  if (mainWindow && !mainWindow.isDestroyed()) buildStudioMenu(mainWindow);
  return saved;
}

async function trackRecentProject(url) {
  try {
    const current = new URL(url);
    const match = current.pathname.match(/^\/editor\/([a-zA-Z0-9_-]+)$/);
    if (!match) return;
    let name = `Project ${match[1].slice(0, 8)}`;
    try {
      const heading = await mainWindow?.webContents.executeJavaScript('document.querySelector("h1")?.textContent?.trim() || ""');
      if (typeof heading === "string" && heading.trim() && heading.trim().length <= 100) name = heading.trim();
    } catch {}
    addRecentProject(current.pathname, name);
  } catch {}
}

function addRecentWorkspace(folder) {
  const state = readDesktopState();
  const recent = [folder, ...state.recentWorkspaces.filter(item => item !== folder)].slice(0, 12);
  const saved = writeDesktopState({ recentWorkspaces: recent });
  if (mainWindow && !mainWindow.isDestroyed()) buildStudioMenu(mainWindow);
  return saved;
}

async function chooseWorkspaceFolder() {
  const result = await dialog.showOpenDialog(mainWindow || undefined, { title: "Choose a DRIX STUDIO workspace folder", properties: ["openDirectory", "createDirectory"] });
  if (result.canceled || !result.filePaths[0]) return { ok: false, canceled: true };
  const folder = result.filePaths[0];
  addRecentWorkspace(folder);
  return { ok: true, folder, state: readDesktopState() };
}

function configureAutoUpdates() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("update-available", info => {
    mainWindow?.webContents.send("drix:update-status", { status: "available", version: info.version });
    if (mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, { type: "info", title: "DRIX STUDIO update available", message: `Version ${info.version} is available.`, detail: "Download the update now? You can continue working while it downloads.", buttons: ["Download update", "Later"], defaultId: 0, cancelId: 1 }).then(result => {
        if (result.response === 0) void autoUpdater.downloadUpdate().catch(error => mainWindow?.webContents.send("drix:update-status", { status: "error", message: error.message }));
      });
    }
  });
  autoUpdater.on("update-not-available", info => mainWindow?.webContents.send("drix:update-status", { status: "current", version: info.version }));
  autoUpdater.on("download-progress", progress => mainWindow?.webContents.send("drix:update-status", { status: "downloading", percent: Math.round(progress.percent) }));
  autoUpdater.on("update-downloaded", info => {
    mainWindow?.webContents.send("drix:update-status", { status: "downloaded", version: info.version });
    if (mainWindow && !mainWindow.isDestroyed()) void dialog.showMessageBox(mainWindow, { type: "info", title: "DRIX STUDIO update ready", message: `Version ${info.version} is ready to install.`, buttons: ["Restart and install", "Later"], defaultId: 0 }).then(result => { if (result.response === 0) autoUpdater.quitAndInstall(); });
  });
  autoUpdater.on("error", error => mainWindow?.webContents.send("drix:update-status", { status: "error", message: error.message }));
  if (readDesktopState().preferences.checkForUpdates) void autoUpdater.checkForUpdates().catch(() => {});
}

function canBindHostPort(port, host) {
  return new Promise(resolve => {
    const tester = net.createServer();
    tester.unref();
    tester.once("error", err => {
      // If IPv6 loopback is unavailable on the OS, treat it as non-blocking for IPv4-only hosts.
      if (host === "::1" && (err.code === "EADDRNOTAVAIL" || err.code === "EAFNOSUPPORT")) {
        resolve(port || true);
        return;
      }
      resolve(false);
    });
    tester.listen(port, host, () => {
      const addr = tester.address();
      const boundPort = typeof addr === "object" && addr ? addr.port : port;
      tester.close(() => resolve(boundPort));
    });
  });
}

async function canBindPort(port) {
  const ipv4Port = await canBindHostPort(port, "127.0.0.1");
  if (typeof ipv4Port !== "number" || ipv4Port <= 0) return false;
  const ipv6Ok = await canBindHostPort(ipv4Port, "::1");
  return ipv6Ok ? ipv4Port : false;
}

async function findAvailablePort(candidates) {
  for (const candidate of candidates) {
    const bound = await canBindPort(candidate);
    if (typeof bound === "number" && bound > 0) return bound;
  }
  return 0;
}

function pingUrl(urlStr, verifyDrixBody = false) {
  return new Promise(resolve => {
    try {
      const probeTarget = verifyDrixBody ? `${urlStr.replace(/\/+$/, "")}/login` : urlStr;
      const client = probeTarget.startsWith("https:") ? https : http;
      const req = client.get(probeTarget, res => {
        if (!verifyDrixBody) {
          res.resume();
          resolve(res.statusCode >= 200 && res.statusCode < 500);
          return;
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", chunk => {
          if (body.length < 16384) body += chunk;
        });
        res.on("end", () => {
          resolve(res.statusCode >= 200 && res.statusCode < 500 && /DRIX/i.test(body));
        });
      });
      req.on("error", () => resolve(false));
      req.setTimeout(1200, () => {
        req.destroy();
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

async function resolveLaunchTarget() {
  if (process.env.DRIX_STUDIO_URL) {
    activeTargetUrl = process.env.DRIX_STUDIO_URL;
    return { alreadyUp: await pingUrl(activeTargetUrl) };
  }

  // Always run the desktop server on its own isolated port (43110+) instead of sharing the web app port.
  const chosenPort = await findAvailablePort([DEFAULT_PORT, 43111, 43112, 43120, 43130, 0]);
  if (chosenPort > 0) {
    activeServerPort = chosenPort;
    activeTargetUrl = `http://127.0.0.1:${chosenPort}`;
  }
  return { alreadyUp: false };
}

async function waitForServer(urlStr, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await pingUrl(urlStr)) return true;
    await new Promise(r => setTimeout(r, 400));
  }
  return false;
}

function loadPublicDesktopEnv(dir) {
  try {
    const file = path.join(dir, "public-env.json");
    if (!fs.existsSync(file)) return {};
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    const out = {};
    if (typeof parsed.NEXT_PUBLIC_SUPABASE_URL === "string") {
      out.NEXT_PUBLIC_SUPABASE_URL = parsed.NEXT_PUBLIC_SUPABASE_URL;
    }
    if (typeof parsed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === "string") {
      out.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = parsed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    }
    return out;
  } catch {
    return {};
  }
}

function startLocalStudioServerIfAvailable() {
  if (process.env.DRIX_STUDIO_URL) return;
  lastServerError = "";

  // 1. Packaged desktop install: launch bundled standalone Next.js server
  let bundledServer = path.join(__dirname, "server", "server.js");
  if (app.isPackaged) {
    bundledServer = path.join(process.resourcesPath, "app-server", "server.js");
  }
  if (fs.existsSync(bundledServer)) {
    const serverDir = path.dirname(bundledServer);
    const publicEnv = loadPublicDesktopEnv(serverDir);
    const child = spawn(process.execPath, [bundledServer], {
      cwd: serverDir,
      env: {
        ...process.env,
        ...publicEnv,
        ELECTRON_RUN_AS_NODE: "1",
        NODE_ENV: "production",
        PORT: String(activeServerPort),
        HOSTNAME: "127.0.0.1"
      },
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true
    });
    serverProcess = child;
    child.stderr?.on("data", chunk => {
      const text = String(chunk).trim();
      if (text) lastServerError = text.slice(-400);
    });
    child.once("exit", code => {
      if (serverProcess === child && code && !lastServerError) {
        lastServerError = `Workspace server exited unexpectedly (code ${code}).`;
      }
    });
    return;
  }

  if (app.isPackaged) {
    lastServerError = `Standalone server entry missing at ${bundledServer}.`;
    return;
  }

  // 2. Unpacked development checkout fallback
  const repoRoot = path.resolve(__dirname, "..");
  const nextBin = path.join(repoRoot, "node_modules", "next", "dist", "bin", "next");
  const nextBuildDir = path.join(repoRoot, ".next");
  if (!fs.existsSync(nextBin) || !fs.existsSync(nextBuildDir)) {
    lastServerError = "Local workspace build (.next) not found. Run npm run build first.";
    return;
  }

  serverProcess = spawn(process.execPath, [nextBin, "start", "-p", String(activeServerPort)], {
    cwd: repoRoot,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
    stdio: "ignore",
    windowsHide: true
  });
}

function buildStudioMenu(win) {
  const go = route => {
    if (!win || win.isDestroyed()) return;
    const base = activeTargetUrl.replace(/\/+$/, "");
    void win.loadURL(`${base}${route}`);
  };

  const template = [
    {
      label: "File",
      submenu: [
        { label: "Dashboard", accelerator: "CmdOrCtrl+1", click: () => go("/") },
        { label: "Projects", accelerator: "CmdOrCtrl+2", click: () => go("/projects") },
        { label: "Media Library", accelerator: "CmdOrCtrl+3", click: () => go("/media") },
        { label: "Open Local Workspace Folder…", click: () => void chooseWorkspaceFolder() },
        { label: "Recent Projects", submenu: (() => {
          const recent = readDesktopState().recentProjects;
          return recent.length ? recent.map(project => ({ label: project.name, toolTip: project.route, click: () => { if (/^\/editor\/[a-zA-Z0-9_-]+$/.test(project.route)) void win.loadURL(activeTargetUrl.replace(/\/+$/, "") + project.route); } })) : [{ label: "No recent projects yet", enabled: false }];
        })() },
        { label: "Recent Workspace Folders", submenu: (() => {
          const recent = readDesktopState().recentWorkspaces;
          return recent.length ? recent.map(folder => ({ label: path.basename(folder) || folder, toolTip: folder, click: () => { if (fs.existsSync(folder)) { addRecentWorkspace(folder); void shell.openPath(folder); } else void dialog.showMessageBox(win, { type: "warning", message: "That workspace folder is no longer available.", detail: folder }); } })) : [{ label: "No recent folders", enabled: false }];
        })() },
        { label: "Templates", click: () => go("/templates") },
        { label: "Team Workspace", click: () => go("/team") },
        { label: "Settings", click: () => go("/settings") },
        { label: "Billing & Usage", click: () => go("/billing") },
        { type: "separator" },
        { role: "quit", label: "Exit DRIX STUDIO" }
      ]
    },
    {
      label: "Studios",
      submenu: [
        { label: "Video Editor", accelerator: "CmdOrCtrl+Shift+V", click: () => go("/editor") },
        { label: "Audio Engineering Studio (DAW)", accelerator: "CmdOrCtrl+Shift+A", click: () => go("/audio") },
        { label: "Live Broadcast Studio", accelerator: "CmdOrCtrl+Shift+L", click: () => go("/live") },
        { label: "Podcast Studio", accelerator: "CmdOrCtrl+Shift+P", click: () => go("/podcast") },
        { label: "Shorts Factory", click: () => go("/shorts") },
        { type: "separator" },
        { label: "Publishing Centre", click: () => go("/publishing") },
        { label: "Brand Library", click: () => go("/brand") }
      ]
    },
    {
      label: "Help",
      submenu: [
        { label: "Open Complete User Guide", accelerator: "F1", click: () => go("/help") },
        { label: "Check for Updates…", click: async () => { if (!autoUpdater || !app.isPackaged) { void dialog.showMessageBox(win, { type: "info", message: "Update checks are available in packaged releases." }); return; } try { await autoUpdater.checkForUpdates(); } catch (error) { void dialog.showMessageBox(win, { type: "error", message: error.message || "Unable to check for updates." }); } } },
        { label: "Keyboard Shortcuts", click: () => go("/help#shortcuts") },
        { type: "separator" },
        { label: "About DRIX STUDIO", click: () => dialog.showMessageBox(mainWindow, { type: "info", title: "About DRIX STUDIO", message: "DRIX STUDIO", detail: "Professional video editing, audio engineering, podcast production and live broadcast workspace." }) }
      ]
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" }
      ]
    },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
        { role: "toggleDevTools" }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function isTrustedIpcSender(event) {
  const frame = event?.senderFrame;
  return !!frame &&
    frame === event.sender?.mainFrame &&
    isTrustedIpcFrame(frame.url, true, activeTargetUrl);
}

function handleTrustedIpc(channel, handler) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedIpcSender(event)) return { ok: false, error: "Untrusted IPC sender." };
    return handler(event, ...args);
  });
}

function onTrustedIpc(channel, handler) {
  ipcMain.on(channel, (event, ...args) => {
    if (!isTrustedIpcSender(event)) return;
    handler(event, ...args);
  });
}

handleTrustedIpc("drix:desktop-state", async () => ({ ok: true, state: readDesktopState(), appVersion: app.getVersion(), platform: process.platform }));
handleTrustedIpc("drix:choose-workspace", async () => chooseWorkspaceFolder());
handleTrustedIpc("drix:open-recent-project", async (_event, route) => {
  if (typeof route !== "string" || !/^\/editor\/[a-zA-Z0-9_-]+$/.test(route)) return { ok: false, error: "Invalid recent project route." };
  if (!mainWindow || mainWindow.isDestroyed()) return { ok: false, error: "Desktop window is unavailable." };
  await mainWindow.loadURL(activeTargetUrl.replace(/\/+$/, "") + route);
  return { ok: true };
});
handleTrustedIpc("drix:choose-media", async () => {
  const result = await dialog.showOpenDialog(mainWindow || undefined, { title: "Choose media files", properties: ["openFile", "multiSelections"], filters: [{ name: "Media", extensions: ["mp4","mov","mkv","webm","mp3","wav","m4a","aac","flac","png","jpg","jpeg","webp"] }] });
  return { ok: !result.canceled, canceled: result.canceled, files: result.filePaths || [] };
});
handleTrustedIpc("drix:open-local-folder", async (_event, folder) => {
  if (typeof folder !== "string" || !path.isAbsolute(folder) || !fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) return { ok: false, error: "Folder is not available." };
  addRecentWorkspace(folder);
  const error = await shell.openPath(folder);
  return { ok: !error, error: error || undefined };
});
handleTrustedIpc("drix:update-preferences", async (_event, updates) => {
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) return { ok: false, error: "Invalid preferences." };
  const allowed = ["launchAtLogin", "checkForUpdates"];
  const preferences = {};
  for (const key of allowed) if (typeof updates[key] === "boolean") preferences[key] = updates[key];
  const state = writeDesktopState({ preferences });
  if (Object.prototype.hasOwnProperty.call(preferences, "launchAtLogin") && process.platform !== "linux") app.setLoginItemSettings({ openAtLogin: preferences.launchAtLogin });
  return { ok: true, state };
});
const { encodeStereo } = require("./audio-encode");
handleTrustedIpc("drix:encode-stereo", async (_event,pcm,rate,format) => {
  try {return {ok:true,...await encodeStereo(resolveDesktopFfmpegPath(),pcm,rate,format)};}
  catch(error) {return {ok:false,error:error.message};}
});
handleTrustedIpc("drix:audio-engine-status", async () => ({ ok: true, ...audioEngine.getStatus() }));
handleTrustedIpc("drix:audio-engine-start", async () => audioEngine.start());
handleTrustedIpc("drix:audio-engine-command", async (_event, command, args = {}) => {
  const allowed = new Set(["list-devices", "open-stream", "close-stream", "set-routing", "set-channel", "set-channel-control", "set-monitor-mix", "set-output-control", "load-plugin", "unload-plugin", "get-metrics"]);
  if (typeof command !== "string" || !allowed.has(command)) return { ok: false, error: "Unsupported native audio engine command." };
  if (!args || typeof args !== "object" || Array.isArray(args)) return { ok: false, error: "Invalid native audio engine command arguments." };
  if (JSON.stringify(args).length > 16384) return { ok: false, error: "Native audio engine command payload is too large." };
  return audioEngine.request(command, args);
});
handleTrustedIpc("drix:audio-engine-stop", async () => audioEngine.stop());

// Restricted IPC bridge for LAN digital mixers (Behringer X AIR / Midas M AIR OSC over UDP)
handleTrustedIpc("drix:mixer-discover", async (_event, options = {}) => networkMixer.discover(options));
handleTrustedIpc("drix:mixer-connect", async (_event, options = {}) => {
  if (!options || typeof options !== "object" || Array.isArray(options)) return { ok: false, error: "Invalid mixer connection options." };
  return networkMixer.connect({ host: options.host, port: options.port, model: options.model });
});
handleTrustedIpc("drix:mixer-disconnect", async () => networkMixer.disconnect());
handleTrustedIpc("drix:mixer-state", async () => ({ ok: true, state: networkMixer.getState() }));
handleTrustedIpc("drix:mixer-set-channel", async (_event, payload = {}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return { ok: false, error: "Invalid channel payload." };
  return networkMixer.setChannelParam({ channel: payload.channel, param: payload.param, value: payload.value });
});
handleTrustedIpc("drix:mixer-set-master", async (_event, payload = {}) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return { ok: false, error: "Invalid master payload." };
  return networkMixer.setMasterParam({ param: payload.param, value: payload.value });
});
handleTrustedIpc("drix:mixer-recall-snapshot", async (_event, index) => networkMixer.recallSnapshot(index));

handleTrustedIpc("drix:check-updates", async () => {
  if (!autoUpdater || !app.isPackaged) return { ok: false, error: "Updates are available in packaged releases." };
  try { const result = await autoUpdater.checkForUpdates(); return { ok: true, version: result?.updateInfo?.version || null }; }
  catch (error) { return { ok: false, error: error.message || "Update check failed." }; }
});

async function runFirstLaunchSetup() {
  const state = readDesktopState();
  if (state.setupCompleted) return;
  const choice = await dialog.showMessageBox({ type: "info", title: "Welcome to DRIX STUDIO", message: "Your desktop production workspace is ready to set up.", detail: "Choose a folder where you keep local project files. Your cloud projects and account remain available after you sign in.", buttons: ["Choose workspace folder", "Continue"], defaultId: 0, cancelId: 1 });
  if (choice.response === 0) await chooseWorkspaceFolder();
  writeDesktopState({ setupCompleted: true });
}

async function createMainWindow() {
  const launchTarget = await resolveLaunchTarget();
  const iconIcoPath = path.join(__dirname, "icon.ico");
  const iconPngPath = path.join(__dirname, "icon.png");
  let appIcon = null;
  for (const candidate of [iconIcoPath, iconPngPath]) {
    if (fs.existsSync(candidate)) {
      const img = nativeImage.createFromPath(candidate);
      if (img && !img.isEmpty()) {
        appIcon = img;
        break;
      }
    }
  }
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 900,
    minWidth: 1180,
    minHeight: 720,
    title: "DRIX STUDIO",
    ...(appIcon ? { icon: appIcon } : {}),
    backgroundColor: "#0a0a0a",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      additionalArguments: [`--drix-trusted-origin=${new URL(activeTargetUrl).origin}`],
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  if (appIcon && typeof mainWindow.setIcon === "function") {
    mainWindow.setIcon(appIcon);
  }

  buildStudioMenu(mainWindow);

  mainWindow.webContents.on("did-finish-load", () => void trackRecentProject(mainWindow.webContents.getURL()));
  mainWindow.webContents.on("did-navigate-in-page", (_event, url, isMainFrame) => {
    if (isMainFrame) void trackRecentProject(url);
  });

  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    const logFile = path.join(app.getPath("userData"), "crash-recovery.log");
    try { fs.appendFileSync(logFile, `${new Date().toISOString()} renderer-gone ${JSON.stringify(details)}\\n`); } catch {}
    if (mainWindow && !mainWindow.isDestroyed()) {
      void dialog.showMessageBox(mainWindow, { type: "warning", title: "Workspace renderer stopped", message: "The workspace renderer stopped unexpectedly.", detail: "Your local desktop preferences and recent workspace list are preserved. Restart the workspace after checking for unsaved work." }).then(result => {
        if (result.response === 0 && mainWindow && !mainWindow.isDestroyed()) void mainWindow.webContents.reload();
      });
    }
  });
  mainWindow.on("unresponsive", () => {
    if (mainWindow && !mainWindow.isDestroyed()) void dialog.showMessageBox(mainWindow, { type: "warning", title: "DRIX STUDIO is not responding", message: "The workspace is taking longer than expected to respond.", detail: "Wait briefly before force-quitting so any active render or upload can finish." });
  });

  // Grant camera, microphone, and screen capture permissions automatically for desktop studio
  const allowedPermissions = [
    "media",
    "mediaKeySystem",
    "display-capture",
    "audioCapture",
    "fullscreen",
    "clipboard-read",
    "clipboard-sanitized-write"
  ];
  const publicEnv = app.isPackaged ? loadPublicDesktopEnv(path.join(process.resourcesPath, "app-server")) : {};
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || publicEnv.NEXT_PUBLIC_SUPABASE_URL || "";
  session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    const sourceUrl = requestingOrigin || webContents?.getURL?.() || "";
    return allowedPermissions.includes(permission) &&
      isAllowedMediaPermission(permission, sourceUrl, activeTargetUrl);
  });
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const sourceUrl = details?.requestingUrl || webContents?.getURL?.() || "";
    callback(
      allowedPermissions.includes(permission) &&
      isAllowedMediaPermission(permission, sourceUrl, activeTargetUrl)
    );
  });

  // Enable native desktop screen capture picker for getDisplayMedia in Live Studio
  if (typeof session.defaultSession.setDisplayMediaRequestHandler === "function") {
    session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
      const requestingUrl = request?.frame?.url || mainWindow?.webContents.getURL?.() || "";
      if (!isTrustedAppUrl(requestingUrl, activeTargetUrl)) {
        callback({});
        return;
      }
      desktopCapturer
        .getSources({ types: ["screen", "window"], thumbnailSize: { width: 0, height: 0 } })
        .then(async sources => {
          if (!sources.length || !mainWindow || mainWindow.isDestroyed()) {
            callback({});
            return;
          }

          // Never silently capture the first display. Require an explicit,
          // visible user choice for every getDisplayMedia request.
          const labels = sources.map((source, index) => {
            const kind = source.id.startsWith("screen:") ? "Screen" : "Window";
            return String(index + 1) + ". " + kind + ": " + source.name;
          });
          const result = await dialog.showMessageBox(mainWindow, {
            type: "question",
            title: "Choose what to share",
            message: "Select the screen or window you want DRIX STUDIO to capture.",
            detail: "Only the source you select will be shared. Choose Cancel to stop screen sharing.",
            buttons: [...labels, "Cancel"],
            cancelId: labels.length,
            defaultId: 0,
            noLink: true
          });
          const selectedIndex = result.response;
          const selectedSource = Number.isInteger(selectedIndex) &&
            selectedIndex >= 0 && selectedIndex < sources.length
            ? sources[selectedIndex]
            : null;
          if (!selectedSource) {
            callback({});
            return;
          }
          callback(request?.audioRequested
            ? { video: selectedSource, audio: "loopback" }
            : { video: selectedSource });
        })
        .catch(() => callback({}));
    });
  }

  // Open external links (Google/Microsoft OAuth or social URLs) cleanly
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isTrustedAppUrl(url, activeTargetUrl) || isAllowedAuthUrl(url, supabaseUrl)) {
      return { action: "allow" };
    }
    if (isSafeExternalUrl(url)) void shell.openExternal(url);
    return { action: "deny" };
  });

  // Keep remote pages out of the privileged renderer. OAuth navigation is
  // allowed only for the configured Supabase project and known identity hosts.
  const guardNavigation = (event, url) => {
    if (!isAllowedAppNavigation(url, activeTargetUrl, supabaseUrl)) {
      event.preventDefault();
    }
  };
  mainWindow.webContents.on("will-navigate", guardNavigation);
  mainWindow.webContents.on("will-redirect", guardNavigation);

  await mainWindow.loadFile(path.join(__dirname, "splash.html"));
  mainWindow.maximize();
  mainWindow.show();

  if (!launchTarget.alreadyUp) {
    startLocalStudioServerIfAvailable();
  }

  const ready = await waitForServer(activeTargetUrl, 25000);
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (ready) {
      // Keep the warm HTTP/code cache between launches instead of forcing a full
      // asset re-download and recompilation on every desktop startup.
      await mainWindow.loadURL(activeTargetUrl);
    } else {
      await mainWindow.loadFile(path.join(__dirname, "splash.html"), {
        query: {
          offline: "1",
          target: activeTargetUrl,
          detail: lastServerError || "Timed out waiting for workspace server."
        }
      });
    }
    configureAutoUpdates();
  }
}

// Native NDI sender process. The SDK helper is built separately against the official NDI SDK.
handleTrustedIpc("drix:start-ndi-output", async (_evt, sourceName) => {
  if (typeof sourceName !== "string" || !sourceName.trim() || sourceName.trim().length > 253) {
    return { ok: false, error: "Enter an NDI source name up to 253 characters." };
  }
  if (ndiProcess) return { ok: false, error: "An NDI sender is already running." };

  const supportedPlatform = process.platform === "win32" || process.platform === "darwin" || process.platform === "linux";
  if (!supportedPlatform || process.arch !== "x64" && !(process.platform === "darwin" && process.arch === "arm64")) {
    return { ok: false, error: `NDI output is not packaged for ${process.platform}/${process.arch}. Supported targets: Windows x64, macOS x64/arm64 and Linux x64.` };
  }
  const helperName = process.platform === "win32" ? "DRIX-NDI-Sender.exe" : "DRIX-NDI-Sender";
  const helperPath = app.isPackaged
    ? path.join(process.resourcesPath, "ndi", helperName)
    : path.join(__dirname, "native", "bin", helperName);
  if (!fs.existsSync(helperPath)) {
    return { ok: false, error: "The native NDI sender is not installed. Build desktop/native/ndi with the official NDI SDK; see its README." };
  }

  return await new Promise(resolve => {
    const child = spawn(helperPath, [sourceName.trim()], {
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"]
    });
    ndiProcess = child;
    let stdoutBuffer = "";
    let settled = false;
    const startupTimeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { child.kill("SIGTERM"); } catch {}
        if (ndiProcess === child) ndiProcess = null;
        resolve({ ok: false, error: "NDI sender startup timed out. Check the NDI runtime DLLs beside the helper." });
      }
    }, 10000);

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", data => {
      stdoutBuffer += data;
      if (stdoutBuffer.includes("READY") && !settled) {
        settled = true;
        clearTimeout(startupTimeout);
        resolve({ ok: true });
      }
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", data => {
      const message = String(data).trim();
      if (message && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("drix:ndi-status", message.slice(-400));
      }
    });
    child.once("error", error => {
      clearTimeout(startupTimeout);
      if (ndiProcess === child) ndiProcess = null;
      if (!settled) {
        settled = true;
        resolve({ ok: false, error: error.message });
      }
    });
    child.on("close", code => {
      clearTimeout(startupTimeout);
      if (ndiProcess === child) ndiProcess = null;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("drix:ndi-status", code === 0 ? "NDI sender stopped." : `NDI sender exited with code ${code}.`);
      }
      if (!settled) {
        settled = true;
        resolve({ ok: false, error: "NDI sender exited before becoming ready. Check the SDK runtime." });
      }
    });
  });
});

onTrustedIpc("drix:ndi-frame", (_evt, frameData, width, height) => {
  if (!ndiProcess?.stdin?.writable || !(frameData instanceof ArrayBuffer)) return;
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width < 1 || height < 1 || width > 3840 || height > 2160) return;
  const pixels = Buffer.from(frameData);
  if (pixels.length !== width * height * 4 || ndiProcess.stdin.writableLength > 16 * 1024 * 1024) return;

  const header = Buffer.allocUnsafe(24);
  header.writeUInt32LE(0x44524958, 0);
  header.writeUInt32LE(1, 4);
  header.writeUInt32LE(width, 8);
  header.writeUInt32LE(height, 12);
  header.writeUInt32LE(width * 4, 16);
  header.writeUInt32LE(pixels.length, 20);
  try {
    ndiProcess.stdin.write(header);
    ndiProcess.stdin.write(pixels);
  } catch {}
});

onTrustedIpc("drix:ndi-audio", (_evt, frameData, sampleRate, channels, samples) => {
  if (!ndiProcess?.stdin?.writable || !(frameData instanceof ArrayBuffer)) return;
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000 ||
      !Number.isInteger(channels) || channels < 1 || channels > 2 ||
      !Number.isInteger(samples) || samples < 1 || samples > 8192) return;
  const pcm = Buffer.from(frameData);
  if (pcm.length !== samples * channels * 4 ||
      ndiProcess.stdin.writableLength > 16 * 1024 * 1024) return;

  const header = Buffer.allocUnsafe(24);
  header.writeUInt32LE(0x44524958, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(sampleRate, 8);
  header.writeUInt32LE(channels, 12);
  header.writeUInt32LE(samples, 16);
  header.writeUInt32LE(pcm.length, 20);
  try {
    ndiProcess.stdin.write(header);
    ndiProcess.stdin.write(pcm);
  } catch {}
});

handleTrustedIpc("drix:stop-ndi-output", async () => {
  const child = ndiProcess;
  if (!child) return { ok: true };
  try {
    child.stdin?.end();
    setTimeout(() => {
      if (ndiProcess === child) {
        try { child.kill("SIGTERM"); } catch {}
        ndiProcess = null;
      }
    }, 5000);
  } catch {
    try { child.kill("SIGTERM"); } catch {}
    ndiProcess = null;
  }
  return { ok: true };
});

// Native FFmpeg RTMP publisher with process and transport health reporting.
let rtmpStopping = false;
let rtmpWriteBlocked = false;
let rtmpLastError = "";
let rtmpStatsTimer = null;
let rtmpStats = { bytesSent: 0, outputBytes: 0, outputFrames: 0, droppedChunks: 0, lastOutputBytes: 0, startedAt: 0, lastAt: 0, targetFps: 30 };

function sendRtmpStatus(state, detail = "") {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send("drix:rtmp-status", { state, detail, at: Date.now() });
}

function resolveDesktopFfmpegPath() {
  const envBin = (process.env.FFMPEG_PATH || "").trim();
  if (envBin && fs.existsSync(envBin)) return envBin;
  const exe = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  const candidates = [
    path.join(__dirname, "..", "node_modules", "ffmpeg-static", exe),
    path.join(process.resourcesPath || "", "app-server", "node_modules", "ffmpeg-static", exe),
    path.join(__dirname, "node_modules", "ffmpeg-static", exe)
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return "ffmpeg";
}

const RTMP_ENCODER_PROFILES = {
  "low-240p24": { width: 426, height: 240, fps: 24, bitrate: "320k", maxrate: "380k", bufsize: "640k", audio: "64k" },
  "low-360p24": { width: 640, height: 360, fps: 24, bitrate: "600k", maxrate: "720k", bufsize: "1200k", audio: "96k" },
  "sd-480p30": { width: 854, height: 480, fps: 30, bitrate: "1100k", maxrate: "1350k", bufsize: "2200k", audio: "128k" },
  "hd-720p30-eco": { width: 1280, height: 720, fps: 30, bitrate: "2200k", maxrate: "2600k", bufsize: "4400k", audio: "128k" },
  "hd-720p30": { width: 1280, height: 720, fps: 30, bitrate: "4500k", maxrate: "5000k", bufsize: "9000k", audio: "160k" },
  "fullhd-1080p30": { width: 1920, height: 1080, fps: 30, bitrate: "6000k", maxrate: "6500k", bufsize: "12000k", audio: "192k" },
  "fullhd-1080p60": { width: 1920, height: 1080, fps: 60, bitrate: "9000k", maxrate: "10000k", bufsize: "18000k", audio: "192k" },
  "qhd-1440p30": { width: 2560, height: 1440, fps: 30, bitrate: "12000k", maxrate: "13500k", bufsize: "24000k", audio: "256k" },
  "uhd-2160p30": {width:3840,height:2160,fps:30,bitrate:"24000k",maxrate:"27000k",bufsize:"48000k",audio:"256k"}
};

// Multi-destination RTMP fan-out with bounded retry and a small WebM replay window.
function sendRtmpDestinationStatus(id, state, detail) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("drix:rtmp-destination-status", { id, state, detail, at: Date.now() });
  }
}

function cacheRtmpDestinationChunk(chunk) {
  const media = Buffer.from(chunk);
  const now = Date.now();
  if (!rtmpDestinationFirstChunk && media.length <= 2 * 1024 * 1024) {
    rtmpDestinationFirstChunk = media;
    return media;
  }
  rtmpDestinationRecentChunks.push({ at: now, chunk: media });
  while (rtmpDestinationRecentChunks.length > 0 &&
    (now - rtmpDestinationRecentChunks[0].at > 2500 ||
      rtmpDestinationRecentChunks.reduce((total, item) => total + item.chunk.length, 0) > 8 * 1024 * 1024)) {
    rtmpDestinationRecentChunks.shift();
  }
  return media;
}

function openDesktopRtmpsTlsTunnel(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!/^rtmps:\/\//i.test(trimmed)) return Promise.resolve(null);
  let parsed;
  try {
    parsed = new URL(trimmed.replace(/^rtmps:\/\//i, "https://"));
  } catch {
    return Promise.resolve(null);
  }
  const host = parsed.hostname;
  const explicitPortMatch = trimmed.match(/^rtmps:\/\/[^/?#]+:(\d+)(?=[/?#]|$)/i);
  const explicitPort = explicitPortMatch ? explicitPortMatch[1] : parsed.port;
  const port = explicitPort ? Number(explicitPort) : 443;
  const pathname = parsed.pathname || "/";
  const segments = pathname.split("/").filter(Boolean);
  const app = segments.length >= 2 ? segments.slice(0, -1).join("/") : segments[0] || "";
  const hostPort = explicitPort ? `${host}:${explicitPort}` : host;
  const tcUrl = app ? `rtmps://${hostPort}/${app}` : `rtmps://${hostPort}`;
  return new Promise((resolve, reject) => {
    const sockets = new Set();
    let lastError = "";
    let connected = false;
    const server = net.createServer(clientSock => {
      sockets.add(clientSock);
      clientSock.setNoDelay(true);
      // Hold plaintext RTMP until the upstream TLS handshake succeeds.
      clientSock.pause();
      const upstream = tls.connect({
        host,
        port,
        ...(net.isIP(host) ? {} : { servername: host }),
        rejectUnauthorized: true
      });
      sockets.add(upstream);
      upstream.setNoDelay(true);
      upstream.setKeepAlive(true, 10000);
      const connectTimer = setTimeout(() => {
        if (!upstream.destroyed) {
          lastError = `Timed out connecting to ${host}:${port} over TLS.`;
          upstream.destroy();
          clientSock.destroy();
        }
      }, 15000);
      upstream.once("secureConnect", () => {
        clearTimeout(connectTimer);
        connected = true;
        if (!clientSock.destroyed && !upstream.destroyed) {
          clientSock.pipe(upstream);
          upstream.pipe(clientSock);
          clientSock.resume();
        }
      });
      upstream.on("error", err => {
        clearTimeout(connectTimer);
        lastError = (err && err.message) || `TLS connection to ${host}:${port} failed.`;
        clientSock.destroy();
      });
      clientSock.on("error", () => { clearTimeout(connectTimer); upstream.destroy(); });
      const clean = () => {
        clearTimeout(connectTimer);
        sockets.delete(clientSock);
        sockets.delete(upstream);
        if (!clientSock.destroyed) clientSock.destroy();
        if (!upstream.destroyed) upstream.destroy();
      };
      clientSock.once("close", clean);
      upstream.once("close", clean);
    });
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        server.close();
        reject(new Error("Could not bind desktop RTMPS TLS tunnel."));
        return;
      }
      let closed = false;
      resolve({
        localRtmpUrl: `rtmp://127.0.0.1:${addr.port}${pathname}${parsed.search}`,
        app,
        tcUrl,
        getError: () => lastError,
        isConnected: () => connected,
        close: () => {
          if (closed) return;
          closed = true;
          for (const s of sockets) {
            try { s.destroy(); } catch {}
          }
          sockets.clear();
          try { server.close(); } catch {}
        }
      });
    });
  });
}

function isBareDesktopRtmpServerUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!/^rtmps?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed.replace(/^rtmps?:\/\//i, "https://"));
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (segments.length === 0) return true;
    return segments.length === 1 && /^(live|live2|rtmp|app|stream|ingest|publish)$/i.test(segments[0]);
  } catch {
    return false;
  }
}

function diagnoseDesktopRtmpFailure({ errTail = "", tunnelError = "", tunnelConnected = false, exitCode = null }) {
  const lines = String(errTail).split(/\r?\n/).map(l => l.trim())
    .filter(l => l && !/^(frame|fps|stream_|bitrate|total_size|out_time|dup_frames|drop_frames|speed|progress)=/.test(l));
  const joined = lines.join(" | ");
  if (tunnelError) return { message: `Could not reach streaming server: ${tunnelError}`, fatal: true };
  const serverLine = lines.find(l => /server error:|netstream\.|publish\.badname|unauthorized|forbidden|403|401/i.test(l));
  if (serverLine) return { message: `Streaming server rejected the broadcast: ${serverLine.slice(0, 160)}`, fatal: true };
  if (tunnelConnected && /error opening output|i\/o error|end of file|connection reset|broken pipe/i.test(joined)) {
    return { message: "Streaming server rejected the stream key or closed the channel. Double-check your Stream Key (or reconnect your account) and make sure Live is enabled on your channel.", fatal: true };
  }
  const openingFileLine = lines.find(l => /error opening output file\s+rtmps?:\/\//i.test(l));
  const missingKeyMatch = openingFileLine && openingFileLine.match(/(rtmps?:\/\/\S+?)\.?$/i);
  if (missingKeyMatch && isBareDesktopRtmpServerUrl(missingKeyMatch[1])) {
    return { message: `Missing Stream Key: "${missingKeyMatch[1]}" is only the Server URL. Reconnect with your Stream Key.`, fatal: true };
  }
  const informative = lines.filter(l => !/^conversion failed!?$/i.test(l) && !/^error opening output files?:/i.test(l));
  const last = informative[informative.length - 1] || lines[lines.length - 1];
  return { message: last ? `Stream disconnected: ${last.slice(0, 160)}` : `Stream disconnected (code ${exitCode ?? "unknown"}). Check your stream key or internet connection.`, fatal: false };
}

async function spawnRtmpDestination(id, record, replayInput = false) {
  let targetUrl = record.url;
  let rtmpApp = "";
  let rtmpTcUrl = "";
  if (record.closeTunnel) {
    record.closeTunnel();
    record.closeTunnel = null;
  }
  try {
    const tunnel = outputProtocol(record.url)==="rtmps" ? await openDesktopRtmpsTlsTunnel(record.url) : null;
    if (tunnel) {
      record.closeTunnel = tunnel.close;
      record.tunnelGetError = tunnel.getError;
      record.tunnelIsConnected = tunnel.isConnected;
      targetUrl = tunnel.localRtmpUrl;
      rtmpApp = tunnel.app;
      rtmpTcUrl = tunnel.tcUrl;
    }
  } catch (err) {
    sendRtmpDestinationStatus(id, "error", err.message || "Could not open RTMPS TLS tunnel.");
    return { ok: false, error: err.message || "Could not open RTMPS TLS tunnel." };
  }
  return new Promise(resolve => {
    const { profile } = record;
    const hasAudio = record.hasAudioTrack !== false;
    const args = [
      "-hide_banner", "-loglevel", "warning", "-progress", "pipe:2", "-stats_period", "1",
      "-fflags", "+nobuffer+genpts+discardcorrupt", "-flags", "low_delay",
      "-analyzeduration", "2000000", "-probesize", "2097152",
      "-thread_queue_size", "1024",
      "-f", "matroska", "-i", "pipe:0"
    ];
    if (!hasAudio) {
      args.push("-re", "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
      args.push("-map", "0:v:0", "-map", "1:a:0", "-shortest");
    } else {
      args.push("-map", "0:v:0", "-map", "0:a:0?");
    }
    args.push(
      ...desktopVideoArgs(record.encoder||"libx264",profile),
      "-c:a", "aac", "-b:a", profile.audio, "-ar", "48000", "-ac", "2",
      "-max_muxing_queue_size", "1024", "-flush_packets", "1"
    );
    if (rtmpApp) args.push("-rtmp_app", rtmpApp);
    if (rtmpTcUrl) args.push("-rtmp_tcurl", rtmpTcUrl);
    args.push(...outputMuxArgs(outputProtocol(record.url)), targetUrl);
    let child;
    let settled = false;
    const startupTimeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      sendRtmpDestinationStatus(id, "error", "FFmpeg startup timed out.");
      resolve({ ok: false, error: "FFmpeg startup timed out." });
      try { child?.kill("SIGTERM"); } catch {}
    }, 10000);

    try {
      child = spawn(resolveDesktopFfmpegPath(), args, { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] });
      record.child = child;
      record.encodedFrames=false;
      record.writeBlocked = false;
      child.once("spawn", () => {
        clearTimeout(startupTimeout);
        if (replayInput && child.stdin?.writable) {
          const replay = selectRtmpReplayChunks(
            rtmpDestinationFirstChunk,
            rtmpDestinationRecentChunks,
            Date.now(),
            2500,
            8 * 1024 * 1024
          );
          for (const chunk of replay) {
            try { child.stdin.write(chunk); } catch { break; }
          }
        }
        sendRtmpDestinationStatus(id, "connecting", replayInput
          ? "Publisher restarted; replaying the recent media window before resuming live input."
          : "FFmpeg started; waiting for provider ingest.");
        if (!settled) {
          settled = true;
          resolve({ ok: true });
        }
      });
      child.stdin.on("error", error => {
        sendRtmpDestinationStatus(id, "transport-error", error.message || "Destination input pipe failed.");
      });
      child.stderr.setEncoding("utf8");
      let stderrBuffer = "";
      record.errTail = "";
      child.stderr.on("data", data => {
        stderrBuffer += data;
        record.errTail = ((record.errTail || "") + data).slice(-3000);
        if (stderrBuffer.length > 8000) stderrBuffer = stderrBuffer.slice(-4000);
        if (/frame=[ ]*[1-9][0-9]*/.test(stderrBuffer)) {
          record.retryCount = 0;
          record.encodedFrames=true;
          sendRtmpDestinationStatus(id, "publishing", "Encoding with "+(record.encoder||"libx264")+" and sending this destination.");
          stderrBuffer = "";
        }
      });
      child.once("error", error => {
        clearTimeout(startupTimeout);
        sendRtmpDestinationStatus(id, "error", error.message || "Could not start FFmpeg.");
        if (!settled) {
          settled = true;
          resolve({ ok: false, error: error.message || "Could not start FFmpeg." });
        }
      });
      child.once("close", (code, signal) => {
        clearTimeout(startupTimeout);
        if (record.child === child) record.child = null;
        record.tunnelError = record.tunnelGetError ? record.tunnelGetError() : "";
        record.tunnelConnected = record.tunnelIsConnected ? record.tunnelIsConnected() : false;
        if (record.closeTunnel) {
          record.closeTunnel();
          record.closeTunnel = null;
        }
        const exitCode = code === null ? 1 : code;
        if(exitCode!==0&&!record.intentionalStop&&record.encoder!=="libx264"&&!record.encodedFrames){
          if(!settled){settled=true;resolve({ok:true});}record.encoder="libx264";sendRtmpDestinationStatus(id,"reconnecting","Hardware encoder did not start; switching to CPU encoder.");
          record.retryTimer=setTimeout(()=>{if(rtmpDestinationProcesses.get(id)===record&&!record.intentionalStop)void spawnRtmpDestination(id,record,true);},1000);return;
        }
        const diag = exitCode !== 0 && !record.intentionalStop
          ? diagnoseDesktopRtmpFailure({
              errTail: ["srt","rist"].includes(outputProtocol(record.url)) ? "" : record.errTail,
              tunnelError: record.tunnelError || "",
              tunnelConnected: Boolean(record.tunnelConnected),
              exitCode
            })
          : null;
        if (!(diag && diag.fatal) && shouldRetryRtmpDestination({
          intentionalStop: record.intentionalStop,
          exitCode,
          attempt: record.retryCount,
          maxRetries: 4
        })) {
          record.retryCount += 1;
          const delay = nextRtmpRetryDelay(record.retryCount);
          sendRtmpDestinationStatus(id, "reconnecting", "Destination disconnected. Retrying in " + Math.ceil(delay / 1000) + " seconds (attempt " + record.retryCount + "/4).");
          record.retryTimer = setTimeout(() => {
            if (rtmpDestinationProcesses.get(id) === record && !record.intentionalStop) {
              void spawnRtmpDestination(id, record, true);
            }
          }, delay);
        } else {
          rtmpDestinationProcesses.delete(id);
          const detail = record.intentionalStop || code === 0
            ? "Destination stopped."
            : (diag ? diag.message : "Publisher stopped. Exit code " + code) + (signal ? " (signal " + signal + ")" : "");
          sendRtmpDestinationStatus(id, record.intentionalStop || code === 0 ? "stopped" : "error", detail);
        }
        if (!settled) {
          settled = true;
          resolve({ ok: false, error: "Publisher exited before startup completed." });
        }
      });
    } catch (error) {
      clearTimeout(startupTimeout);
      const message = error instanceof Error ? error.message : "Could not spawn FFmpeg.";
      sendRtmpDestinationStatus(id, "error", message);
      if (!settled) {
        settled = true;
        resolve({ ok: false, error: message });
      }
    }
  });
}

handleTrustedIpc("drix:start-rtmp-destinations", async (_evt, destinations, options = {}) => {
  if (!Array.isArray(destinations) || destinations.length < 1 || destinations.length > 3) {
    return { ok: false, error: "Choose between one and three RTMP destinations." };
  }
  if (rtmpDestinationProcesses.size > 0 || rtmpProcess) {
    return { ok: false, error: "Stop the current RTMP output before starting a new destination group." };
  }
  const seen = new Set();
  for (const item of destinations) {
    if (!item || typeof item.id !== "string" || !/^[a-z0-9_-]{1,32}$/i.test(item.id) || seen.has(item.id)) {
      return { ok: false, error: "Destination identifiers must be unique and valid." };
    }
    seen.add(item.id);
    if (!outputProtocol(item.url)) {
      return { ok: false, error: "Enter a valid RTMP, RTMPS, SRT caller or RIST destination URL." };
    }
    if (["rtmp","rtmps"].includes(outputProtocol(item.url)) && isBareDesktopRtmpServerUrl(item.url)) {
      return { ok: false, error: `Missing Stream Key: "${item.url.trim()}" is only the Server URL. Reconnect with your Stream Key.` };
    }
  }

  const requestedPreset = options?.preset;
  const profile = Object.prototype.hasOwnProperty.call(RTMP_ENCODER_PROFILES, requestedPreset)
    ? RTMP_ENCODER_PROFILES[requestedPreset]
    : RTMP_ENCODER_PROFILES["hd-720p30"];
  rtmpDestinationFirstChunk = null;
  rtmpDestinationRecentChunks.length = 0;
  const hasAudioTrack = options?.hasAudioTrack !== false;
  const encoder=await probeDesktopEncoder(resolveDesktopFfmpegPath(),profile);
  const results = await Promise.all(destinations.map(async item => {
    const record = { encoder,encodedFrames:false, child: null, writeBlocked: false, url: item.url, profile, hasAudioTrack, retryCount: 0, retryTimer: null, intentionalStop: false };
    rtmpDestinationProcesses.set(item.id, record);
    const result = await spawnRtmpDestination(item.id, record, false);
    return { id: item.id, ...result };
  }));
  const started = results.filter(result => result.ok).map(result => result.id);
  const failed = results.filter(result => !result.ok).map(({ id, error }) => ({ id, error }));
  return { ok: started.length > 0, started, failed };
});

onTrustedIpc("drix:rtmp-destination-chunk", (_evt, chunk) => {
  if (!(chunk instanceof ArrayBuffer)) return;
  const media = cacheRtmpDestinationChunk(Buffer.from(chunk));
  for (const [id, record] of rtmpDestinationProcesses) {
    const child = record.child;
    if (!child?.stdin?.writable) continue;
    if (child.stdin.writableLength > 8 * 1024 * 1024) {
      sendRtmpDestinationStatus(id, "backpressure", "Destination input queue exceeded 8 MB; media chunk skipped for this output.");
      continue;
    }
    try {
      const accepted = child.stdin.write(media);
      if (!accepted && !record.writeBlocked) {
        record.writeBlocked = true;
        sendRtmpDestinationStatus(id, "backpressure", "Destination input is congested.");
        child.stdin.once("drain", () => {
          record.writeBlocked = false;
          sendRtmpDestinationStatus(id, "publishing", "Destination input recovered.");
        });
      }
    } catch (error) {
      sendRtmpDestinationStatus(id, "transport-error", error instanceof Error ? error.message : "Unable to forward media chunk.");
    }
  }
});

handleTrustedIpc("drix:stop-rtmp-destinations", async () => {
  for (const [id, record] of rtmpDestinationProcesses) {
    record.intentionalStop = true;
    if (record.retryTimer) clearTimeout(record.retryTimer);
    const child = record.child;
    if (!child) {
      rtmpDestinationProcesses.delete(id);
      sendRtmpDestinationStatus(id, "stopped", "Destination stopped.");
      continue;
    }
    sendRtmpDestinationStatus(id, "stopping", "Stopping destination.");
    try {
      child.stdin?.end();
      setTimeout(() => {
        if (record.child === child) {
          try { child.kill("SIGTERM"); } catch {}
        }
      }, 1500);
    } catch {
      try { child.kill("SIGTERM"); } catch {}
    }
  }
  return { ok: true };
});

handleTrustedIpc("drix:start-rtmp-output", async (_evt, ingestUrl, options = {}) => {
  if (typeof ingestUrl !== "string" || !/^rtmps?:\/\//i.test(ingestUrl)) {
    return { ok: false, error: "A valid rtmp:// or rtmps:// ingest URL is required." };
  }
  if (isBareDesktopRtmpServerUrl(ingestUrl)) {
    return { ok: false, error: `Missing Stream Key: "${ingestUrl.trim()}" is only the Server URL. Reconnect with your Stream Key.` };
  }
  if (rtmpProcess) {
    return { ok: false, error: "An RTMP publisher is already running. Stop it before starting another." };
  }

  rtmpStopping = false;
  rtmpWriteBlocked = false;
  rtmpLastError = "";
  rtmpStats = { bytesSent: 0, outputBytes: 0, outputFrames: 0, droppedChunks: 0, lastOutputBytes: 0, startedAt: Date.now(), lastAt: Date.now(), targetFps: 30 };
  const requestedPreset = options?.preset;
  const profile = Object.prototype.hasOwnProperty.call(RTMP_ENCODER_PROFILES, requestedPreset)
    ? RTMP_ENCODER_PROFILES[requestedPreset]
    : RTMP_ENCODER_PROFILES["hd-720p30"];
  rtmpStats.targetFps = profile.fps;
  const hasAudio = options?.hasAudioTrack !== false;
  const singleArgs = [
    "-hide_banner", "-loglevel", "warning",
    "-progress", "pipe:2", "-stats_period", "1",
    "-fflags", "+nobuffer+genpts+discardcorrupt", "-flags", "low_delay",
    "-analyzeduration", "2000000", "-probesize", "2097152",
    "-thread_queue_size", "1024",
    "-f", "matroska", "-i", "pipe:0"
  ];
  if (!hasAudio) {
    singleArgs.push("-re", "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
    singleArgs.push("-map", "0:v:0", "-map", "1:a:0", "-shortest");
  } else {
    singleArgs.push("-map", "0:v:0", "-map", "0:a:0?");
  }
  singleArgs.push(
    "-vf", "scale=" + profile.width + ":" + profile.height + ":flags=lanczos",
    "-c:v", "libx264", "-preset", "superfast", "-tune", "zerolatency",
    "-x264-params", "repeat-headers=1:scenecut=0:rc-lookahead=0:sync-lookahead=0:bframes=0",
    "-pix_fmt", "yuv420p", "-r", String(profile.fps), "-g", String(profile.fps), "-keyint_min", String(profile.fps), "-sc_threshold", "0",
    "-b:v", profile.bitrate, "-maxrate", profile.maxrate, "-bufsize", profile.bufsize,
    "-c:a", "aac", "-b:a", profile.audio, "-ar", "48000", "-ac", "2",
    "-max_muxing_queue_size", "1024", "-flush_packets", "1", "-rtmp_buffer", "0",
    "-flvflags", "no_duration_filesize",
    "-f", "flv", ingestUrl
  );
  return await new Promise(resolve => {
    const child = spawn(resolveDesktopFfmpegPath(), singleArgs, { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] });

    rtmpProcess = child;
    let startupSettled = false;
    const startupTimeout = setTimeout(() => {
      if (startupSettled) return;
      startupSettled = true;
      sendRtmpStatus("error", "FFmpeg did not start in time.");
      resolve({ ok: false, error: "FFmpeg startup timed out." });
      try { child.kill("SIGTERM"); } catch {}
    }, 10000);

    child.stdin.on("error", error => {
      rtmpLastError = error.message || "RTMP input pipe failed.";
      sendRtmpStatus("transport-error", rtmpLastError);
    });

    child.stderr.setEncoding("utf8");
    let stderrBuffer = "";
    child.stderr.on("data", data => {
      stderrBuffer += String(data);
      const chunks = stderrBuffer.split(/\r?\n/);
      stderrBuffer = chunks.pop() || "";
      for (const raw of chunks) {
        const message = raw.trim();
        if (!message) continue;
        if (message.startsWith("total_size=")) {
          const size = Number(message.slice("total_size=".length));
          if (Number.isFinite(size) && size >= 0) rtmpStats.outputBytes = size;
          continue;
        }
        if (message.startsWith("frame=")) {
          const frames = Number(message.slice("frame=".length));
          if (Number.isFinite(frames) && frames >= 0) {
            rtmpStats.outputFrames = frames;
            sendRtmpStatus("publishing", `FFmpeg is encoding Program output · ${frames} frames.`);
          }
          continue;
        }
        const lower = message.toLowerCase();
        if (/connection refused|connection reset|broken pipe|timed out|failed to|error opening|server error|403 forbidden|401 unauthorized/.test(lower)) {
          rtmpLastError = message.slice(-500);
          sendRtmpStatus("connection-error", rtmpLastError);
        } else if (/output #0|frame=\s*\d+/.test(lower)) {
          sendRtmpStatus("publishing", message.slice(-300));
        } else if (/opening .* for writing|tcp:.*connected/.test(lower)) {
          sendRtmpStatus("connecting", message.slice(-300));
        } else {
          sendRtmpStatus("diagnostic", message.slice(-300));
        }
      }
    });

    child.once("spawn", () => {
      clearTimeout(startupTimeout);
      rtmpStats.lastAt = Date.now();
      rtmpStatsTimer = setInterval(() => {
        if (rtmpProcess !== child) return;
        const now = Date.now();
        const elapsed = Math.max(1, now - rtmpStats.lastAt);
        const delta = Math.max(0, rtmpStats.outputBytes - rtmpStats.lastOutputBytes);
        const egressKbps = Math.round((delta * 8) / elapsed);
        const expectedFrames = Math.floor(((now - rtmpStats.startedAt) / 1000) * rtmpStats.targetFps);
        const estimatedFrameShortfall = Math.max(0, expectedFrames - rtmpStats.outputFrames);
        sendRtmpStatus("stats", `FFmpeg egress ~${egressKbps} kbps · encoded ${rtmpStats.outputFrames} frames · estimated frame shortfall ${estimatedFrameShortfall} · dropped input chunks ${rtmpStats.droppedChunks}`);
        rtmpStats.lastOutputBytes = rtmpStats.outputBytes;
        rtmpStats.lastAt = now;
      }, 2000);
      if (!startupSettled) {
        startupSettled = true;
        sendRtmpStatus("connecting", "FFmpeg started; waiting for ingest connection.");
        resolve({ ok: true });
      }
    });

    child.once("error", error => {
      clearTimeout(startupTimeout);
      if (rtmpProcess === child) rtmpProcess = null;
      const message = error.message || "FFmpeg could not be started. Install FFmpeg and add it to PATH.";
      sendRtmpStatus("error", message);
      if (!startupSettled) {
        startupSettled = true;
        resolve({ ok: false, error: message });
      }
    });

    child.once("close", (code, signal) => {
      clearTimeout(startupTimeout);
      if (rtmpStatsTimer) { clearInterval(rtmpStatsTimer); rtmpStatsTimer = null; }
      if (rtmpProcess === child) rtmpProcess = null;
      if (rtmpStopping) {
        sendRtmpStatus("stopped", "RTMP publisher stopped.");
      } else {
        const detail = rtmpLastError || `FFmpeg exited with code ${code ?? "unknown"}${signal ? ` (signal ${signal})` : ""}.`;
        sendRtmpStatus("disconnected", detail);
      }
      if (!startupSettled) {
        startupSettled = true;
        resolve({ ok: false, error: rtmpLastError || "FFmpeg exited before publishing could start." });
      }
    });
  });
});

onTrustedIpc("drix:rtmp-chunk", (_evt, chunk) => {
  const child = rtmpProcess;
  if (!child?.stdin?.writable || !(chunk instanceof ArrayBuffer)) {
    if (rtmpProcess) rtmpStats.droppedChunks++;
    return;
  }
  const media = Buffer.from(chunk);
  if (child.stdin.writableLength > 8 * 1024 * 1024) {
    rtmpStats.droppedChunks++;
    sendRtmpStatus("backpressure", "Input queue exceeded 8 MB; dropping a media chunk to protect latency.");
    return;
  }
  try {
    const accepted = child.stdin.write(media);
    rtmpStats.bytesSent += media.length;
    if (!accepted && !rtmpWriteBlocked) {
      rtmpWriteBlocked = true;
      sendRtmpStatus("backpressure", "Publisher input is congested; media chunks may be delayed.");
      child.stdin.once("drain", () => {
        rtmpWriteBlocked = false;
        sendRtmpStatus("publishing", "Publisher input recovered.");
      });
    }
  } catch (error) {
    sendRtmpStatus("transport-error", error instanceof Error ? error.message : "Unable to write RTMP media data.");
  }
});

handleTrustedIpc("drix:stop-rtmp-output", async () => {
  const child = rtmpProcess;
  if (!child) {
    rtmpStopping = true;
    return { ok: true };
  }
  rtmpStopping = true;
  try {
    child.stdin?.end();
    setTimeout(() => {
      if (rtmpProcess === child) {
        try { child.kill("SIGTERM"); } catch {}
      }
    }, 5000);
  } catch {
    try { child.kill("SIGTERM"); } catch {}
  }
  return { ok: true };
});

// Native FFmpeg RTSP -> MJPEG Bridge IPC for Desktop Live Studio
handleTrustedIpc("drix:start-rtsp-bridge", async (_evt, rtspUrl) => {
  if (!rtspUrl || typeof rtspUrl !== "string" || !rtspUrl.toLowerCase().startsWith("rtsp://")) {
    return { ok: false, error: "Valid rtsp:// URL required." };
  }
  if (rtspProcess) {
    try {
      rtspProcess.kill("SIGTERM");
    } catch {
      // ignore
    }
    rtspProcess = null;
  }

  try {
    rtspProcess = spawn(
      "ffmpeg",
      [
        "-rtsp_transport",
        "tcp",
        "-i",
        rtspUrl,
        "-f",
        "mjpeg",
        "-q:v",
        "5",
        "-r",
        "30",
        "-listen",
        "1",
        "http://127.0.0.1:8090/stream.mjpg"
      ],
      { windowsHide: true, stdio: "ignore" }
    );
    return { ok: true, localUrl: "http://127.0.0.1:8090/stream.mjpg" };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "FFmpeg not found in PATH."
    };
  }
});

handleTrustedIpc("drix:stop-rtsp-bridge", async () => {
  if (rtspProcess) {
    try {
      rtspProcess.kill("SIGTERM");
    } catch {
      // ignore
    }
    rtspProcess = null;
  }
  return { ok: true };
});

// Secure OBS-style External Browser Launcher (for Google/YouTube/Meta/Twitch/TikTok sign-in)
handleTrustedIpc("drix:open-external-url", async (_evt, targetUrl) => {
  if (typeof targetUrl !== "string" || !isSafeExternalUrl(targetUrl)) {
    return { ok: false, error: "Invalid external URL." };
  }
  await shell.openExternal(targetUrl);
  return { ok: true };
});

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    app.setAppUserModelId("com.drixstudio.desktop");
    await runFirstLaunchSetup();
    void createMainWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) void createMainWindow();
    });
  });
}

app.on("before-quit", () => {
  networkMixer.disconnect();
  void audioEngine.stop();
  if (ndiProcess) {
    try { ndiProcess.kill("SIGTERM"); } catch {}
    ndiProcess = null;
  }
  if (rtmpProcess) {
    try { rtmpProcess.kill("SIGTERM"); } catch {}
    rtmpProcess = null;
  }
  for (const record of rtmpDestinationProcesses.values()) {
    if (record.retryTimer) clearTimeout(record.retryTimer);
    try { record.child?.kill("SIGTERM"); } catch {}
  }
  rtmpDestinationProcesses.clear();
  if (rtspProcess) {
    try {
      rtspProcess.kill("SIGTERM");
    } catch {
      // ignore
    }
  }
  if (serverProcess) {
    const pid = serverProcess.pid;
    try {
      serverProcess.kill("SIGTERM");
    } catch {
      // ignore
    }
    if (process.platform === "win32" && pid) {
      try {
        execFile("taskkill", ["/pid", String(pid), "/t", "/f"], { windowsHide: true });
      } catch {
        // ignore
      }
    }
    serverProcess = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
