import Link from "next/link";
import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";

const chapters = [
  { title: "1. Product overview and account setup", body: [
    "DRIX STUDIO is a creative production workspace for video editing, audio engineering, podcast production, live production, short-form content, brand assets, project organisation and delivery. The available tools depend on the current application release, your account permissions, connected providers, operating system and configured services. A screen or menu label is not a guarantee that every external integration is enabled for every account.",
    "Create an account using an available sign-in method. Use an email address you control, keep recovery methods current and protect your password and multi-factor authentication methods. Do not share authentication codes, API keys, stream keys, signing certificates or recovery links. If you believe your account is compromised, stop using shared sessions, secure the email account first and contact the workspace administrator."
  ]},
  { title: "2. Projects, media and file organisation", body: [
    "Create one project for each distinct production or deliverable. Give projects meaningful names, add a short description and choose a frame size, frame rate and audio format that match the intended output. Keep original camera files, recorded audio, graphics, transcripts and final exports organised with clear names and version numbers. Before deleting or replacing a source asset, confirm that no active timeline or team member still depends on it.",
    "Import only media you are entitled to use. Check the supported file types and upload limits displayed by the application. A successful upload does not mean that the media is licensed, safe to publish or automatically backed up. Keep a separate backup of irreplaceable originals and periodically verify that backups can be opened."
  ]},
  { title: "3. Video editing: reliable workflow", body: [
    "Start by checking the sequence dimensions, frame rate and colour workflow. Review every source clip before editing. Use separate video and audio tracks to keep picture, dialogue, music, graphics and captions manageable. Trim, split and rearrange clips with attention to continuity; use markers for review notes and save meaningful versions before major structural changes.",
    "For titles and graphics, maintain safe margins and check the result at the actual delivery size. Captions should be checked against the spoken words, speaker identity, punctuation and timing. Preview the entire timeline, including transitions and the final frame. Export a review copy first when the delivery is high stakes, then verify the approved master from beginning to end."
  ]},
  { title: "4. Audio recording and engineering", body: [
    "Before recording, select the intended input and output devices, confirm operating-system microphone permissions, set a suitable sample rate and test monitoring. Record a short test and listen back. Keep input levels below clipping, use headphones where practical and avoid monitoring feedback. Record separate takes or tracks when the session requires independent editing. Save the project and retain the original recordings before applying destructive processing.",
    "Use processing with a clear purpose. High-pass filtering can reduce unwanted low-frequency energy but can also thin a voice. Equalisation changes tonal balance; compression changes dynamic range; limiting controls peaks; saturation adds harmonics. Adjust one stage at a time, compare bypassed and processed signals at matched loudness, and check the result on more than one playback system. A visual meter is useful, but it cannot replace listening."
  ]},
  { title: "5. Mixing and mastering", body: [
    "Build a balanced mix before mastering. Check routing, mute and solo states, pan positions, phase compatibility, headroom and the relationship between dialogue, music and effects. Keep track names descriptive and group related sources. If a control is unavailable or a processor is bypassed, confirm the signal path rather than assuming that a visible module is processing audio.",
    "Mastering should be based on the final mix and delivery requirements. Check integrated loudness, true peak where supported, sample rate, bit depth, channel layout and any platform-specific delivery specification. Export a high-quality master and a separate distribution copy if needed. Re-import and listen to the exported file; do not rely solely on the DAW session playback."
  ]},
  { title: "6. Podcast and spoken-word production", body: [
    "Organise camera angles, microphone tracks and speaker names before editing. Use a consistent naming convention for host, guest, room tone and backup recordings. Review angle changes for continuity and keep the active speaker visually clear. Remove long pauses only when doing so preserves the meaning and natural rhythm of the conversation.",
    "Check every speaker's level and intelligibility independently. Listen for room noise, plosives, handling noise, clipping and abrupt edits. Confirm that names, titles, captions and lower thirds are correct and approved by the relevant people before publishing."
  ]},
  { title: "7. Shorts, captions and reframing", body: [
    "Automated transcription and highlight suggestions are starting points, not final editorial decisions. Review the complete context of each proposed clip. Correct names, technical terms, speaker labels and punctuation. Reframe vertical or square versions so faces, products, captions and important action remain inside the safe area.",
    "Inspect each rendered short for missing context, caption collisions, jump cuts, audio pops, unexpected crops and incorrect branding. Keep a record of the source project and the selected in/out points so the short can be revised later."
  ]},
  { title: "8. Live production and streaming", body: [
    "Prepare scenes and sources before connecting to a destination. Confirm camera selection, microphone input, audio monitoring, overlays, resolution, frame rate and network stability. Treat stream keys as passwords. Enter them only in the intended private settings interface and never place them in screenshots, public support requests or source files.",
    "A connected or reconnecting status inside the application does not prove that viewers can see or hear the stream. Confirm the destination's own live preview and status. Have a fallback scene and a local recording plan when the production requires one. Stop the stream through the proper controls and verify that the destination has ended the broadcast."
  ]},
  { title: "9. Brand Library and identity control", body: [
    "Maintain a single approved source of truth for each brand. Store the master logo separately from derivative exports. Record approved colours, typography, spacing, clear-space rules, minimum sizes, background rules and prohibited alterations. Keep an approval status and revision note for each asset so collaborators can distinguish current artwork from drafts.",
    "For DRIX STUDIO's own identity, the supplied master artwork is authoritative. Do not redraw the symbol, substitute the letterform, alter the wordmark, change its red or white treatment, stretch it, crop it or apply effects that change its appearance. Create alternate placements by scaling the complete image proportionally and choosing a suitable surrounding canvas. App icons may use a square black canvas around the complete mark; never crop the artwork to force it into a square."
  ]},
  { title: "10. Team collaboration and permissions", body: [
    "Invite only people who need access to a project. Assign the least powerful role that allows each person to do their work. Owners should review membership periodically and remove access when a collaborator no longer needs it. Before changing ownership or deleting a project, confirm the consequences with all affected contributors.",
    "Avoid simultaneous edits to the same critical asset unless the workflow clearly supports conflict resolution. Save before refreshing or switching accounts. Keep decisions, approvals and delivery notes in the project record rather than relying on informal chat messages."
  ]},
  { title: "11. Export, delivery and archival", body: [
    "Before export, verify the destination folder, file name, format, dimensions, frame rate, audio layout, captions, metadata and brand assets. A queued job is not a completed render. Wait for a confirmed completion state, open the output file and inspect it independently. If the file is corrupt, incomplete or has unexpected quality changes, retain the source project and investigate the reported error before retrying.",
    "Deliver the agreed master and any requested companion files. Record the project version, export settings, date, recipient and delivery location. Keep source media and project files for the retention period agreed with the client or organisation. Delete temporary exports and personal data securely when they are no longer needed."
  ]},
  { title: "12. Desktop installation, updates and recovery", body: [
    "Install DRIX STUDIO Desktop only from an official release channel. Review operating-system security prompts and publisher information. Updates may include application code, bundled dependencies, security fixes or feature changes. Save work before updating and restart only after active renders, recordings and uploads have reached a safe state.",
    "If the desktop application fails to launch, record the application version, operating system, error text and recent change. Do not send passwords, stream keys, API keys or private media in a support report. If a crash occurs during editing, reopen the project carefully and inspect the last saved version; unsaved changes may not be recoverable."
  ]},
  { title: "13. Troubleshooting checklist", body: [
    "For sign-in issues, confirm the correct account, email access, provider status and configured redirect. For missing media, check the selected project, upload completion, permissions and storage availability. For a silent audio path, check the selected source, track mute, routing, output device, monitoring level and operating-system permissions.",
    "For failed renders, inspect the job's error details, available storage, input media and current service status. For live-stream issues, verify the destination URL privately, stream key, network and provider dashboard. For unexpected visual results, check sequence settings, scaling mode, colour settings, safe areas and the actual exported file. Include reproducible steps when reporting a defect."
  ]},
  { title: "14. Support requests and responsible reporting", body: [
    "A useful support request includes the app version, operating system, affected workspace or project identifier (not private credentials), the page or tool involved, what you expected, what happened, exact reproduction steps and relevant non-sensitive error messages. Attach a short screen recording only after checking it contains no passwords, stream keys, private client material or personal information.",
    "Report suspected security issues privately to the operator through a verified support contact. Do not publicly disclose exploitable details before the operator has had a reasonable opportunity to investigate. Do not attempt to access another user's workspace to prove a suspected issue."
  ]}
];

