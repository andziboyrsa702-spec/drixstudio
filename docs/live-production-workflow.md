# Live Studio Production Desk

Open Live Studio and choose **PRODUCTION** in the top bar. Use Guardian to review the encoder FPS, target bitrate, dropped input chunks and audio levels. Automatic failover is opt-in and resets on reload. A local Program camera with missing or stalled decoded frames can cut to the selected healthy backup or the emergency slate. Network camera slots and custom compositions/replays are not automatically switched. Incidents are stored locally and may be acknowledged.

## Premium production controls

- **Director:** camera readiness, brightness, activity and preview recommendations; layered compositions with normalized placement and a green-key option. Recommendations are heuristic, not speaker recognition.
- **Rundown:** add timed scene, lower-third and caption cues, review them, and start or stop the show clock. Import/export up to 250 cues as JSON. Cue data remains local. Example:
  ```json
  [{"id":"intro","at":0,"scene":"cam1","title":"Welcome","subtitle":"Live","caption":"Welcome to the show"}]
  ```
- **Graphics:** take manually typed captions and lower thirds into the Program canvas. Optional speech recognition uses the browser microphone and may send audio to its speech provider; it requires explicit consent and browser/language support. It is not whole-mix transcription or translation.
- **Audio:** adjust microphone delay, Program recording gain, monitor gain and the local headphone mix-minus (external and media feeds excluding the microphone). Enable monitoring in the existing audio console first. The master fader/mute now affects both processed channels and the clean bypass path.
- **Recording:** record selected connected local cameras independently (video-only). Program recording includes the master audio bus. Chunks are checkpointed every second in IndexedDB, with a recovery list and download. Browser quota, eviction and an interrupted WebM container can limit recovery; export essential material promptly. Finalized clips can be replayed at half speed. The rolling Program replay buffer can take clips at 0.25×, 0.5×, 1× or 2×; replay video is muted while live audio continues.
- **Remote:** approve each operator as Observer, Director, Audio or Full. Commands go through the authenticated server queue and are checked against assigned roles.

## Output configuration

Automatic network quality remains capped at 1080p60. In Production → Guardian, select manual quality before recording/streaming to access QHD and UHD 2160p30. This selects a canvas and encoder profile, not guaranteed 4K acquisition or delivery. Test sustained frame rate and bandwidth before a live event.

The desktop multi-destination publisher accepts RTMP/RTMPS, outbound SRT caller (e.g. `srt://host:9000?mode=caller&latency=200000`) and RIST (`rist://host:9000`) with MPEG-TS for the latter two. FFmpeg builds and receivers must support the respective protocol. Browser/cloud relay remains RTMP/RTMPS. The desktop publisher probes hardware encoders using a short local encode at the requested size and falls back to x264 CPU if no GPU encoder works or hardware fails before publishing frames. Multiple destinations still run independent encoders.

## Validation and remaining work

Automated checks cover the cue engine, camera health/failover, layer bounds/keying, 4K opt-in profile, role authorization and desktop transport/encoder arguments. End-to-end validation is necessary with physical cameras, audio devices, GPU drivers, streaming receivers, network loss, browser speech recognition and extended recordings. Native GPU compositing, synchronized multi-angle replay, remote guest return audio/intercom, external data feeds, WHIP output, true hot-standby redundant uplinks and cloud recording persistence are not implemented by this pass.
