# DRIX STUDIO Audio Engineering — Expansion Backlog

This backlog lists 120 additions beyond the existing Audio Studio baseline (multitrack playback, basic channel strips, EQ/dynamics, channel FX, group buses, aux sends, volume/pan automation, sidechain ducking, analysis and WAV export). It is a roadmap, not a claim that every item is already implemented.

The first implementation on `audio/live-input-console-foundation` adds a browser/desktop live-input console: selectable OS audio devices, up to 16 channel strips, independent connect/disconnect, local monitoring, channel level, pan, high-pass, three-band EQ, compressor, peak meters, mute/solo and processed-input recording. Real hardware capabilities remain dependent on the interface, OS and driver.

## 1. Hardware I/O and device integration
1. Native ASIO input/output backend for supported Windows interfaces.
2. WASAPI shared and exclusive-mode device backends.
3. CoreAudio multi-device and aggregate-device support on macOS.
4. JACK/PipeWire routing backend for supported Linux systems.
5. Per-interface physical input-channel mapping (not just device selection).
6. Hardware preamp gain control for interfaces that expose a supported control API.
7. Phantom-power control only for interfaces with a documented hardware API.
8. Hardware pad, polarity and impedance controls where exposed by the device.
9. Clock-source selection and external digital-clock lock status.
10. Per-device buffer-size, round-trip latency and sample-rate configuration.

## 2. Professional patchbay and routing matrix
11. Visual drag-and-drop input-to-channel patchbay.
12. Input splitters for sending one hardware input to multiple destinations.
13. Channel direct outputs with selectable pre/post processing taps.
14. External hardware insert send/return pairs with latency compensation.
15. Flexible mono, stereo, mid-side and surround bus formats.
16. User-defined subgroup and VCA control groups.
17. Matrix buses with assignable source-to-destination crosspoints.
18. Per-channel output patching to physical interface outputs.
19. Loopback and system-audio capture routing.
20. Routing snapshots with A/B comparison and recall.

## 3. Expanded channel-strip processing
21. Switchable preamp, polarity invert and input trim stages.
22. Variable-slope high-pass and low-pass filters.
23. Fully parametric four-band EQ with adjustable Q and filter shapes.
24. Per-band EQ audition/solo.
25. Dynamic EQ with threshold, attack and release per band.
26. Look-ahead channel compressor with selectable detector source.
27. Peak, RMS and programme-dependent compressor detection modes.
28. Expander with adjustable ratio, range and knee.
29. Downward and upward expansion modes.
30. Per-channel insert ordering with drag-to-reorder and bypass-all.

## 4. Advanced dynamics and vocal tools
31. Dual-stage compressor chains.
32. Parallel compression blend per channel.
33. Feed-forward and feedback compressor models.
34. Transient shaper with attack and sustain controls.
35. Multiband gate and expander.
36. Frequency-selective de-esser with listen mode.
37. Adaptive plosive reduction with adjustable detection.
38. Breath editing and attenuation regions.
39. Vocal rider with target-level and sensitivity controls.
40. Loudness-matched processor bypass for fair A/B checks.

## 5. Equalization and spectral repair
41. Linear-phase EQ for offline processing.
42. Minimum-phase and natural-phase EQ modes.
43. Spectral analyzer with peak labels and frequency hold.
44. EQ match capture and target-curve comparison.
45. Resonance detection with user-confirmed notch suggestions.
46. Click and crackle repair for short transient defects.
47. Broadband noise profiling and reduction.
48. Spectral selection and attenuation workflow.
49. Hum removal with adjustable harmonic tracking.
50. Phase-coherent stereo EQ linking and channel offset.

## 6. Effects and creative processing
51. Convolution reverb with user-imported impulse responses.
52. Multiple independent stereo reverb sends and returns.
53. Tempo-synced delay divisions, ping-pong and ducking.
54. Multi-voice chorus with modulation-shape controls.
55. Flanger and phaser with tempo sync and feedback limits.
56. Tape, tube and transformer saturation models.
57. Oversampled clipping and distortion modes.
58. Multiband stereo enhancer with mono-compatibility checks.
59. Granular, reverse and freeze effects.
60. Effect preset browser with searchable tags and favourites.

## 7. Monitoring, metering and quality control
61. Configurable pre/post-fader meter taps.
62. K-system meter scales and calibration offsets.
63. EBU R128 programme loudness and loudness-range reports.
64. True-peak oversampling quality selector.
65. Per-channel phase correlation and polarity test.
66. Stereo balance and mid/side level meters.
67. Spectrum history and average-spectrum overlays.
68. Headphone cue mixes independent of the control-room mix.
69. Dim, mono, mute-speaker and reference-level controls.
70. Speaker-set A/B/C switching with level matching.

