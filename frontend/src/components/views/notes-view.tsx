"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Download, Eye, FileText, PenLine, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { getSetting } from "@/lib/db";
import { generateFlashcardsFromNote, LITE_GEMINI_MODEL, type GeminiModelId } from "@/lib/geminiClient";
import { filterNotes, serializeNoteMarkdown, type StudyNote } from "@/lib/notes";
import type { Locale } from "@/lib/preferences";
import { addCardsToDeck, saveStudyNote, softDeleteNote } from "@/lib/store";
import { createUlid } from "@/lib/ulid";
import { getAllTrackPacks } from "@/lib/tracks";

interface NotesViewProps {
  locale: Locale;
  notes: StudyNote[];
}

function MarkdownPreview({ body }: { body: string }) {
  const lines = body.split(/\r?\n/);
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {lines.map((line, i) => {
        if (line.startsWith("### ")) {
          return (
            <h4 key={i} className="pt-2 text-base font-bold">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h3 key={i} className="pt-2 text-lg font-bold">
              {line.slice(3)}
            </h3>
          );
        }
        if (line.startsWith("# ")) {
          return (
            <h2 key={i} className="pt-2 text-xl font-bold">
              {line.slice(2)}
            </h2>
          );
        }
        if (line.startsWith("- ")) {
          return (
            <li key={i} className="ml-5 list-disc">
              {line.slice(2)}
            </li>
          );
        }
        if (!line.trim()) return <div key={i} className="h-2" />;
        return <p key={i}>{line}</p>;
      })}
    </div>
  );
}

