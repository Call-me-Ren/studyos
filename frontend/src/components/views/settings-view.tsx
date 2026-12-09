"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Bell, Calendar, Download, ExternalLink, RefreshCw, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { applyLocalSnapshot, exportLocalSnapshot, getSetting, setSetting } from "@/lib/db";
import {
  DEFAULT_GEMINI_MODEL,
  listSupportedGeminiModels,
  LITE_GEMINI_MODEL,
  type GeminiModelId,
} from "@/lib/geminiClient";
import type { LocalSyncSnapshot } from "@/lib/githubSync";
import {
  buildGoogleCalendarLink,
  buildStudyScheduleIcs,
  requestStudyNotificationPermission,
  triggerLocalStudyReminder,
} from "@/lib/ics";
import { buildZipBackupBlob, runCloudSync, saveProfileUpdate } from "@/lib/store";
import type { Profile } from "@/types/generated";

interface SettingsViewProps {
  profile: Profile;
}

export function SettingsView({ profile }: SettingsViewProps) {
  const t = useTranslations("settings");
  const tc = useTranslations("controls");

  const [displayName, setDisplayName] = useState(profile.displayName ?? "Cuong");
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes ?? 90);
  const [pomodoroMinutes, setPomodoroMinutes] = useState(profile.pomodoroMinutes ?? 25);
  const [breakMinutes, setBreakMinutes] = useState(profile.breakMinutes ?? 5);
  const [dayCutoffHour, setDayCutoffHour] = useState(profile.dayCutoffHour ?? 4);
  const [profileSaved, setProfileSaved] = useState(false);

  const [owner, setOwner] = useState("Call-me-Ren");
  const [repo, setRepo] = useState("studyos-data");
  const [branch, setBranch] = useState("main");
  const [token, setToken] = useState("");
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [geminiKey, setGeminiKey] = useState("");
  const [geminiModel, setGeminiModel] = useState<GeminiModelId>(DEFAULT_GEMINI_MODEL);
  const [aiSaved, setAiSaved] = useState(false);
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([]);
  const [aiTestNotice, setAiTestNotice] = useState<string | null>(null);
  const [aiTestError, setAiTestError] = useState<string | null>(null);
  const [aiTesting, setAiTesting] = useState(false);
  const [studyTime, setStudyTime] = useState("20:00");
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  useEffect(() => {
    async function loadSyncConfig() {
      const [o, r, b, tok, gKey, gModel, savedTime] = await Promise.all([
        getSetting("syncOwner"),
        getSetting("syncRepo"),
        getSetting("syncBranch"),
        getSetting("syncToken"),
        getSetting("geminiApiKey"),
        getSetting("geminiModel"),
        getSetting("studyScheduleTime"),
      ]);
      if (o) setOwner(o);
      if (r) setRepo(r);
      if (b) setBranch(b);
      if (tok) setToken(tok);
      if (gKey) setGeminiKey(gKey);
      if (gModel && gModel.trim()) {
        setGeminiModel(gModel);
      }
      if (savedTime) setStudyTime(savedTime);
    }
    void loadSyncConfig();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveProfileUpdate({
      displayName: displayName.trim() || "Learner",
      dailyMinutes,
      pomodoroMinutes,
      breakMinutes,
      dayCutoffHour,
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleSaveSync = async () => {
    await Promise.all([
      setSetting("syncOwner", owner.trim()),
      setSetting("syncRepo", repo.trim()),
      setSetting("syncBranch", branch.trim() || "main"),
      setSetting("syncToken", token.trim()),
    ]);
    setSyncMessage(t("saved"));
    setSyncError(null);
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      await handleSaveSync();
      const res = await runCloudSync();
      setSyncMessage(t("syncSuccess", { pulled: res.pulledFiles, pushed: res.pushedFiles }));
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveAi = async () => {
    await Promise.all([
      setSetting("geminiApiKey", geminiKey.trim()),
      setSetting("geminiModel", geminiModel.trim() || DEFAULT_GEMINI_MODEL),
    ]);
    setAiSaved(true);
    window.setTimeout(() => setAiSaved(false), 2500);
  };

  const handleTestGeminiKey = async () => {
    setAiTesting(true);
    setAiTestNotice(null);
    setAiTestError(null);
    try {
      await handleSaveAi();
      const models = await listSupportedGeminiModels(geminiKey);
      const chatModels = models.filter((m) => m.includes("gemini"));
      setDiscoveredModels(chatModels);
      setAiTestNotice(t("aiKeyVerified", { count: chatModels.length }));
    } catch (err) {
      setAiTestError(err instanceof Error ? err.message : "Failed to verify Gemini API key");
    } finally {
      setAiTesting(false);
    }
  };

  const parsedScheduleParts = studyTime.split(":").map((v) => Number(v));
  const scheduleCfg = {
    title: "StudyOS Focus Block (IELTS & Python)",
    description: `Daily ${dailyMinutes}-minute deliberate practice block in StudyOS.`,
    startHour: Number.isFinite(parsedScheduleParts[0]) ? parsedScheduleParts[0] : 20,
    startMinute: Number.isFinite(parsedScheduleParts[1]) ? parsedScheduleParts[1] : 0,
    durationMinutes: dailyMinutes,
    timezone: profile.timezone || "Asia/Ho_Chi_Minh",
  };

  const handleDownloadIcs = async () => {
    await setSetting("studyScheduleTime", studyTime);
    const ics = buildStudyScheduleIcs(scheduleCfg);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "studyos-schedule.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEnableNotifications = async () => {
    await setSetting("studyScheduleTime", studyTime);
    const perm = await requestStudyNotificationPermission();
    if (perm === "granted") {
      triggerLocalStudyReminder("StudyOS Reminder Active", `Scheduled daily at ${studyTime}.`);
      setNotifyStatus(t("notifyEnabled"));
    } else if (perm === "unsupported") {
      setNotifyStatus(t("notifyUnsupported"));
    } else {
      setNotifyStatus(t("notifyDenied"));
    }
  };

  const handleExportBackup = async () => {
    const snap = await exportLocalSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studyos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportZip = async () => {
    const blob = await buildZipBackupBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studyos-backup-${new Date().toISOString().slice(0, 10)}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as LocalSyncSnapshot;
      if (!parsed || typeof parsed !== "object" || !parsed.dailyLogs) {
        throw new Error("Invalid shape");
      }
      await applyLocalSnapshot(parsed);
      setBackupNotice(t("importSuccess"));
    } catch {
      setBackupNotice(t("importError"));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Form */}
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs"
        >
          <h2 className="text-lg font-bold">{t("profileSection")}</h2>

          <label className="block space-y-1 text-sm">
            <span className="font-medium">{t("displayName")}</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("dailyMinutes")}</span>
              <input
                type="number"
                min={15}
                max={480}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value) || 90)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("cutoffHour")}</span>
              <input
                type="number"
                min={0}
                max={6}
                value={dayCutoffHour}
                onChange={(e) => setDayCutoffHour(Number(e.target.value) || 4)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("pomodoroMinutes")}</span>
              <input
                type="number"
                min={5}
                max={90}
                value={pomodoroMinutes}
                onChange={(e) => setPomodoroMinutes(Number(e.target.value) || 25)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("breakMinutes")}</span>
              <input
                type="number"
                min={1}
                max={30}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Number(e.target.value) || 5)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono"
              />
            </label>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="min-h-[44px] cursor-pointer rounded-lg bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-on-primary)]"
            >
              {t("saveProfile")}
            </button>
            {profileSaved ? (
              <span className="text-xs font-semibold text-[var(--color-success)]">
                {t("saved")}
              </span>
            ) : null}
          </div>
        </form>

        {/* GitHub Sync */}
        <div className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--color-success)]" aria-hidden="true" />
            <h2 className="text-lg font-bold">{t("syncSection")}</h2>
          </div>
          <p className="text-xs text-[var(--color-muted-foreground)]">{t("syncHint")}</p>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("owner")}</span>
              <input
                type="text"
                data-testid="sync-owner-input"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("repo")}</span>
              <input
                type="text"
                data-testid="sync-repo-input"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("branch")}</span>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono text-sm"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{t("token")}</span>
              <input
                type="password"
                data-testid="sync-token-input"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="github_pat_..."
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleSaveSync()}
              className="min-h-[44px] cursor-pointer rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium hover:bg-[var(--color-muted)]"
            >
              {t("saveToken")}
            </button>
            <button
              type="button"
              disabled={syncing}
              data-testid="sync-now-btn"
              onClick={() => void handleSyncNow()}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)]"
            >
              <RefreshCw
                className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{syncing ? tc("syncing") : tc("syncNow")}</span>
            </button>
          </div>

          {syncMessage ? (
            <p data-testid="sync-status-msg" className="text-xs font-semibold text-[var(--color-success)]">
              {syncMessage}
            </p>
          ) : null}
          {syncError ? (
            <p data-testid="sync-error-msg" className="text-xs font-semibold text-[var(--color-destructive)]">
              {syncError}
            </p>
          ) : null}
        </div>
      </div>

      {/* Gemini AI Config (local only) */}
      <section className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-lg font-bold">{t("aiSection")}</h2>
        </div>
        <p className="text-xs text-[var(--color-muted-foreground)]">{t("aiHint")}</p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">{t("geminiKeyLabel")}</span>
            <input
              type="password"
              data-testid="gemini-key-input"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIza..."
              className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono text-sm"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">{t("geminiModelLabel")}</span>
            <select
              data-testid="gemini-model-select"
              value={geminiModel}
              onChange={(e) => setGeminiModel(e.target.value as GeminiModelId)}
              className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
            >
              <option
                value={DEFAULT_GEMINI_MODEL}
                className="bg-[var(--color-card)] text-[var(--color-foreground)]"
              >
                {DEFAULT_GEMINI_MODEL} (Balanced / Quality)
              </option>
              <option
                value={LITE_GEMINI_MODEL}
                className="bg-[var(--color-card)] text-[var(--color-foreground)]"
              >
                {LITE_GEMINI_MODEL} (Fast / Low Cost)
              </option>
              {discoveredModels
                .filter((m) => m !== DEFAULT_GEMINI_MODEL && m !== LITE_GEMINI_MODEL)
                .map((m) => (
                  <option
                    key={m}
                    value={m}
                    className="bg-[var(--color-card)] text-[var(--color-foreground)]"
                  >
                    {m}
                  </option>
                ))}
              {geminiModel !== DEFAULT_GEMINI_MODEL &&
              geminiModel !== LITE_GEMINI_MODEL &&
              !discoveredModels.includes(geminiModel) ? (
                <option
                  value={geminiModel}
                  className="bg-[var(--color-card)] text-[var(--color-foreground)]"
                >
                  {geminiModel}
                </option>
              ) : null}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="save-gemini-btn"
            onClick={() => void handleSaveAi()}
            className="min-h-[44px] cursor-pointer rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)]"
          >
            {t("saveAi")}
          </button>
          <button
            type="button"
            data-testid="test-gemini-btn"
            disabled={aiTesting || !geminiKey.trim()}
            onClick={() => void handleTestGeminiKey()}
            className="min-h-[44px] cursor-pointer rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium hover:bg-[var(--color-muted)] disabled:opacity-50"
          >
            {aiTesting ? t("aiTesting") : t("testGeminiKey")}
          </button>
          {aiSaved ? (
            <span className="text-xs font-semibold text-[var(--color-success)]">
              {t("saved")}
            </span>
          ) : null}
        </div>
        {aiTestNotice ? (
          <p className="text-xs font-semibold text-[var(--color-success)]">{aiTestNotice}</p>
        ) : null}
        {aiTestError ? (
          <p className="text-xs font-semibold text-[var(--color-destructive)]">{aiTestError}</p>
        ) : null}
      </section>

      {/* Schedule, Calendar (.ics) & Notifications */}
      <section className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-lg font-bold">{t("calendarSection")}</h2>
        </div>
        <p className="text-xs text-[var(--color-muted-foreground)]">{t("calendarHint")}</p>

        <div className="flex flex-wrap items-end gap-3">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">{t("dailyStartTime")}</span>
            <input
              type="time"
              data-testid="schedule-time-input"
              value={studyTime}
              onChange={(e) => setStudyTime(e.target.value)}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono text-sm"
            />
          </label>

          <button
            type="button"
            data-testid="download-ics-btn"
            onClick={() => void handleDownloadIcs()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium hover:bg-[var(--color-muted)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t("downloadIcs")}</span>
          </button>

          <a
            href={buildGoogleCalendarLink(scheduleCfg)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="gcal-link-btn"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>{t("addToGcal")}</span>
          </a>

          <button
            type="button"
            data-testid="notify-perm-btn"
            onClick={() => void handleEnableNotifications()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium hover:bg-[var(--color-muted)]"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>{t("enableNotifications")}</span>
          </button>
        </div>

        {notifyStatus ? (
          <p data-testid="notify-status-msg" className="text-xs font-semibold text-[var(--color-primary)]">
            {notifyStatus}
          </p>
        ) : null}
      </section>

      {/* JSON Backup */}
      <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
        <h2 className="text-base font-bold">{t("backupSection")}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleExportBackup()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium hover:bg-[var(--color-muted)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t("exportBackup")}</span>
          </button>

          <button
            type="button"
            data-testid="export-zip-btn"
            onClick={() => void handleExportZip()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium hover:bg-[var(--color-muted)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t("exportZip")}</span>
          </button>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium hover:bg-[var(--color-muted)]">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t("importBackup")}</span>
            <input
              type="file"
              accept="application/json"
              onChange={(e) => void handleImportBackup(e)}
              className="hidden"
            />
          </label>
          {backupNotice ? (
            <span className="text-xs font-medium text-[var(--color-primary)]">{backupNotice}</span>
          ) : null}
        </div>
      </section>
    </div>
  );
}
