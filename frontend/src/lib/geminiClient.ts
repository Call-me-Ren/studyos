import { GoogleGenAI } from "@google/genai";
import type { Locale } from "./preferences";

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
export const LITE_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const TRANSCRIBE_GEMINI_MODEL = "gemini-3.5-transcribe";

export type GeminiModelId = string;

export interface IeltsWritingFeedback {
  overallBand: number;
  taskResponse: number;
  coherenceCohesion: number;
  lexicalResource: number;
  grammaticalRange: number;
  strengths: string[];
  improvements: string[];
  upgradedSentence: string;
}

export interface IeltsSpeakingFeedback {
  transcript: string;
  overallBand: number;
  fluencyCoherence: number;
  lexicalResource: number;
  grammaticalRange: number;
  pronunciation: number;
  strengths: string[];
  improvements: string[];
  sampleUpgrade: string;
}

export interface GeneratedFlashcardDraft {
  front: string;
  back: string;
  example: string;
  tags: string[];
}

export interface TutorTurnResult {
  reply: string;
  interactionId: string;
}

export interface GenAiInteractionLike {
  id: string;
  output_text?: string;
}

export interface GenAiClientLike {
  interactions: {
    create(params: Record<string, unknown>): Promise<GenAiInteractionLike>;
  };
}

export type GenAiClientFactory = (apiKey: string, apiVersion?: string) => GenAiClientLike;

export function defaultGenAiClientFactory(apiKey: string, apiVersion?: string): GenAiClientLike {
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
  }) as unknown as GenAiClientLike;
}

export async function listSupportedGeminiModels(apiKey: string): Promise<string[]> {
  const key = apiKey.trim();
  if (!key) {
    throw new Error("Missing Gemini API key.");
  }
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
    headers: { "x-goog-api-key": key },
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini key check failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  const data = (await res.json()) as { models?: Array<{ name?: string }> };
  return (data.models ?? [])
    .map((m) => (m.name ?? "").replace(/^models\//, ""))
    .filter(Boolean);
}

export function extractJsonPayload<T>(rawText: string | undefined): T {
  if (!rawText || !rawText.trim()) {
    throw new Error("Gemini returned an empty response.");
  }
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

function getClient(
  apiKey: string,
  factory?: GenAiClientFactory,
  apiVersion?: string,
): GenAiClientLike {
  const key = apiKey.trim();
  if (!key) {
    throw new Error("Missing Gemini API key. Add it in Settings -> Gemini AI.");
  }
  return (factory ?? defaultGenAiClientFactory)(key, apiVersion);
}

async function runInteractionWithBetaFallback(
  apiKey: string,
  params: Record<string, unknown>,
  factory?: GenAiClientFactory,
): Promise<GenAiInteractionLike> {
  const client = getClient(apiKey, factory);
  try {
    return await client.interactions.create(params);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!/404|not found|v1beta/i.test(msg)) {
      throw err;
    }
    const betaClient = getClient(apiKey, factory, "v1beta");
    return await betaClient.interactions.create(params);
  }
}

export async function gradeIeltsWriting(input: {
  apiKey: string;
  model?: GeminiModelId;
  prompt: string;
  essay: string;
  taskType: "task1" | "task2";
  locale: Locale;
  clientFactory?: GenAiClientFactory;
}): Promise<IeltsWritingFeedback> {
  if (!input.essay.trim()) {
    throw new Error("Essay text is empty.");
  }
  const langLabel = input.locale === "vi" ? "Vietnamese" : "English";

  const response = await runInteractionWithBetaFallback(
    input.apiKey,
    {
      model: input.model ?? DEFAULT_GEMINI_MODEL,
      store: false,
      system_instruction: `You are a certified IELTS Academic Writing examiner. Grade strictly according to official IELTS Band Descriptors (0.5 increments between 1.0 and 9.0). Write strengths and improvements concisely in ${langLabel}.`,
      input: `Task Type: ${input.taskType.toUpperCase()}\nPrompt:\n${input.prompt}\n\nCandidate Response:\n${input.essay}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            overallBand: { type: "number" },
            taskResponse: { type: "number" },
            coherenceCohesion: { type: "number" },
            lexicalResource: { type: "number" },
            grammaticalRange: { type: "number" },
            strengths: { type: "array", items: { type: "string" } },
            improvements: { type: "array", items: { type: "string" } },
            upgradedSentence: { type: "string" },
          },
          required: [
            "overallBand",
            "taskResponse",
            "coherenceCohesion",
            "lexicalResource",
            "grammaticalRange",
            "strengths",
            "improvements",
            "upgradedSentence",
          ],
        },
      },
    },
    input.clientFactory,
  );

  return extractJsonPayload<IeltsWritingFeedback>(response.output_text);
}

export async function evaluateIeltsSpeaking(input: {
  apiKey: string;
  model?: GeminiModelId;
  question: string;
  locale: Locale;
  audioBase64?: string;
  audioMimeType?: string;
  transcriptOverride?: string;
  clientFactory?: GenAiClientFactory;
}): Promise<IeltsSpeakingFeedback> {
  let transcript = (input.transcriptOverride ?? "").trim();

  if (!transcript) {
    if (!input.audioBase64) {
      throw new Error("Provide recorded audio or a speaking transcript to evaluate.");
    }
    const betaClient = getClient(input.apiKey, input.clientFactory, "v1beta");
    try {
      const transcribeRes = await betaClient.interactions.create({
        model: TRANSCRIBE_GEMINI_MODEL,
        store: false,
        input: [
          {
            type: "audio",
            data: input.audioBase64,
            mime_type: input.audioMimeType ?? "audio/webm",
          },
        ],
      });
      transcript = (transcribeRes.output_text ?? "").trim();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/404|not found|v1beta/i.test(msg)) {
        throw err;
      }
      const fallbackRes = await runInteractionWithBetaFallback(
        input.apiKey,
        {
          model: input.model ?? DEFAULT_GEMINI_MODEL,
          store: false,
          input: [
            {
              type: "text",
              text: "Transcribe this English IELTS Speaking response verbatim.",
            },
            {
              type: "audio",
              data: input.audioBase64,
              mime_type: input.audioMimeType ?? "audio/webm",
            },
          ],
        },
        input.clientFactory,
      );
      transcript = (fallbackRes.output_text ?? "").trim();
    }
  }

  const langLabel = input.locale === "vi" ? "Vietnamese" : "English";
  const evalRes = await runInteractionWithBetaFallback(
    input.apiKey,
    {
      model: input.model ?? DEFAULT_GEMINI_MODEL,
      store: false,
      system_instruction: `You are an IELTS Speaking examiner. Score Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, and Pronunciation clarity in 0.5 band steps. Explain strengths and improvements clearly in ${langLabel}.`,
      input: `Speaking Question:\n${input.question}\n\nCandidate Transcript:\n${transcript}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            overallBand: { type: "number" },
            fluencyCoherence: { type: "number" },
            lexicalResource: { type: "number" },
            grammaticalRange: { type: "number" },
            pronunciation: { type: "number" },
            strengths: { type: "array", items: { type: "string" } },
            improvements: { type: "array", items: { type: "string" } },
            sampleUpgrade: { type: "string" },
          },
          required: [
            "overallBand",
            "fluencyCoherence",
            "lexicalResource",
            "grammaticalRange",
            "pronunciation",
            "strengths",
            "improvements",
            "sampleUpgrade",
          ],
        },
      },
    },
    input.clientFactory,
  );

  const parsed = extractJsonPayload<Omit<IeltsSpeakingFeedback, "transcript">>(evalRes.output_text);
  return {
    transcript,
    ...parsed,
  };
}

