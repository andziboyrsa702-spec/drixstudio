import assert from "node:assert/strict";
import test from "node:test";
import {
  applySkipRangesToCuts,
  buildAutoSplitWideShotCuts,
  buildAutoSwitchCuts,
  buildFfmpegAssSubtitleFilter,
  buildFfmpegAudiogramFilter,
  buildFfmpegColorMatchFilter,
  buildFfmpegFaceCropFilter,
  buildFfmpegMusicDuckFilter,
  buildFfmpegSubtitleFilter,
  buildFfmpegVoiceChainFilter,
  buildPodcastAssKaraoke,
  buildPodcastRssXml,
  buildPodcastSrt,
  buildPodcastVtt,
  computeColorMatchAdjustment,
  computeFaceFramingCrop,
  computeSpeakerTalkTime,
  computeTimelineSegments,
  detectFillerWordsAndPauses,
  downsampleWaveformPeaks,
  estimateCrossCamSyncOffsetMs,
  formatPodcastAudioExportFilename,
  formatPodcastExportFilename,
  formatPodcastRecordingName,
  formatYouTubeChapters,
  getSecondaryCameraSlot,
  normalizeCutList,
  removeCueRangeFromCuts,
  resolvePodcastExportDimensions,
  selectActiveSpeakerFace,
  splitCutAtTime,
  type PodcastAudioProfile,
  type PodcastCutItem
} from "../podcast-engine.ts";

test("getSecondaryCameraSlot picks another assigned camera and never duplicates active", () => {
  const cams = [
    { slot: 1 as const, assetId: "a" },
    { slot: 2 as const, assetId: "b" },
    { slot: 3 as const, assetId: "" },
    { slot: 4 as const, assetId: "" }
  ];
  assert.equal(getSecondaryCameraSlot(cams, 1), 2);
  assert.equal(getSecondaryCameraSlot(cams, 2), 1);
  assert.equal(
    getSecondaryCameraSlot(
      [
        { slot: 1, assetId: "a" },
        { slot: 2, assetId: "" },
        { slot: 3, assetId: "" },
        { slot: 4, assetId: "" }
      ],
      1
    ),
    1
  );
});

test("buildAutoSwitchCuts respects minShotSec, exact sub-second syncOffsetMs, and crosstalk wide shot", () => {
  const host: PodcastAudioProfile = {
    slot: 1,
    assetId: "host",
    label: "CAM A · Host",
    syncOffsetMs: 0,
    duration: 12,
    // 0.5s bins (24 bins = 12s)
    // 0-4s: host speaks; 4-8s: guest speaks; 8-12s: crosstalk
    rms: [
      0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5,
      0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01,
      0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4
    ]
  };
  const guest: PodcastAudioProfile = {
    slot: 2,
    assetId: "guest",
    label: "CAM B · Guest",
    syncOffsetMs: 0,
    duration: 12,
    rms: [
      0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01,
      0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5,
      0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38, 0.38
    ]
  };
  const wide: PodcastAudioProfile = {
    slot: 3,
    assetId: "wide",
    label: "CAM C · Wide",
    syncOffsetMs: 0,
    duration: 12,
    rms: new Array(24).fill(0.05)
  };

  let seq = 0;
  const cuts = buildAutoSwitchCuts(
    [host, guest, wide],
    {
      stepSec: 0.5,
      minShotSec: 2,
      silenceThreshold: 0.05,
      crosstalkToWide: true,
      crosstalkRatio: 0.7,
      wideSlot: 3
    },
    () => `cut-${++seq}`
  );

  assert.equal(cuts.length, 3);
  assert.equal(cuts[0].slot, 1);
  assert.equal(cuts[0].start, 0);
  assert.equal(cuts[0].end, 4);
  assert.equal(cuts[1].slot, 2);
  assert.equal(cuts[1].start, 4);
  assert.equal(cuts[1].end, 8);
  assert.equal(cuts[2].slot, 3);
  assert.equal(cuts[2].reason, "crosstalk");
  assert.equal(cuts[2].end, 12);
});

