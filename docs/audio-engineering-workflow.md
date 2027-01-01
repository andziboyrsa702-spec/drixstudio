# DRIX STUDIO — Audio Engineering Workflow Audit

This document records the operational audio path currently present on `main`. It distinguishes live playback, offline rendering and native hardware I/O so that a UI control is not mistaken for a fully connected engine feature.

## Engineering desk

Open **Audio Studio → Engineering**. Opening the desk stops timeline playback. With no clips loaded, Recovery and Settings remain available.

### Mix and automation

- **Mix** routes a clip to a group or master, reverses polarity and changes its timeline colour. Parent links combine group gain and mute along the displayed path. The desk prevents cycles. Each group retains its own audio bus and sends.
- Use **Detach mixer** in the main title bar for a separate mixer window with resizable strips, linked mute, solo, gain and pan, level meters and a full-screen control. The browser must allow the window to open.
- **Automation** edits volume or pan in project time. Add a point by clicking the lane and remove it by clicking the point. Linear, smooth cubic and step controls affect the entire lane. Smooth playback uses 64 linear segments per interval. Trim adds or subtracts 0.05 in the current parameter's units. Replace lane copies another clip's points at their original project times.
- Read plays the lane. Touch writes during a gesture and returns to the previous curve over 30 ms. Latch keeps writing after release. Write overwrites the lane from playback start. Play and move the live fader here to record. Gesture sampling depends on UI updates. The audio engine schedules the resulting points on its audio clock.
- **Settings** assigns unique letters to nine keyboard commands. Space and the usual modifier shortcuts stay fixed. Key assignments stay on the workstation. Sessions also remember timeline zoom, inspector visibility, drawer size, grid snap, tempo, master bypass and loop settings.

### Capture and edit

- Select a timeline range, enable **Options → Punch recording to selected range** and start recording from stopped transport. Capture ends after the selected number of input frames. The main microphone recorder checkpoints PCM to IndexedDB at one-second intervals. A crash can lose the last unfinished interval or any pending write.
- The recording suite waits for all input streams before capture. It aligns input packets by audio-context frame and pads missing frames with silence. It cannot correct independent device clock drift.
- **Repair** works on a source excerpt of up to 60 seconds. Select boundaries in seconds or sample frames and choose **Analyse range**. Drag vertically across the spectrogram or enter frequency limits. Preview a band cut, short overload repair, silence or 50–200% time stretch. Apply to copy replaces the clip's audio with a new local source. Undo restores the previous source. Stretch changes the clip length without moving other clips.
- Reference listening reduces the louder excerpt to match the quieter one. The analysis compares the selected excerpt with the beginning of the reference clip. Clip gain suggestions use the measured range and may need adjustment for other sections. The pitch contour estimates one voice at a time. Spectral peaks can be musical fundamentals or harmonics.
- **Freeze** renders inserts and track effects. Fades, clip gain, fader, pan and the master bus remain editable. New freezes store a dry source for unfreezing after a reload. Older freezes without dry media cannot be unfrozen this way.
- Undo retains up to 500 edits with a soft 384 MiB budget for unique source buffers in each history stack. The newest step stays available even if larger than this budget.

### Delivery

Set the sample rate and bit depth in the main Export dialog, then open **Engineering → Delivery**.

| Output | Signal path and limits |
| --- | --- |
| Master ZIP | Broadcast WAV plus a JSON report with frame count, file size, loudness, estimated inter-sample peak, DC offset, clipping and phase screening before encoding. Values are estimates and do not certify delivery compliance. |
| Aligned stems | Starts at session zero, includes muted clips, uses inserts, fades, gain, polarity, automation and pan. Excludes groups, external sidechain triggers, effect sends and mastering. Summed stems may differ from the master. |
| AIFF | Optional 16-bit or 24-bit PCM. TPDF dither is optional for integer PCM exports. |
| FLAC, MP3 and AAC | Desktop local FFmpeg encoder. MP3 uses 320 kbps and converts 96 kHz input to 48 kHz. AAC uses 256 kbps ADTS. Each encoder input is limited to 256 MiB of stereo float samples. |
| Surround WAV | Assign each source to a speaker in a 5.1, 7.1 or 7.1.4 bed. The file stores a speaker mask. The LFE channel has a 120 Hz low-pass filter. |
| Binaural WAV | Stereo headphone render of the speaker assignments using the browser HRTF panner. |

The speaker render folds each source to mono, follows clip timing, fades, gain, polarity, mute, solo and volume automation, and bypasses the stereo mixer. Freeze to include track inserts. This path does not export object metadata or provide calibrated bass management. Delivery and source archives have a 512 MiB estimated size guard. Cancel stops worker analysis directly and stops a render queue between operations. An active offline render or ZIP assembly may finish before cancellation takes effect.

### Local recovery

**Recovery** saves named versions, restores the previous session backup, relinks missing sources, recovers microphone checkpoints and exports a ZIP containing the current audio and manifests. A version depends on the original local media. The archive supports manual transfer. It does not include undo history or an automatic archive importer. Verify recovered audio before deleting a checkpoint. Clearing browser storage can remove sources, versions and checkpoints.

