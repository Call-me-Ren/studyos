import { describe, expect, it, vi } from "vitest";
import {
  askStudyTutor,
  DEFAULT_GEMINI_MODEL,
  evaluateIeltsSpeaking,
  extractJsonPayload,
  generateFlashcardsFromNote,
  gradeIeltsWriting,
  LITE_GEMINI_MODEL,
  TRANSCRIBE_GEMINI_MODEL,
  type GenAiClientLike,
} from "@/lib/geminiClient";

describe("geminiClient", () => {
  it("strips code fences and parses JSON payloads safely", () => {
    const parsed = extractJsonPayload<{ ok: boolean }>('```json\n{"ok":true}\n```');
    expect(parsed.ok).toBe(true);
  });

  it("grades IELTS Writing via Interactions API with structured response", async () => {
    const createSpy = vi.fn().mockResolvedValue({
      id: "int-1",
      output_text: JSON.stringify({
        overallBand: 6.5,
        taskResponse: 6.5,
        coherenceCohesion: 6.5,
        lexicalResource: 6.0,
        grammaticalRange: 6.5,
        strengths: ["Clear overview sentence"],
        improvements: ["Vary complex connectors"],
        upgradedSentence: "Whereas car usage fell sharply, rail travel surged.",
      }),
    });
    const fakeClient: GenAiClientLike = { interactions: { create: createSpy } };

    const res = await gradeIeltsWriting({
      apiKey: "test-key",
      prompt: "Summarize commute changes.",
      essay: "Car use declined while rail use increased steadily over the period.",
      taskType: "task1",
      locale: "en",
      clientFactory: () => fakeClient,
    });

    expect(res.overallBand).toBe(6.5);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        model: DEFAULT_GEMINI_MODEL,
        store: false,
      }),
    );
  });

  it("transcribes speaking audio with gemini-3.5-transcribe then evaluates speaking", async () => {
    const createSpy = vi
      .fn()
      .mockResolvedValueOnce({
        id: "tr-1",
        output_text: "I usually practice Python in the evening because it keeps me focused.",
      })
      .mockResolvedValueOnce({
        id: "ev-1",
        output_text: JSON.stringify({
          overallBand: 6.5,
          fluencyCoherence: 6.5,
          lexicalResource: 6.5,
          grammaticalRange: 6.0,
          pronunciation: 6.5,
          strengths: ["Natural reason clause"],
          improvements: ["Add concrete time expressions"],
          sampleUpgrade: "I tend to carve out forty minutes each evening for Python.",
        }),
      });
    const fakeClient: GenAiClientLike = { interactions: { create: createSpy } };

    const res = await evaluateIeltsSpeaking({
      apiKey: "test-key",
      question: "When do you prefer to study?",
      locale: "vi",
      audioBase64: "AQID",
      audioMimeType: "audio/webm",
      clientFactory: () => fakeClient,
    });

    expect(res.transcript).toContain("practice Python");
    expect(res.overallBand).toBe(6.5);
    expect(createSpy.mock.calls[0]?.[0]).toMatchObject({
      model: TRANSCRIBE_GEMINI_MODEL,
    });

    // Also verifies fallback to general multimodal model when v1beta transcribe returns 404
    const v1CreateMock = vi
      .fn()
      .mockResolvedValueOnce({ id: "fb-1", output_text: "Fallback transcript." })
      .mockResolvedValueOnce({
        id: "fb-2",
        output_text: JSON.stringify({
          overallBand: 6.0,
          fluencyCoherence: 6.0,
          lexicalResource: 6.0,
          grammaticalRange: 6.0,
          pronunciation: 6.0,
          strengths: ["Clear"],
          improvements: ["More idioms"],
          sampleUpgrade: "Sample",
        }),
      });
    const factorySpy = vi.fn().mockImplementation((_k: string, apiVersion?: string) => {
      if (apiVersion === "v1beta") {
        return {
          interactions: {
            create: vi.fn().mockRejectedValue(new Error("404 Model 'gemini-3.5-transcribe' not found")),
          },
        };
      }
      return {
        interactions: {
          create: v1CreateMock,
        },
      };
    });
    const fbRes = await evaluateIeltsSpeaking({
      apiKey: "test-key",
      question: "Hobby?",
      locale: "en",
      audioBase64: "AQID",
      clientFactory: factorySpy,
    });
    expect(factorySpy).toHaveBeenCalledWith("test-key", "v1beta");
    expect(fbRes.transcript).toBe("Fallback transcript.");
  });

  it("generates flashcards from notes and runs stateful tutor turns", async () => {
    const createSpy = vi
      .fn()
      .mockResolvedValueOnce({
        id: "fc-1",
        output_text: JSON.stringify([
          {
            front: "dict.get(k, default)",
            back: "Safely look up key without KeyError",
            example: "counts.get('a', 0)",
            tags: ["python", "dict"],
          },
        ]),
      })
      .mockResolvedValueOnce({
        id: "tut-1",
        output_text: "Start by checking your dictionary lookup step.",
      });
    const fakeClient: GenAiClientLike = { interactions: { create: createSpy } };

    const cards = await generateFlashcardsFromNote({
      apiKey: "test-key",
      noteTitle: "Dicts",
      noteBody: "- Use dict.get(k, default)",
      trackId: "python",
      locale: "en",
      clientFactory: () => fakeClient,
    });
    expect(cards).toHaveLength(1);
    expect(createSpy.mock.calls[0]?.[0]).toMatchObject({ model: LITE_GEMINI_MODEL });

    const tutor = await askStudyTutor({
      apiKey: "test-key",
      question: "Why did my KeyError happen?",
      learnerContext: "Python L0, streak 3 days",
      previousInteractionId: "prev-0",
      locale: "en",
      clientFactory: () => fakeClient,
    });
    expect(tutor.interactionId).toBe("tut-1");
    expect(createSpy.mock.calls[1]?.[0]).toMatchObject({
      previous_interaction_id: "prev-0",
    });
  });
});
