# DRIX Shorts Factory

## Workflow

1. Choose a project and source video from its private project media.
2. Run full-recording transcription through the configured Deepgram diarization provider or OpenAI Whisper fallback.
3. Rank candidate windows using transparent transcript heuristics: emphasis terms, question/curiosity language, sentence completion, speaker interaction and speech density. If transcription is unavailable, the UI falls back to an audio RMS scan and labels those results as audio-only suggestions.
4. Review, edit, approve or reject each candidate. Candidate timing, hook, captions, scoring signals, reframing and brand/music choices autosave to `public.short_clips`.
5. Choose a target ratio, focal pan/zoom, colour preset, caption style, optional logo image and optional music track.
6. Only approved candidates can be queued for export. Each export creates a durable `render_jobs` record; the existing FFmpeg worker renders the MP4 and writes it to the private `project-exports` bucket. The UI reads actual persisted job status and offers a signed download URL only after success.

## Supported candidate data

- Aspect ratios: 9:16, 4:5, 1:1 and 16:9.
- Target duration: 10–180 seconds.
- Candidate batch size: 5, 10 or 20.
- Transcript captions retain diarized speaker labels and relative timestamps; captions can be edited and exported as SRT.
- Per-candidate reframing: pan X and zoom.
- Per-candidate colour preset, caption style, image watermark position/scale/opacity and background music volume.
- Manual highlight marking and audio-energy fallback.
- Original source media is never modified. Candidate decisions and settings are stored separately.

## Analysis honesty

The current ranking engine is a deterministic, explainable transcript heuristic—not an LLM, a guarantee of virality, or a substitute for editorial review. Audio-only fallback ranks energy windows and does not infer meaning. Deepgram provides speaker diarization when configured; the current crop controls are manual pan/zoom, not computer-vision face tracking.

## Rendering

Approved clips are rendered on the existing worker using the same timeline interchange format as the Video Editor. Captions, image overlays, music tracks, colour grading, transform and aspect ratio are passed through `sequenceMeta`. Export jobs and private output URLs are durable and can be restored after a page reload.

## Operational requirements

- Configure `GROQ_API_KEY` server-side to enable Groq Whisper speech transcription. Without it, the UI falls back to browser audio-energy analysis. The application AI gateway can use Gemini for editorial reasoning.
- The FFmpeg worker must be running and connected to the same Supabase project for queued exports to complete.
- Apply `supabase/migrations/20261212111723_shorts_factory_production.sql`, `supabase/migrations/20261212111911_shorts_factory_constraints.sql` and `supabase/migrations/20261212112213_shorts_factory_policy_tuning.sql` before deploying the updated UI. The migrations create `short_clips`, enable RLS, limit writes to project owners/editors through separate insert/update/delete policies, bind source assets to the same project and cap clip duration at 180 seconds.
- The Supabase migration has been applied to the connected DRIX project and the table, indexes, RLS flag, four action-specific policies and database constraints were verified. The Supabase performance advisor returned no Shorts Factory findings after policy tuning.

## Not included in this release

- Automatic face detection / speaker-to-face tracking.
- Automated thumbnail extraction and title-card / intro / outro animation.
- Batch multi-clip rendering in one click; approved clips are queued individually.
- Direct social publishing. Use Publishing Centre only where a real connected integration is configured.