### Validation and remaining work

- Playback and export share clip envelopes and a measured delay for the built-in channel compressor. Arbitrary effects, native devices and external routes may add latency. Full live/offline equivalence, sustained high-track-count performance and automatic underrun recovery still require validation.
- The local browser test uses generated tones and a simulated microphone. It exercises source repair, automation, delivery, freeze and unfreeze across reload and interrupted-take recovery. The codec tests use local FFmpeg. Packaged desktop playback, FFmpeg availability, physical speaker mapping and monitoring quality require separate acceptance tests.
- Further work includes end-to-end cue buses, independent VCA/DCA controls, automatic phase alignment, deeper dialogue restoration, album sequencing, codec audition, resumable export jobs, object-based mixing and production validation of the intelligence features.

## Working software workflow

### Track ingest and editing
- Local audio files are decoded through the browser's Web Audio decoder. Actual codec support depends on the installed browser/Electron Chromium build and the input container/codec.
- Tracks hold decoded PCM buffers and expose trim, split, move/offset, fades, clip gain, mute/solo, pan, mono handling and track grouping.
- Local imports are preserved in IndexedDB (original file bytes); microphone takes are preserved as 24-bit PCM WAV. Workspace metadata restores those local tracks after navigation/reload when browser storage remains available.
- Playback and seek rebuild the scheduled buffer-source graph at the selected timeline position.
- Track-level channel inserts and FX racks are separate from the master processing graph.

### Mixer and routing
- Tracks route to Master or the Vocals, Dialogue, Music and SFX group buses.
- Group levels/mutes, per-track pre/post delay and reverb sends, auxiliary returns and sidechain ducking are represented in the live and offline software graphs.
- The Live Input Console is a separate browser-captured hardware-input mixer; it is not a replacement for the DAW's multitrack file playback graph.
- Audio Studio can select a browser/Chromium output device when the runtime exposes `AudioContext.setSinkId`; otherwise playback uses the system default output.

### Live processing
- Channel EQ and compressor inserts use Web Audio filter/compressor nodes.
- The master processing graph includes the six-band EQ, dynamics, reorderable FX rack, modulation routes, master glue compressor and master gain.
- A dedicated AudioWorklet now applies linked-stereo dynamic EQ, envelope-following transient shaping, dynamic de-essing and an expander gate to the live master signal when enabled.
- The live master limiter is a 5 ms lookahead sample-peak limiter in AudioWorklet. It is not advertised as a true-peak limiter; inter-sample peak compliance is checked by the offline mastering path.
- Sidechain detector updates and track automation scheduling still have main-thread/Web Audio scheduling limits; this is not yet a sample-accurate automation engine.

### Recording
- Microphone recording now captures Float32 PCM blocks in an AudioWorklet rather than relying on lossy MediaRecorder WebM/Opus output.
- Captured audio is assembled into a stereo 24-bit PCM WAV and decoded into a new DAW track.
- Browser permission, input selection and actual device channel count remain controlled by the browser/operating system.

### Offline rendering and mastering
- Full-mix and single-track WAV rendering use OfflineAudioContext and the software processing graph.
- Export options include 44.1, 48 and 96 kHz, 16-bit PCM, 24-bit PCM and 32-bit float WAV.
- Dynamic EQ and transient shaping are applied to rendered PCM. The transient slot's wet and parallel blend are respected.
- Track automation is scheduled relative to each track's timeline offset; the offline renderer no longer treats every track's automation as if its clip began at time zero.
- When mastering limiting is enabled, the offline path applies loudness normalization and a true-peak-aware PCM ceiling stage.
- Freeze/bounce now renders the selected track's own channel inserts and track FX. It deliberately leaves mixer gain, pan and master-bus processing live.

## Native hardware boundary

The C++/RtAudio engine currently provides a Windows WASAPI physical-input/output stream, input-to-output routing, channel gain/mute, monitor controls, cue-output controls and callback/clock telemetry. The desktop bridge can manage that engine.

**The DAW's file-backed multitrack playback is still rendered through Web Audio in Chromium. It is not yet routed as PCM through the C++ native engine.** Therefore:
- Native WASAPI stream compilation is not proof that DAW playback is using the native engine.
- ASIO is not validated or enabled as a production path.
- Real interface loopback, round-trip latency, multichannel cue playback and long-session stability still require testing on physical hardware.
- VST3 plug-in scanning/loading and hosted plug-in audio processing are not complete.

## Validation added in this pass

- AudioWorklet regression tests cover linked dynamic EQ, transient envelope shaping, sibilance-selective de-essing, below-threshold gate attenuation, lookahead limiter ceiling/delay and silent PCM capture output.
- Existing TypeScript, lint, DSP tests and packaging checks remain in CI.
- Browser microphone permission, real speakers/headphones, audio interfaces and driver behavior cannot be certified by GitHub CI; they require an on-device acceptance run.
