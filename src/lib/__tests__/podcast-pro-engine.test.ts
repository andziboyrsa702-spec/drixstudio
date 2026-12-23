import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildRssEpisodeItemXml,
  detectTranscriptCutProposals,
  extractNotableQuotes,
  generateDirectorRecommendations,
  renameSpeakerInTranscript,
  searchTranscript,
  validatePodcastRssMetadata,
} from "../podcast-pro-engine.ts";

test("generateDirectorRecommendations honours automatic, assisted and manual modes", () => {
  const profiles = [
    { slot: 1 as const, assetId: "a1", label: "Cam 1", syncOffsetMs: 0, duration: 20, rms: [0.4, 0.4, 0.4, 0.05, 0.05, 0.05] },
    { slot: 2 as const, assetId: "a2", label: "Cam 2", syncOffsetMs: 0, duration: 20, rms: [0.05, 0.05, 0.05, 0.45, 0.45, 0.45] },
  ];
  assert.equal(
    generateDirectorRecommendations(profiles, { mode: "manual", stepSec: 2, minShotSec: 2, silenceThreshold: 0.08, crosstalkToWide: false, crosstalkRatio: 0.7 }).length,
    0
  );
  const assisted = generateDirectorRecommendations(profiles, { mode: "assisted", stepSec: 2, minShotSec: 2, silenceThreshold: 0.08, crosstalkToWide: false, crosstalkRatio: 0.7 });
  assert.ok(assisted.length >= 1);
  assert.ok(assisted.every(r => r.status === "pending"));
});

test("detectTranscriptCutProposals flags fillers and silence gaps non-destructively", () => {
  const proposals = detectTranscriptCutProposals(
    [
      { id: "1", start: 0, end: 2, speaker: "Host", text: "Um, so let us start with the main question." },
      { id: "2", start: 5, end: 8, speaker: "Guest", text: "Sure, here is the truth about production speed." },
    ],
    1.5
  );
  assert.ok(proposals.some(p => p.kind === "filler"));
  assert.ok(proposals.some(p => p.kind === "silence_gap"));
  assert.ok(proposals.every(p => p.accepted === false));
});

test("renameSpeakerInTranscript, searchTranscript and extractNotableQuotes work accurately", () => {
  const source = [
    { id: "1", start: 0, end: 4, speaker: "Speaker 1", text: "The most important lesson in audio engineering is always respecting headroom." },
    { id: "2", start: 4, end: 7, speaker: "Speaker 2", text: "Completely agreed." },
  ];
  const renamed = renameSpeakerInTranscript(source, "Speaker 1", "Maya");
  assert.equal(renamed[0].speaker, "Maya");
  assert.equal(searchTranscript(renamed, "headroom").length, 1);
  const quotes = extractNotableQuotes(renamed);
  assert.equal(quotes.length, 1);
  assert.equal(quotes[0].speaker, "Maya");
});

test("validatePodcastRssMetadata and XML builder remain honest about hosting prerequisites", () => {
  const invalid = validatePodcastRssMetadata({
    title: "Ep 1",
    description: "Short",
    author: "",
    explicit: false,
    hasArtwork: false,
    hasAudioExport: false,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.issues.length >= 4);

  const xml = buildRssEpisodeItemXml({
    title: "Pilot & Launch",
    description: "A complete walkthrough of our studio workflow and sound setup.",
    author: "DRIX Team",
    seasonNumber: 1,
    episodeNumber: 1,
    explicit: false,
    durationSec: 3665,
    hasArtwork: true,
    hasAudioExport: true,
    audioUrl: "https://cdn.example.com/ep1.mp3",
  });
  assert.ok(xml.includes("Pilot &amp; Launch"));
  assert.ok(xml.includes("<itunes:duration>01:01:05</itunes:duration>"));
});
