import { countWords } from "./practice";
import { createUlid } from "./ulid";
import type { AssessmentResult } from "@/types/generated";

export interface MockTestScoresInput {
  listeningCorrect: number;
  listeningTotal: number;
  readingCorrect: number;
  readingTotal: number;
  writingText: string;
  writingBandOverride?: number | null;
  speakingBandSelfOrAi?: number | null;
}

export interface MockTestOutcome {
  listeningBand: number;
  readingBand: number;
  writingBand: number;
  speakingBand: number;
  overallBand: number;
  assessment: AssessmentResult;
}

/** Round raw score to official IELTS 0.5 increments (.25 rounds up to .5, .75 rounds up to next whole band). */
export function roundIeltsBand(raw: number): number {
  const clamped = Math.max(1, Math.min(9, raw));
  return Math.round(clamped * 2) / 2;
}

export function accuracyToIeltsBand(correct: number, total: number): number {
  if (total <= 0) return 4.0;
  const ratio = Math.max(0, Math.min(1, correct / total));
  // Smooth mapping across realistic mini/full sets: 0% -> 3.5, 50% -> 5.5, 75% -> 7.0, 100% -> 9.0
  const raw = 3.5 + ratio * 5.5;
  return roundIeltsBand(raw);
}

export function estimateWritingBandHeuristic(writingText: string): number {
  const words = countWords(writingText);
  if (words === 0) return 3.0;
  if (words < 100) return 4.5;
  if (words < 150) return 5.5;
  if (words < 230) return 6.0;
  return 6.5;
}

export function evaluateFullIeltsMockTest(
  input: MockTestScoresInput,
  now = new Date(),
): MockTestOutcome {
  const listeningBand = accuracyToIeltsBand(input.listeningCorrect, input.listeningTotal);
  const readingBand = accuracyToIeltsBand(input.readingCorrect, input.readingTotal);
  const writingBand =
    input.writingBandOverride !== null && input.writingBandOverride !== undefined
      ? roundIeltsBand(input.writingBandOverride)
      : estimateWritingBandHeuristic(input.writingText);
  const speakingBand =
    input.speakingBandSelfOrAi !== null && input.speakingBandSelfOrAi !== undefined
      ? roundIeltsBand(input.speakingBandSelfOrAi)
      : roundIeltsBand((listeningBand + readingBand) / 2);

  const overallBand = roundIeltsBand(
    (listeningBand + readingBand + writingBand + speakingBand) / 4,
  );
  const takenAt = now.toISOString();

  const assessment: AssessmentResult = {
    schemaVersion: 1,
    id: createUlid(),
    createdAt: takenAt,
    updatedAt: takenAt,
    deleted: false,
    trackId: "ielts",
    kind: "mock",
    takenAt,
    score: overallBand,
    maxScore: 9,
    estimatedLevel: `Band ${overallBand.toFixed(1)}`,
    skillBreakdown: {
      listening: listeningBand,
      reading: readingBand,
      writing: writingBand,
      speaking: speakingBand,
    },
    summary: `Full IELTS Mock Exam: L ${listeningBand.toFixed(1)}, R ${readingBand.toFixed(
      1,
    )}, W ${writingBand.toFixed(1)}, S ${speakingBand.toFixed(1)} -> Overall Band ${overallBand.toFixed(
      1,
    )}`,
  };

  return {
    listeningBand,
    readingBand,
    writingBand,
    speakingBand,
    overallBand,
    assessment,
  };
}
