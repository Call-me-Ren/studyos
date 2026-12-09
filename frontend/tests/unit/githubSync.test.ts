import { afterEach, describe, expect, it, vi } from "vitest";
import { syncWithGitHub } from "@/lib/githubSync";

describe("syncWithGitHub Git Data API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pulls remote files, merges local session, pushes new tree/commit, and retries once on 422", async () => {
    let patchAttempts = 0;
    const remoteAch = Buffer.from(
      JSON.stringify({ schemaVersion: 1, unlocked: { "first-session": "2026-12-08T00:00:00Z" } }),
      "utf-8",
    ).toString("base64");

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/git/ref/heads/main") && method === "GET") {
        return new Response(JSON.stringify({ object: { sha: "commit-1" } }), { status: 200 });
      }
      if (url.endsWith("/git/commits/commit-1") && method === "GET") {
        return new Response(
          JSON.stringify({ tree: { sha: "tree-1" }, committer: { date: "2026-12-08T00:00:00Z" } }),
          { status: 200 },
        );
      }
      if (url.includes("/git/trees/tree-1") && method === "GET") {
        return new Response(
          JSON.stringify({
            tree: [{ path: "achievements.json", mode: "100644", type: "blob", sha: "blob-ach" }],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith("/git/blobs/blob-ach") && method === "GET") {
        return new Response(JSON.stringify({ content: remoteAch }), { status: 200 });
      }
      if (url.endsWith("/git/blobs") && method === "POST") {
        return new Response(JSON.stringify({ sha: "new-blob-sha" }), { status: 201 });
      }
      if (url.endsWith("/git/trees") && method === "POST") {
        return new Response(JSON.stringify({ sha: "new-tree-sha" }), { status: 201 });
      }
      if (url.endsWith("/git/commits") && method === "POST") {
        return new Response(JSON.stringify({ sha: "new-commit-sha" }), { status: 201 });
      }
      if (url.endsWith("/git/refs/heads/main") && method === "PATCH") {
        patchAttempts += 1;
        if (patchAttempts === 1) {
          return new Response(JSON.stringify({ message: "Update is not a fast forward" }), { status: 422 });
        }
        return new Response(JSON.stringify({ object: { sha: "new-commit-sha" } }), { status: 200 });
      }
      return new Response(JSON.stringify({ message: "Not found" }), { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const res = await syncWithGitHub(
      { owner: "Call-me-Ren", repo: "studyos-data", token: "ghp_test" },
      {
        enrollments: {},
        roadmaps: {},
        dailyLogs: {
          "2026-12-09": {
            schemaVersion: 1,
            date: "2026-12-09",
            sessions: [
              {
                id: "sess-1",
                createdAt: "2026-12-09T08:00:00Z",
                updatedAt: "2026-12-09T08:25:00Z",
                trackId: "ielts",
                startedAt: "2026-12-09T08:00:00Z",
                endedAt: "2026-12-09T08:25:00Z",
                durationMinutes: 25,
              },
            ],
          },
        },
        assessments: {},
      },
    );

    expect(patchAttempts).toBe(2);
    expect(res.pulledFiles).toBe(1);
    expect(res.pushedFiles).toBeGreaterThanOrEqual(2);
    expect(res.merged.achievements?.unlocked?.["first-session"]).toBe("2026-12-08T00:00:00Z");
    expect(res.newCommitSha).toBe("new-commit-sha");
  });
});
