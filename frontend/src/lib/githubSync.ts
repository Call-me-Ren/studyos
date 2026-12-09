import { parseNoteMarkdown, serializeNoteMarkdown, type StudyNote } from "./notes";
import {
  mergeAchievements,
  mergeAssessment,
  mergeDailyLog,
  mergeEnrollment,
  mergeFlashcardDeck,
  mergePracticeSubmission,
  mergeRoadmapData,
  mergeStudyNote,
} from "./syncMerge";
import type {
  AchievementState,
  AssessmentResult,
  DailyLog,
  Enrollment,
  FlashcardDeck,
  PracticeSubmission,
  Profile,
  RoadmapData,
} from "@/types/generated";

export interface SyncConfig {
  owner: string;
  repo: string;
  branch?: string;
  token: string;
}

export interface LocalSyncSnapshot {
  profile?: Profile;
  profileUpdatedAt?: string;
  enrollments: Record<string, Enrollment>;
  roadmaps: Record<string, RoadmapData>;
  dailyLogs: Record<string, DailyLog>;
  assessments: Record<string, AssessmentResult>;
  flashcardDecks?: Record<string, FlashcardDeck>;
  notes?: Record<string, StudyNote>;
  practiceSubmissions?: Record<string, PracticeSubmission>;
  achievements?: AchievementState;
  lastSyncedTreeSha?: string | null;
  lastSyncAt?: string | null;
}

export interface SyncResult {
  merged: LocalSyncSnapshot;
  newTreeSha: string;
  newCommitSha: string;
  pulledFiles: number;
  pushedFiles: number;
}

