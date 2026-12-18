import { useMemo, useState } from 'react';
import { CalendarClock, Shuffle, Sparkles } from 'lucide-react';
import { MOOD_MAP, WEATHER_MAP } from '@/lib/catalog';
import { findOnThisDayEntries, formatLocalDateKey } from '@/lib/diary-math';
import { COPY, formatReadableDate } from '@/lib/i18n';
import { stripMarkdownExcerpt } from '@/lib/markdown';
import type { DiaryEntry, Locale } from '@/lib/types';

interface FlashbackViewProps {
  entries: readonly DiaryEntry[];
  locale: Locale;
  onOpenEntry: (entry: DiaryEntry) => void;
  onReflectEntry: (entry: DiaryEntry) => void;
}

export function FlashbackView({
  entries,
  locale,
  onOpenEntry,
  onReflectEntry,
}: FlashbackViewProps) {
  const t = COPY[locale].flashback;
  const streamT = COPY[locale].stream;

  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const [targetDate, setTargetDate] = useState(todayKey);
  const [randomMemoryId, setRandomMemoryId] = useState<string | null>(null);

  const flashback = useMemo(
    () => findOnThisDayEntries(entries, targetDate),
    [entries, targetDate],
  );

  const randomMemory = useMemo(
    () => (randomMemoryId ? entries.find((e) => e.id === randomMemoryId) ?? null : null),
    [entries, randomMemoryId],
  );

  const handlePickRandom = () => {
    if (entries.length === 0) return;
    const candidates =
      entries.length > 1 ? entries.filter((e) => e.id !== randomMemoryId) : entries;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (picked) setRandomMemoryId(picked.id);
  };

  const renderCard = (entry: DiaryEntry, badge?: string) => {
    const moodInfo = entry.mood ? MOOD_MAP[entry.mood] : null;
    const weatherInfo = entry.weather ? WEATHER_MAP[entry.weather] : null;
    return (
      <div
        key={entry.id}
        className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs transition hover:border-[var(--sd-border-strong)]"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {badge && (
              <span className="rounded-full bg-[var(--sd-accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--sd-accent)]">
                {badge}
              </span>
            )}
            <span className="tabular-nums font-medium text-[var(--sd-text-muted)]">
              {formatReadableDate(entry.entryDate, locale)} · {entry.entryTime}
            </span>
            {moodInfo && (
              <span>
                {moodInfo.emoji} {moodInfo.label[locale]}
              </span>
            )}
            {weatherInfo && <span>{weatherInfo.emoji}</span>}
          </div>

          <button
            type="button"
            onClick={() => onReflectEntry(entry)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--sd-sage)] hover:bg-[var(--sd-sage-soft)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{COPY[locale].reader.reflectThis}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenEntry(entry)}
          className="block w-full text-left"
        >
          <h4 className="font-serif-diary text-lg font-semibold text-[var(--sd-text)] hover:text-[var(--sd-accent)]">
            {entry.title || streamT.untitled}
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--sd-text-muted)]">
            {stripMarkdownExcerpt(entry.content, 240)}
          </p>
        </button>
      </div>
    );
  };

  return (
    <div data-testid="swash-flashback-view" className="space-y-6">
      {/* Header & Controls */}
      <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[var(--sd-accent)]">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-serif-diary text-xl font-bold text-[var(--sd-text)]">
                {t.title}
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--sd-text-muted)]">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-3 py-1.5 text-xs">
              <span className="text-[var(--sd-text-muted)]">{t.datePickerLabel}</span>
              <input
                type="date"
                data-testid="swash-flashback-date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value || todayKey)}
                className="bg-transparent font-medium text-[var(--sd-text)] outline-none"
              />
            </label>

            <button
              type="button"
              onClick={() => setTargetDate(todayKey)}
              className="rounded-xl border border-[var(--sd-border)] px-3 py-1.5 text-xs font-medium text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              {t.jumpToday}
            </button>

            <button
              type="button"
              data-testid="swash-flashback-random"
              onClick={handlePickRandom}
              disabled={entries.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--sd-accent-hover)] disabled:opacity-45"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.randomMemory}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Random Memory Capsule if triggered */}
      {randomMemory && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sd-accent)]">
            {t.randomMemory}
          </h3>
          {renderCard(randomMemory, locale === 'zh' ? '随机记忆胶囊' : 'Memory Capsule')}
        </section>
      )}

      {/* Past Years on Same Month & Day */}
      <section className="space-y-3">
        <h3 className="font-serif-diary text-base font-semibold text-[var(--sd-text)]">
          {t.pastYearsHeading}
        </h3>
        {flashback.exactPastYears.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--sd-border-strong)] bg-[var(--sd-surface)] p-8 text-center">
            <p className="font-serif-diary text-base font-semibold">{t.noPastYearsTitle}</p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--sd-text-muted)]">
              {t.noPastYearsBody}
            </p>
          </div>
        ) : (
          <div data-testid="swash-flashback-past-list" className="space-y-3">
            {flashback.exactPastYears.map(({ yearsAgo, entry }) =>
              renderCard(entry, t.yearsAgo(yearsAgo)),
            )}
          </div>
        )}
      </section>

      {/* Exact date entries from selected year */}
      {flashback.exactDateEntries.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-serif-diary text-base font-semibold text-[var(--sd-text)]">
            {t.thisYearHeading}
          </h3>
          <div className="space-y-3">
            {flashback.exactDateEntries.map((entry) => renderCard(entry))}
          </div>
        </section>
      )}

      {/* Same day of month in other months */}
      {flashback.sameDayOtherMonths.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-serif-diary text-base font-semibold text-[var(--sd-text)]">
            {t.sameDayOtherMonthsHeading}
          </h3>
          <div className="space-y-3">
            {flashback.sameDayOtherMonths.map((entry) => renderCard(entry))}
          </div>
        </section>
      )}
    </div>
  );
}
