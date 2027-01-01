# Video Editor production upgrade

The eight Production Intelligence tabs expose bounded, inspectable workflows rather than simulated AI or rendered-output claims.

- Render Intelligence: preflight per engine, saved project metadata backups (not media archives), revisions, retryable temporary media, history, queued-job cancellation, and an authenticated 480p-class review proxy (up to 60 seconds of one source).
- Multicam Pro: audio-envelope offset estimation, rejected ambiguous matches, reviewed alignment; manual program cuts. No automated or live multicam switching.
- Vision Intelligence: existing sampled patch tracking, scene detection and stabilization. No semantic segmentation or identity detection.
- Cinema Color: sampled luminance/contrast reference matching. No calibrated HDR pipeline.
- Narrative Intelligence: caption search, seek, cue-boundary splits with no automatic deletion. Supplied-script alignment is estimated; speech failures do not fabricate captions.
- Fusion Studio: existing graphics controls, up to twelve timed image overlays, persistent opaque privacy rectangles. Blur/pixelation are browser-only. Inspect rendered frames before sharing sensitive footage.
- EditPilot Pro: deterministic, previewed and explicitly applied seek, marker, split and export-review commands.
- Collaborative Studio: project-persisted timecoded review notes and conflict-aware save revisions, not simultaneous editing.

Delivery deliberately rejects unsupported effects rather than returning source footage or silently lowering resolution. Browser WebCodecs availability, decode and memory constraints apply; overlapping video clips need the compatible cloud compositor. Cloud supports a subset of effects and caption styles; use preflight. Local rendering is capped at ten minutes. Generated and imported local media must sync successfully to persist; temporary media does not survive tab closure. No private media is stored in persistent CacheStorage by these workflows.

## Rollout

1. Confirm web and worker builds, unit tests, database staging migration and browser playback/export tests.
2. Drain existing render queue before coordinated release. Older jobs lacking usage reservations or export contract markers will be rejected by the new worker and need re-queueing.
3. Verify baseline migration parity. In particular, the connected database was observed missing the `reserve_user_usage` function and `render_jobs.usage_reservation_id` column on 2027-01-01. Reconcile `20261213000300_usage_reservations.sql` and `20261213000600_render_usage_reservation_lifecycle.sql` plus their prerequisites in staging first. Apply both new migrations `20270101000100_refund_failed_render_usage.sql` and `20270101000200_render_queue_server_only.sql` in order, coordinated with updated API and worker. Do not revoke client inserts before updated API is running.
4. Verify project-authorized reads, optimistic revision conflicts, usage refunds, queued cancellation, source media permissions, export content (including privacy), and signed download links using real staging fixtures. Keep old versions and a database rollback/recovery plan available.
5. Verify Overview-theme consistency and media permissions in a real signed-in desktop/browser session before declaring release complete.
