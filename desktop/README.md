# DRIX STUDIO Desktop

**Desktop release line: 1.3.0**

DRIX STUDIO Desktop is an Electron application with a bundled standalone Next.js server. A packaged installer includes the workspace server, its traced production dependencies, static assets and the Electron shell. Users do not need the source repository, Node.js or a separately running development server.

## Local development

Open two terminals from the repository root:

Terminal 1:

```powershell
npm install
npm run dev
```

Terminal 2:

```powershell
npm install --prefix desktop
npm run desktop:dev
```

The development desktop wrapper connects to `http://localhost:4000` by default. To connect to an approved hosted deployment, set `DRIX_STUDIO_URL` before launching Electron.

## Build a standalone installer

Run from the repository root:

```powershell
npm install
npm install --prefix desktop
npm run desktop:package
```

This runs the production Next.js build, prepares `.next/standalone` with static/public assets, and packages the Windows x64 portable application.

For a Windows NSIS installer:

```powershell
npm run desktop:release:win
```

For macOS DMG/ZIP or Linux AppImage/DEB, first run `npm run build` and `npm run desktop:prepare`, then run `npm --prefix desktop run dist:mac` or `npm --prefix desktop run dist:linux` on the matching operating system.

## Native desktop features

- Native first-launch setup and local workspace-folder selection.
- Recent local workspace folders stored in the operating system's Electron user-data directory.
- Local media file picker for supported video, audio and image formats.
- Desktop preferences for launch-at-login and update checks.
- Electron application menus and keyboard shortcuts.
- Native camera, microphone and explicit screen/window capture permission flow.
- RTMP/RTSP/NDI native bridges where FFmpeg, the helper binary and official NDI runtime/SDK are installed.
- Renderer crash logging and recovery prompt.
- GitHub-release update checks through `electron-updater`.

Local workspace folders are recent-folder shortcuts, not a replacement for cloud Projects. Project records, authentication, cloud media storage and cloud rendering continue to use the configured Supabase/web services.

## Standalone packaging architecture

1. `next.config.ts` enables `output: "standalone"`.
2. `npm run build` creates the traced production server under `.next/standalone`.
3. `desktop/scripts/prepare-standalone.js` copies `.next/static` and `public` into the standalone payload.
4. Electron Builder includes that payload as `resources/app-server`.
5. Packaged Electron starts `resources/app-server/server.js` with its embedded Electron Node runtime; no source checkout or external Node installation is required.

The installer is self-contained for the application runtime, but it is not an offline service stack. Sign-in, cloud projects, cloud storage, rendering workers and social-provider APIs require network access and correctly configured backend services. Public Supabase URL/anon-key values must be present at build time. Never package service-role keys, provider secrets or stream keys in the client.

## Auto-updates

Packaged releases use the GitHub provider configured in `desktop/package.json`. Create a version tag (for example `v1.3.0`) after merging the release-ready code. The Desktop Release workflow builds each platform and publishes the tagged release when GitHub Actions has the required permissions. Users can check manually through **Help → Check for Updates**; update downloads require a published release and compatible metadata.

## Release signing secrets

Configure these GitHub Actions repository secrets before claiming signed releases:

- `WINDOWS_CERTIFICATE_BASE64`: base64-encoded code-signing PFX.
- `MACOS_CERTIFICATE_BASE64`: base64-encoded Developer ID Application .p12.
- `DESKTOP_CERTIFICATE_PASSWORD`: certificate export password.
- `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`: Apple notarization credentials.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public client configuration required at build time.

Without signing certificates, builds may still be produced but Windows/macOS will show unsigned-app security warnings. Linux packages are not code-signed by this pipeline. Never store signing certificates or passwords in source control.

## Keyboard shortcuts

- Ctrl/Cmd + 1 — Dashboard
- Ctrl/Cmd + 2 — Projects
- Ctrl/Cmd + 3 — Media Library
- Ctrl/Cmd + Shift + V — Video Editor
- Ctrl/Cmd + Shift + A — Audio Studio
- Ctrl/Cmd + Shift + L — Live Studio
- Ctrl/Cmd + Shift + P — Podcast Studio
- F1 — Complete User Guide

## Troubleshooting

- **Packaged app cannot start:** verify that the release contains the `app-server/server.js` payload and that the build ran `desktop:prepare`.
- **Workspace cannot connect:** check the local server startup and port 4000, or the configured `DRIX_STUDIO_URL`.
- **Sign-in does not work:** verify the build-time Supabase public URL/anon key and the configured auth redirect URLs.
- **Update check fails:** verify the GitHub release is published, the version is newer, and release metadata assets are present.
- **Camera/microphone unavailable:** check OS privacy permissions and selected hardware.
- **RTMP/RTSP unavailable:** install FFmpeg and confirm it is discoverable on PATH.
- **NDI unavailable:** build and package the native sender with the official NDI SDK and install the runtime.

## Help

Press **F1** or choose **Help → Open Complete User Guide** inside the application. The in-app guide includes a searchable chapter index, production workflows, desktop setup, native workspace preferences and troubleshooting.
