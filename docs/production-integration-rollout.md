# Production integration rollout

This increment connects existing studio entry points through Projects → Production workspace, prioritizes the selected project's assets, scopes local audio drafts, and adds immutable version manifests and 32-bit float WAV sources (including dry sources for frozen clips). Older unscoped local drafts are recoverable only by explicit confirmation in Engineering → Recovery.

## Migration and verification

Before deploying the application, validate and apply pending Supabase migrations in order in a staging project, including `20270101000300_audio_session_revisions.sql`. Confirm project-member read, owner/editor insert, outsider denial, immutable object update/delete, failed-upload cleanup and quota enforcement. Do not expose the private media bucket or service credentials. Existing legacy latest.json files are read when no new revision exists. Each revision consumes storage; quota checks still apply. No automatic destructive retention policy is enabled.

Smoke-test a complete workspace: sign in as an editor, create a project, import media, open all six studio links, save two audio versions with an intervening source edit, restore each, save a live recording and hand a valid podcast video range to Shorts. Confirm an out-of-range clip is rejected, invalid/foreign project URLs do not silently redirect to another project, and retry a completed podcast download.

Podcast export status and files are journalled on local temporary disk for up to 30 minutes after the last terminal status update. This is same-host recovery only: a stopped worker is reported interrupted and must be restarted manually; host eviction, separate instances, and disk loss are not covered. A distributed worker queue and permanent object-store outputs remain future work.

## Remaining architecture work

A single shared media graph and sample/frame-locked multi-studio playback are not delivered by project-scoped navigation. Clock helpers define the contract only. Distributed live ingest/recording, resumable multi-host render jobs, native VST3/audio-interface bridges, verified GPU paths, and production-scale load and browser/device tests still require separate infrastructure and validation.