interface GitTreeEntry {
  path: string;
  mode: string;
  type: string;
  sha: string;
}

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64: string): string {
  const clean = b64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function ghRequest<T>(
  cfg: SyncConfig,
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; data: T }> {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${cfg.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  const data = (text ? JSON.parse(text) : {}) as T;
  return { status: res.status, data };
}

function serializeSnapshotFiles(snap: LocalSyncSnapshot): Record<string, string> {
  const files: Record<string, string> = {};
  if (snap.profile) {
    files["profile.json"] = JSON.stringify(snap.profile, null, 2) + "\n";
  }
  if (snap.achievements) {
    files["achievements.json"] = JSON.stringify(snap.achievements, null, 2) + "\n";
  }
  for (const [trackId, enr] of Object.entries(snap.enrollments)) {
    files[`enrollments/${trackId}.json`] = JSON.stringify(enr, null, 2) + "\n";
  }
  for (const [trackId, rm] of Object.entries(snap.roadmaps)) {
    files[`roadmaps/${trackId}.json`] = JSON.stringify(rm, null, 2) + "\n";
  }
  for (const [dateStr, log] of Object.entries(snap.dailyLogs)) {
    const [y, m] = dateStr.split("-");
    if (y && m) {
      files[`logs/${y}/${m}/${dateStr}.json`] = JSON.stringify(log, null, 2) + "\n";
    }
  }
  for (const [relPath, ass] of Object.entries(snap.assessments)) {
    const cleanPath = relPath.startsWith("assessments/") ? relPath : `assessments/${relPath}`;
    files[cleanPath] = JSON.stringify(ass, null, 2) + "\n";
  }
  for (const [deckId, deck] of Object.entries(snap.flashcardDecks ?? {})) {
    files[`flashcards/${deckId}.json`] = JSON.stringify(deck, null, 2) + "\n";
  }
  for (const [notePath, note] of Object.entries(snap.notes ?? {})) {
    const cleanPath = notePath.startsWith("notes/") ? notePath : `notes/${notePath}`;
    files[cleanPath] = serializeNoteMarkdown(note);
  }
  for (const [subPath, sub] of Object.entries(snap.practiceSubmissions ?? {})) {
    const cleanPath = subPath.startsWith("practice/")
      ? subPath
      : `practice/${sub.trackId}/${sub.id}.json`;
    files[cleanPath] = JSON.stringify(sub, null, 2) + "\n";
  }
  return files;
}

function isManagedDataPath(path: string): boolean {
  return (
    path === "profile.json" ||
    path === "achievements.json" ||
    /^enrollments\/[^/]+\.json$/.test(path) ||
    /^roadmaps\/[^/]+\.json$/.test(path) ||
    /^logs\/\d{4}\/\d{2}\/\d{4}-\d{2}-\d{2}\.json$/.test(path) ||
    /^assessments\/.+\.json$/.test(path) ||
    /^flashcards\/[^/]+\.json$/.test(path) ||
    /^notes\/.+\.md$/.test(path) ||
    /^practice\/[^/]+\/[^/]+\.json$/.test(path)
  );
}

/**
 * Sync local Dexie snapshot with private `studyos-data` GitHub repo using Git Data API.
 * Retries pull + merge up to 3 times on HTTP 422 non-fast-forward conflicts.
 */
export async function syncWithGitHub(
  cfg: SyncConfig,
  initialLocal: LocalSyncSnapshot,
): Promise<SyncResult> {
  const branch = cfg.branch ?? "main";
  const repoPath = `/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    const refRes = await ghRequest<{ object?: { sha: string }; message?: string }>(
      cfg,
      `${repoPath}/git/ref/heads/${branch}`,
    );
    if (refRes.status !== 200 || !refRes.data.object?.sha) {
      throw new Error(
        `GitHub ref lookup failed (${refRes.status}): ${refRes.data.message ?? "unknown error"}`,
      );
    }
    const headCommitSha = refRes.data.object.sha;

    const commitRes = await ghRequest<{ tree?: { sha: string }; committer?: { date?: string } }>(
      cfg,
      `${repoPath}/git/commits/${headCommitSha}`,
    );
    const remoteTreeSha = commitRes.data.tree?.sha;
    if (!remoteTreeSha) {
      throw new Error("Remote commit has no tree SHA.");
    }

    const treeRes = await ghRequest<{ tree?: GitTreeEntry[] }>(
      cfg,
      `${repoPath}/git/trees/${remoteTreeSha}?recursive=1`,
    );
    const remoteEntries = (treeRes.data.tree ?? []).filter(
      (e) => e.type === "blob" && isManagedDataPath(e.path),
    );

    // Pull & parse remote managed JSON files
    let pulledFiles = 0;
    const remoteRawMap: Record<string, string> = {};
    for (const entry of remoteEntries) {
      const blobRes = await ghRequest<{ content?: string }>(
        cfg,
        `${repoPath}/git/blobs/${entry.sha}`,
      );
      if (blobRes.status === 200 && blobRes.data.content) {
        remoteRawMap[entry.path] = decodeBase64Utf8(blobRes.data.content);
        pulledFiles += 1;
      }
    }

    // Merge remote into local
    const merged: LocalSyncSnapshot = {
      profile: initialLocal.profile,
      profileUpdatedAt: initialLocal.profileUpdatedAt ?? "1970-01-01T00:00:00Z",
      enrollments: { ...initialLocal.enrollments },
      roadmaps: { ...initialLocal.roadmaps },
      dailyLogs: { ...initialLocal.dailyLogs },
      assessments: { ...initialLocal.assessments },
      flashcardDecks: { ...(initialLocal.flashcardDecks ?? {}) },
      notes: { ...(initialLocal.notes ?? {}) },
      practiceSubmissions: { ...(initialLocal.practiceSubmissions ?? {}) },
      achievements: initialLocal.achievements,
      lastSyncedTreeSha: remoteTreeSha,
      lastSyncAt: initialLocal.lastSyncAt ?? null,
    };

    if (remoteRawMap["profile.json"]) {
      const remoteProf = JSON.parse(remoteRawMap["profile.json"]) as Profile;
      if (!merged.profile) {
        merged.profile = remoteProf;
      } else {
        const remoteDate = commitRes.data.committer?.date ?? "1970-01-01T00:00:00Z";
        if (remoteDate > (merged.profileUpdatedAt ?? "")) {
          merged.profile = remoteProf;
          merged.profileUpdatedAt = remoteDate;
        }
      }
    }

    if (remoteRawMap["achievements.json"]) {
      const remoteAch = JSON.parse(remoteRawMap["achievements.json"]) as AchievementState;
      merged.achievements = mergeAchievements(merged.achievements, remoteAch);
    }

    for (const [path, raw] of Object.entries(remoteRawMap)) {
      if (path.startsWith("enrollments/")) {
        const trackId = path.replace(/^enrollments\//, "").replace(/\.json$/, "");
        merged.enrollments[trackId] = mergeEnrollment(
          merged.enrollments[trackId],
          JSON.parse(raw) as Enrollment,
        );
      } else if (path.startsWith("roadmaps/")) {
        const trackId = path.replace(/^roadmaps\//, "").replace(/\.json$/, "");
        merged.roadmaps[trackId] = mergeRoadmapData(
          merged.roadmaps[trackId],
          JSON.parse(raw) as RoadmapData,
        );
      } else if (path.startsWith("logs/")) {
        const remoteLog = JSON.parse(raw) as DailyLog;
        merged.dailyLogs[remoteLog.date] = mergeDailyLog(
          merged.dailyLogs[remoteLog.date],
          remoteLog,
        );
      } else if (path.startsWith("assessments/")) {
        merged.assessments[path] = mergeAssessment(
          merged.assessments[path],
          JSON.parse(raw) as AssessmentResult,
        );
      } else if (path.startsWith("flashcards/")) {
        const deckId = path.replace(/^flashcards\//, "").replace(/\.json$/, "");
        merged.flashcardDecks![deckId] = mergeFlashcardDeck(
          merged.flashcardDecks![deckId],
          JSON.parse(raw) as FlashcardDeck,
        );
      } else if (path.startsWith("notes/")) {
        const remoteNote = parseNoteMarkdown(path, raw);
        const { primary, conflictCopy } = mergeStudyNote(
          merged.notes![path],
          remoteNote,
          initialLocal.lastSyncAt,
        );
        merged.notes![path] = primary;
        if (conflictCopy) {
          merged.notes![conflictCopy.path] = conflictCopy;
        }
      } else if (path.startsWith("practice/")) {
        merged.practiceSubmissions![path] = mergePracticeSubmission(
          merged.practiceSubmissions![path],
          JSON.parse(raw) as PracticeSubmission,
        );
      }
    }

    // Serialize merged files & detect diffs vs remoteRawMap
    const targetFiles = serializeSnapshotFiles(merged);
    const treeUpdates: Array<{ path: string; mode: string; type: string; sha: string }> = [];

    for (const [path, content] of Object.entries(targetFiles)) {
      if (remoteRawMap[path] === content) continue;
      const blobPost = await ghRequest<{ sha?: string }>(cfg, `${repoPath}/git/blobs`, {
        method: "POST",
        body: JSON.stringify({
          content: encodeBase64Utf8(content),
          encoding: "base64",
        }),
      });
      if (!blobPost.data.sha) {
        throw new Error(`Failed to create blob for ${path}`);
      }
      treeUpdates.push({
        path,
        mode: "100644",
        type: "blob",
        sha: blobPost.data.sha,
      });
    }

    if (treeUpdates.length === 0) {
      return {
        merged,
        newTreeSha: remoteTreeSha,
        newCommitSha: headCommitSha,
        pulledFiles,
        pushedFiles: 0,
      };
    }

    const newTreeRes = await ghRequest<{ sha?: string }>(cfg, `${repoPath}/git/trees`, {
      method: "POST",
      body: JSON.stringify({
        base_tree: remoteTreeSha,
        tree: treeUpdates,
      }),
    });
    if (!newTreeRes.data.sha) {
      throw new Error("Failed to create Git tree.");
    }

    const newCommitRes = await ghRequest<{ sha?: string }>(cfg, `${repoPath}/git/commits`, {
      method: "POST",
      body: JSON.stringify({
        message: "chore(data): sync studyos progress from PWA",
        tree: newTreeRes.data.sha,
        parents: [headCommitSha],
      }),
    });
    if (!newCommitRes.data.sha) {
      throw new Error("Failed to create Git commit.");
    }

    const patchRes = await ghRequest<{ message?: string }>(
      cfg,
      `${repoPath}/git/refs/heads/${branch}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          sha: newCommitRes.data.sha,
          force: false,
        }),
      },
    );

    if (patchRes.status === 200) {
      merged.lastSyncedTreeSha = newTreeRes.data.sha;
      return {
        merged,
        newTreeSha: newTreeRes.data.sha,
        newCommitSha: newCommitRes.data.sha,
        pulledFiles,
        pushedFiles: treeUpdates.length,
      };
    }

    if (patchRes.status === 422 && attempt < 2) {
      continue;
    }

    throw new Error(
      `GitHub ref update failed (${patchRes.status}): ${patchRes.data.message ?? "conflict"}`,
    );
  }

  throw new Error("Exceeded max sync retry attempts due to concurrent pushes.");
}
