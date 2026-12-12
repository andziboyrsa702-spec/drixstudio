# DRIX STUDIO — Complete User Guide

**Purpose:** A practical operator manual for the web workspace and Electron desktop client.

> This guide describes the current product workflows. Features that depend on external credentials, provider approval, native SDKs, or hardware are identified as such. A visible connection or readiness indicator is not proof that an external upload or broadcast has succeeded.

## 1. Start here

1. Sign in with the account that owns your workspace.
2. Create a project in **Projects** and choose the production type and delivery format.
3. Import source footage, audio and images through **Media Library**.
4. Open the relevant studio and complete the production.
5. Render, inspect and deliver the final output through the appropriate workflow.

Use one project per production or episode. Name projects and source files clearly so another editor can understand the work.

## 2. Dashboard and projects

The dashboard is the production overview. Use it to find recent projects, inspect render activity and enter the main tools.

In **Projects**, create, search, filter and manage productions. Set the resolution, frame rate and aspect ratio to match the brief. Typical aspect ratios are 16:9 widescreen, 9:16 vertical, 4:5 portrait and 1:1 square. Typical frame rates include 24, 30 and 60 fps. These are production choices, not automatic quality improvements: match the source and delivery specification.

## 3. Media Library

Import video, audio and image assets. Use the preview inspector to verify the correct source before editing. Rename assets with useful identifiers (episode, camera, scene, date or speaker). Check upload completion before navigating away. Private project media is protected by account and project access rules; signed links are temporary and should not be treated as public URLs.

## 4. Video Editor

The Video Editor combines a Media Pool, Program Monitor and multi-track timeline.

- **V1:** primary picture.
- **V2:** overlays, cutaways, titles or transparent logos.
- **A1/A2:** separate source and music/dialogue layers.
- **CC:** captions.

Select a source in the Media Pool, place it on the timeline, move the playhead and preview the sequence. Trim clip edges to change duration; split at the playhead to create independently editable sections; reorder clips by moving them along the timeline. Use undo/redo for supported changes.

Use Transform and Color controls to adjust framing and image treatment. Keep titles within safe-title guides. Add a transparent logo on an upper video track. Use markers for review points. Keep captions aligned with dialogue and export SRT/VTT when a separate subtitle file is needed.

Before export, play the full sequence. Submit an MP4 render and monitor its job status. A queued or running job is not a finished deliverable. Wait for completion, inspect the rendered file and download the final master.

## 5. Audio Engineering Studio

Select an audio or video source and inspect the waveform. The processing chain includes high-pass filtering, three-band EQ, dynamics compression, gain, pan and fades. Use high-pass filtering for unwanted low-frequency rumble, EQ for tonal balance, compression for dynamic control and gain for output level.

Watch RMS and peak meters while listening. Avoid clipping and leave headroom. Check the mix on more than one playback system when possible. Export a WAV master for a standalone audio deliverable; the current workflow targets 48 kHz PCM.

## 6. Podcast Studio

Assign camera angles to host, guest and wide shots. Use keys **1**, **2** and **3** to switch angles. Choose Active Speaker, two-up split or picture-in-picture layouts. Add lower thirds to identify speakers. Review the cut list and hand the sequence to the Video Editor for detailed finishing.

## 7. Shorts Factory

Select a long-form recording and run the available transcription/highlight workflow. Review suggested clips rather than approving them automatically. Adjust in/out points, edit captions and verify speaker attribution. Choose 9:16, 4:5, 1:1 or 16:9 framing. Apply the correct watermark and music mix. Render only approved candidates, then inspect every output for cropped faces, subtitle collisions, abrupt cuts and missing context.

## 8. Brand Library and Templates

Create a brand kit for each identity. Store approved logos, colours, typography and brand notes together. Use transparent PNG/WebP logos for overlays and verify transparency. Apply consistent colours and typography to titles, lower thirds and social graphics. Preview watermark placement.

Templates provide repeatable starting structures. Replace placeholder text and media, then verify sequence settings before production. Never assume a template automatically matches the delivery brief.

## 9. Live Studio

Build and name scenes before a broadcast. Check camera, microphone, media and graphic sources in preview. Confirm the Program output before going live.

For RTMP, copy the ingest URL and stream key from the destination provider. Treat the stream key as a password. Select an output profile and verify the destination. Monitor connection state and output statistics. A reconnecting or publishing status inside the app does not prove that viewers can see the stream; confirm with the provider's own live dashboard.

NDI output requires the supported native sender helper and the official NDI runtime/SDK. RTSP camera bridging requires FFmpeg and a reachable RTSP source. These are machine-level dependencies, not cloud features.