test("buildAutoSwitchCuts holds camera during brief silence when wide fallback is disabled", () => {
  const host: PodcastAudioProfile = {
    slot: 1,
    assetId: "host",
    label: "Host",
    syncOffsetMs: 0,
    duration: 6,
    rms: [0.4, 0.4, 0.001, 0.001, 0.4, 0.4]
  };
  const guest: PodcastAudioProfile = {
    slot: 2,
    assetId: "guest",
    label: "Guest",
    syncOffsetMs: 0,
    duration: 6,
    rms: [0.01, 0.01, 0.001, 0.001, 0.01, 0.01]
  };

  const cuts = buildAutoSwitchCuts([host, guest], {
    stepSec: 1,
    minShotSec: 2,
    silenceThreshold: 0.05,
    crosstalkToWide: false,
    crosstalkRatio: 0.75
  });
  assert.equal(cuts.length, 1);
  assert.equal(cuts[0].slot, 1);
});

test("normalizeCutList sorts and eliminates overlaps", () => {
  const messy: PodcastCutItem[] = [
    { id: "b", slot: 2, assetId: "2", label: "B", start: 4, end: 12 },
    { id: "a", slot: 1, assetId: "1", label: "A", start: 0, end: 7 }
  ];
  const clean = normalizeCutList(messy);
  assert.equal(clean[0].id, "a");
  assert.equal(clean[0].end, 4);
  assert.equal(clean[1].id, "b");
  assert.equal(clean[1].start, 4);
});

test("computeTimelineSegments returns bounded percentages", () => {
  const segs = computeTimelineSegments(
    [
      { id: "1", slot: 1, assetId: "a", label: "A", start: 0, end: 30 },
      { id: "2", slot: 2, assetId: "b", label: "B", start: 30, end: 60 }
    ],
    60
  );
  assert.equal(segs[0].leftPct, 0);
  assert.equal(segs[0].widthPct, 50);
  assert.equal(segs[1].leftPct, 50);
  assert.equal(segs[1].widthPct, 50);
});

test("formatYouTubeChapters formats 00:00 start and respects minimum gap", () => {
  const chapters = formatYouTubeChapters(
    [
      { id: "1", slot: 1, assetId: "a", label: "CAM A", start: 0, end: 5 },
      { id: "2", slot: 2, assetId: "b", label: "CAM B", start: 5, end: 25 },
      { id: "3", slot: 3, assetId: "c", label: "CAM C", start: 25, end: 60, reason: "crosstalk" }
    ],
    [
      { slot: 1, speakerName: "Alex", label: "CAM A" },
      { slot: 2, speakerName: "Maya", label: "CAM B" },
      { slot: 3, speakerName: "Wide", label: "CAM C" }
    ],
    10
  );
  assert.equal(chapters, "00:00 Alex\n00:25 Discussion (Wide)");
});

test("formatPodcastRecordingName returns human-readable filename", () => {
  const name = formatPodcastRecordingName(new Date(2026, 11, 20, 4, 30), "webm");
  assert.equal(name, "Podcast Recording 2026-12-20 04-30.webm");
});

test("computeFaceFramingCrop zooms to active speaker face and clamps inside bounds", () => {
  const crop = computeFaceFramingCrop({ cx: 0.22, cy: 0.35, w: 0.14, h: 0.2 }, "auto", "16:9");
  assert.ok(crop.scale > 1.25 && crop.scale <= 2.8);
  assert.ok(crop.x >= 0 && crop.x + crop.w <= 1.0001);
  assert.ok(crop.y >= 0 && crop.y + crop.h <= 1.0001);
  assert.ok(crop.originX < 50, "left speaker should focus left side");

  const vertical = computeFaceFramingCrop({ cx: 0.85, cy: 0.3, w: 0.14, h: 0.22 }, "closeup", "9:16");
  assert.ok(vertical.scale >= 1.35);
  assert.ok(vertical.x >= 0 && vertical.x + vertical.w <= 1.0001);
  assert.ok(vertical.originX > 50, "right speaker should focus right side");
});

