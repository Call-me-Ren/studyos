"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import type { Locale } from "@/lib/preferences";
import { getAllTrackPacks } from "@/lib/tracks";

interface ResourcesViewProps {
  locale: Locale;
}

export function ResourcesView({ locale }: ResourcesViewProps) {
  const t = useTranslations("resources");
  const packs = getAllTrackPacks();
  const [filterTrack, setFilterTrack] = useState<string>("all");

  const items = packs.flatMap((pack) =>
    (pack.resources?.resources ?? []).map((res) => ({
      trackId: pack.track.id,
      trackName: pack.track.name[locale],
      res,
    })),
  );

  const visible =
    filterTrack === "all" ? items : items.filter((i) => i.trackId === filterTrack);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterTrack("all")}
          className={`min-h-[44px] cursor-pointer rounded-full px-4 text-sm font-semibold ${
            filterTrack === "all"
              ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
              : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]"
          }`}
        >
          {t("allTracks")}
        </button>
        {packs.map((pack) => (
          <button
            key={pack.track.id}
            type="button"
            onClick={() => setFilterTrack(pack.track.id)}
            className={`min-h-[44px] cursor-pointer rounded-full px-4 text-sm font-semibold ${
              filterTrack === pack.track.id
                ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]"
            }`}
          >
            {pack.track.name[locale]}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {visible.map(({ trackId, trackName, res }) => (
          <article
            key={`${trackId}-${res.id}`}
            className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="rounded-full px-2.5 py-0.5 font-semibold text-white"
                  style={{
                    backgroundColor:
                      trackId === "ielts" ? "var(--track-ielts)" : "var(--track-python)",
                  }}
                >
                  {trackName}
                </span>
                <span className="rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 font-mono">
                  {res.level}
                </span>
                <span className="rounded-full bg-[var(--color-secondary)] px-2.5 py-0.5 font-medium text-[var(--color-on-secondary)]">
                  {res.free ? t("freeBadge") : t("paidBadge")}
                </span>
              </div>

              <h2 className="text-base font-semibold">{res.title[locale]}</h2>
              {res.notes ? (
                <p className="text-xs text-[var(--color-muted-foreground)]">{res.notes[locale]}</p>
              ) : null}
            </div>

            <a
              href={res.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)] hover:underline"
            >
              <span>{t("openLink")}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
