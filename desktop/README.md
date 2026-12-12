# DRIX STUDIO Desktop

Native Electron desktop application wrapping DRIX STUDIO with:
- Automatic camera, microphone, and display-capture permissions for **Live Studio** & **Audio Studio**
- Native desktop menu & keyboard shortcuts (`Ctrl+Shift+V` Video Editor, `Ctrl+Shift+A` Audio Studio, `Ctrl+Shift+L` Live Studio)
- Automatic local Next.js server launch (or point to a remote deployment via `DRIX_STUDIO_URL`)
- Built-in IPC FFmpeg RTSP-to-MJPEG bridge (`window.drixDesktop.startRtspBridge`)

## Run Locally

```bash
npm --prefix desktop install
npm run desktop:dev
```

## Build Windows Executable (`.exe`)

```bash
npm run desktop:build:win
```

Output executable: `desktop/dist/DRIX-STUDIO-1.0.0-win-x64.exe`


## Help and keyboard shortcuts

Press **F1** or choose **Help → Open Complete User Guide** to open the in-app operating manual. The guide also covers local setup, desktop packaging, studios, publishing limitations and troubleshooting. Desktop menus include Dashboard (Ctrl/Cmd+1), Projects (Ctrl/Cmd+2), Media Library (Ctrl/Cmd+3), Video Editor (Ctrl/Cmd+Shift+V), Audio Studio (Ctrl/Cmd+Shift+A), Live Studio (Ctrl/Cmd+Shift+L) and Podcast Studio (Ctrl/Cmd+Shift+P).
