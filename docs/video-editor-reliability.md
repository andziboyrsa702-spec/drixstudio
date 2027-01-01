# Video editor reliability and workspace update

The editor previously retained stale selected-clip data when the ID did not change, kept up to ten full-source video decoders mounted and generated artificial waveform data for large sources. It also used normalized mono peaks (and invented fallback levels) as a stereo dB meter.

Changes:
- Selection tracks the latest clip object; settings can update the actual selected preview.
- Sequence transport chooses enabled clips by absolute time, holds while a forward video buffers, advances through gaps and supports sequence-frame stepping and loop boundaries. V1 is the primary audio clock; other tracks are composited separately.
- At most three adjacent deck elements; inactive elements preload only metadata. Background waveform and thumbnail work is bounded, paused during playback, and cancellable where supported. Light preview also limits VFX preview canvas width; it does not change export resolution or create a true editable proxy.
- Adaptive timeline height, narrower track header, accessible splitter, full-workspace fullscreen, Overview-inspired rose/graphite chrome.
- Real decoded waveforms only; remove the synthetic stereo meter. Cloud ducking is explicitly identified as fixed attenuation in the local preview. A real post-mix stereo analyser remains future work.
- Source clip fades and solo/mute state update the preview. Audio/caption selection and deletion target the selected item rather than a previously selected video; the audio inspector trash no longer deletes every audio layer.
- Keep existing delivery capability checks; unsupported local/cloud combinations still fail closed.

## Device verification

Before claiming a production-ready professional NLE, run authenticated browser tests across desktop resolutions, multiple video codecs, long timelines, slow network and hardware decoding, including split/trim/undo, transition previews, reverse and speed changes, graphics, audio lanes, and local/cloud delivery. The preview transport is not a frame-accurate multi-layer render engine. Long-form proxies, GPU acceleration, multitrack audio metering, and parity with every export path are not complete.
