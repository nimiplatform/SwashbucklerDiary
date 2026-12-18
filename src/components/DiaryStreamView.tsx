import {
  ArrowDownUp,
  BookOpen,
  CalendarClock,
  EyeOff,
  FilterX,
  Flame,
  MapPin,
  PenLine,
  Pin,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import { MOOD_LIST, MOOD_MAP, WEATHER_LIST, WEATHER_MAP } from '@/lib/catalog';
import { countDiaryWords, type DiaryStats } from '@/lib/diary-math';
import { COPY, formatReadableDate, getTimeGreeting } from '@/lib/i18n';
import { stripMarkdownExcerpt } from '@/lib/markdown';
import type {
  DiaryEntry,
  DiaryFilter,
  Locale,
  MoodKey,
  WeatherKey,
} from '@/lib/types';

interface DiaryStreamViewProps {
  entries: readonly DiaryEntry[];
  totalEntryCount: number;
  stats: DiaryStats;
  filter: DiaryFilter;
  locale: Locale;
  privacyBlur: boolean;
  onThisDayCount: number;
  onChangeFilter: (patch: Partial<DiaryFilter>) => void;
  onResetFilters: () => void;
  onOpenEntry: (entry: DiaryEntry) => void;
  onEditEntry: (entry: DiaryEntry) => void;
  onTogglePin: (id: string) => void;
  onReflectEntry: (entry: DiaryEntry) => void;
  onComposeNew: () => void;
  onJumpFlashback: () => void;
}

export function DiaryStreamView({
  entries,
  totalEntryCount,
  stats,
  filter,
  locale,
  privacyBlur,
  onThisDayCount,
  onChangeFilter,
  onResetFilters,
  onOpenEntry,
  onEditEntry,
  onTogglePin,
  onReflectEntry,
  onComposeNew,
  onJumpFlashback,
}: DiaryStreamViewProps) {
  const t = COPY[locale].stream;
  const greeting = getTimeGreeting(new Date().getHours(), locale);

  const hasActiveFilters =
    filter.query.trim() !== '' ||
    filter.mood !== 'all' ||
    filter.weather !== 'all' ||
    filter.tag !== 'all' ||
    filter.dateFrom !== '' ||
    filter.dateTo !== '' ||
    filter.pinnedOnly;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
      {/* Main stream column */}
      <div className="space-y-4">
        {/* Warm greeting & Search header */}
        <div className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-xs sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-serif-diary text-lg font-semibold text-[var(--sd-text)]">
                {greeting}
              </p>
              <p className="mt-0.5 text-xs text-[var(--sd-text-muted)]">
                {COPY[locale].tagline}
              </p>
            </div>
            {privacyBlur && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sd-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--sd-text-muted)]">
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.privacyBlurredHint}</span>
              </span>
            )}
          </div>

          {/* Search input */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--sd-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              data-testid="swash-stream-search"
              value={filter.query}
              onChange={(e) => onChangeFilter({ query: e.target.value })}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--sd-text)] outline-none transition focus:border-[var(--sd-accent)]"
            />
          </div>

          {/* Filters row */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              aria-label={t.allMoods}
              data-testid="swash-filter-mood"
              value={filter.mood}
              onChange={(e) => onChangeFilter({ mood: e.target.value as MoodKey | 'all' })}
              className="rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            >
              <option value="all">{t.allMoods}</option>
              {MOOD_LIST.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.emoji} {m.label[locale]}
                </option>
              ))}
            </select>

            <select
              aria-label={t.allWeathers}
              data-testid="swash-filter-weather"
              value={filter.weather}
              onChange={(e) => onChangeFilter({ weather: e.target.value as WeatherKey | 'all' })}
              className="rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            >
              <option value="all">{t.allWeathers}</option>
              {WEATHER_LIST.map((w) => (
                <option key={w.key} value={w.key}>
                  {w.emoji} {w.label[locale]}
                </option>
              ))}
            </select>

            <select
              aria-label={t.allTags}
              data-testid="swash-filter-tag"
              value={filter.tag}
              onChange={(e) => onChangeFilter({ tag: e.target.value })}
              className="rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            >
              <option value="all">{t.allTags}</option>
              {stats.tagCounts.map(({ tag, count }) => (
                <option key={tag} value={tag}>
                  #{tag} ({count})
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label={t.dateFrom}
              value={filter.dateFrom}
              onChange={(e) => onChangeFilter({ dateFrom: e.target.value })}
              className="rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 py-1.5 text-xs text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            />
            <input
              type="date"
              aria-label={t.dateTo}
              value={filter.dateTo}
              onChange={(e) => onChangeFilter({ dateTo: e.target.value })}
              className="rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 py-1.5 text-xs text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            />

            <button
              type="button"
              data-testid="swash-filter-pinned"
              aria-pressed={filter.pinnedOnly}
              onClick={() => onChangeFilter({ pinnedOnly: !filter.pinnedOnly })}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                filter.pinnedOnly
                  ? 'border-[var(--sd-accent)] bg-[var(--sd-accent-soft)] text-[var(--sd-accent)]'
                  : 'border-[var(--sd-border)] bg-[var(--sd-bg)] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.pinnedOnly}</span>
            </button>

            <button
              type="button"
              data-testid="swash-filter-sort"
              onClick={() =>
                onChangeFilter({
                  sortOrder: filter.sortOrder === 'newest' ? 'oldest' : 'newest',
                })
              }
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]"
            >
              <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{filter.sortOrder === 'newest' ? t.newestFirst : t.oldestFirst}</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                data-testid="swash-filter-clear"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[var(--sd-accent)] hover:bg-[var(--sd-accent-soft)]"
              >
                <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.clearFilters}</span>
              </button>
            )}
          </div>
        </div>

        {/* Entries list or empty states */}
        {totalEntryCount === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--sd-border-strong)] bg-[var(--sd-surface)] px-6 py-14 text-center">
            <BookOpen className="mb-3 h-9 w-9 text-[var(--sd-accent)]/70" aria-hidden="true" />
            <h3 className="font-serif-diary text-lg font-semibold">{t.emptyTitle}</h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--sd-text-muted)]">
              {t.emptySubtitle}
            </p>
            <button
              type="button"
              onClick={onComposeNew}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--sd-accent-hover)]"
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>{t.writeFirst}</span>
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--sd-border-strong)] bg-[var(--sd-surface)] px-6 py-12 text-center">
            <h3 className="font-serif-diary text-base font-semibold">{t.noMatchesTitle}</h3>
            <p className="mt-1 text-xs text-[var(--sd-text-muted)]">{t.noMatchesSubtitle}</p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-3 rounded-xl border border-[var(--sd-border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--sd-accent)] hover:bg-[var(--sd-accent-soft)]"
            >
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div data-testid="swash-entry-list" className="space-y-3.5">
            {entries.map((entry) => {
              const moodInfo = entry.mood ? MOOD_MAP[entry.mood] : null;
              const weatherInfo = entry.weather ? WEATHER_MAP[entry.weather] : null;
              const wordCount = countDiaryWords(`${entry.title}\n${entry.content}`).words;
              const excerpt = stripMarkdownExcerpt(entry.content, 210);

              return (
                <article
                  key={entry.id}
                  data-testid={`swash-entry-card-${entry.id}`}
                  className="group rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-4 shadow-xs transition hover:border-[var(--sd-border-strong)] hover:shadow-sm sm:p-5"
                >
                  {/* Card top meta */}
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-border)]/70 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="tabular-nums font-semibold text-[var(--sd-text)]">
                        {formatReadableDate(entry.entryDate, locale)}
                      </span>
                      <span className="tabular-nums text-[var(--sd-text-muted)]">
                        {entry.entryTime}
                      </span>
                      {entry.pinned && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--sd-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sd-accent)]">
                          <Pin className="h-3 w-3" />
                          {t.pinned}
                        </span>
                      )}
                      {moodInfo && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                          style={{ backgroundColor: moodInfo.softBg, color: moodInfo.color }}
                        >
                          <span>{moodInfo.emoji}</span>
                          <span>{moodInfo.label[locale]}</span>
                        </span>
                      )}
                      {weatherInfo && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sd-surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--sd-text-muted)]">
                          <span>{weatherInfo.emoji}</span>
                          <span>{weatherInfo.label[locale]}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-85 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => onTogglePin(entry.id)}
                        title={entry.pinned ? COPY[locale].reader.unpin : COPY[locale].reader.pin}
                        className={`rounded-lg p-1.5 text-xs transition hover:bg-[var(--sd-surface-subtle)] ${
                          entry.pinned ? 'text-[var(--sd-accent)]' : 'text-[var(--sd-text-muted)]'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditEntry(entry)}
                        title={COPY[locale].reader.edit}
                        className="rounded-lg p-1.5 text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]"
                      >
                        <PenLine className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReflectEntry(entry)}
                        title={COPY[locale].reader.reflectThis}
                        className="rounded-lg p-1.5 text-[var(--sd-sage)] hover:bg-[var(--sd-sage-soft)]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Clickable body opens calm reader */}
                  <button
                    type="button"
                    onClick={() => onOpenEntry(entry)}
                    className="block w-full text-left"
                  >
                    <h3 className="font-serif-diary text-lg font-semibold text-[var(--sd-text)] transition group-hover:text-[var(--sd-accent)]">
                      {entry.title || t.untitled}
                    </h3>
                    {excerpt && (
                      <p
                        className={`mt-1.5 text-sm leading-relaxed text-[var(--sd-text-muted)] ${
                          privacyBlur ? 'privacy-blur-text' : ''
                        }`}
                      >
                        {excerpt}
                      </p>
                    )}
                  </button>

                  {/* Card footer: tags, location, word count */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sd-text-muted)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            onChangeFilter({ tag: filter.tag === tag ? 'all' : tag })
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                            filter.tag === tag
                              ? 'bg-[var(--sd-accent)] text-white'
                              : 'bg-[var(--sd-surface-subtle)] text-[var(--sd-text-muted)] hover:text-[var(--sd-accent)]'
                          }`}
                        >
                          #{tag}
                        </button>
                      ))}
                      {entry.location && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--sd-text-muted)]">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          <span>{entry.location}</span>
                        </span>
                      )}
                    </div>

                    <span className="tabular-nums text-[11px]">
                      {wordCount} {t.wordsUnit}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right-hand Almanac & Stats Sidebar (faithful to SwashbucklerDiary desktop layout) */}
      <aside className="space-y-4">
        <div
          data-testid="swash-almanac-card"
          className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs"
        >
          <h2 className="font-serif-diary mb-4 text-base font-semibold text-[var(--sd-text)]">
            {t.almanacTitle}
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[var(--sd-bg)] p-3">
              <div className="text-[11px] text-[var(--sd-text-muted)]">{t.totalEntries}</div>
              <div className="tabular-nums mt-0.5 font-serif-diary text-2xl font-bold">
                {stats.totalEntries}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--sd-bg)] p-3">
              <div className="text-[11px] text-[var(--sd-text-muted)]">{t.totalWords}</div>
              <div className="tabular-nums mt-0.5 font-serif-diary text-2xl font-bold">
                {stats.totalWords.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--sd-bg)] p-3">
              <div className="flex items-center gap-1 text-[11px] text-[var(--sd-text-muted)]">
                <Flame className="h-3 w-3 text-[var(--sd-accent)]" aria-hidden="true" />
                <span>{t.currentStreak}</span>
              </div>
              <div className="tabular-nums mt-0.5 font-serif-diary text-xl font-bold text-[var(--sd-accent)]">
                {stats.currentStreak}
                <span className="ml-0.5 text-xs font-normal text-[var(--sd-text-muted)]">
                  {t.daysUnit}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-[var(--sd-bg)] p-3">
              <div className="text-[11px] text-[var(--sd-text-muted)]">{t.activeDays}</div>
              <div className="tabular-nums mt-0.5 font-serif-diary text-xl font-bold">
                {stats.activeDays}
              </div>
            </div>
          </div>

          <dl className="mt-4 space-y-2 border-t border-[var(--sd-border)] pt-3.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-[var(--sd-text-muted)]">{t.longestStreak}</dt>
              <dd className="tabular-nums font-medium">
                {stats.longestStreak} {t.daysUnit}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[var(--sd-text-muted)]">{t.topMood}</dt>
              <dd className="font-medium">
                {stats.topMood
                  ? `${MOOD_MAP[stats.topMood].emoji} ${MOOD_MAP[stats.topMood].label[locale]}`
                  : t.none}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[var(--sd-text-muted)]">{t.topWeather}</dt>
              <dd className="font-medium">
                {stats.topWeather
                  ? `${WEATHER_MAP[stats.topWeather].emoji} ${WEATHER_MAP[stats.topWeather].label[locale]}`
                  : t.none}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--sd-text-muted)]">{t.dateSpan}</dt>
              <dd className="tabular-nums text-right text-[11px] font-medium">
                {stats.earliestDate && stats.latestDate
                  ? `${stats.earliestDate} → ${stats.latestDate}`
                  : t.none}
              </dd>
            </div>
          </dl>
        </div>

        {/* On This Day teaser card */}
        {onThisDayCount > 0 && (
          <div className="rounded-2xl border border-[var(--sd-accent)]/30 bg-[var(--sd-accent-soft)]/55 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--sd-accent)]">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>{t.onThisDayTeaser}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--sd-text-muted)]">
              {locale === 'zh'
                ? `往年今日共有 ${onThisDayCount} 篇记忆等待重逢。`
                : `${onThisDayCount} past-year ${onThisDayCount === 1 ? 'memory' : 'memories'} waiting from this exact calendar day.`}
            </p>
            <button
              type="button"
              onClick={onJumpFlashback}
              className="mt-3 rounded-xl bg-[var(--sd-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--sd-accent)] shadow-xs transition hover:opacity-90"
            >
              {t.viewFlashback}
            </button>
          </div>
        )}

        {/* Tags cloud */}
        {stats.tagCounts.length > 0 && (
          <div className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--sd-text-muted)]">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.tagsTitle}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stats.tagCounts.map(({ tag, count }) => {
                const active = filter.tag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onChangeFilter({ tag: active ? 'all' : tag })}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-[var(--sd-accent)] text-white'
                        : 'bg-[var(--sd-bg)] text-[var(--sd-text-muted)] hover:text-[var(--sd-accent)]'
                    }`}
                  >
                    #{tag}{' '}
                    <span className="tabular-nums opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
