import Link from "next/link";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { HelpGuideSearch } from "@/components/help-guide-search";
import { DesktopWorkspacePanel } from "@/components/desktop-workspace-panel";

const sections = [
  { id: "start", title: "1. Getting started", body: [
    "Sign in with the account that owns your workspace. The dashboard is the control room: it gives you a starting point for projects, recent activity, render status and shortcuts into the production tools.",
    "Create a project before editing. Choose a production type that best describes the job, then set its delivery resolution, frame rate and aspect ratio. These settings establish the working format; they do not replace checking the final export settings.",
    "Use descriptive project names and keep one production per project. A documentary, podcast episode and social campaign can have different timelines and media while remaining easy to find."
  ]},
  { id: "projects", title: "2. Projects and production setup", body: [
    "Open Projects to create, search, filter and manage productions. Project status helps you distinguish active work from completed or archived work. Open a project in the Video Editor to begin assembling its sequence.",
    "Choose 16:9 for conventional widescreen delivery, 9:16 for vertical mobile content, 4:5 for portrait social posts, or 1:1 for square layouts. Common frame-rate choices include 24, 30 and 60 fps. Match the source footage and the delivery platform where practical.",
    "Keep source files in the Media Library and use clear names such as episode-03-camera-a rather than leaving every file with its camera-generated filename."
  ]},
  { id: "media", title: "3. Media Library and importing", body: [
    "Use Media Library to upload and organise video, audio and image assets. Drag files into the upload area or use the file picker. Check the file type and upload result before leaving the page; large source files may take longer on a slower connection.",
    "Search and filter the library to find assets. Use the preview inspector to check video, audio or image content before placing it in a project. Rename assets so that the timeline remains understandable to another editor.",
    "Project media is stored in private storage. Access depends on your signed-in account and project permissions. Do not share private media URLs as if they were permanent public links."
  ]},
  { id: "editor", title: "4. Video Editor: the full workflow", body: [
    "Open Video Editor from the sidebar or desktop Studios menu. If no project exists, create one first. The Media Pool is where you locate imported source material; the Program Monitor shows the sequence output; the timeline is where clips are arranged.",
    "Place footage on V1 for the primary picture and use V2 for overlays, cutaways or logo graphics. Audio tracks A1 and A2 keep source sound and music/dialogue layers separate. CC is the captions lane. Use the playhead to identify the exact edit position.",
    "Trim clip edges to adjust their visible duration. Split a clip at the playhead when you need two independently editable sections. Move clips to change sequence order. Use undo and redo to step backward or forward through supported editing changes.",
    "Use the Transform and Color controls to adjust framing and the visual treatment. Keep titles inside the safe-title guides. Use a transparent PNG logo on an upper video track when you need a persistent brand mark.",
    "Use markers to flag review points. Keep captions aligned with spoken words and export subtitle files as SRT or VTT when a separate caption file is required. Preview the entire sequence before export, not only the first few seconds.",
    "For final delivery, choose the cloud MP4 render workflow and monitor its job status. A queued render is not the same as a completed render. Wait for success, inspect the output preview and download the finished master."
  ]},
  { id: "audio", title: "5. Audio Engineering Studio", body: [
    "Open Audio Studio to work with imported audio or video sound. Select the source asset and listen before processing. The waveform helps you navigate the recording; the live meters help you monitor signal level.",
    "The processing chain includes high-pass filtering, three-band EQ, dynamics compression, gain, pan and fades. Use the high-pass filter to reduce unwanted low-frequency rumble, EQ to shape tonal balance, compression to control dynamic range, and gain to set the final level.",
    "Avoid making every track loud. Watch peak and RMS meters, listen on headphones and speakers where possible, and leave headroom for the final mix. Pan only when the production calls for a stereo position.",
    "Export a WAV master when you need an audio deliverable. The offline export targets 48 kHz PCM in the current workflow. Re-import the WAV into a video project if it needs to be combined with picture."
  ]},
  { id: "podcast", title: "6. Podcast Studio", body: [
    "Podcast Studio is designed for multi-camera conversations. Assign the available camera angles to the host, guest and wide shot. Use the keyboard angle keys 1, 2 and 3 to switch the active view during a session.",
    "Choose a layout such as Active Speaker, two-up split or picture-in-picture to suit the conversation. Add lower-third speaker identification where it helps the viewer. Review the cut list before handing the sequence to the Video Editor for finishing."
  ]},
  { id: "shorts", title: "7. Shorts Factory", body: [
    "Use Shorts Factory to turn a longer recording into candidate short-form clips. Import or select the recording, run the available transcription/highlight workflow, then review the suggested candidates rather than accepting every suggestion automatically.",
    "Adjust the in/out points so each clip starts with context and ends cleanly. Edit diarized captions, check speaker attribution and export SRT when needed. Select the target frame shape: 9:16 vertical, 4:5 portrait, 1:1 square or 16:9 widescreen.",
    "Apply the appropriate brand watermark and music mix. Only send approved candidates to the render queue. Inspect each rendered clip for cropped faces, subtitle collisions, abrupt audio cuts and missing context."
  ]},
  { id: "brand", title: "8. Brand Library and templates", body: [
    "Create a brand kit for each identity you produce for. Store approved logos, palette colours, typography choices and brand notes together. Prefer transparent PNG or WebP logos for overlays and check that the transparency is preserved.",
    "Use the colour palette consistently across lower thirds, titles and social graphics. Preview watermark placement before exporting. Use the available graphic templates as starting points, then adapt the copy, colours and logo to the correct brand kit.",
    "Templates are useful for repeatable project structures. Start with a suitable template, replace placeholder media and text, then confirm that the sequence format matches the actual delivery brief."
  ]},
  { id: "live", title: "9. Live Studio and broadcast", body: [
    "Live Studio is the broadcast control room for scenes, sources, audio and output. Build and name scenes before going live. Check every camera, microphone, media source and graphic in preview before switching to the program output.",
    "For RTMP, obtain the ingest server URL and stream key from the destination platform. Treat the stream key like a password: never paste it into public chat, screenshots or documentation. Configure the output profile, verify the destination and start the broadcast only after checking the program feed.",
    "Monitor connection state and output statistics. A reconnecting status means the publisher is attempting recovery; it does not prove that the audience can see the stream. Confirm the live status on the destination platform using its own preview or dashboard.",
    "NDI output requires the supported native helper and the official NDI runtime/SDK on the machine. If the helper is missing, the app reports that the native sender is not installed. RTSP camera bridging requires FFmpeg available on the system and a reachable camera stream."
  ]},
  { id: "publishing", title: "10. Publishing Centre and delivery", body: [
    "Publishing Centre helps prepare final MP4 deliverables and release metadata. Connect a provider account only through the official sign-in flow. Review the connected-account status before attempting a publish.",
    "Provider capabilities are not identical. The current documented integration supports direct YouTube publishing for completed cloud render jobs; other provider connections may show readiness without supporting a complete upload workflow. Never assume that a connected account means every social network can publish automatically.",
    "Before release, check the file, aspect ratio, resolution, audio, captions, title, description and thumbnail. Keep a local delivery record with the project name, final filename, version and destination."
  ]},
  { id: "team", title: "11. Team, permissions and collaboration", body: [
    "Team Workspace manages project membership and role-based access. Owners manage the project and its membership. Editors can work on permitted production content. Viewers have read-oriented access and should not be expected to perform editing or publishing actions.",
    "Invite only people who need access. Check the project selected before changing membership. Private collaboration presence and remote timeline refresh depend on project membership and the current collaboration implementation. Resolve conflicting edits before refreshing over unsaved local work."
  ]},
  { id: "settings", title: "12. Settings, billing and account safety", body: [
    "Settings contains your profile and production preferences, including default resolution, frame rate, aspect ratio, sample rate, autosave interval and notifications where available. Defaults guide new work; always verify an individual project's settings.",
    "Billing & Usage displays account usage and plan entitlements. Usage indicators are not a substitute for checking the current plan terms. Do not share passwords, OAuth codes, stream keys, API keys or recovery codes with teammates.",
    "Sign out on shared computers. Use a unique password and secure your email account. If an account or project appears to have access it should not have, stop sharing and contact the workspace administrator."
  ]},
  { id: "desktop", title: "13. Desktop app: installation and operation", body: [
    "DRIX STUDIO Desktop 1.3.0 bundles the standalone production runtime and static assets inside the desktop installer. End users do not need the source repository or a separately running web server. Network access is used for DRIX STUDIO Cloud sign-in, projects, media vault, cloud renders and connected publishing destinations.",
    "On first launch, choose a local workspace folder or continue. The selected folder is saved in your local desktop profile and appears under File > Recent Workspace Folders. These are local folder shortcuts; they do not replace DRIX STUDIO Cloud Projects.",
    "For local development, run npm run dev for the web app (http://localhost:4003) and npm run desktop:dev for the isolated desktop runtime (port 43110+).",
    "To build a standalone Windows portable app, run npm run desktop:package from the repository root. For the Windows installer, run npm run desktop:release:win.",
    "Packaged releases check for updates automatically via Help > Check for Updates. Renderer crash events are logged locally with a recovery prompt.",
    "Code signing requires platform signing certificates configured in release credentials. Never place signing credentials, service keys or stream keys in source control.",
    "If the packaged window cannot start, verify desktop:prepare ran before packaging. For sign-in failures, check DRIX STUDIO Cloud connection settings and redirect URLs. Camera and microphone capture require OS privacy permissions."
  ]},
  { id: "shortcuts", title: "14. Keyboard shortcuts", body: [
    "Ctrl/Cmd + K opens the in-app Command Palette. The desktop menu provides Ctrl/Cmd + 1 for Dashboard, Ctrl/Cmd + 2 for Projects and Ctrl/Cmd + 3 for Media Library.",
    "Desktop studio shortcuts: Ctrl/Cmd + Shift + V opens Video Editor; Ctrl/Cmd + Shift + A opens Audio Studio; Ctrl/Cmd + Shift + L opens Live Studio; Ctrl/Cmd + Shift + P opens Podcast Studio. F1 opens this Help Guide. Press [ to collapse or expand the web workspace sidebar.",
    "Some editing shortcuts are context-sensitive and depend on which editor control has focus. When a shortcut does not work, click the timeline or intended panel and try again. Avoid shortcuts while typing in a text field."
  ]},
  { id: "tutorials", title: "15. Quick-start production tutorials", body: [
    "Tutorial A — Finish a video: create a project, set the delivery format, import footage and audio, place the main shots on V1, trim and split the sequence, add titles and captions, balance the sound, preview the complete timeline, submit an MP4 render and inspect the exported file.",
    "Tutorial B — Prepare an audio mix: open Audio Studio, select a source, listen for noise and balance issues, apply high-pass filtering only where useful, shape tone with EQ, control dynamics with compression, set gain and pan, check peak meters, then export and listen to the WAV master.",
    "Tutorial C — Cut a podcast: assign host, guest and wide camera angles, use the angle keys to switch views, choose an Active Speaker or split layout, add speaker lower thirds, review the cut list, then finish titles, captions and audio in the Video Editor.",
    "Tutorial D — Create a short-form clip: select a long recording, review transcript/highlight suggestions, choose a concise section with enough context, refine in/out points, correct captions and speaker names, set 9:16 framing, apply the correct brand watermark, render and inspect the full clip.",
    "Tutorial E — Prepare a live production: build scenes, add camera and microphone sources, check the preview and program output, confirm the destination URL and stream key privately, verify the provider dashboard, then start the broadcast and monitor both the app and provider status.",
    "Tutorial F — Apply a brand kit: create or select the correct brand identity, add approved logos and colours, choose consistent typography, apply a lower third and watermark, preview at the target aspect ratio, and verify that no logo or title is cropped."
  ]},
  { id: "troubleshooting", title: "16. Troubleshooting and reliable delivery", body: [
    "If a page cannot load, check your internet connection, sign-in status and service availability. For local web development, check that npm run dev is running on port 4003.",
    "If an upload fails, check file type, file size, network stability and available storage. If a render fails, open its job details and read the reported error before retrying. Do not repeatedly submit identical jobs while an earlier job is still processing.",
    "If audio is silent, check the selected source, track mute state, output device and browser/operating-system permissions. If a camera is missing, confirm that another application is not exclusively using it and that the correct device is selected.",
    "If an RTMP output disconnects, verify the ingest URL and stream key, destination status, firewall/network access and FFmpeg availability. For NDI, verify the helper binary and NDI runtime. For social publishing, verify provider credentials, redirect configuration and supported provider scope.",
    "Before calling a production finished, play the exported file from beginning to end, check sync and captions, confirm the correct brand, inspect the final filename and verify the uploaded destination. Keep the source project until the client or team has accepted the master."
  ]}
];