## 10. Publishing Centre

Prepare the MP4 master and release metadata. Connect accounts only through official OAuth sign-in. Check the provider readiness status and verify the destination after publishing.

Provider integrations differ. The current documented direct video publishing path supports YouTube for completed cloud render jobs. Other provider connections may be present without a complete upload implementation. Never interpret a connected account as proof that every platform is ready for automatic publishing.

## 11. Team Workspace

Project roles are Owner, Editor and Viewer. Owners manage the project and membership. Editors work on permitted production content. Viewers have read-oriented access. Invite only people who need access and confirm the selected project before changing permissions. Resolve unsaved local changes before accepting a remote timeline refresh.

## 12. Settings and Billing

Settings includes profile and production preferences such as default resolution, frame rate, aspect ratio, sample rate, autosave and notifications where available. Defaults guide new work; verify every project's settings independently.

Billing & Usage displays usage and entitlements. Check the account's current plan terms before relying on a quota. Never share passwords, OAuth codes, API keys, stream keys or recovery codes.

## 13. Desktop application

The desktop app is an Electron shell around the DRIX STUDIO workspace. It adds a native window and application menu, desktop shortcuts, camera/microphone/display permissions and native RTMP/RTSP/NDI bridges where dependencies are installed.

### Windows development setup

1. Install Node.js 20.9 or newer.
2. Open the repository folder in PowerShell.
3. Run `npm install`.
4. Install desktop dependencies: `npm --prefix desktop install`.
5. Start the web workspace in terminal one: `npm run dev`.
6. Start Electron in terminal two: `npm run desktop:dev`.
7. Keep the web server terminal open while using the desktop app.

The default local address is `http://localhost:4000`. The wrapper can point at an approved hosted workspace by setting `DRIX_STUDIO_URL` before launch. The current wrapper is not a self-contained offline editing stack: sign-in, projects, storage and cloud renders still rely on the configured web/backend services. A portable Electron executable by itself does not bundle a complete local Next.js and Supabase environment.

### Packaging

- Windows portable executable: `npm run desktop:build:win`.
- Windows installer: from `desktop`, run `npm run dist:win-installer`.
- macOS DMG: from `desktop`, run `npm run dist:mac`.
- Linux AppImage: from `desktop`, run `npm run dist:linux`.

NDI builds require the official NDI SDK and platform build tools. Test packaged camera, microphone, OAuth and display-capture flows on real devices before release.

### Desktop troubleshooting

If the window stays on the splash screen, check that port 4000 is serving the app or that `DRIX_STUDIO_URL` is set correctly. If a camera or microphone is unavailable, check operating-system privacy permissions and the selected device. If RTMP/RTSP does not start, verify FFmpeg is installed and discoverable. If NDI is unavailable, verify the native helper and runtime.

## 14. Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Ctrl/Cmd + K | Open Command Palette |
| Ctrl/Cmd + 1 | Dashboard |
| Ctrl/Cmd + 2 | Projects |
| Ctrl/Cmd + 3 | Media Library |
| Ctrl/Cmd + Shift + V | Video Editor |
| Ctrl/Cmd + Shift + A | Audio Studio |
| Ctrl/Cmd + Shift + L | Live Studio |
| Ctrl/Cmd + Shift + P | Podcast Studio |
| F1 | Complete User Guide |
| [ | Collapse/expand workspace sidebar |

Some editing shortcuts depend on which editor panel has focus. Avoid invoking shortcuts while typing in an input.

## 15. Troubleshooting and final quality control

- **Page will not load:** check network, sign-in and service availability. In local development, confirm `npm run dev` is still running.
- **Upload fails:** verify file type, size, network and available storage.
- **Render fails:** read the job error before retrying. Avoid creating duplicate jobs while one is processing.
- **No audio:** check source selection, mute state, output device and OS permissions.
- **Camera missing:** check privacy settings and whether another app is using the camera.
- **RTMP disconnects:** verify URL, stream key, firewall, destination state and FFmpeg.
- **NDI missing:** verify the sender helper and official runtime.
- **Social publishing unavailable:** verify OAuth credentials, callback configuration and the provider's supported scope.

### Release checklist

- Correct project, resolution, frame rate and aspect ratio.
- All source media present and correctly named.
- Picture, captions, graphics and sound reviewed end-to-end.
- Correct brand identity and approved assets applied.
- Render completed and output file inspected.
- Publishing destination and release metadata verified.
- Source project retained until delivery acceptance.
