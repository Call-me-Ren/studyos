"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  BookOpen,
  CheckCircle2,
  Code2,
  Headphones,
  Lightbulb,
  Mic,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Terminal,
  Timer,
  XCircle,
} from "lucide-react";
import { getSetting } from "@/lib/db";
import {
  DEFAULT_GEMINI_MODEL,
  evaluateIeltsSpeaking,
  gradeIeltsWriting,
  type GeminiModelId,
  type IeltsSpeakingFeedback,
  type IeltsWritingFeedback,
} from "@/lib/geminiClient";
import type { Locale } from "@/lib/preferences";
import {
  countWords,
  gradePracticeMcqs,
  runPythonInWorker,
  type McqGradeSummary,
  type PythonExecutionResult,
} from "@/lib/practice";
import { savePracticeSubmission } from "@/lib/store";
import { getAllTrackPacks } from "@/lib/tracks";
import type { PracticeExercise, PracticeSubmission, Profile } from "@/types/generated";

interface PracticeViewProps {
  locale: Locale;
  profile: Profile;
  submissions: PracticeSubmission[];
  initialMode?: PracticeMode;
  initialExerciseId?: string;
}

type PracticeMode = "python" | "ielts";

export function PracticeView({
  locale,
  profile,
  submissions,
  initialMode,
  initialExerciseId,
}: PracticeViewProps) {
  const t = useTranslations("practice");
  const packs = useMemo(() => getAllTrackPacks(), []);

  const pythonExercises = useMemo(
    () =>
      packs
        .find((p) => p.track.id === "python")
        ?.exercises.filter((e) => e.kind === "python-code") ?? [],
    [packs],
  );

  const ieltsExercises = useMemo(
    () =>
      packs
        .find((p) => p.track.id === "ielts")
        ?.exercises.filter((e) => e.kind !== "python-code") ?? [],
    [packs],
  );

  const [mode, setMode] = useState<PracticeMode>(initialMode ?? "python");
  const [selectedPyId, setSelectedPyId] = useState<string>(() => {
    if (initialMode === "python" && initialExerciseId) {
      const match = pythonExercises.find((e) => e.id === initialExerciseId);
      if (match) return match.id;
    }
    return pythonExercises[0]?.id ?? "";
  });
  const [selectedIeltsId, setSelectedIeltsId] = useState<string>(() => {
    if (initialMode === "ielts" && initialExerciseId) {
      const match = ieltsExercises.find((e) => e.id === initialExerciseId);
      if (match) return match.id;
    }
    return ieltsExercises[0]?.id ?? "";
  });

  const activePy: PracticeExercise | undefined =
    pythonExercises.find((e) => e.id === selectedPyId) ?? pythonExercises[0];
  const activeIelts: PracticeExercise | undefined =
    ieltsExercises.find((e) => e.id === selectedIeltsId) ?? ieltsExercises[0];

  // Python lab state
  const [codeDraft, setCodeDraft] = useState<string>(activePy?.starterCode ?? "");
  const [showHint, setShowHint] = useState(false);
  const [pyRunning, setPyRunning] = useState(false);
  const [pyResult, setPyResult] = useState<PythonExecutionResult | null>(null);
  const [pySavedMsg, setPySavedMsg] = useState(false);

  // IELTS practice state
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [mcqSummary, setMcqSummary] = useState<McqGradeSummary | null>(null);
  const [writingText, setWritingText] = useState("");
  const [showTranscript, setShowTranscript] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ieltsSavedMsg, setIeltsSavedMsg] = useState(false);
  const [writingAiBusy, setWritingAiBusy] = useState(false);
  const [writingAiResult, setWritingAiResult] = useState<IeltsWritingFeedback | null>(null);
  const [writingAiError, setWritingAiError] = useState<string | null>(null);

  // Speaking AI studio state
  const [speakingPromptIdx, setSpeakingPromptIdx] = useState(0);
  const [speakingTranscript, setSpeakingTranscript] = useState("");
  const [speakingAudioBase64, setSpeakingAudioBase64] = useState<string | null>(null);
  const [speakingMimeType, setSpeakingMimeType] = useState<string>("audio/webm");
  const [recording, setRecording] = useState(false);
  const [recorderInstance, setRecorderInstance] = useState<MediaRecorder | null>(null);
  const [speakingAiBusy, setSpeakingAiBusy] = useState(false);
  const [speakingAiResult, setSpeakingAiResult] = useState<IeltsSpeakingFeedback | null>(null);
  const [speakingAiError, setSpeakingAiError] = useState<string | null>(null);

  // Elapsed timer for active exercise
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const handle = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(handle);
  }, [timerRunning]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const selectPythonExercise = (ex: PracticeExercise) => {
    setSelectedPyId(ex.id);
    setCodeDraft(ex.starterCode ?? "");
    setShowHint(false);
    setPyResult(null);
    setPySavedMsg(false);
    setElapsedSec(0);
  };

  const selectIeltsExercise = (ex: PracticeExercise) => {
    setSelectedIeltsId(ex.id);
    setMcqAnswers({});
    setMcqSummary(null);
    setWritingText("");
    setShowTranscript(false);
    setIeltsSavedMsg(false);
    setElapsedSec(0);
    setTimerRunning(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const handleRunPython = async () => {
    if (!activePy || pyRunning) return;
    setPyRunning(true);
    setPySavedMsg(false);
    const res = await runPythonInWorker(codeDraft, activePy.testCases ?? [], {
      timeoutMs: 10000,
    });
    setPyResult(res);
    setPyRunning(false);
  };

  const handleSavePython = async () => {
    if (!activePy) return;
    const total = activePy.testCases?.length ?? 0;
    const passed = pyResult
      ? pyResult.testResults.filter((r) => r.passed).length
      : 0;
    const pct = total > 0 ? Math.round((passed / total) * 1000) / 10 : pyResult?.ok ? 100 : 0;

    await savePracticeSubmission({
      trackId: "python",
      exerciseId: activePy.id,
      kind: "python-code",
      durationSeconds: Math.max(60, elapsedSec),
      codeAnswer: codeDraft,
      passedTests: passed,
      totalTests: total,
      scorePercent: pct,
      profile,
    });
    setPySavedMsg(true);
  };

  const handleGradeIeltsMcq = async () => {
    if (!activeIelts) return;
    const summary = gradePracticeMcqs(activeIelts.questions ?? [], mcqAnswers);
    setMcqSummary(summary);
    setTimerRunning(false);
    await savePracticeSubmission({
      trackId: "ielts",
      exerciseId: activeIelts.id,
      kind: activeIelts.kind,
      durationSeconds: Math.max(60, elapsedSec),
      mcqAnswers,
      passedTests: summary.correctCount,
      totalTests: summary.totalCount,
      scorePercent: summary.scorePercent,
      profile,
    });
    setIeltsSavedMsg(true);
  };

  const handleSaveWriting = async () => {
    if (!activeIelts) return;
    const wc = countWords(writingText);
    const target = activeIelts.wordTargetMin ?? 150;
    const pct = Math.min(100, Math.round((wc / target) * 100));
    setTimerRunning(false);
    await savePracticeSubmission({
      trackId: "ielts",
      exerciseId: activeIelts.id,
      kind: "ielts-writing",
      durationSeconds: Math.max(60, elapsedSec),
      writingText,
      wordCount: wc,
      scorePercent: pct,
      aiFeedback: writingAiResult ? JSON.stringify(writingAiResult) : null,
      profile,
    });
    setIeltsSavedMsg(true);
  };

  const handleGradeWritingAi = async () => {
    if (!activeIelts || writingAiBusy || !writingText.trim()) return;
    setWritingAiBusy(true);
    setWritingAiError(null);
    try {
      const [apiKey, model] = await Promise.all([
        getSetting("geminiApiKey"),
        getSetting("geminiModel"),
      ]);
      const feedback = await gradeIeltsWriting({
        apiKey: apiKey ?? "",
        model: (model as GeminiModelId | undefined) ?? DEFAULT_GEMINI_MODEL,
        prompt: `${activeIelts.title.en}\n${activeIelts.passage ?? ""}`,
        essay: writingText,
        taskType: activeIelts.writingTaskType ?? "task2",
        locale,
      });
      setWritingAiResult(feedback);
    } catch (err) {
      setWritingAiError(err instanceof Error ? err.message : "Gemini grading failed.");
    } finally {
      setWritingAiBusy(false);
    }
  };

  const speakingPrompts = [
    "Part 1: How do you organize your daily study schedule between work and learning?",
    "Part 2: Describe a technical skill you decided to learn recently and explain why it matters to your future.",
    "Part 3: Do self-paced digital platforms make traditional classrooms obsolete, or do both play complementary roles?",
  ];

  const handleToggleRecording = async () => {
    if (recording && recorderInstance) {
      recorderInstance.stop();
      setRecording(false);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setSpeakingAiError(t("micUnavailable"));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        const buf = await blob.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let bin = "";
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        setSpeakingAudioBase64(btoa(bin));
        setSpeakingMimeType(blob.type || "audio/webm");
      };
      rec.start();
      setRecorderInstance(rec);
      setRecording(true);
      setSpeakingAiError(null);
    } catch {
      setSpeakingAiError(t("micUnavailable"));
    }
  };

  const handleGradeSpeakingAi = async () => {
    if (speakingAiBusy) return;
    setSpeakingAiBusy(true);
    setSpeakingAiError(null);
    try {
      const [apiKey, model] = await Promise.all([
        getSetting("geminiApiKey"),
        getSetting("geminiModel"),
      ]);
      const feedback = await evaluateIeltsSpeaking({
        apiKey: apiKey ?? "",
        model: (model as GeminiModelId | undefined) ?? DEFAULT_GEMINI_MODEL,
        question: speakingPrompts[speakingPromptIdx] ?? speakingPrompts[0],
        locale,
        audioBase64: speakingAudioBase64 ?? undefined,
        audioMimeType: speakingMimeType,
        transcriptOverride: speakingTranscript.trim() || undefined,
      });
      setSpeakingAiResult(feedback);
    } catch (err) {
      setSpeakingAiError(err instanceof Error ? err.message : "Speaking evaluation failed.");
    } finally {
      setSpeakingAiBusy(false);
    }
  };

  const handleSpeakAudio = () => {
    if (!activeIelts?.speechText || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(activeIelts.speechText);
    utter.lang = "en-GB";
    utter.rate = speechRate;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleStopAudio = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const completedIds = useMemo(() => {
    const map = new Map<string, PracticeSubmission>();
    for (const sub of submissions) {
      if (sub.deleted) continue;
      const prev = map.get(sub.exerciseId);
      if (!prev || sub.submittedAt > prev.submittedAt) {
        map.set(sub.exerciseId, sub);
      }
    }
    return map;
  }, [submissions]);

  const sortedSubmissions = useMemo(
    () =>
      [...submissions]
        .filter((s) => !s.deleted)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
        .slice(0, 8),
    [submissions],
  );

  const wordCount = countWords(writingText);
  const minsFormatted = `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(
    elapsedSec % 60,
  ).padStart(2, "0")}`;

  return (
    <div className="space-y-6" data-testid="practice-view">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-1">
          <button
            type="button"
            data-testid="practice-mode-python"
            onClick={() => setMode("python")}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
              mode === "python"
                ? "bg-[var(--color-track-python)] text-white"
                : "text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
            }`}
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            <span>{t("pythonTab")}</span>
          </button>
          <button
            type="button"
            data-testid="practice-mode-ielts"
            onClick={() => setMode("ielts")}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
              mode === "ielts"
                ? "bg-[var(--color-track-ielts)] text-white"
                : "text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>{t("ieltsTab")}</span>
          </button>
        </div>
      </div>

      {mode === "python" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Exercise List */}
          <aside className="min-w-0 space-y-2 lg:col-span-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              {t("pythonExercises")}
            </h2>
            <div className="space-y-2" data-testid="python-exercise-list">
              {pythonExercises.map((ex) => {
                const selected = activePy?.id === ex.id;
                const prev = completedIds.get(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    data-testid={`exercise-item-${ex.id}`}
                    onClick={() => selectPythonExercise(ex)}
                    className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                      selected
                        ? "border-[var(--color-track-python)] bg-[var(--color-card)] ring-1 ring-[var(--color-track-python)]"
                        : "border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[var(--color-muted)] px-2 py-0.5 font-mono text-xs font-semibold">
                        {ex.level}
                      </span>
                      {prev ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {Math.round(prev.scorePercent ?? 0)}%
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--color-muted-foreground)]">
                          ~{ex.estMinutes}m
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold">{ex.title[locale]}</p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Python Workspace */}
          {activePy ? (
            <section className="min-w-0 space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{activePy.title[locale]}</h2>
                  <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
                    {activePy.instructions[locale]}
                  </p>
                </div>

                {activePy.solutionHint ? (
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 text-xs font-medium hover:bg-[var(--color-muted)]"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    <span>{t("toggleHint")}</span>
                  </button>
                ) : null}
              </div>

              {showHint && activePy.solutionHint ? (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs">
                  {activePy.solutionHint[locale]}
                </div>
              ) : null}

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--color-muted-foreground)]">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    main.py (Pyodide)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCodeDraft(activePy.starterCode ?? "");
                      setPyResult(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-[var(--color-foreground)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("resetCode")}</span>
                  </button>
                </div>
                <textarea
                  data-testid="python-code-editor"
                  value={codeDraft}
                  onChange={(e) => setCodeDraft(e.target.value)}
                  rows={10}
                  spellCheck={false}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-slate-950 p-4 font-mono text-sm leading-relaxed text-slate-100 focus:border-[var(--color-track-python)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="python-run-btn"
                  disabled={pyRunning}
                  onClick={handleRunPython}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-track-python)] px-5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{pyRunning ? t("running") : t("runAndTest")}</span>
                </button>

                <button
                  type="button"
                  data-testid="python-save-btn"
                  onClick={handleSavePython}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-4 text-sm font-semibold hover:bg-[var(--color-muted)]"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{t("saveSubmission")}</span>
                </button>

                {pySavedMsg ? (
                  <span
                    data-testid="python-saved-badge"
                    className="text-xs font-semibold text-emerald-600"
                  >
                    {t("savedAndLogged")}
                  </span>
                ) : null}
              </div>

              {/* Output & Tests Panel */}
              <div
                data-testid="python-output-panel"
                className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
                  {t("outputAndTests")}
                </p>

                {!pyResult ? (
                  <p className="text-xs text-[var(--color-muted-foreground)]">{t("pyodideHint")}</p>
                ) : (
                  <div className="space-y-3">
                    {pyResult.runtimeError ? (
                      <pre className="overflow-x-auto rounded-lg bg-rose-500/10 p-3 font-mono text-xs text-rose-600 dark:text-rose-400">
                        {pyResult.runtimeError}
                      </pre>
                    ) : null}

                    {pyResult.stdout ? (
                      <div>
                        <span className="text-[11px] font-semibold text-[var(--color-muted-foreground)]">
                          stdout
                        </span>
                        <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-emerald-300">
                          {pyResult.stdout}
                        </pre>
                      </div>
                    ) : null}

                    {pyResult.testResults.length > 0 ? (
                      <ul className="space-y-1.5">
                        {(activePy.testCases ?? []).map((tc) => {
                          const res = pyResult.testResults.find((r) => r.id === tc.id);
                          const passed = Boolean(res?.passed);
                          return (
                            <li
                              key={tc.id}
                              className="flex items-start gap-2 rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs"
                            >
                              {passed ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                              )}
                              <div>
                                <p className="font-medium">{tc.description[locale]}</p>
                                {res?.error ? (
                                  <p className="mt-0.5 font-mono text-[11px] text-rose-500">
                                    {res.error}
                                  </p>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                )}
              </div>
            </section>
          ) : null}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* IELTS Exercise Picker */}
            <aside className="min-w-0 space-y-2 lg:col-span-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              {t("ieltsExercises")}
            </h2>
            <div className="space-y-2" data-testid="ielts-exercise-list">
              {ieltsExercises.map((ex) => {
                const selected = activeIelts?.id === ex.id;
                const prev = completedIds.get(ex.id);
                const SkillIcon =
                  ex.kind === "ielts-listening"
                    ? Headphones
                    : ex.kind === "ielts-writing"
                      ? PenLine
                      : BookOpen;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    data-testid={`exercise-item-${ex.id}`}
                    onClick={() => selectIeltsExercise(ex)}
                    className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                      selected
                        ? "border-[var(--color-track-ielts)] bg-[var(--color-card)] ring-1 ring-[var(--color-track-ielts)]"
                        : "border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--color-muted)] px-2 py-0.5 text-xs font-semibold">
                        <SkillIcon className="h-3 w-3" aria-hidden="true" />
                        {ex.kind.replace("ielts-", "").toUpperCase()}
                      </span>
                      {prev ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {Math.round(prev.scorePercent ?? 0)}%
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--color-muted-foreground)]">
                          ~{ex.estMinutes}m
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold">{ex.title[locale]}</p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* IELTS Workspace */}
          {activeIelts ? (
            <section className="min-w-0 space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{activeIelts.title[locale]}</h2>
                  <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
                    {activeIelts.instructions[locale]}
                  </p>
                </div>

                {/* Practice Timer */}
                <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-1.5">
                  <Timer className="h-4 w-4 text-[var(--color-track-ielts)]" aria-hidden="true" />
                  <span className="font-mono text-sm font-bold">{minsFormatted}</span>
                  <span className="text-xs text-[var(--color-muted-foreground)]">
                    / {activeIelts.estMinutes}:00
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex min-h-[32px] cursor-pointer items-center rounded-lg bg-[var(--color-muted)] px-2 text-xs font-medium"
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {/* Listening Player */}
              {activeIelts.kind === "ielts-listening" && activeIelts.speechText ? (
                <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="listening-play-btn"
                      onClick={handleSpeakAudio}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-track-ielts)] px-4 text-sm font-semibold text-white"
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      <span>{isSpeaking ? t("replayAudio") : t("playAudio")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStopAudio}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-border)] px-3 text-sm"
                    >
                      <Square className="h-4 w-4" aria-hidden="true" />
                      <span>{t("stopAudio")}</span>
                    </button>
                    <select
                      aria-label={t("playbackSpeed")}
                      value={speechRate}
                      onChange={(e) => setSpeechRate(Number(e.target.value))}
                      className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold"
                    >
                      <option value={0.85}>0.85x</option>
                      <option value={1}>1.0x</option>
                      <option value={1.15}>1.15x</option>
                    </select>
                    {activeIelts.transcript ? (
                      <button
                        type="button"
                        onClick={() => setShowTranscript((v) => !v)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-[var(--color-border)] px-3 text-xs font-medium hover:bg-[var(--color-muted)]"
                      >
                        {showTranscript ? t("hideTranscript") : t("showTranscript")}
                      </button>
                    ) : null}
                  </div>
                  {showTranscript && activeIelts.transcript ? (
                    <p className="rounded-lg bg-[var(--color-card)] p-3 text-sm leading-relaxed">
                      {activeIelts.transcript}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Reading / Writing Prompt Passage */}
              {activeIelts.passage ? (
                <article className="max-h-72 overflow-y-auto whitespace-pre-line rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-sm leading-relaxed">
                  {activeIelts.passage}
                </article>
              ) : null}

              {/* Writing Editor */}
              {activeIelts.kind === "ielts-writing" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      data-testid="writing-word-count"
                      className={`rounded-full px-3 py-1 font-semibold ${
                        wordCount >= (activeIelts.wordTargetMin ?? 150)
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {t("wordCountLabel", {
                        count: wordCount,
                        target: activeIelts.wordTargetMin ?? 150,
                      })}
                    </span>
                  </div>
                  <textarea
                    data-testid="ielts-writing-editor"
                    value={writingText}
                    onChange={(e) => setWritingText(e.target.value)}
                    rows={11}
                    placeholder={t("writingPlaceholder")}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-sm leading-relaxed focus:border-[var(--color-track-ielts)] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-testid="ielts-save-writing-btn"
                      disabled={wordCount === 0}
                      onClick={handleSaveWriting}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-track-ielts)] px-5 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>{t("saveWriting")}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="ielts-ai-grade-btn"
                      disabled={writingAiBusy || wordCount === 0}
                      onClick={() => void handleGradeWritingAi()}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-4 text-sm font-semibold hover:bg-[var(--color-muted)] disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                      <span>{writingAiBusy ? t("aiGrading") : t("gradeWritingAi")}</span>
                    </button>
                    {ieltsSavedMsg ? (
                      <span
                        data-testid="ielts-saved-badge"
                        className="text-xs font-semibold text-emerald-600"
                      >
                        {t("savedAndLogged")}
                      </span>
                    ) : null}
                  </div>
                  {writingAiError ? (
                    <p className="text-xs font-semibold text-rose-500">{writingAiError}</p>
                  ) : null}
                  {writingAiResult ? (
                    <div
                      data-testid="ielts-ai-scorecard"
                      className="space-y-3 rounded-xl border border-[var(--color-track-ielts)]/40 bg-[var(--color-background)] p-4 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">{t("aiWritingScorecard")}</span>
                        <span className="rounded-full bg-[var(--color-track-ielts)] px-3 py-0.5 font-mono text-xs font-bold text-white">
                          Band {writingAiResult.overallBand}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                        <div className="rounded-lg border border-[var(--color-border)] p-2">
                          <span className="text-[var(--color-muted-foreground)]">TA/TR:</span>{" "}
                          <strong className="font-mono">{writingAiResult.taskResponse}</strong>
                        </div>
                        <div className="rounded-lg border border-[var(--color-border)] p-2">
                          <span className="text-[var(--color-muted-foreground)]">CC:</span>{" "}
                          <strong className="font-mono">{writingAiResult.coherenceCohesion}</strong>
                        </div>
                        <div className="rounded-lg border border-[var(--color-border)] p-2">
                          <span className="text-[var(--color-muted-foreground)]">LR:</span>{" "}
                          <strong className="font-mono">{writingAiResult.lexicalResource}</strong>
                        </div>
                        <div className="rounded-lg border border-[var(--color-border)] p-2">
                          <span className="text-[var(--color-muted-foreground)]">GRA:</span>{" "}
                          <strong className="font-mono">{writingAiResult.grammaticalRange}</strong>
                        </div>
                      </div>
                      <div className="grid gap-2 text-xs sm:grid-cols-2">
                        <div>
                          <p className="font-semibold text-emerald-600">{t("aiStrengths")}</p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            {writingAiResult.strengths.map((s, idx) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-amber-600">{t("aiImprovements")}</p>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            {writingAiResult.improvements.map((s, idx) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      <p className="rounded-lg bg-[var(--color-muted)] px-3 py-2 text-xs">
                        <strong>{t("aiUpgrade")}:</strong> {writingAiResult.upgradedSentence}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : (
                /* Reading / Listening MCQs */
                <div className="space-y-4">
                  {(activeIelts.questions ?? []).map((q, idx) => {
                    const chosen = mcqAnswers[q.id];
                    const graded = mcqSummary?.results.find((r) => r.id === q.id);
                    return (
                      <div
                        key={q.id}
                        className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4"
                      >
                        <p className="text-sm font-semibold">
                          {idx + 1}. {q.prompt[locale]}
                        </p>
                        <div className="space-y-1.5">
                          {q.options.map((opt, optIdx) => {
                            const selected = chosen === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                data-testid={`mcq-${q.id}-opt-${optIdx}`}
                                onClick={() =>
                                  setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                }
                                className={`flex min-h-[44px] w-full cursor-pointer items-center rounded-lg border px-3 text-left text-sm transition-colors ${
                                  selected
                                    ? "border-[var(--color-track-ielts)] bg-[var(--color-track-ielts)]/10 font-semibold"
                                    : "border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted)]"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {graded ? (
                          <div className="pt-1 text-xs">
                            <p
                              className={`font-semibold ${
                                graded.correct ? "text-emerald-600" : "text-rose-500"
                              }`}
                            >
                              {graded.correct ? t("answerCorrect") : t("answerIncorrect")}
                            </p>
                            {q.explanation ? (
                              <p className="mt-0.5 text-[var(--color-muted-foreground)]">
                                {q.explanation[locale]}
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-testid="ielts-grade-btn"
                      onClick={handleGradeIeltsMcq}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-track-ielts)] px-5 text-sm font-semibold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t("gradeAndSave")}</span>
                    </button>
                    {mcqSummary ? (
                      <span
                        data-testid="ielts-score-badge"
                        className="text-sm font-bold text-emerald-600"
                      >
                        {mcqSummary.correctCount} / {mcqSummary.totalCount} ({mcqSummary.scorePercent}%)
                      </span>
                    ) : null}
                    {ieltsSavedMsg ? (
                      <span className="text-xs text-[var(--color-muted-foreground)]">
                        {t("savedAndLogged")}
                      </span>
                    ) : null}
                  </div>
                </div>
              )}
            </section>
          ) : null}
          </div>

          {/* Speaking AI Studio */}
          <section className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mic className="h-5 w-5 text-[var(--color-track-ielts)]" aria-hidden="true" />
                <h2 className="text-base font-bold">{t("speakingStudioTitle")}</h2>
              </div>
              <select
                value={speakingPromptIdx}
                onChange={(e) => setSpeakingPromptIdx(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-xs font-medium sm:w-auto sm:max-w-md"
              >
                {speakingPrompts.map((p, idx) => (
                  <option key={idx} value={idx}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleToggleRecording()}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold ${
                  recording
                    ? "bg-rose-600 text-white"
                    : "border border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-muted)]"
                }`}
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>{recording ? t("stopRecording") : t("startRecording")}</span>
              </button>
              {speakingAudioBase64 ? (
                <span className="text-xs font-semibold text-emerald-600">
                  {t("audioReady")}
                </span>
              ) : null}
              <button
                type="button"
                data-testid="speaking-ai-grade-btn"
                disabled={speakingAiBusy || (!speakingAudioBase64 && !speakingTranscript.trim())}
                onClick={() => void handleGradeSpeakingAi()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-track-ielts)] px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{speakingAiBusy ? t("aiGrading") : t("gradeSpeakingAi")}</span>
              </button>
            </div>

            <textarea
              data-testid="speaking-transcript-input"
              rows={3}
              value={speakingTranscript}
              onChange={(e) => setSpeakingTranscript(e.target.value)}
              placeholder={t("speakingTranscriptPlaceholder")}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3 text-sm"
            />

            {speakingAiError ? (
              <p className="text-xs font-semibold text-rose-500">{speakingAiError}</p>
            ) : null}

            {speakingAiResult ? (
              <div
                data-testid="speaking-ai-scorecard"
                className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">
                    FC: {speakingAiResult.fluencyCoherence} · LR: {speakingAiResult.lexicalResource}{" "}
                    · GRA: {speakingAiResult.grammaticalRange} · P: {speakingAiResult.pronunciation}
                  </span>
                  <span className="rounded-full bg-[var(--color-track-ielts)] px-2.5 py-0.5 font-mono font-bold text-white">
                    Band {speakingAiResult.overallBand}
                  </span>
                </div>
                <p>
                  <strong>Transcript:</strong> {speakingAiResult.transcript}
                </p>
                <p>
                  <strong>{t("aiUpgrade")}:</strong> {speakingAiResult.sampleUpgrade}
                </p>
              </div>
            ) : null}
          </section>
        </div>
      )}

      {/* Recent Submissions */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <h2 className="text-base font-bold">{t("recentSubmissions")}</h2>
        {sortedSubmissions.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">{t("noSubmissions")}</p>
        ) : (
          <div className="mt-3 space-y-2" data-testid="practice-history">
            {sortedSubmissions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3.5 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--color-muted)] px-2 py-0.5 font-mono text-xs uppercase">
                    {s.kind}
                  </span>
                  <span className="font-medium">{s.exerciseId}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-[var(--color-muted-foreground)]">
                  {s.wordCount !== null && s.wordCount !== undefined ? (
                    <span>{s.wordCount} words</span>
                  ) : null}
                  {s.scorePercent !== null && s.scorePercent !== undefined ? (
                    <span className="font-semibold text-emerald-600">
                      {Math.round(s.scorePercent)}%
                    </span>
                  ) : null}
                  <span>{new Date(s.submittedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
