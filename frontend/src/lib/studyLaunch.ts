import type { RoadmapTaskTemplate } from "@/types/generated";

export type TaskStudyLaunch =
  | {
      kind: "practice";
      mode: "python" | "ielts";
      exerciseId?: string;
      focusSpeaking?: boolean;
    }
  | {
      kind: "flashcards";
      trackId: string;
    }
  | {
      kind: "placement-mock";
    };

/** Map a Roadmap / Today task directly to its interactive learning studio inside StudyOS. */
export function resolveTaskStudyAction(
  trackId: string,
  task: Pick<RoadmapTaskTemplate, "id" | "skill" | "level" | "exerciseType">,
): TaskStudyLaunch {
  if (task.exerciseType === "flashcard" || task.skill === "vocabulary") {
    return { kind: "flashcards", trackId };
  }

  if (trackId === "python") {
    let exerciseId = "py-sum-even";
    if (task.id.includes("w2-t1") || task.id.includes("w2-t2")) {
      exerciseId = "py-unique-order";
    } else if (task.id.includes("w3")) {
      exerciseId = "py-word-freq";
    } else if (task.level === "L2") {
      exerciseId = "py-parse-csv-minutes";
    } else if (task.level === "L3" || task.level === "L4") {
      exerciseId = "py-valid-parentheses";
    }
    return { kind: "practice", mode: "python", exerciseId };
  }

  if (task.id === "ielts-w1-t1") {
    return { kind: "practice", mode: "ielts", exerciseId: "ielts-w1-ipa-phonetics" };
  }
  if (task.id === "ielts-w1-t2" || task.skill === "grammar") {
    return { kind: "practice", mode: "ielts", exerciseId: "ielts-w1-grammar-tenses" };
  }
  if (task.exerciseType === "listening" || task.skill === "listening") {
    return { kind: "practice", mode: "ielts", exerciseId: "ielts-listening-library-tour" };
  }
  if (task.exerciseType === "timed-reading" || task.skill === "reading") {
    return { kind: "practice", mode: "ielts", exerciseId: "ielts-reading-urban-microclimates" };
  }
  if (task.exerciseType === "essay" || task.skill === "writing") {
    const isTask1 = task.id.includes("w4") || task.id.includes("task1");
    return {
      kind: "practice",
      mode: "ielts",
      exerciseId: isTask1 ? "ielts-writing-task1-commute" : "ielts-writing-task2-remote-learning",
    };
  }
  if (task.exerciseType === "audio-response" || task.skill === "speaking") {
    return {
      kind: "practice",
      mode: "ielts",
      exerciseId: "ielts-reading-urban-microclimates",
      focusSpeaking: true,
    };
  }
  return { kind: "practice", mode: "ielts", exerciseId: "ielts-reading-urban-microclimates" };
}
