import { describe, expect, it } from "vitest";
import {
  filterNotes,
  parseNoteMarkdown,
  serializeNoteMarkdown,
  slugifyTitle,
  type StudyNote,
} from "@/lib/notes";
import { mergeStudyNote } from "@/lib/syncMerge";

describe("Markdown Knowledge Vault & conflict merge", () => {
  it("serializes and parses frontmatter round-trip cleanly", () => {
    const note: StudyNote = {
      path: "notes/python/dict-get.md",
      id: "n1",
      trackId: "python",
      title: "Dùng dict.get() an toàn",
      tags: ["dict", "pythonic"],
      body: "Dùng `d.get(k, 0)` để tránh `KeyError`.",
      createdAt: "2026-12-09T01:00:00Z",
      updatedAt: "2026-12-09T02:00:00Z",
      deleted: false,
    };

    const raw = serializeNoteMarkdown(note);
    const parsed = parseNoteMarkdown(note.path, raw);
    expect(parsed.title).toBe(note.title);
    expect(parsed.tags).toEqual(["dict", "pythonic"]);
    expect(parsed.body).toContain("KeyError");
    expect(slugifyTitle("Từ vựng AWL & Ngữ pháp")).toBe("tu-vung-awl-ngu-phap");
    expect(filterNotes([parsed], "keyerror", "python", "dict")).toHaveLength(1);
  });

  it("creates conflict copy when both sides edit note after lastSyncAt", () => {
    const base: StudyNote = {
      path: "notes/ielts/task2.md",
      id: "n2",
      trackId: "ielts",
      title: "Task 2",
      tags: ["writing"],
      body: "Local body edit",
      createdAt: "2026-12-09T01:00:00Z",
      updatedAt: "2026-12-09T05:00:00Z",
      deleted: false,
    };
    const remote: StudyNote = {
      ...base,
      body: "Remote body edit",
      updatedAt: "2026-12-09T04:00:00Z",
    };

    const res = mergeStudyNote(base, remote, "2026-12-09T03:00:00Z");
    expect(res.primary.body).toBe("Local body edit");
    expect(res.conflictCopy?.path).toBe("notes/ielts/task2.conflict-2026-12-09.md");
    expect(res.conflictCopy?.body).toBe("Remote body edit");
  });
});