test("selectActiveSpeakerFace picks highest speakingScore near playhead", () => {
  const picked = selectActiveSpeakerFace(
    [
      { id: "a", label: "Host", cx: 0.25, cy: 0.35, w: 0.15, h: 0.22, speakingScore: 0.9, timeSec: 2 },
      { id: "b", label: "Guest", cx: 0.75, cy: 0.35, w: 0.15, h: 0.22, speakingScore: 0.2, timeSec: 2 },
      { id: "c", label: "Host", cx: 0.25, cy: 0.35, w: 0.15, h: 0.22, speakingScore: 0.15, timeSec: 12 },
      { id: "d", label: "Guest", cx: 0.75, cy: 0.35, w: 0.15, h: 0.22, speakingScore: 0.92, timeSec: 12 }
    ],
    11.5
  );
  assert.equal(picked?.id, "d");
});

test("detectFillerWordsAndPauses finds fillers and dead-air gaps", () => {
  const skips = detectFillerWordsAndPauses(
    [
      { word: "Welcome", start: 0, end: 0.4 },
      { word: "um", start: 0.5, end: 0.8 },
      { word: "back", start: 2.2, end: 2.6 },
      { word: "you", start: 2.7, end: 2.9 },
      { word: "know", start: 2.95, end: 3.2 },
      { word: "folks", start: 3.3, end: 3.7 }
    ],
    0.85,
    () => "s"
  );
  assert.ok(skips.some(s => s.reason === "filler" && s.text === "um"));
  assert.ok(skips.some(s => s.reason === "filler" && s.text === "you know"));
  assert.ok(skips.some(s => s.reason === "dead-air"));
});

test("applySkipRangesToCuts removes skip ranges cleanly", () => {
  const out = applySkipRangesToCuts(
    [{ id: "c1", slot: 1, assetId: "a", label: "CAM A", start: 0, end: 10 }],
    [{ id: "s1", start: 3, end: 5, reason: "dead-air" }]
  );
  assert.equal(out.length, 2);
  assert.equal(out[0].start, 0);
  assert.equal(out[0].end, 3);
  assert.equal(out[1].start, 5);
  assert.equal(out[1].end, 10);
});

test("estimateCrossCamSyncOffsetMs detects known lag between audio envelopes", () => {
  const ref = [0, 0, 0, 0, 0.9, 0.8, 0.1, 0, 0, 0, 0.7, 0.6, 0, 0, 0, 0];
  const shift = 2; // target occurs 2 bins later -> target is shifted right by 2 bins (+100ms at 50ms/bin)
  const target = new Array(shift).fill(0).concat(ref.slice(0, ref.length - shift));
  const result = estimateCrossCamSyncOffsetMs(ref, target, 0.05, 1);
  assert.equal(result.offsetMs, 100);
  assert.ok(result.confidence > 0.8);
});

test("buildFfmpegFaceCropFilter produces safe even-pixel crop expressions and target sizes", () => {
  assert.deepEqual(resolvePodcastExportDimensions("16:9", "1080p"), { width: 1920, height: 1080 });
  assert.deepEqual(resolvePodcastExportDimensions("9:16", "720p"), { width: 720, height: 1280 });

  const faceFilter = buildFfmpegFaceCropFilter(
    { cx: 0.25, cy: 0.35, w: 0.16, h: 0.24 },
    "auto",
    "9:16",
    "1080p"
  );
  assert.ok(faceFilter.includes("crop=w='trunc("));
  assert.ok(faceFilter.includes("scale=1080:1920"));
  assert.ok(faceFilter.includes("format=yuv420p"));

  const fullFrame = buildFfmpegFaceCropFilter(null, "off", "16:9", "720p");
  assert.ok(fullFrame.includes("scale=1280:720"));
  assert.ok(fullFrame.includes("pad=1280:720"));
});

test("buildFfmpegVoiceChainFilter respects loudness target and bypass", () => {
  assert.equal(buildFfmpegVoiceChainFilter({ enabled: false, loudnessTarget: -16 }), "aresample=48000,aformat=channel_layouts=stereo");
  const chain = buildFfmpegVoiceChainFilter({ enabled: true, loudnessTarget: -14 });
  assert.ok(chain.includes("highpass=f=80"));
  assert.ok(chain.includes("loudnorm=I=-14"));
});

