"use client";

import { useEffect, useState } from "react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import {
  BookOpen,
  Cpu,
  Globe,
  HardDrive,
  Languages,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Terminal,
} from "lucide-react";
import viMessages from "../../messages/vi.json";
import enMessages from "../../messages/en.json";
import { loadPreference, savePreference } from "@/lib/db";
import {
  DEFAULT_PREFERENCES,
  normalizeLocale,
  normalizeTheme,
  toggleLocale,
  toggleTheme,
  type Locale,
  type ThemeMode,
} from "@/lib/preferences";

const MESSAGES = {
  vi: viMessages,
  en: enMessages,
} as const;

interface ContentProps {
  locale: Locale;
  theme: ThemeMode;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
}

function HelloContent({ locale, theme, onToggleLocale, onToggleTheme }: ContentProps) {
  const t = useTranslations();

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)]">
      <header className="sticky top-0 z-10 border-b border-[var(--color-border)] bg-[var(--color-card)]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-on-primary)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-base font-bold tracking-tight">{t("app.name")}</span>
              <span className="hidden text-xs text-[var(--color-muted-foreground)] sm:block">
                {t("app.tagline")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLocale}
              data-testid="locale-toggle"
              aria-label={t("controls.languageLabel")}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-sm font-medium transition-colors hover:bg-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]"
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              <span>{locale === "vi" ? t("controls.switchToEn") : t("controls.switchToVi")}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              data-testid="theme-toggle"
              aria-label={t("controls.themeLabel")}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-sm font-medium transition-colors hover:bg-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]"
            >
              {theme === "light" ? (
                <>
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t("controls.dark")}</span>
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t("controls.light")}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[var(--color-secondary)] px-3 py-1 font-mono text-xs font-medium text-[var(--color-on-secondary)]">
              {t("app.badge")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 py-1 text-xs font-medium text-[var(--color-muted-foreground)]">
              <Globe className="h-3.5 w-3.5 text-[var(--color-success)]" aria-hidden="true" />
              {t("app.status")}
            </span>
          </div>

          <h1
            data-testid="hero-title"
            className="text-2xl font-bold tracking-tight sm:text-4xl"
          >
            {t("hero.title")}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--color-muted-foreground)]">
            {t("hero.subtitle")}
          </p>
          <p className="mt-4 rounded-lg bg-[var(--color-muted)] px-3 py-2 font-mono text-xs text-[var(--color-muted-foreground)]">
            {t("diacriticsCheck")}
          </p>
        </section>

        <section aria-labelledby="tracks-heading" className="space-y-4">
          <h2 id="tracks-heading" className="text-lg font-semibold">
            {t("tracks.heading")}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm transition-colors hover:border-[var(--track-ielts)]">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: "var(--track-ielts)" }}
                >
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold">{t("tracks.ielts.name")}</h3>
                  <p className="text-xs font-medium text-[var(--track-ielts)]">
                    {t("tracks.ielts.goal")}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--color-muted-foreground)]">
                {t("tracks.ielts.summary")}
              </p>
            </article>

            <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm transition-colors hover:border-[var(--track-python)]">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: "var(--track-python)" }}
                >
                  <Terminal className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold">{t("tracks.python.name")}</h3>
                  <p className="text-xs font-medium text-[var(--track-python)]">
                    {t("tracks.python.goal")}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--color-muted-foreground)]">
                {t("tracks.python.summary")}
              </p>
            </article>
          </div>
        </section>

        <section aria-labelledby="arch-heading" className="space-y-4">
          <h2 id="arch-heading" className="text-lg font-semibold">
            {t("architecture.heading")}
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
              <HardDrive className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
              <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
                {t("architecture.localFirst")}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
              <RefreshCw className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
              <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
                {t("architecture.githubSync")}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
              <Cpu className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
              <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
                {t("architecture.coach")}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export function HelloStudyOS() {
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
      <HelloContent
        locale={locale}
        theme={theme}
        onToggleLocale={handleToggleLocale}
        onToggleTheme={handleToggleTheme}
      />
    </NextIntlClientProvider>
  );
}
