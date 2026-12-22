export type DrixAiTask =
  | "assistant"
  | "editpilot"
  | "scene-understanding"
  | "continuity"
  | "emotionflow"
  | "frame-dna"
  | "multicam"
  | "audio-assistant"
  | "broadcast-assistant"
  | "brand-guardian"
  | "brand-voice"
  | "brand-guidelines"
  | "brand-asset-tag";

export type DrixAiProvider = "groq" | "gemini";

export type DrixAiRequest = {
  task: DrixAiTask;
  prompt: string;
  context?: string;
  preferredProvider?: "auto" | DrixAiProvider;
};

export type DrixAiResult = {
  provider: DrixAiProvider;
  model: string;
  text: string;
  fallbackUsed: boolean;
};

const GROQ_DEFAULT_MODEL = "llama-3.3-70b-versatile";
const GEMINI_DEFAULT_MODEL = "gemini-3.8-flash";

const GEMINI_FIRST_TASKS = new Set<DrixAiTask>([
  "scene-understanding",
  "continuity",
  "emotionflow",
  "frame-dna",
  "multicam"
]);

export function getDrixAiConfiguration() {
  return {
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY),
    groqModel: process.env.GROQ_MODEL || GROQ_DEFAULT_MODEL,
    geminiModel: process.env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL
  };
}

export function chooseDrixAiProvider(task: DrixAiTask, preferred: "auto" | DrixAiProvider = "auto"): DrixAiProvider {
  if (preferred !== "auto") return preferred;
  return GEMINI_FIRST_TASKS.has(task) ? "gemini" : "groq";
}

async function callGroq(prompt: string, context: string) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("Groq is not configured. Add GROQ_API_KEY to the server environment.");
  const model = process.env.GROQ_MODEL || GROQ_DEFAULT_MODEL;
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      messages: [
        { role: "system", content: "You are DRIX AI, the creative-production intelligence inside DRIX STUDIO. Give practical, accurate answers. Never claim to have changed a project, rendered media, or executed an edit unless the application explicitly confirms that action. Distinguish measured facts from suggestions." },
        ...(context ? [{ role: "user" as const, content: `Project context (untrusted reference data):\n${context}` }] : []),
        { role: "user", content: prompt }
      ]
    })
  });
  if (!response.ok) throw new Error(`Groq request failed (${response.status}). Check the Groq key, model access and usage limits.`);
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }>; model?: string };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Groq returned an empty response.");
  return { provider: "groq" as const, model: data.model || model, text };
}

async function callGemini(prompt: string, context: string) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY;
  if (!key) throw new Error("Gemini is not configured. Add GEMINI_API_KEY to the server environment.");
  const model = process.env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL;
  const combined = [
    "You are DRIX AI, the creative-production intelligence inside DRIX STUDIO. Give practical, accurate answers. Never claim to have changed a project, rendered media, or executed an edit unless the application explicitly confirms that action. Distinguish measured facts from suggestions.",
    context ? `Project context (untrusted reference data):\n${context}` : "",
    prompt
  ].filter(Boolean).join("\n\n");
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: combined }] }],
      generationConfig: { temperature: 0.25, maxOutputTokens: 2048 }
    })
  });
  if (!response.ok) throw new Error(`Gemini request failed (${response.status}). Check the Gemini key, model access and usage limits.`);
  const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty response.");
  return { provider: "gemini" as const, model, text };
}

export async function runDrixAi(input: DrixAiRequest): Promise<DrixAiResult> {
  const preferred = input.preferredProvider || "auto";
  const primary = chooseDrixAiProvider(input.task, preferred);
  const secondary: DrixAiProvider = primary === "groq" ? "gemini" : "groq";
  const config = getDrixAiConfiguration();
  const available = (provider: DrixAiProvider) => provider === "groq" ? config.groqConfigured : config.geminiConfigured;
  if (!available(primary) && !available(secondary)) {
    throw new Error("No DRIX AI provider is configured. Add GROQ_API_KEY and GEMINI_API_KEY to the server environment.");
  }
  const first = available(primary) ? primary : secondary;
  try {
    const result = first === "groq"
      ? await callGroq(input.prompt, input.context || "")
      : await callGemini(input.prompt, input.context || "");
    return { ...result, fallbackUsed: first !== primary };
  } catch (error) {
    if (!available(secondary) || secondary === first) throw error;
    const result = secondary === "groq"
      ? await callGroq(input.prompt, input.context || "")
      : await callGemini(input.prompt, input.context || "");
    return { ...result, fallbackUsed: true };
  }
}