## 8. Recording and session capture
71. Multi-input simultaneous recording to separate tracks.
72. Pre-roll and post-roll recording.
73. Punch-in and punch-out with configurable crossfades.
74. Destructive and non-destructive take lanes.
75. Playlist-based vocal comping across multiple takes.
76. Automatic take naming, numbering and session metadata.
77. Recording disk-space and estimated-time warnings.
78. Input clipping warnings with take markers.
79. Record-arm groups and global record-safe mode.
80. Continuous input capture cache for recovering missed takes.

## 9. Timeline and editing workflow
81. Sample-accurate clip editing and snap modes.
82. Ripple, slip, slide and shuffle editing modes.
83. Transient detection and audio-to-grid alignment.
84. Beat and tempo detection with editable tempo maps.
85. Multi-track phase alignment for drums and ensembles.
86. Grouped edits with linked clip boundaries.
87. Crossfade editor with equal-power and custom curves.
88. Clip-based gain envelopes independent of track automation.
89. Region markers, range selection and render-in-place.
90. Non-destructive edit history with named checkpoints.

## 10. Automation and control surface
91. Automation write, touch, latch, trim and preview modes.
92. Automation curves with bezier and stepped interpolation.
93. Automation thinning and smoothing tools.
94. VCA spill and grouped fader control.
95. MIDI learn for assignable controls.
96. Mackie Control and HUI-compatible surface support.
97. OSC control and configurable remote-control pages.
98. Keyboard shortcut editor and command search.
99. Automation snapshots and parameter compare.
100. Control-surface feedback for motorized faders and LED rings.

## 11. Session management and production workflow
101. Reusable session templates with routing and track layouts.
102. Track presets that include inserts, sends, colours and I/O.
103. Channel-strip preset browser with import/export.
104. Session notes, take comments and revision history.
105. Reference-track loudness matching and level-compensated switching.
106. Batch stem export with naming rules and range selection.
107. Export queue with background progress and retry.
108. Automatic stem naming from track, bus and role metadata.
109. Project-wide missing-media relink assistant.
110. Session portability report for external collaborators.

## 12. Interchange, collaboration and advanced processing
111. AAF import/export with explicit compatibility reporting.
112. OMF import support for legacy post-production sessions.
113. MIDI track editing and external MIDI clock sync.
114. VST3 plugin hosting in the native desktop audio engine.
115. AU plugin hosting on supported macOS builds.
116. CLAP plugin hosting where platform support is available.
117. Plugin sandboxing, crash isolation and scan management.
118. Shared sessions with conflict-aware track and automation revisions.
119. Network audio transport between trusted DRIX STUDIO instances.
120. Surround and immersive monitoring/export layouts with validated speaker maps.

## Engineering rules

- A control is only complete when its state changes the real signal path, survives save/restore where appropriate, and is covered by tests.
- Hardware controls must report unsupported capabilities honestly; browser APIs cannot switch phantom power, analogue preamp gain, ASIO buffers or arbitrary interface channel maps.
- Live capture, monitoring and recording must remain local unless the user explicitly exports or saves a take.
- Every new route must be checked for feedback loops, clipping, unintended monitoring and channel isolation.
- Offline export must match the configured processing and routing, or clearly report unsupported live-only features.
- Validate on real interfaces and headphones; browser simulation is not hardware acceptance testing.

## Current implementation status (PR #27)

Implemented in the live-input console:
- Eight initial software input strips, expandable to sixteen.
- OS-exposed input-device selection and per-channel connect/disconnect.
- Input peak meters, monitor enable, mute/solo, channel level and pan.
- High-pass filtering, three-band EQ and compressor controls.
- Main L/R, Group A and Group B software buses with assignable channels and bus-level controls.
- Processed per-channel recording into the existing Audio Studio import workflow.

Not yet implemented by this milestone:
- Native ASIO/CoreAudio/JACK backends and true multi-channel interface pin mapping.
- Physical preamp gain, phantom power, pad and impedance control.
- DAW-wide shared buses, independent hardware outputs, cue/headphone mixes and external inserts.
- Native plugin hosting and control-surface integration.

The current browser-based input console is a functional first software mixer layer, not a replacement for a native digital mixing engine or a claim of full X-Air-class hardware control.
