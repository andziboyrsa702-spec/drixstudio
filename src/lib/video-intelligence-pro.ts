export type IntelligenceFrame = {
  time: number;
  meanLuma: number;
  contrast: number;
  clippedPercent: number;
  sceneChange: number;
};

export type IntelligenceCaption = {
  start: number;
  end: number;
  text: string;
};

export type IntelligenceClip = {
  id: string;
  name: string;
  startTime: number;
  duration: number;
  meanLuma?: number;
  contrast?: number;
};

export type IntelligenceFinding = {
  id: string;
  feature: string;
  title: string;
  detail: string;
  confidence: number;
  severity: "info" | "warning" | "critical";
  time?: number;
};

export type IntelligenceReport = {
  findings: IntelligenceFinding[];
  sceneLabels: Array<{ time: number; label: string; confidence: number }>;
  continuityScore: number | null;
  frameDna: { meanLuma: number; contrast: number; clippedPercent: number } | null;
  motionProfile: { averageChange: number; peaks: number[]; stability: "steady" | "mixed" | "erratic" };
  emotionFlow: Array<{ start: number; end: number; label: string; reason: string }>;
  directorScore: number;
  editPilot: { intent: string; supported: boolean; explanation: string };
  capabilityStatus: Array<{ name: string; status: "active" | "assistive" | "requires-engine"; detail: string }>;
};

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

function classifyFrame(frame: IntelligenceFrame): { label: string; confidence: number } {
  if (frame.clippedPercent > 18) return { label: "High clipping risk", confidence: clamp(frame.clippedPercent / 35) };
  if (frame.meanLuma < 0.18 && frame.contrast < 0.16) return { label: "Low-light / low-contrast shot", confidence: 0.78 };
  if (frame.meanLuma > 0.78 && frame.contrast < 0.2) return { label: "Bright, low-contrast shot", confidence: 0.72 };
  if (frame.contrast > 0.32) return { label: "High-contrast visual", confidence: 0.68 };
  if (frame.sceneChange > 0.55) return { label: "Possible shot transition", confidence: 0.7 };
  return { label: "Balanced exposure", confidence: 0.58 };
}

function classifyCaption(text: string): { label: string; reason: string } {
  const normalized = text.toLowerCase();
  const groups: Array<{ label: string; words: string[] }> = [
    { label: "High-energy / urgent dialogue", words: ["now", "run", "stop", "quick", "hurry", "danger", "urgent", "wait"] },
    { label: "Positive / celebratory dialogue", words: ["great", "amazing", "happy", "love", "wonderful", "congratulations", "thank you"] },
    { label: "Reflective / explanatory dialogue", words: ["because", "remember", "believe", "think", "understand", "story", "reason"] },
    { label: "Question / response beat", words: ["why", "what", "where", "when", "how", "really"] }
  ];
  const match = groups.map(group => ({ ...group, count: group.words.filter(word => normalized.includes(word)).length }))
    .sort((a, b) => b.count - a.count)[0];
  return match && match.count > 0
    ? { label: match.label, reason: "Caption keyword cue; review against the actual performance." }
    : { label: "Neutral / unclassified dialogue", reason: "No strong caption keyword cue was found." };
}

