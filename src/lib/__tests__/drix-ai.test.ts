import test from "node:test";
import assert from "node:assert/strict";
import { chooseDrixAiProvider, getDrixAiConfiguration } from "../server/drix-ai.js";

test("DRIX AI routes visual/editorial analysis to Gemini by default", () => {
  for (const task of ["scene-understanding", "continuity", "emotionflow", "frame-dna", "multicam"] as const) {
    assert.equal(chooseDrixAiProvider(task), "gemini");
  }
});

test("DRIX AI routes assistant and production workflow tasks to Groq by default", () => {
  for (const task of ["assistant", "editpilot", "audio-assistant", "broadcast-assistant"] as const) {
    assert.equal(chooseDrixAiProvider(task), "groq");
  }
});

test("an explicit provider preference overrides automatic routing", () => {
  assert.equal(chooseDrixAiProvider("scene-understanding", "groq"), "groq");
  assert.equal(chooseDrixAiProvider("audio-assistant", "gemini"), "gemini");
});

test("provider configuration reports key presence without exposing secrets", () => {
  const oldGroq = process.env.GROQ_API_KEY;
  const oldGemini = process.env.GEMINI_API_KEY;
  try {
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const empty = getDrixAiConfiguration();
    assert.equal(empty.groqConfigured, false);
    assert.equal(empty.geminiConfigured, false);
    process.env.GROQ_API_KEY = "test-groq-secret";
    process.env.GEMINI_API_KEY = "test-gemini-secret";
    const configured = getDrixAiConfiguration();
    assert.equal(configured.groqConfigured, true);
    assert.equal(configured.geminiConfigured, true);
    assert.equal(JSON.stringify(configured).includes("test-groq-secret"), false);
    assert.equal(JSON.stringify(configured).includes("test-gemini-secret"), false);
  } finally {
    if (oldGroq === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = oldGroq;
    if (oldGemini === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldGemini;
  }
});
