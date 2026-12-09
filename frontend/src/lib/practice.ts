import { createUlid } from "./ulid";
import type {
  PracticeExercise,
  PracticeQuestion,
  PracticeSubmission,
  PythonTestCase,
} from "@/types/generated";

export interface PythonTestResult {
  id: string;
  passed: boolean;
  error: string | null;
}

export interface PythonExecutionResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  runtimeError: string | null;
  testResults: PythonTestResult[];
  timedOut?: boolean;
}

export interface McqGradeSummary {
  correctCount: number;
  totalCount: number;
  scorePercent: number;
  results: Array<{
    id: string;
    selectedIndex: number | undefined;
    correctIndex: number;
    correct: boolean;
  }>;
}

export interface WorkerLike {
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage: (data: unknown) => void;
  terminate: () => void;
}

export type WorkerFactory = () => WorkerLike;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function gradePracticeMcqs(
  questions: PracticeQuestion[],
  answers: Record<string, number>,
): McqGradeSummary {
  if (questions.length === 0) {
    return { correctCount: 0, totalCount: 0, scorePercent: 0, results: [] };
  }
  let correctCount = 0;
  const results = questions.map((q) => {
    const selectedIndex = answers[q.id];
    const correct = selectedIndex === q.correctIndex;
    if (correct) correctCount += 1;
    return {
      id: q.id,
      selectedIndex,
      correctIndex: q.correctIndex,
      correct,
    };
  });
  const scorePercent = Math.round((correctCount / questions.length) * 1000) / 10;
  return {
    correctCount,
    totalCount: questions.length,
    scorePercent,
    results,
  };
}

export function buildPracticeSubmission(input: {
  id?: string;
  trackId: string;
  exerciseId: string;
  kind: PracticeExercise["kind"];
  durationSeconds: number;
  codeAnswer?: string | null;
  writingText?: string | null;
  wordCount?: number | null;
  mcqAnswers?: Record<string, number>;
  passedTests?: number | null;
  totalTests?: number | null;
  scorePercent?: number | null;
  aiFeedback?: string | null;
  now?: Date;
}): PracticeSubmission {
  const nowIso = (input.now ?? new Date()).toISOString();
  return {
    schemaVersion: 1,
    id: input.id ?? createUlid(),
    createdAt: nowIso,
    updatedAt: nowIso,
    deleted: false,
    trackId: input.trackId,
    exerciseId: input.exerciseId,
    kind: input.kind,
    submittedAt: nowIso,
    durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
    codeAnswer: input.codeAnswer ?? null,
    writingText: input.writingText ?? null,
    wordCount: input.wordCount ?? null,
    mcqAnswers: input.mcqAnswers ?? {},
    passedTests: input.passedTests ?? null,
    totalTests: input.totalTests ?? null,
    scorePercent: input.scorePercent ?? null,
    aiFeedback: input.aiFeedback ?? null,
  };
}

export function defaultPyodideWorkerFactory(): WorkerLike {
  const basePath =
    typeof window !== "undefined" && window.location.pathname.startsWith("/studyos")
      ? "/studyos"
      : "";
  return new Worker(`${basePath}/pyodide-worker.js`);
}

export function runPythonInWorker(
  code: string,
  testCases: PythonTestCase[],
  options: {
    timeoutMs?: number;
    workerFactory?: WorkerFactory;
  } = {},
): Promise<PythonExecutionResult> {
  const timeoutMs = options.timeoutMs ?? 10000;
  const factory = options.workerFactory ?? defaultPyodideWorkerFactory;
  const runId = createUlid();

  return new Promise((resolve) => {
    let settled = false;
    const worker = factory();
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      resolve({
        ok: false,
        stdout: "",
        stderr: "",
        runtimeError: `Execution timed out after ${Math.round(timeoutMs / 1000)}s.`,
        testResults: [],
        timedOut: true,
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent) => {
      const payload = event.data as Partial<PythonExecutionResult> & { runId?: string };
      if (payload?.runId && payload.runId !== runId) return;
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve({
        ok: Boolean(payload?.ok),
        stdout: payload?.stdout ?? "",
        stderr: payload?.stderr ?? "",
        runtimeError: payload?.runtimeError ?? null,
        testResults: payload?.testResults ?? [],
      });
    };

    worker.onerror = (event: ErrorEvent) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve({
        ok: false,
        stdout: "",
        stderr: "",
        runtimeError: event.message || "Python worker failed.",
        testResults: [],
      });
    };

    worker.postMessage({
      runId,
      code,
      testCases: testCases.map((tc) => ({
        id: tc.id,
        assertionCode: tc.assertionCode,
      })),
    });
  });
}
