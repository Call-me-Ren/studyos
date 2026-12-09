"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { BarChart3, BookMarked, Bot, CalendarCheck, ClipboardCheck, Code2, Compass, FileText, HelpCircle, Languages, Layers, Menu, Moon, Search, Settings, Sparkles, Sun, Timer, X } from "lucide-react";
import enMessages from "../../messages/en.json";
import viMessages from "../../messages/vi.json";
import { getStudyDate } from "@/lib/dates";
import { db, loadPreference, savePreference } from "@/lib/db";
import {
  computeRemainingSeconds,
  createInitialPomodoroState,
  formatClockSeconds,
  loadPersistedPomodoro,
  pausePomodoro,
  resetPomodoro,
  savePersistedPomodoro,
  startPomodoro,
  type PomodoroMode,
  type PomodoroState,
} from "@/lib/pomodoro";
import {
  DEFAULT_PREFERENCES,
  normalizeLocale,
  normalizeTheme,
  toggleLocale,
  toggleTheme,
  type Locale,
  type ThemeMode,
} from "@/lib/preferences";
import { DEFAULT_PROFILE, updateMilestoneStatus } from "@/lib/store";
import { resolveTaskStudyAction } from "@/lib/studyLaunch";
import type { Profile, RoadmapData, RoadmapTaskTemplate } from "@/types/generated";
import { StudyOSErrorBoundary } from "./error-boundary";
import { CommandPalette, type CommandItem } from "./views/command-palette";
import { DashboardView } from "./views/dashboard-view";
import { FlashcardsView } from "./views/flashcards-view";
import { NotesView } from "./views/notes-view";
import { OnboardingModal } from "./views/onboarding-modal";
import { PlacementView } from "./views/placement-view";
import { PracticeView } from "./views/practice-view";
import { ResourcesView } from "./views/resources-view";
import { RoadmapView } from "./views/roadmap-view";
import { SettingsView } from "./views/settings-view";
import { TodayView } from "./views/today-view";
import { TutorView } from "./views/tutor-view";

type TabId =
  | "today"
  | "dashboard"
  | "roadmap"
  | "flashcards"
  | "notes"
  | "practice"
  | "tutor"
  | "placement"
  | "resources"
  | "settings";

const MESSAGES = {
  vi: viMessages,
  en: enMessages,
} as const;

interface ShellProps {
  locale: Locale;
  theme: ThemeMode;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
}