export default async function CompleteHelpGuidePage() {
  const { user, displayName } = await requireStudioUser();
  return <StudioShell userEmail={user.email ?? ""} displayName={displayName} sectionTitle="Complete Help Centre" sectionSubtitle="Extended operating manual and production reference">
    <article className="mx-auto max-w-5xl space-y-8">
      <header className="rounded-xl border border-white/[0.08] bg-[rgba(18,18,24,0.58)] p-7 sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#ff453a]">DRIX STUDIO · CREATOR FIELD MANUAL</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Make the work. Protect the work. Deliver with confidence.</h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#a1a1aa]">An extended guide to account safety, media organisation, editing, recording, mixing, mastering, publishing, collaboration and support. Feature availability can vary by release and configuration; always verify the controls shown in your installed version.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Link href="/help" className="rounded-md border border-white/[0.11] px-4 py-2 text-sm text-white hover:bg-white/5">Standard help guide</Link><Link href="/brand" className="rounded-md bg-[#d11a2a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#d11a2a]">Open Brand Library</Link></div>
      </header>
      <nav aria-label="Guide contents" className="rounded-xl border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-5">
        <h3 className="text-sm font-semibold text-white">In this guide</h3>
        <ol className="mt-3 grid gap-2 text-sm text-[#f5f5f7] sm:grid-cols-2">{chapters.map((chapter,i)=><li key={chapter.title}><a className="hover:text-white hover:underline" href={`#chapter-${i+1}`}>{chapter.title}</a></li>)}</ol>
      </nav>
      {chapters.map((chapter,i)=><section id={`chapter-${i+1}`} key={chapter.title} className="scroll-mt-20 rounded-xl border border-white/[0.11] bg-[rgba(18,18,24,0.58)] p-6 sm:p-8"><p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#ff453a]">CHAPTER {String(i+1).padStart(2,"0")}</p><h3 className="mt-2 text-xl font-semibold text-white">{chapter.title}</h3><div className="mt-4 max-w-4xl space-y-4">{chapter.body.map((paragraph,j)=><p key={j} className="text-sm leading-7 text-[#a1a1aa]">{paragraph}</p>)}</div></section>)}
      <footer className="rounded-xl border border-[#ff3746]/45 bg-[rgba(18,18,24,0.58)] p-6"><h3 className="text-lg font-semibold text-white">Need help?</h3><p className="mt-2 text-sm leading-6 text-[#a1a1aa]">Use the in-app Help Guide and troubleshooting steps first. When contacting support, include reproducible details and exclude credentials, private keys and confidential media.</p><div className="mt-4 flex flex-wrap gap-4 text-sm"><Link href="/legal/policies" className="text-[#ff453a] hover:underline">Read platform policies</Link><Link href="/settings" className="text-[#ff453a] hover:underline">Account settings</Link></div></footer>
    </article>
  </StudioShell>;
}