test("formatPodcastExportFilename returns clean human-readable MP4 filename", () => {
  const name = formatPodcastExportFilename("Tech Talk: Episode 4", "9:16", true, new Date(2026, 11, 20, 5, 10));
  assert.equal(name, "Tech Talk Episode 4 - 9x16 Face Focus 2026-12-20 05-10.mp4");
  const audioName = formatPodcastAudioExportFilename("Tech Talk: Episode 4", "mp3", -16, new Date(2026, 11, 20, 5, 10));
  assert.equal(audioName, "Tech Talk Episode 4 - Master -16LUFS 2026-12-20 05-10.mp3");
});

test("splitCutAtTime splits matching cut cleanly without altering others", () => {
  const result = splitCutAtTime(
    [
      { id: "c1", slot: 1, assetId: "a", label: "CAM A", start: 0, end: 10 },
      { id: "c2", slot: 2, assetId: "b", label: "CAM B", start: 10, end: 20 }
    ],
    4,
    0.25,
    () => "c1b"
  );
  assert.equal(result.length, 3);
  assert.equal(result[0].end, 4);
  assert.equal(result[1].id, "c1b");
  assert.equal(result[1].start, 4);
  assert.equal(result[1].end, 10);
  assert.equal(result[2].id, "c2");
});

test("computeSpeakerTalkTime computes accurate percentages per speaker", () => {
  const stats = computeSpeakerTalkTime(
    [
      { id: "1", slot: 1, assetId: "a", label: "A", start: 0, end: 60 },
      { id: "2", slot: 2, assetId: "b", label: "B", start: 60, end: 100 }
    ],
    [
      { slot: 1, speakerName: "Host", label: "CAM A", color: "#ed1c2b" },
      { slot: 2, speakerName: "Guest", label: "CAM B", color: "#2563eb" }
    ]
  );
  assert.equal(stats[0].name, "Host");
  assert.equal(stats[0].pct, 60);
  assert.equal(stats[1].name, "Guest");
  assert.equal(stats[1].pct, 40);
});

test("buildPodcastSrt and buildPodcastVtt format valid subtitles", () => {
  const cues = [{ start: 1.5, end: 4.25, speaker: "Host", text: "Hello world" }];
  const srt = buildPodcastSrt(cues);
  assert.ok(srt.includes("00:00:01,500 --> 00:00:04,250"));
  assert.ok(srt.includes("Host: Hello world"));
  const vtt = buildPodcastVtt(cues);
  assert.ok(vtt.startsWith("WEBVTT"));
  assert.ok(vtt.includes("00:00:01.500 --> 00:00:04.250"));
});

test("downsampleWaveformPeaks normalizes values and matches requested bar count", () => {
  const peaks = downsampleWaveformPeaks([0, 0.25, 0.5, 1.0, 0.5, 0.25], 3);
  assert.equal(peaks.length, 3);
  assert.equal(peaks[1], 1);
  assert.ok(peaks.every(v => v >= 0.04 && v <= 1));
});

test("buildFfmpegSubtitleFilter escapes Windows paths and applies bold yellow style", () => {
  const filter = buildFfmpegSubtitleFilter("C:\\temp\\subs.srt", "yellow", "9:16");
  assert.ok(filter.includes("C\\:/temp/subs.srt"));
  assert.ok(filter.includes("&H0000EAFF"));
  assert.ok(filter.includes("Bold=1"));
});

test("buildPodcastAssKaraoke generates word-level kf karaoke tags", () => {
  const ass = buildPodcastAssKaraoke(
    [
      {
        start: 1,
        end: 3,
        speaker: "Host",
        text: "Welcome back",
        words: [
          { word: "Welcome", start: 1, end: 1.6 },
          { word: "back", start: 1.7, end: 2.3 }
        ]
      }
    ],
    "yellow",
    "9:16"
  );
  assert.ok(ass.includes("[Script Info]"));
  assert.ok(ass.includes("{\\kf60}WELCOME"));
  assert.ok(ass.includes("{\\kf60}BACK"));
  assert.ok(buildFfmpegAssSubtitleFilter("C:\\x\\a.ass").includes("ass='C\\:/x/a.ass'"));
});