export function analyzeEditorialIntelligence(input: {
  frames: IntelligenceFrame[];
  captions?: IntelligenceCaption[];
  clips?: IntelligenceClip[];
  reference?: { meanLuma: number; contrast: number; clippedPercent?: number } | null;
}): IntelligenceReport {
  const frames = [...input.frames].filter(frame =>
    Number.isFinite(frame.time) && Number.isFinite(frame.meanLuma) &&
    Number.isFinite(frame.contrast) && Number.isFinite(frame.sceneChange)
  ).sort((a, b) => a.time - b.time);
  const findings: IntelligenceFinding[] = [];
  const labels = frames.map(frame => ({ time: frame.time, ...classifyFrame(frame) }));
  const meanLuma = average(frames.map(frame => frame.meanLuma));
  const contrast = average(frames.map(frame => frame.contrast));
  const clippedPercent = average(frames.map(frame => frame.clippedPercent));
  const averageChange = average(frames.map(frame => frame.sceneChange));
  const motionPeaks = frames.filter(frame => frame.sceneChange > Math.max(0.42, averageChange * 2))
    .map(frame => frame.time);
  const stability = averageChange < 0.12 ? "steady" : averageChange < 0.3 ? "mixed" : "erratic";

  for (const frame of frames) {
    if (frame.clippedPercent > 12) findings.push({
      id: "clip-risk-" + frame.time,
      feature: "semantic-scene",
      title: "Possible highlight/shadow clipping",
      detail: "A large share of sampled pixels are near black or white. Inspect scopes before grading.",
      confidence: clamp(frame.clippedPercent / 30),
      severity: frame.clippedPercent > 25 ? "critical" : "warning",
      time: frame.time
    });
  }

  const clips = [...(input.clips ?? [])].sort((a, b) => a.startTime - b.startTime);
  let continuityScore: number | null = null;
  if (clips.length > 1) {
    const comparisons: number[] = [];
    for (let index = 1; index < clips.length; index += 1) {
      const left = clips[index - 1];
      const right = clips[index];
      if (left.meanLuma === undefined || right.meanLuma === undefined ||
          left.contrast === undefined || right.contrast === undefined) continue;
      const delta = Math.abs(left.meanLuma - right.meanLuma) * 0.65 +
        Math.abs(left.contrast - right.contrast) * 0.35;
      const score = clamp(1 - delta * 2);
      comparisons.push(score);
      if (score < 0.72) findings.push({
        id: "continuity-" + left.id + "-" + right.id,
        feature: "continuity-brain",
        title: "Visual continuity may change at this edit",
        detail: left.name + " → " + right.name + " differs in sampled brightness/contrast. Compare frames and correct only if the scene should match.",
        confidence: clamp(1 - score),
        severity: score < 0.45 ? "warning" : "info"
      });
    }
    continuityScore = comparisons.length ? average(comparisons) * 100 : null;
  }

  const emotionFlow = (input.captions ?? []).filter(cue => cue.end > cue.start)
    .sort((a, b) => a.start - b.start)
    .map(cue => ({ start: cue.start, end: cue.end, ...classifyCaption(cue.text) }));

  if (input.reference) {
    const delta = Math.abs(meanLuma - input.reference.meanLuma) +
      Math.abs(contrast - input.reference.contrast);
    if (delta > 0.16) findings.push({
      id: "frame-dna-reference",
      feature: "frame-dna",
      title: "Reference look differs from this clip",
      detail: "Average luma/contrast signature differs from the supplied reference metrics. This is a coarse match check, not perceptual colour matching.",
      confidence: clamp(delta),
      severity: delta > 0.32 ? "warning" : "info"
    });
  }

  const directorScore = Math.round(clamp(
    0.55 * (1 - clippedPercent / 100) +
    0.25 * clamp(contrast / 0.35) +
    0.2 * (1 - averageChange)
  ) * 100);

  return {
    findings,
    sceneLabels: labels,
    continuityScore,
    frameDna: frames.length ? { meanLuma, contrast, clippedPercent } : null,
    motionProfile: { averageChange, peaks: motionPeaks, stability },
    emotionFlow,
    directorScore,
    editPilot: {
      intent: "Review selected clip",
      supported: false,
      explanation: "Natural-language timeline edits are not executed automatically yet. Use the reviewed scene, continuity and caption suggestions; destructive edits remain manual."
    },
    capabilityStatus: [
      { name: "Semantic scene understanding", status: "assistive", detail: "Exposure, contrast and cut-candidate classification; no trained object/action recognition." },
      { name: "Multi-subject tracking", status: "requires-engine", detail: "Needs a video object-detection and persistent identity-tracking model." },
      { name: "Intelligent multicam director", status: "assistive", detail: "A basic image-quality score is available; synchronization, speech focus and automatic angle switching are not." },
      { name: "Advanced rotoscoping", status: "requires-engine", detail: "Needs segmentation masks, temporal propagation, edge refinement and mask rendering." },
      { name: "Motion-aware stabilization", status: "requires-engine", detail: "Needs dense optical flow, rolling-shutter estimation and motion-compensated rendering." },
      { name: "DRIX Continuity Brain", status: "assistive", detail: "Flags sampled brightness/contrast discontinuities between clips when metrics are supplied." },
      { name: "DRIX EmotionFlow", status: "assistive", detail: "Groups caption keyword cues into pacing labels; it does not infer a person's actual emotion." },
      { name: "DRIX Frame DNA", status: "assistive", detail: "Compares coarse luma/contrast signatures; not a colour-managed perceptual look matcher." },
      { name: "DRIX Motion Recovery", status: "requires-engine", detail: "Needs optical-flow reconstruction and temporal frame synthesis; no frames are fabricated here." },
      { name: "DRIX EditPilot", status: "requires-engine", detail: "A safe command planner and project-aware editing agent are not yet connected." }
    ]
  };
}

export function parseEditPilotIntent(command: string): {
  intent: "analyze-scenes" | "review-continuity" | "review-dialogue" | "unknown";
  destructive: false;
} {
  const value = command.trim().toLowerCase();
  if (/\b(scene|cut|shot|scene change)\b/.test(value)) return { intent: "analyze-scenes", destructive: false };
  if (/\b(continuity|match|colour|color|brightness)\b/.test(value)) return { intent: "review-continuity", destructive: false };
  if (/\b(dialogue|dialog|caption|speech|pacing)\b/.test(value)) return { intent: "review-dialogue", destructive: false };
  return { intent: "unknown", destructive: false };
}