function StudyOSShell({ locale, theme, onToggleLocale, onToggleTheme }: ShellProps) {
  const t = useTranslations();
  const [activeTab, setActiveTab] = useState<TabId>("today");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [launchPractice, setLaunchPractice] = useState<{
    mode: "python" | "ielts";
    exerciseId?: string;
    nonce: number;
  }>({ mode: "python", nonce: 0 });
  const [launchFlashTrack, setLaunchFlashTrack] = useState<string | undefined>(undefined);
  const [pomodoro, setPomodoro] = useState<PomodoroState>(() => createInitialPomodoroState(25, "ielts"));
  const [pomoHydrated, setPomoHydrated] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const onboardingState = useLiveQuery(async () => {
    if (!db) return { loaded: true, onboarded: true };
    const [flag, prof] = await Promise.all([
      db.settings.get("onboarded"),
      db.profiles.get("me"),
    ]);
    return { loaded: true, onboarded: Boolean(flag || prof) };
  }, []);

  const profileRow = useLiveQuery(() => (db ? db.profiles.get("me") : undefined), []);
  const enrollments = useLiveQuery(() => (db ? db.enrollments.toArray() : []), []) ?? [];
  const roadmapRows = useLiveQuery(() => (db ? db.roadmaps.toArray() : []), []);
  const logs = useLiveQuery(() => (db ? db.dailyLogs.toArray() : []), []) ?? [];
  const decks = useLiveQuery(() => (db ? db.flashcardDecks.toArray() : []), []) ?? [];
  const notes = useLiveQuery(() => (db ? db.notes.toArray() : []), []) ?? [];
  const practiceSubmissions =
    useLiveQuery(() => (db ? db.practiceSubmissions.toArray() : []), []) ?? [];
  const achRow = useLiveQuery(() => (db ? db.achievements.get("me") : undefined), []);
  const lastSyncRow = useLiveQuery(() => (db ? db.settings.get("lastSyncAt") : undefined), []);

  const profile: Profile = useMemo(() => {
    if (!profileRow) return { ...DEFAULT_PROFILE, locale, theme };
    const { key: _k, updatedAt: _u, ...rest } = profileRow;
    void _k;
    void _u;
    return rest;
  }, [profileRow, locale, theme]);

  const roadmapsByTrack = useMemo(() => {
    const map: Record<string, RoadmapData | undefined> = {};
    for (const r of roadmapRows ?? []) map[r.trackId] = r;
    return map;
  }, [roadmapRows]);

  const todayDate = getStudyDate(new Date(), profile.timezone, profile.dayCutoffHour);
  const todayLog = logs.find((l) => l.date === todayDate);

  // Hydrate Pomodoro from localStorage once on mount so reload/tab-switch preserves running timer
  useEffect(() => {
    const loaded = loadPersistedPomodoro(25, "ielts");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate client-only wall-clock timer without SSR mismatch
    setPomodoro(loaded);
    setNowMs(Date.now());
    setPomoHydrated(true);
  }, []);

  useEffect(() => {
    if (!pomoHydrated) return;
    savePersistedPomodoro(pomodoro);
  }, [pomodoro, pomoHydrated]);

  useEffect(() => {
    if (!pomodoro.running) return;
    const handle = window.setInterval(() => {
      const ts = Date.now();
      setNowMs(ts);
      setPomodoro((prev) => {
        if (!prev.running) return prev;
        if (computeRemainingSeconds(prev, ts) <= 0) {
          return { ...prev, running: false, pausedSecondsLeft: 0, targetEndMs: null };
        }
        return prev;
      });
    }, 500);
    return () => window.clearInterval(handle);
  }, [pomodoro.running]);

  useEffect(() => {
    if (!pomodoro.running || !pomodoro.wakeLockActive) {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
      return;
    }
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    if (nav.wakeLock) {
      void nav.wakeLock
        .request("screen")
        .then((sentinel) => {
          wakeLockRef.current = sentinel;
        })
        .catch(() => undefined);
    }
    return () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, [pomodoro.running, pomodoro.wakeLockActive]);

  const pomoSecondsLeft = computeRemainingSeconds(pomodoro, nowMs);

  const handleTogglePomodoro = () => {
    const ts = Date.now();
    setNowMs(ts);
    setPomodoro((prev) => (prev.running ? pausePomodoro(prev, ts) : startPomodoro(prev, ts)));
  };

  const handleResetPomodoro = (nextMode?: PomodoroMode) => {
    const modeToSet = nextMode ?? pomodoro.mode;
    const secs =
      modeToSet === "focus"
        ? (profile.pomodoroMinutes ?? 25) * 60
        : (profile.breakMinutes ?? 5) * 60;
    setPomodoro((prev) => resetPomodoro(prev, modeToSet, secs));
  };

  const handleStartTaskFocus = (trackId: string, taskId: string) => {
    const ts = Date.now();
    setNowMs(ts);
    const focusSecs = (profile.pomodoroMinutes ?? 25) * 60;
    setPomodoro((prev) =>
      startPomodoro(
        {
          ...resetPomodoro(prev, "focus", focusSecs),
          selectedTrackId: trackId,
          selectedTaskId: taskId,
        },
        ts,
      ),
    );
  };

  const handleLaunchTask = (trackId: string, task: RoadmapTaskTemplate) => {
    const existing = roadmapsByTrack[trackId]?.milestones?.find(
      (m) => m.taskId === task.id && !m.deleted,
    );
    if (!existing || existing.status === "pending") {
      void updateMilestoneStatus(trackId, task.id, "in_progress", profile);
    }
    const target = resolveTaskStudyAction(trackId, task);
    if (target.kind === "flashcards") {
      setLaunchFlashTrack(target.trackId);
      setActiveTab("flashcards");
      return;
    }
    if (target.kind === "practice") {
      setLaunchPractice((prev) => ({
        mode: target.mode,
        exerciseId: target.exerciseId,
        nonce: prev.nonce + 1,
      }));
      setActiveTab("practice");
      return;
    }
    setActiveTab("placement");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (!isTyping && e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setShortcutsOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navItems: Array<{ id: TabId; label: string; icon: typeof CalendarCheck }> = [
    { id: "today", label: t("nav.today"), icon: CalendarCheck },
    { id: "dashboard", label: t("nav.dashboard"), icon: BarChart3 },
    { id: "roadmap", label: t("nav.roadmap"), icon: Compass },
    { id: "flashcards", label: t("nav.flashcards"), icon: Layers },
    { id: "notes", label: t("nav.notes"), icon: FileText },
    { id: "practice", label: t("nav.practice"), icon: Code2 },
    { id: "tutor", label: t("nav.tutor"), icon: Bot },
    { id: "placement", label: t("nav.placement"), icon: ClipboardCheck },
    { id: "resources", label: t("nav.resources"), icon: BookMarked },
    { id: "settings", label: t("nav.settings"), icon: Settings },
  ];

  const primaryMobileTabs: Array<{ id: TabId; label: string; icon: typeof CalendarCheck }> = [
    { id: "today", label: t("nav.today"), icon: CalendarCheck },
    { id: "roadmap", label: t("nav.roadmap"), icon: Compass },
    { id: "flashcards", label: t("nav.flashcards"), icon: Layers },
    { id: "notes", label: t("nav.notes"), icon: FileText },
  ];

  const moreMobileTabs: Array<{ id: TabId; label: string; icon: typeof CalendarCheck }> = [
    { id: "practice", label: t("nav.practice"), icon: Code2 },
    { id: "tutor", label: t("nav.tutor"), icon: Bot },
    { id: "dashboard", label: t("nav.dashboard"), icon: BarChart3 },
    { id: "placement", label: t("nav.placement"), icon: ClipboardCheck },
    { id: "resources", label: t("nav.resources"), icon: BookMarked },
    { id: "settings", label: t("nav.settings"), icon: Settings },
  ];

  const commandItems: CommandItem[] = [
    ...navItems.map((item) => ({
      id: `nav-${item.id}`,
      label: item.label,
      action: () => setActiveTab(item.id),
    })),
    {
      id: "toggle-locale",
      label: `${t("controls.languageLabel")} (${locale.toUpperCase()})`,
      action: onToggleLocale,
    },
    {
      id: "toggle-theme",
      label: t("controls.themeLabel"),
      action: onToggleTheme,
    },
  ];

  const needsOnboarding = Boolean(onboardingState?.loaded && !onboardingState.onboarded);

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)] lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--color-on-primary)]"
      >
        {t("controls.skipToContent")}
      </a>
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[var(--color-border)] bg-[var(--color-card)] p-4 lg:flex">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-on-primary)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-base font-bold tracking-tight">{t("app.name")}</span>
              <span className="block text-[11px] text-[var(--color-muted-foreground)]">
                {t("app.offlineReady")}
              </span>
            </div>
          </div>

          <nav aria-label="Main navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-${item.id}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--color-secondary)] font-semibold text-[var(--color-on-secondary)]"
                      : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-muted-foreground)]">
          <p className="px-2 font-medium">
            {lastSyncRow?.value ? t("controls.syncedAt") : t("controls.localOnly")}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-[var(--color-border)] bg-[var(--color-card)]/90 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold">{t("app.name")}</span>
            </div>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-xs text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("nav.searchPlaceholder")}</span>
            </button>

            <div className="flex items-center gap-2">
              {pomodoro.running && activeTab !== "today" ? (
                <button
                  type="button"
                  data-testid="topbar-pomodoro-pill"
                  onClick={() => setActiveTab("today")}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-secondary)] px-3 font-mono text-xs font-semibold text-[var(--color-on-secondary)]"
                >
                  <Timer className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                  <span>{formatClockSeconds(pomoSecondsLeft)}</span>
                </button>
              ) : null}

              <button
                type="button"
                data-testid="shortcuts-open-btn"
                aria-label={t("shortcuts.title")}
                onClick={() => setShortcutsOpen(true)}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 hover:bg-[var(--color-muted)]"
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid="locale-toggle"
                aria-label={t("controls.languageLabel")}
                onClick={onToggleLocale}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold hover:bg-[var(--color-muted)]"
              >
                <Languages className="h-4 w-4" aria-hidden="true" />
                <span>{locale === "vi" ? "EN" : "VI"}</span>
              </button>

              <button
                type="button"
                data-testid="theme-toggle"
                aria-label={t("controls.themeLabel")}
                onClick={onToggleTheme}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 hover:bg-[var(--color-muted)]"
              >
                {theme === "light" ? (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none sm:px-6 lg:py-8"
        >
          <StudyOSErrorBoundary
            key={activeTab}
            title={t("errors.boundaryTitle")}
            description={t("errors.boundaryDescription")}
            retryLabel={t("errors.boundaryRetry")}
            onReset={() => setActiveTab("today")}
          >
          {activeTab === "today" ? (
            <TodayView
              locale={locale}
              profile={profile}
              enrollments={enrollments}
              roadmaps={roadmapsByTrack}
              todayLog={todayLog}
              pomodoro={pomodoro}
              secondsLeft={pomoSecondsLeft}
              onUpdatePomodoro={(patch) => setPomodoro((prev) => ({ ...prev, ...patch }))}
              onTogglePomodoro={handleTogglePomodoro}
              onResetPomodoro={handleResetPomodoro}
              onStartTaskFocus={handleStartTaskFocus}
              onLaunchTask={handleLaunchTask}
            />
          ) : null}

          {activeTab === "dashboard" ? (
            <DashboardView
              locale={locale}
              profile={profile}
              logs={logs}
              enrollments={enrollments}
              roadmaps={roadmapsByTrack}
              achievements={achRow}
              decks={decks}
            />
          ) : null}

          {activeTab === "roadmap" ? (
            <RoadmapView
              locale={locale}
              profile={profile}
              roadmaps={roadmapsByTrack}
              onLaunchTask={handleLaunchTask}
            />
          ) : null}

          {activeTab === "flashcards" ? (
            <FlashcardsView
              key={launchFlashTrack ?? "default"}
              locale={locale}
              decks={decks}
              initialTrackId={launchFlashTrack}
            />
          ) : null}

          {activeTab === "notes" ? <NotesView locale={locale} notes={notes} /> : null}

          {activeTab === "practice" ? (
            <PracticeView
              key={`${launchPractice.mode}-${launchPractice.exerciseId ?? "first"}-${launchPractice.nonce}`}
              locale={locale}
              profile={profile}
              submissions={practiceSubmissions}
              initialMode={launchPractice.nonce > 0 ? launchPractice.mode : undefined}
              initialExerciseId={launchPractice.nonce > 0 ? launchPractice.exerciseId : undefined}
            />
          ) : null}

          {activeTab === "tutor" ? (
            <TutorView
              locale={locale}
              profile={profile}
              enrollments={enrollments}
              logs={logs}
              decks={decks}
              submissions={practiceSubmissions}
            />
          ) : null}

          {activeTab === "placement" ? <PlacementView locale={locale} profile={profile} /> : null}

          {activeTab === "resources" ? <ResourcesView locale={locale} /> : null}

          {activeTab === "settings" ? <SettingsView profile={profile} /> : null}
          </StudyOSErrorBoundary>
        </main>
      </div>

      {/* Mobile "More" Sheet */}
      {moreOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 z-40 flex items-end bg-slate-950/40 lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-2xl border-t border-[var(--color-border)] bg-[var(--color-card)] p-4 pb-20 shadow-xl"
          >
            <div className="grid grid-cols-2 gap-2">
              {moreMobileTabs.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`mobile-nav-${item.id}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMoreOpen(false);
                    }}
                    className="flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm font-medium"
                  >
                    <Icon className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile 5-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--color-border)] bg-[var(--color-card)] px-1 py-1 lg:hidden"
      >
        {primaryMobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`mobile-nav-${item.id}`}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                setMoreOpen(false);
                setActiveTab(item.id);
              }}
              className={`flex min-h-[48px] min-w-[56px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium ${
                active
                  ? "text-[var(--color-primary)]"
                  : "text-[var(--color-muted-foreground)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          data-testid="mobile-nav-more"
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex min-h-[48px] min-w-[56px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-medium ${
            moreMobileTabs.some((m) => m.id === activeTab) || moreOpen
              ? "text-[var(--color-primary)]"
              : "text-[var(--color-muted-foreground)]"
          }`}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          <span>{t("nav.more")}</span>
        </button>
      </nav>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={commandItems} />
      {shortcutsOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-dialog-title"
          data-testid="shortcuts-modal"
          onClick={() => setShortcutsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 id="shortcuts-dialog-title" className="text-lg font-bold">
                {t("shortcuts.title")}
              </h2>
              <button
                type="button"
                aria-label={t("shortcuts.close")}
                onClick={() => setShortcutsOpen(false)}
                className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-muted)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
                <span>{t("shortcuts.commandPalette")}</span>
                <kbd className="rounded bg-[var(--color-muted)] px-2 py-0.5 font-mono text-xs">
                  Ctrl / ⌘ + K
                </kbd>
              </li>
              <li className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
                <span>{t("shortcuts.helpDialog")}</span>
                <kbd className="rounded bg-[var(--color-muted)] px-2 py-0.5 font-mono text-xs">
                  ?
                </kbd>
              </li>
              <li className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
                <span>{t("shortcuts.closeModal")}</span>
                <kbd className="rounded bg-[var(--color-muted)] px-2 py-0.5 font-mono text-xs">
                  Esc
                </kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>{t("shortcuts.tabNavigation")}</span>
                <kbd className="rounded bg-[var(--color-muted)] px-2 py-0.5 font-mono text-xs">
                  Tab / Shift+Tab
                </kbd>
              </li>
            </ul>
          </div>
        </div>
      ) : null}
      {needsOnboarding ? <OnboardingModal locale={locale} onComplete={() => undefined} /> : null}
    </div>
  );
}

export function StudyOSApp() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_PREFERENCES.locale);
  const [theme, setTheme] = useState<ThemeMode>(DEFAULT_PREFERENCES.theme);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [storedLocale, storedTheme] = await Promise.all([
        loadPreference("locale"),
        loadPreference("theme"),
      ]);
      if (!active) return;
      if (storedLocale) setLocale(normalizeLocale(storedLocale));
      if (storedTheme) setTheme(normalizeTheme(storedTheme));
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/studyos";
      void navigator.serviceWorker.register(`${basePath}/sw.js`).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const handleToggleLocale = () => {
    const next = toggleLocale(locale);
    setLocale(next);
    void savePreference("locale", next);
  };

  const handleToggleTheme = () => {
    const next = toggleTheme(theme);
    setTheme(next);
    void savePreference("theme", next);
  };

  return (
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} timeZone="Asia/Ho_Chi_Minh">
      <StudyOSShell
        locale={locale}
        theme={theme}
        onToggleLocale={handleToggleLocale}
        onToggleTheme={handleToggleTheme}
      />
    </NextIntlClientProvider>
  );
}
