const {
  app,
  BrowserWindow,
  Menu,
  desktopCapturer,
  ipcMain,
  session,
  shell
} = require("electron");
const http = require("node:http");
const path = require("node:path");
const fs = require("node:fs");
const { spawn } = require("node:child_process");

const DEFAULT_PORT = Number(process.env.DRIX_PORT || 4000);
const TARGET_URL = process.env.DRIX_STUDIO_URL || `http://localhost:${DEFAULT_PORT}`;

let mainWindow = null;
let serverProcess = null;
let rtspProcess = null;
let rtmpProcess = null;

function pingUrl(urlStr) {
  return new Promise(resolve => {
    try {
      const req = http.get(urlStr, res => {
        res.resume();
        resolve(res.statusCode >= 200 && res.statusCode < 500);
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

async function waitForServer(urlStr, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await pingUrl(urlStr)) return true;
    await new Promise(r => setTimeout(r, 400));
  }
  return false;
}

function startLocalStudioServerIfAvailable() {
  if (process.env.DRIX_STUDIO_URL) return;
  const repoRoot = path.resolve(__dirname, "..");
  const nextBin = path.join(repoRoot, "node_modules", "next", "dist", "bin", "next");
  const nextBuildDir = path.join(repoRoot, ".next");
  if (!fs.existsSync(nextBin) || !fs.existsSync(nextBuildDir)) {
    return;
  }

  serverProcess = spawn(process.execPath, [nextBin, "start", "-p", String(DEFAULT_PORT)], {
    cwd: repoRoot,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
    stdio: "ignore",
    windowsHide: true
  });
}

function buildStudioMenu(win) {
  const go = route => {
    if (!win || win.isDestroyed()) return;
    const base = TARGET_URL.replace(/\/+$/, "");
    void win.loadURL(`${base}${route}`);
  };

  const template = [
    {
      label: "File",
      submenu: [
        { label: "Dashboard", accelerator: "CmdOrCtrl+1", click: () => go("/") },
        { label: "Projects", accelerator: "CmdOrCtrl+2", click: () => go("/projects") },
        { label: "Media Library", accelerator: "CmdOrCtrl+3", click: () => go("/media") },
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

async function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 900,
    minWidth: 1180,
    minHeight: 720,
    title: "DRIX STUDIO",
    backgroundColor: "#0a0a0a",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  buildStudioMenu(mainWindow);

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
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return allowedPermissions.includes(permission);
  });
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(allowedPermissions.includes(permission));
  });

  // Enable native desktop screen capture picker for getDisplayMedia in Live Studio
  if (typeof session.defaultSession.setDisplayMediaRequestHandler === "function") {
    session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
      desktopCapturer
        .getSources({ types: ["screen", "window"] })
        .then(sources => {
          callback({ video: sources[0], audio: "loopback" });
        })
        .catch(() => callback({}));
    });
  }

  // Open external links (Google/Microsoft OAuth or social URLs) cleanly
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(TARGET_URL) || url.includes("supabase.co") || url.includes("accounts.google.com") || url.includes("login.microsoftonline.com")) {
      return { action: "allow" };
    }
    void shell.openExternal(url);
    return { action: "deny" };
  });

  await mainWindow.loadFile(path.join(__dirname, "splash.html"));
  mainWindow.show();

  const alreadyUp = await pingUrl(TARGET_URL);
  if (!alreadyUp) {
    startLocalStudioServerIfAvailable();
  }

  const ready = await waitForServer(TARGET_URL, 25000);
  if (ready && mainWindow && !mainWindow.isDestroyed()) {
    await session.defaultSession.clearCache();
    await mainWindow.loadURL(TARGET_URL);
  }
}

// Native FFmpeg RTMP publisher. MediaRecorder WebM chunks arrive over a narrow IPC bridge.
ipcMain.handle("drix:start-rtmp-output", async (_evt, ingestUrl) => {
  if (typeof ingestUrl !== "string" || !/^rtmps?:\/\//i.test(ingestUrl)) {
    return { ok: false, error: "A valid rtmp:// or rtmps:// ingest URL is required." };
  }
  if (rtmpProcess) {
    try { rtmpProcess.kill("SIGTERM"); } catch {}
    rtmpProcess = null;
  }
  try {
    return await new Promise(resolve => {
      const child = spawn("ffmpeg", [
        "-hide_banner", "-loglevel", "warning",
        "-fflags", "+genpts",
        "-f", "webm", "-i", "pipe:0",
        "-c:v", "libx264", "-preset", "veryfast", "-tune", "zerolatency",
        "-pix_fmt", "yuv420p", "-r", "30", "-g", "60",
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
        "-f", "flv", ingestUrl
      ], { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] });
      rtmpProcess = child;
      child.stdin.on("error", () => {});
      child.stderr.on("data", data => {
        const message = String(data).trim();
        if (message && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("drix:rtmp-status", message.slice(-500));
        }
      });
      child.once("spawn", () => resolve({ ok: true }));
      child.once("error", error => {
        if (rtmpProcess === child) rtmpProcess = null;
        resolve({ ok: false, error: error.message || "FFmpeg could not be started. Install FFmpeg and add it to PATH." });
      });
      child.on("close", code => {
        if (rtmpProcess === child) rtmpProcess = null;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("drix:rtmp-status", code === 0 ? "RTMP publisher closed." : `FFmpeg exited with code ${code}.`);
        }
      });
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "FFmpeg could not be started. Install FFmpeg and add it to PATH." };
  }
});

ipcMain.on("drix:rtmp-chunk", (_evt, chunk) => {
  if (!rtmpProcess?.stdin?.writable || !(chunk instanceof ArrayBuffer)) return;
  try { rtmpProcess.stdin.write(Buffer.from(chunk)); } catch {}
});

ipcMain.handle("drix:stop-rtmp-output", async () => {
  const child = rtmpProcess;
  if (!child) return { ok: true };
  try {
    child.stdin?.end();
    setTimeout(() => {
      if (rtmpProcess === child) {
        try { child.kill("SIGTERM"); } catch {}
        rtmpProcess = null;
      }
    }, 5000);
  } catch {
    try { child.kill("SIGTERM"); } catch {}
    rtmpProcess = null;
  }
  return { ok: true };
});

// Native FFmpeg RTSP -> MJPEG Bridge IPC for Desktop Live Studio
ipcMain.handle("drix:start-rtsp-bridge", async (_evt, rtspUrl) => {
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

ipcMain.handle("drix:stop-rtsp-bridge", async () => {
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

app.whenReady().then(() => {
  void createMainWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createMainWindow();
  });
});

app.on("before-quit", () => {
  if (rtmpProcess) {
    try { rtmpProcess.kill("SIGTERM"); } catch {}
    rtmpProcess = null;
  }
  if (rtspProcess) {
    try {
      rtspProcess.kill("SIGTERM");
    } catch {
      // ignore
    }
  }
  if (serverProcess) {
    try {
      serverProcess.kill("SIGTERM");
    } catch {
      // ignore
    }
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
