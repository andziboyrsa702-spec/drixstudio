# DRIX AI Core

DRIX STUDIO uses exactly two hosted AI providers: **Groq** and **Google Gemini**. Provider calls are centralized in `src/lib/server/drix-ai.ts`; browser code calls the authenticated `/api/ai` route and never receives provider credentials.

## Server configuration

Copy the following variables into the server's `.env.local` or deployment environment:

```env
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
GROQ_TRANSCRIPTION_MODEL=whisper-large-v3-turbo
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
```

Do not prefix provider keys with `NEXT_PUBLIC_`. The Settings → AI Providers panel reports whether each key is present; it never reads or displays the key itself. Restart the server after changing environment variables.

## Routing

| Task | Preferred provider |
|---|---|
| Scene understanding, continuity, EmotionFlow, Frame DNA, multicam reasoning | Gemini |
| General assistant, EditPilot, audio assistant, broadcast assistant | Groq |
| Speech transcription | Groq Whisper transcription endpoint |

The gateway falls back to the other configured provider when the preferred provider is missing or a request fails. An explicit provider selection can override automatic routing for text-generation tasks. Fallback does not guarantee equivalent capabilities: Groq text fallback cannot replace Gemini's multimodal capabilities.

## API contract

- `GET /api/ai`: authenticated provider readiness and model names, without secrets.
- `POST /api/ai`: authenticated JSON body: `{ "task": "assistant", "prompt": "...", "context": "...", "provider": "auto" }`.
- Supported tasks: `assistant`, `editpilot`, `scene-understanding`, `continuity`, `emotionflow`, `frame-dna`, `multicam`, `audio-assistant`, `broadcast-assistant`.
- Prompt and context are each limited to 12,000 characters.
- Responses identify the provider, model and whether fallback was used.

## Current integrations and boundaries

- Video Editor scene analysis sends measured frame statistics and candidate cut times to the gateway for an AI-assisted editorial explanation. The current request contains measurements, not the raw video frames, so it must not be presented as object/action recognition.
- Cloud transcription uses Groq Whisper. It returns timestamped segments but does not currently provide speaker diarization; speaker labels remain generic.
- The shared gateway is available to audio, broadcast, image and project-assistant features. Each feature must pass its own relevant, permission-checked context and must still invoke the app's real processing engine for actual edits/effects.
- Local computer-vision, audio DSP, FFmpeg and native GPU engines remain responsible for deterministic media processing. AI text suggestions do not silently mutate a project or claim that a render/edit completed.

## Security

Provider keys are server-only environment variables. The API requires an authenticated Supabase user, validates task names and payload sizes, disables response caching, and returns only provider/model readiness metadata. Never log, commit, or send provider keys to the browser.