export default async function HelpPage() {
  const { user, displayName } = await requireStudioUser();
  return (
    <StudioShell userEmail={user.email ?? ""} displayName={displayName} sectionTitle="Help & User Guide" sectionSubtitle="A practical walkthrough of every DRIX STUDIO workspace">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="rounded-lg border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-7 sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ff453a]">DRIX STUDIO FIELD MANUAL</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">From first project to final master.</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#a1a1aa]">Use this guide as a complete operating reference for projects, editing, audio, podcast production, short-form content, branding, live broadcast, publishing and the desktop client.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/projects?new=1" className="rounded-md bg-[#d11a2a] px-4 py-2 text-sm font-medium text-white hover:bg-[#d11a2a]">Create a project</Link>
            <Link href="/media" className="rounded-md border border-white/[0.11] px-4 py-2 text-sm text-[#f5f5f7] hover:bg-white/5">Open Media Library</Link>
            <Link href="/help/complete-guide" className="rounded-md border border-[#ff3746]/45 px-4 py-2 text-sm text-[#ff453a] hover:bg-[rgba(18,18,24,0.58)]">Open Complete Help Centre</Link>
            <Link href="/docs" className="rounded-md border border-white/[0.11] px-4 py-2 text-sm text-white hover:bg-white/5">Documentation &amp; Status →</Link>
          </div>
        </header>
        <HelpGuideSearch sections={sections} />
        <DesktopWorkspacePanel />
        {sections.map(section => (
          <section id={section.id} key={section.id} className="scroll-mt-20 border-b border-white/[0.11] pb-7">
            <h3 className="text-xl font-semibold text-white">{section.title}</h3>
            <div className="mt-3 max-w-4xl space-y-3">
              {section.body.map((paragraph, index) => <p key={index} className="text-sm leading-7 text-[#a1a1aa]">{paragraph}</p>)}
            </div>
          </section>
        ))}
        <section className="rounded-lg border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-6">
          <h3 className="text-lg font-semibold text-white">A final production checklist</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#a1a1aa]">
            <li>Correct project, frame size and frame rate.</li><li>All source media present and correctly labelled.</li><li>Picture, captions, graphics and audio reviewed from start to finish.</li><li>Correct brand identity and approved assets applied.</li><li>Render completed successfully and output file inspected.</li><li>Publishing destination and final release metadata verified.</li>
          </ul>
        </section>
      </div>
    </StudioShell>
  );
}
