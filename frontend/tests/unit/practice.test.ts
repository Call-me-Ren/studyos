import { describe, expect, it, vi } from "vitest";
import {
  buildPracticeSubmission,
  countWords,
  gradePracticeMcqs,
  runPythonInWorker,
  type WorkerLike,
} from "@/lib/practice";
import type { PracticeQuestion, PythonTestCase } from "@/types/generated";

describe("practice domain helpers", () => {
  it("counts words accurately across whitespace and empty strings", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   \n\t  ")).toBe(0);
    expect(countWords("Hello IELTS writing task two.")).toBe(5);
    expect(countWords("One\n\ntwo   three")).toBe(3);
  });

  it("grades practice MCQs and builds valid submissions", () => {
    const questions: PracticeQuestion[] = [
      {
        id: "q1",
        prompt: { vi: "Q1", en: "Q1" },
        options: ["A", "B", "C"],
        correctIndex: 1,
      },
      {
        id: "q2",
        prompt: { vi: "Q2", en: "Q2" },
        options: ["A", "B"],
        correctIndex: 0,
      },
    ];
    const summary = gradePracticeMcqs(questions, { q1: 1, q2: 1 });
    expect(summary.correctCount).toBe(1);
    expect(summary.totalCount).toBe(2);
    expect(summary.scorePercent).toBe(50);

    const sub = buildPracticeSubmission({
      trackId: "ielts",
      exerciseId: "ielts-reading-urban-microclimates",
      kind: "ielts-reading",
      durationSeconds: 320,
      mcqAnswers: { q1: 1, q2: 1 },
      scorePercent: summary.scorePercent,
    });
    expect(sub.id.length).toBeGreaterThan(10);
    expect(sub.trackId).toBe("ielts");
    expect(sub.scorePercent).toBe(50);
  });

  it("runs Python code via worker bridge and collects test results", async () => {
    const terminated = vi.fn();
    const fakeWorker: WorkerLike = {
      onmessage: null,
      onerror: null,
      terminate: terminated,
      postMessage(data: unknown) {
        const { runId } = data as { runId: string };
        queueMicrotask(() => {
          fakeWorker.onmessage?.({
            data: {
              runId,
              ok: true,
              stdout: "12\n",
              stderr: "",
              runtimeError: null,
              testResults: [{ id: "t1", passed: true, error: null }],
            },
          } as MessageEvent);
        });
      },
    };
    const tests: PythonTestCase[] = [
      {
        id: "t1",
        description: { vi: "Test 1", en: "Test 1" },
        assertionCode: "assert sum_evens([1,2,3,4,6]) == 12",
      },
    ];

    const res = await runPythonInWorker("def sum_evens(x): return 12", tests, {
      workerFactory: () => fakeWorker,
      timeoutMs: 2000,
    });
    expect(res.ok).toBe(true);
    expect(res.stdout).toBe("12\n");
    expect(res.testResults[0]?.passed).toBe(true);
    expect(terminated).toHaveBeenCalledOnce();
  });

  it("terminates Python worker cleanly on timeout", async () => {
    const terminated = vi.fn();
    const hangingWorker: WorkerLike = {
      onmessage: null,
      onerror: null,
      terminate: terminated,
      postMessage() {
        // intentionally never responds
      },
    };

    const res = await runPythonInWorker("while True: pass", [], {
      workerFactory: () => hangingWorker,
      timeoutMs: 25,
    });
    expect(res.ok).toBe(false);
    expect(res.timedOut).toBe(true);
    expect(res.runtimeError).toContain("timed out");
    expect(terminated).toHaveBeenCalledOnce();
  });
});