test("buildFfmpegVoiceChainFilter includes afftdn denoiser when requested", () => {
  const filter = buildFfmpegVoiceChainFilter({ enabled: true, loudnessTarget: -16, denoise: true });
  assert.ok(filter.includes("afftdn=nf=-25"));
  assert.ok(filter.includes("loudnorm=I=-16"));
});

test("buildAutoSplitWideShotCuts merges consecutive windows with same speaking face", () => {
  const cuts = buildAutoSplitWideShotCuts(
    "wide-1",
    1,
    "CAM A",
    20,
    [
      { id: "1", label: "Host", cx: 0.25, cy: 0.35, w: 0.16, h: 0.24, speakingScore: 0.9, timeSec: 0 },
      { id: "2", label: "Host", cx: 0.25, cy: 0.35, w: 0.16, h: 0.24, speakingScore: 0.85, timeSec: 5 },
      { id: "3", label: "Guest", cx: 0.75, cy: 0.35, w: 0.16, h: 0.24, speakingScore: 0.92, timeSec: 10 }
    ],
    2,
    () => "cut"
  );
  assert.equal(cuts.length, 2);
  assert.equal(cuts[0].face.label, "Host");
  assert.equal(cuts[0].end, 10);
  assert.equal(cuts[1].face.label, "Guest");
  assert.equal(cuts[1].end, 20);
});

test("removeCueRangeFromCuts slices deleted sentence out of cuts", () => {
  const out = removeCueRangeFromCuts([{ id: "1", slot: 1, assetId: "a", label: "A", start: 0, end: 15 }], 5, 8);
  assert.equal(out.length, 2);
  assert.equal(out[0].end, 5);
  assert.equal(out[1].start, 8);
});

test("buildFfmpegAudiogramFilter and buildPodcastRssXml generate valid outputs", () => {
  const ag = buildFfmpegAudiogramFilter("9:16", "1080p");
  assert.ok(ag.includes("showwaves=s="));
  assert.ok(ag.includes("1080x1920"));

  const rss = buildPodcastRssXml({
    title: "DRIX & Friends",
    description: "Weekly creator show",
    author: "DRIX Studio",
    siteUrl: "https://drix.studio",
    episodes: [{ title: "Ep 1 <Pilot>", description: "First episode", audioUrl: "https://drix.studio/ep1.mp3", durationSec: 1200 }]
  });
  assert.ok(rss.includes("DRIX &amp; Friends"));
  assert.ok(rss.includes("Ep 1 &lt;Pilot&gt;"));
  assert.ok(rss.includes("<itunes:duration>1200</itunes:duration>"));
});

test("computeColorMatchAdjustment and buildFfmpegColorMatchFilter stay bounded", () => {
  const adj = computeColorMatchAdjustment(
    { meanLuma: 0.55, contrast: 0.25, saturation: 0.4 },
    { meanLuma: 0.35, contrast: 0.2, saturation: 0.32 }
  );
  assert.ok(adj.brightness > 0 && adj.brightness <= 0.22);
  assert.ok(adj.contrast >= 0.78 && adj.contrast <= 1.32);
  const filter = buildFfmpegColorMatchFilter(adj);
  assert.ok(filter.startsWith("eq=brightness="));
  assert.equal(buildFfmpegColorMatchFilter({ brightness: 0, contrast: 1, saturation: 1 }), "");
});

test("buildFfmpegMusicDuckFilter builds sidechaincompress ducking chain", () => {
  const ducked = buildFfmpegMusicDuckFilter({ musicVolume: 0.22, duckEnabled: true });
  assert.ok(ducked.includes("sidechaincompress"));
  assert.ok(ducked.includes("volume=0.22"));
  const flat = buildFfmpegMusicDuckFilter({ musicVolume: 0.15, duckEnabled: false });
  assert.ok(!flat.includes("sidechaincompress"));
  assert.ok(flat.includes("amix=inputs=2"));
});