export function NotesView({ locale, notes }: NotesViewProps) {
  const t = useTranslations("notes");
  const packs = getAllTrackPacks();

  const [query, setQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("");
  const [activePath, setActivePath] = useState<string | undefined>(undefined);
  const [previewMode, setPreviewMode] = useState(false);

  const [draftTitle, setDraftTitle] = useState("");
  const [draftTrack, setDraftTrack] = useState(packs[0]?.track.id ?? "ielts");
  const [draftTags, setDraftTags] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [savedFlag, setSavedFlag] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMsg, setAiMsg] = useState<string | null>(null);

  const visibleNotes = useMemo(
    () => filterNotes(notes, query, trackFilter, tagFilter),
    [notes, query, trackFilter, tagFilter],
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const n of notes) {
      if (!n.deleted) for (const tag of n.tags) set.add(tag);
    }
    return [...set].sort();
  }, [notes]);

  const selectNote = (note: StudyNote) => {
    setActivePath(note.path);
    setDraftTitle(note.title);
    setDraftTrack(note.trackId);
    setDraftTags(note.tags.join(", "));
    setDraftBody(note.body);
    setPreviewMode(false);
  };

  const handleNew = () => {
    setActivePath(undefined);
    setDraftTitle("");
    setDraftTrack(packs[0]?.track.id ?? "ielts");
    setDraftTags("");
    setDraftBody("");
    setPreviewMode(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const tags = draftTags
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const saved = await saveStudyNote({
      path: activePath,
      trackId: draftTrack,
      title: draftTitle,
      tags,
      body: draftBody,
    });
    if (saved) setActivePath(saved.path);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleGenerateAiCards = async () => {
    if (!draftBody.trim() || aiBusy) return;
    setAiBusy(true);
    setAiMsg(null);
    try {
      const [apiKey, model] = await Promise.all([
        getSetting("geminiApiKey"),
        getSetting("geminiModel"),
      ]);
      const drafts = await generateFlashcardsFromNote({
        apiKey: apiKey ?? "",
        model: (model as GeminiModelId | undefined) ?? LITE_GEMINI_MODEL,
        noteTitle: draftTitle || "Study Note",
        noteBody: draftBody,
        trackId: draftTrack,
        count: 4,
        locale,
      });
      const nowIso = new Date().toISOString();
      await addCardsToDeck(
        `ai-${draftTrack}`,
        drafts.map((d) => ({
          id: createUlid(),
          createdAt: nowIso,
          updatedAt: nowIso,
          deleted: false,
          trackId: draftTrack,
          front: d.front,
          back: d.back,
          example: d.example,
          tags: d.tags,
        })),
        draftTrack,
      );
      setAiMsg(t("aiCardsCreated", { count: drafts.length, deck: `ai-${draftTrack}` }));
    } catch (err) {
      setAiMsg(err instanceof Error ? err.message : "AI generation failed");
    } finally {
      setAiBusy(false);
    }
  };

  const handleDownloadMd = () => {
    const current = notes.find((n) => n.path === activePath);
    if (!current) return;
    const blob = new Blob([serializeNoteMarkdown(current)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = current.path.split("/").pop() ?? "note.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
        </div>

        <button
          type="button"
          data-testid="new-note-btn"
          onClick={handleNew}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t("newNote")}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left List */}
        <div className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 lg:col-span-4">
          <div className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3">
            <Search className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="min-h-[40px] w-full bg-transparent text-sm outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setTrackFilter("all")}
              className={`min-h-[32px] cursor-pointer rounded-full px-3 font-medium ${
                trackFilter === "all"
                  ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "bg-[var(--color-muted)] text-[var(--color-muted-foreground)]"
              }`}
            >
              {t("all")}
            </button>
            {packs.map((p) => (
              <button
                key={p.track.id}
                type="button"
                onClick={() => setTrackFilter(p.track.id)}
                className={`min-h-[32px] cursor-pointer rounded-full px-3 font-medium ${
                  trackFilter === p.track.id
                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                    : "bg-[var(--color-muted)] text-[var(--color-muted-foreground)]"
                }`}
              >
                {p.track.name[locale]}
              </button>
            ))}
          </div>

          {allTags.length > 0 ? (
            <div className="flex flex-wrap gap-1 text-xs">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTagFilter((prev) => (prev === tag ? "" : tag))}
                  className={`cursor-pointer rounded-md px-2 py-0.5 ${
                    tagFilter === tag
                      ? "bg-[var(--color-secondary)] font-semibold text-[var(--color-on-secondary)]"
                      : "bg-[var(--color-muted)] text-[var(--color-muted-foreground)]"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          ) : null}

          {visibleNotes.length === 0 ? (
            <p className="py-4 text-center text-xs text-[var(--color-muted-foreground)]">
              {t("empty")}
            </p>
          ) : (
            <ul className="space-y-1.5" data-testid="notes-list">
              {visibleNotes.map((n) => (
                <li key={n.path}>
                  <button
                    type="button"
                    onClick={() => selectNote(n)}
                    className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                      activePath === n.path
                        ? "border-[var(--color-primary)] bg-[var(--color-secondary)]"
                        : "border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-muted)]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-sm font-semibold">
                      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{n.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
                      {n.trackId.toUpperCase()} {n.tags.map((tg) => `#${tg}`).join(" ")}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right Editor / Preview */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 lg:col-span-8"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              type="text"
              data-testid="note-title-input"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder={t("titlePlaceholder")}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm font-semibold sm:col-span-2"
            />
            <select
              value={draftTrack}
              onChange={(e) => setDraftTrack(e.target.value)}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
            >
              {packs.map((p) => (
                <option key={p.track.id} value={p.track.id}>
                  {p.track.name[locale]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={draftTags}
              onChange={(e) => setDraftTags(e.target.value)}
              placeholder={t("tagsPlaceholder")}
              className="min-h-[40px] flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-xs"
            />
            <button
              type="button"
              onClick={() => setPreviewMode((m) => !m)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 text-xs font-medium hover:bg-[var(--color-muted)]"
            >
              {previewMode ? (
                <>
                  <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("edit")}</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("preview")}</span>
                </>
              )}
            </button>
          </div>

          {previewMode ? (
            <div className="min-h-[260px] rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4">
              <MarkdownPreview body={draftBody} />
            </div>
          ) : (
            <textarea
              rows={11}
              data-testid="note-body-input"
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder={t("bodyPlaceholder")}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3 font-mono text-sm"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                data-testid="save-note-btn"
                className="min-h-[44px] cursor-pointer rounded-lg bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-on-primary)]"
              >
                {t("save")}
              </button>
              <button
                type="button"
                data-testid="notes-ai-flashcards-btn"
                disabled={aiBusy || !draftBody.trim()}
                onClick={() => void handleGenerateAiCards()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-4 text-xs font-semibold hover:bg-[var(--color-muted)] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{aiBusy ? t("aiGenerating") : t("generateAiCards")}</span>
              </button>
              {savedFlag ? (
                <span className="text-xs font-semibold text-[var(--color-success)]">
                  {t("saved")}
                </span>
              ) : null}
              {aiMsg ? (
                <span data-testid="notes-ai-status" className="text-xs font-medium text-[var(--color-primary)]">
                  {aiMsg}
                </span>
              ) : null}
            </div>

            {activePath ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadMd}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 text-xs font-medium hover:bg-[var(--color-muted)]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>.md</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void softDeleteNote(activePath);
                    handleNew();
                  }}
                  aria-label={t("delete")}
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] px-3 text-[var(--color-destructive)] hover:bg-[var(--color-muted)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
