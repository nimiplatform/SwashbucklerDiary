import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, PenLine } from 'lucide-react';
import { MOOD_MAP, WEATHER_MAP } from '@/lib/catalog';
import {
  buildHeatmapWeeks,
  buildMonthGrid,
  computeDiaryStats,
  formatLocalDateKey,
  parseLocalDateKey,
} from '@/lib/diary-math';
import { COPY, formatMonthHeading, formatReadableDate } from '@/lib/i18n';
import { stripMarkdownExcerpt } from '@/lib/markdown';
import type { DiaryEntry, Locale } from '@/lib/types';

interface CalendarHeatmapViewProps {
  entries: readonly DiaryEntry[];
  locale: Locale;
  onOpenEntry: (entry: DiaryEntry) => void;
  onWriteForDate: (dateKey: string) => void;
}

const HEAT_VARS = [
  'var(--sd-heat-0)',
  'var(--sd-heat-1)',
  'var(--sd-heat-2)',
  'var(--sd-heat-3)',
  'var(--sd-heat-4)',
] as const;

export function CalendarHeatmapView({
  entries,
  locale,
  onOpenEntry,
  onWriteForDate,
}: CalendarHeatmapViewProps) {
  const t = COPY[locale].calendar;
  const streamT = COPY[locale].stream;

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatLocalDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [heatmapMode, setHeatmapMode] = useState<'intensity' | 'mood'>('intensity');

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, entries),
    [viewYear, viewMonth, entries],
  );

  const heatmapWeeks = useMemo(
    () => buildHeatmapWeeks(entries, 12, today),
    [entries, today],
  );

  const stats = useMemo(() => computeDiaryStats(entries, today), [entries, today]);

  const selectedDayEntries = useMemo(
    () => entries.filter((e) => e.entryDate === selectedDate),
    [entries, selectedDate],
  );

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1, 12, 0, 0, 0);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    const parsed = parseLocalDateKey(dateKey);
    setViewYear(parsed.getFullYear());
    setViewMonth(parsed.getMonth());
  };

  return (
    <div data-testid="swash-calendar-view" className="space-y-6">
      {/* Top Grid: Interactive Month Calendar + Selected Day Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Month Calendar */}
        <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-serif-diary text-lg font-semibold">
              {formatMonthHeading(viewYear, viewMonth, locale)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="swash-calendar-today"
                onClick={() => handleSelectDate(todayKey)}
                className="rounded-xl border border-[var(--sd-border)] px-2.5 py-1 text-xs font-medium text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]"
              >
                {t.today}
              </button>
              <button
                type="button"
                data-testid="swash-calendar-prev"
                onClick={() => stepMonth(-1)}
                aria-label="Previous month"
                className="rounded-xl border border-[var(--sd-border)] p-1.5 text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-testid="swash-calendar-next"
                onClick={() => stepMonth(1)}
                aria-label="Next month"
                className="rounded-xl border border-[var(--sd-border)] p-1.5 text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-semibold text-[var(--sd-text-muted)]">
            {t.weekdaysShort.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              const isSelected = cell.dateKey === selectedDate;
              const isToday = cell.dateKey === todayKey;
              const moodInfo = cell.dominantMood ? MOOD_MAP[cell.dominantMood] : null;
              const hasEntries = cell.entries.length > 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  data-testid={`swash-calendar-day-${cell.dateKey}`}
                  onClick={() => setSelectedDate(cell.dateKey)}
                  className={`flex min-h-[54px] flex-col items-center justify-between rounded-xl border p-1.5 text-xs transition ${
                    isSelected
                      ? 'border-[var(--sd-accent)] bg-[var(--sd-accent-soft)] font-semibold text-[var(--sd-accent)]'
                      : isToday
                        ? 'border-[var(--sd-sage)]/60 bg-[var(--sd-sage-soft)]/50 font-semibold text-[var(--sd-text)]'
                        : cell.inMonth
                          ? 'border-transparent bg-[var(--sd-bg)]/60 text-[var(--sd-text)] hover:border-[var(--sd-border-strong)]'
                          : 'border-transparent bg-transparent text-[var(--sd-text-muted)]/45 hover:border-[var(--sd-border)]'
                  }`}
                >
                  <span className="tabular-nums text-[12px]">{cell.dayNumber}</span>
                  <span className="flex h-5 items-center justify-center text-sm leading-none">
                    {moodInfo ? (
                      <span title={moodInfo.label[locale]}>{moodInfo.emoji}</span>
                    ) : hasEntries ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--sd-accent)]" />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Entries */}
        <section className="flex flex-col rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-border)] pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--sd-text-muted)]">
                {t.entriesOnDate}
              </p>
              <h3 className="font-serif-diary mt-0.5 text-base font-semibold">
                {formatReadableDate(selectedDate, locale)}
              </h3>
            </div>

            <button
              type="button"
              data-testid="swash-calendar-write-day"
              onClick={() => onWriteForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--sd-accent-hover)]"
            >
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.writeForDate}</span>
            </button>
          </div>

          {selectedDayEntries.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-[var(--sd-text-muted)]">{t.noEntriesOnDate}</p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto">
              {selectedDayEntries.map((entry) => {
                const moodInfo = entry.mood ? MOOD_MAP[entry.mood] : null;
                const weatherInfo = entry.weather ? WEATHER_MAP[entry.weather] : null;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpenEntry(entry)}
                    className="block w-full rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)]/70 p-3.5 text-left transition hover:border-[var(--sd-accent)]"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs text-[var(--sd-text-muted)]">
                      <span className="tabular-nums">{entry.entryTime}</span>
                      <span className="flex items-center gap-1.5">
                        {moodInfo && <span>{moodInfo.emoji}</span>}
                        {weatherInfo && <span>{weatherInfo.emoji}</span>}
                      </span>
                    </div>
                    <div className="font-serif-diary text-sm font-semibold text-[var(--sd-text)]">
                      {entry.title || streamT.untitled}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--sd-text-muted)]">
                      {stripMarkdownExcerpt(entry.content, 120)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 12-Week Activity & Mood Heatmap + Mood Balance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-diary text-base font-semibold">{t.heatmapTitle}</h3>
              <p className="mt-0.5 text-xs text-[var(--sd-text-muted)]">{t.heatmapSubtitle}</p>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-0.5 text-xs">
              <button
                type="button"
                data-testid="swash-heatmap-mode-intensity"
                onClick={() => setHeatmapMode('intensity')}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  heatmapMode === 'intensity'
                    ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs'
                    : 'text-[var(--sd-text-muted)]'
                }`}
              >
                {t.modeIntensity}
              </button>
              <button
                type="button"
                data-testid="swash-heatmap-mode-mood"
                onClick={() => setHeatmapMode('mood')}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  heatmapMode === 'mood'
                    ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs'
                    : 'text-[var(--sd-text-muted)]'
                }`}
              >
                {t.modeMood}
              </button>
            </div>
          </div>

          <div
            data-testid="swash-heatmap-grid"
            className="flex items-start gap-2 overflow-x-auto pb-2"
          >
            <div className="flex flex-col gap-1.5 pt-0.5 text-[10px] text-[var(--sd-text-muted)]">
              {t.weekdaysShort.map((wd, idx) => (
                <div key={wd} className="flex h-5 items-center">
                  {idx % 2 === 1 ? wd : ''}
                </div>
              ))}
            </div>

            <div className="flex gap-1.5">
              {heatmapWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((cell) => {
                    const moodInfo = cell.dominantMood ? MOOD_MAP[cell.dominantMood] : null;
                    const bgColor =
                      heatmapMode === 'mood' && moodInfo
                        ? moodInfo.color
                        : HEAT_VARS[cell.level];
                    const isSelected = cell.dateKey === selectedDate;
                    const tooltip = `${cell.dateKey} · ${cell.count} ${
                      locale === 'zh' ? '篇' : cell.count === 1 ? 'entry' : 'entries'
                    }${moodInfo ? ` · ${moodInfo.emoji} ${moodInfo.label[locale]}` : ''}`;

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => handleSelectDate(cell.dateKey)}
                        title={tooltip}
                        aria-label={tooltip}
                        style={{ backgroundColor: bgColor }}
                        className={`h-5 w-5 rounded-[5px] transition hover:scale-110 ${
                          isSelected ? 'ring-2 ring-[var(--sd-text)] ring-offset-1 ring-offset-[var(--sd-surface)]' : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {heatmapMode === 'intensity' && (
            <div className="mt-2 flex items-center justify-end gap-1.5 text-[11px] text-[var(--sd-text-muted)]">
              <span>{t.less}</span>
              {HEAT_VARS.map((v, idx) => (
                <span
                  key={idx}
                  style={{ backgroundColor: v }}
                  className="inline-block h-3.5 w-3.5 rounded-[3px]"
                />
              ))}
              <span>{t.more}</span>
            </div>
          )}
        </section>

        {/* Mood Balance Breakdown */}
        <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <h3 className="font-serif-diary mb-4 text-base font-semibold">
            {t.moodBreakdownTitle}
          </h3>
          {stats.moodCounts.length === 0 ? (
            <p className="text-xs text-[var(--sd-text-muted)]">{streamT.none}</p>
          ) : (
            <div className="space-y-2.5">
              {stats.moodCounts.slice(0, 6).map(({ mood, count }) => {
                const info = MOOD_MAP[mood];
                const pct = Math.max(
                  8,
                  Math.round((count / Math.max(1, stats.totalEntries)) * 100),
                );
                return (
                  <div key={mood} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">
                        {info.emoji} {info.label[locale]}
                      </span>
                      <span className="tabular-nums text-[var(--sd-text-muted)]">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--sd-surface-subtle)]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: info.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
