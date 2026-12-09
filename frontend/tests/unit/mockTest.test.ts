import { describe, expect, it } from "vitest";
import { accuracyToIeltsBand, evaluateFullIeltsMockTest, roundIeltsBand } from "@/lib/mockTest";

describe("IELTS Full Mock Test scoring", () => {
  it("rounds IELTS bands cleanly in 0.5 increments", () => {
    expect(roundIeltsBand(6.1)).toBe(6.0);
    expect(roundIeltsBand(6.25)).toBe(6.5);
    expect(roundIeltsBand(6.75)).toBe(7.0);
    expect(roundIeltsBand(10)).toBe(9.0);
    expect(accuracyToIeltsBand(4, 4)).toBe(9.0);
    expect(accuracyToIeltsBand(2, 4)).toBe(6.5);
  });

  it("evaluates 4 skills and constructs an AssessmentResult mock record", () => {
    const outcome = evaluateFullIeltsMockTest({
      listeningCorrect: 2,
      listeningTotal: 3,
      readingCorrect: 3,
      readingTotal: 4,
      writingText: Array(240).fill("academic").join(" "),
      speakingBandSelfOrAi: 6.5,
    });

    expect(outcome.overallBand).toBeGreaterThanOrEqual(6.0);
    expect(outcome.assessment.kind).toBe("mock");
    expect(outcome.assessment.trackId).toBe("ielts");
    expect(outcome.assessment.maxScore).toBe(9);
    expect(outcome.assessment.estimatedLevel).toMatch(/^Band \d\.\d$/);
    expect(outcome.assessment.skillBreakdown?.speaking).toBe(6.5);
  });
});
