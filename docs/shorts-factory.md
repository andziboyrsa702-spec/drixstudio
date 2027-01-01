# DRIX Shorts Factory — production workflow

The workspace uses the Overview page's graphite, rose and glass visual language. Source media is never modified.

## Workflow

1. Choose a private project video. Scan speech for ranked highlight candidates or mark a clip manually. Recordings up to two hours can be analysed in eight-minute sections with original timestamps restored. Large files require loaded duration metadata. A failed section stops the scan instead of presenting incomplete results as complete.
2. Review the ranking signals, edit captions and framing, trim, grade, add project branding or music, and approve the candidates. Candidate settings and edits save to the existing project-scoped `short_clips` table.
3. Use the premium desk to track subjects (manual keyframes or externally analysed sample frames), cut transcript gaps, suggest existing project footage by filename keywords, edit cutaways, compare opening hooks, group transcript chapters, translate captions, generate or attach a replacement voice track, or analyse imported watch-retention CSV data.
4. Choose 9:16, 4:5, 1:1 or 16:9. Preview and queue approved clips individually or in a batch. Both use the same saved timeline plan, including cut timing, speed, moving crops, word captions, grades, B-roll, branding, music and replacement voice.
5. Follow persisted per-job status, retry failures, cancel unclaimed jobs and download completed private exports. The worker supports music ducking, optional speech denoising, waveform composition, punch zoom and loop-end fades. Running jobs are not cancellable by the queued-job cancellation control.

## Service dependencies and limitations

- Configure the existing transcription provider (e.g. `GROQ_API_KEY`) and AI gateway for provider-assisted speech, hook, translation and sampled-frame analysis. Provider timing can be estimated. The browser audio-energy fallback for small recordings is not semantic analysis.
- A sampled-frame subject path is not continuous motion detection. Review and correct keyframes. Gap cuts use transcript timings, not acoustic voice-activity detection. Topic chapters and filename footage matching are heuristics. Footage assets need verified stored durations.
- Optional synthetic multilingual narration requires `DRIX_TTS_OPENAI_API_KEY` or `OPENAI_API_KEY` on the server and user consent. It is a synthetic voice, not voice cloning; provider availability and pronunciation must be checked. A voice track must be regenerated or replaced after changing its timeline.
- Performance Intelligence uses supplied CSV data (`title,views,average_watch_seconds,duration_seconds`), not connected social analytics. Scores do not guarantee virality.
- The durable worker requires FFmpeg with the relevant filters and access to the same Supabase project. Apply the existing Shorts Factory migrations and the new `20270101000100_refund_failed_render_usage.sql` before releasing the worker and web app together. The new migration refunds terminal failed/cancelled jobs exactly once when a reservation exists.
- Specialized translated/hook variant direct exports remain a separate path, limited to 9:16 or 16:9; use the standard queued renderer for production edits. Waveform composition is rendered at export, not live in the editor.
- Direct social publishing and connected analytics require separately authorized platform integrations.

## Verification

Run `npm run typecheck`, `npm test`, `npm run lint`, `npm run build` and `npm --prefix worker run build`. In a configured staging project, exercise the full save/queue/render/download sequence, migration, AI calls and browser preview on actual private media before publishing.
