import { createUlid } from "./ulid";

export interface StudyNote {
  path: string; // e.g. notes/python/dict-and-set.md
  id: string;
  trackId: string;
  title: string;
  tags: string[];
  body: string;
  createdAt: string;
  updatedAt: string;
  deleted: boolean;
}

export function slugifyTitle(title: string): string {
  const normalized = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || `note-${Date.now()}`;
}

export function serializeNoteMarkdown(note: StudyNote): string {
  const tagsYaml = note.tags.map((t) => `"${t.replace(/"/g, "")}"`).join(", ");
  return [
    "---",
    `id: ${note.id}`,
    `trackId: ${note.trackId}`,
    `title: "${note.title.replace(/"/g, '\\"')}"`,
    `tags: [${tagsYaml}]`,
    `createdAt: ${note.createdAt}`,
    `updatedAt: ${note.updatedAt}`,
    `deleted: ${note.deleted ? "true" : "false"}`,
    "---",
    "",
    note.body.trimEnd(),
    "",
  ].join("\n");
}

export function parseNoteMarkdown(path: string, raw: string): StudyNote {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const now = new Date().toISOString();
  const pathParts = path.split("/");
  const fallbackTrack = pathParts.length >= 2 ? pathParts[1] : "ielts";
  const fallbackTitle = (pathParts[pathParts.length - 1] ?? "note").replace(/\.md$/, "");

  if (!match) {
    return {
      path,
      id: createUlid(),
      trackId: fallbackTrack,
      title: fallbackTitle,
      tags: [],
      body: raw.trim(),
      createdAt: now,
      updatedAt: now,
      deleted: false,
    };
  }

  const metaLines = match[1].split(/\r?\n/);
  const meta: Record<string, string> = {};
  for (const line of metaLines) {
    const colon = line.indexOf(":");
    if (colon > 0) {
      meta[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
    }
  }

  const rawTitle = (meta.title ?? fallbackTitle).replace(/^"|"$/g, "").replace(/\\"/g, '"');
  const rawTags = (meta.tags ?? "[]").replace(/^\[|\]$/g, "");
  const tags = rawTags
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);

  return {
    path,
    id: meta.id || createUlid(),
    trackId: meta.trackId || fallbackTrack,
    title: rawTitle,
    tags,
    body: match[2].trim(),
    createdAt: meta.createdAt || now,
    updatedAt: meta.updatedAt || now,
    deleted: meta.deleted === "true",
  };
}

export function filterNotes(
  notes: StudyNote[],
  query: string,
  trackFilter: string,
  tagFilter: string,
): StudyNote[] {
  const q = query.trim().toLowerCase();
  return notes
    .filter((n) => !n.deleted)
    .filter((n) => trackFilter === "all" || n.trackId === trackFilter)
    .filter((n) => !tagFilter || n.tags.includes(tagFilter))
    .filter(
      (n) =>
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q)),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