export async function generateFlashcardsFromNote(input: {
  apiKey: string;
  model?: GeminiModelId;
  noteTitle: string;
  noteBody: string;
  trackId: string;
  count?: number;
  locale: Locale;
  clientFactory?: GenAiClientFactory;
}): Promise<GeneratedFlashcardDraft[]> {
  if (!input.noteBody.trim()) {
    throw new Error("Note content is empty.");
  }
  const targetCount = Math.max(2, Math.min(8, input.count ?? 4));
  const langLabel = input.locale === "vi" ? "Vietnamese explanations with English terms" : "English";

  const response = await runInteractionWithBetaFallback(
    input.apiKey,
    {
      model: input.model ?? LITE_GEMINI_MODEL,
      store: false,
      system_instruction: `Extract concise active-recall flashcards from study notes. Use ${langLabel}. Avoid trivia; focus on reusable rules, idioms, syntax, or pitfall checks.`,
      input: `Track: ${input.trackId}\nNote Title: ${input.noteTitle}\nCreate ${targetCount} flashcards from:\n${input.noteBody}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              front: { type: "string" },
              back: { type: "string" },
              example: { type: "string" },
              tags: { type: "array", items: { type: "string" } },
            },
            required: ["front", "back", "example", "tags"],
          },
        },
      },
    },
    input.clientFactory,
  );

  return extractJsonPayload<GeneratedFlashcardDraft[]>(response.output_text);
}

export async function askStudyTutor(input: {
  apiKey: string;
  model?: GeminiModelId;
  question: string;
  learnerContext: string;
  previousInteractionId?: string;
  locale: Locale;
  clientFactory?: GenAiClientFactory;
}): Promise<TutorTurnResult> {
  if (!input.question.trim()) {
    throw new Error("Question is empty.");
  }
  const langLabel = input.locale === "vi" ? "Vietnamese" : "English";

  const params: Record<string, unknown> = {
    model: input.model ?? DEFAULT_GEMINI_MODEL,
    system_instruction: `You are StudyOS Personal Learning Coach guiding a self-learner on Python & IELTS Academic (target 6.5-7.0). Give hints/structure first before full answers, keep replies focused and practical, and reply primarily in ${langLabel}.\n\nLearner Snapshot:\n${input.learnerContext}`,
    input: input.question,
  };
  if (input.previousInteractionId) {
    params.previous_interaction_id = input.previousInteractionId;
  }

  const response = await runInteractionWithBetaFallback(
    input.apiKey,
    params,
    input.clientFactory,
  );
  return {
    reply: (response.output_text ?? "").trim(),
    interactionId: response.id,
  };
}
