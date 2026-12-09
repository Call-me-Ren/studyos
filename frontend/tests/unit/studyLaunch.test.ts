import { describe, expect, it } from "vitest";
import { resolveTaskStudyAction } from "@/lib/studyLaunch";

describe("resolveTaskStudyAction", () => {
  it("routes IELTS Week 1 tasks directly into interactive Practice Hub lessons", () => {
    expect(
      resolveTaskStudyAction("ielts", {
        id: "ielts-w1-t1",
        skill: "speaking",
        level: "A2",
        exerciseType: null,
      }),
    ).toEqual({
      kind: "practice",
      mode: "ielts",
      exerciseId: "ielts-w1-ipa-phonetics",
    });

    expect(
      resolveTaskStudyAction("ielts", {
        id: "ielts-w1-t2",
        skill: "grammar",
        level: "A2",
        exerciseType: "mcq",
      }),
    ).toEqual({
      kind: "practice",
      mode: "ielts",
      exerciseId: "ielts-w1-grammar-tenses",
    });
  });

  it("routes vocabulary tasks to Flashcards and Python tasks to Python Code Lab", () => {
    expect(
      resolveTaskStudyAction("ielts", {
        id: "ielts-w2-t2",
        skill: "vocabulary",
        level: "B1",
        exerciseType: "flashcard",
      }),
    ).toEqual({ kind: "flashcards", trackId: "ielts" });

    expect(
      resolveTaskStudyAction("python", {
        id: "py-w1-t1",
        skill: "fundamentals",
        level: "L0",
        exerciseType: "code",
      }),
    ).toEqual({
      kind: "practice",
      mode: "python",
      exerciseId: "py-sum-even",
    });
  });
});
