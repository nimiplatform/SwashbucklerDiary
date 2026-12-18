import type { DiaryEntry, DiaryFilter, MoodKey, WeatherKey } from './types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatLocalTimeKey(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function shiftDays(dateKey: string, deltaDays: number): string {
  const base = parseLocalDateKey(dateKey);
  base.setDate(base.getDate() + deltaDays);
  return formatLocalDateKey(base);
}

export function shiftYears(dateKey: string, deltaYears: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const targetYear = (y || 2026) + deltaYears;
  const maxDay = new Date(targetYear, m || 1, 0).getDate();
  return `${targetYear}-${pad2(m || 1)}-${pad2(Math.min(d || 1, maxDay))}`;
}

export function diffDaysBetweenKeys(earlierKey: string, laterKey: string): number {
  const a = parseLocalDateKey(earlierKey);
  const b = parseLocalDateKey(laterKey);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export interface WordMetrics {
  words: number;
  chars: number;
  cjkChars: number;
  latinWords: number;
}

/**
 * Counts words accurately across English/Latin prose and CJK text while stripping
 * lightweight Markdown punctuation so live counters feel natural for bilingual users.
 */
export function countDiaryWords(markdown: string): WordMetrics {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*\n?|```/g, ' '))
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~|-]+/g, ' ')
    .trim();

  if (!cleaned) {
    return { words: 0, chars: 0, cjkChars: 0, latinWords: 0 };
  }

  const cjkMatches = cleaned.match(/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g);
  const cjkChars = cjkMatches ? cjkMatches.length : 0;

  const withoutCjk = cleaned.replace(
    /[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/g,
    ' ',
  );
  const latinMatches = withoutCjk.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  const latinWords = latinMatches ? latinMatches.length : 0;

  const chars = markdown.replace(/\s+/g, '').length;
  return {
    words: cjkChars + latinWords,
    chars,
    cjkChars,
    latinWords,
  };
}

export function compareEntriesChronologically(
  a: DiaryEntry,
  b: DiaryEntry,
  sortOrder: 'newest' | 'oldest',
): number {
  const keyA = `${a.entryDate}T${a.entryTime || '00:00'}#${a.createdAt}`;
  const keyB = `${b.entryDate}T${b.entryTime || '00:00'}#${b.createdAt}`;
  const cmp = keyA.localeCompare(keyB);
  return sortOrder === 'newest' ? -cmp : cmp;
}

export function filterDiaryEntries(
  entries: readonly DiaryEntry[],
  filter: DiaryFilter,
): DiaryEntry[] {
  const q = filter.query.trim().toLowerCase();

  const filtered = entries.filter((entry) => {
    if (filter.pinnedOnly && !entry.pinned) return false;
    if (filter.mood !== 'all' && entry.mood !== filter.mood) return false;
    if (filter.weather !== 'all' && entry.weather !== filter.weather) return false;
    if (filter.tag !== 'all' && !entry.tags.includes(filter.tag)) return false;
    if (filter.dateFrom && entry.entryDate < filter.dateFrom) return false;
    if (filter.dateTo && entry.entryDate > filter.dateTo) return false;

    if (q) {
      const haystack = [
        entry.title,
        entry.content,
        entry.location,
        entry.entryDate,
        ...entry.tags,
      ]
        .join('\n')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }
    return compareEntriesChronologically(a, b, filter.sortOrder);
  });
}

export interface DiaryStats {
  totalEntries: number;
  totalWords: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  topMood: MoodKey | null;
  topWeather: WeatherKey | null;
  earliestDate: string | null;
  latestDate: string | null;
  tagCounts: Array<{ tag: string; count: number }>;
  moodCounts: Array<{ mood: MoodKey; count: number }>;
}

export function computeStreaks(
  uniqueSortedAscDates: readonly string[],
  referenceDateKey: string,
): { currentStreak: number; longestStreak: number } {
  if (uniqueSortedAscDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longestStreak = 1;
  let running = 1;

  for (let i = 1; i < uniqueSortedAscDates.length; i += 1) {
    const gap = diffDaysBetweenKeys(uniqueSortedAscDates[i - 1], uniqueSortedAscDates[i]);
    if (gap === 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (gap > 1) {
      running = 1;
    }
  }

  // Current streak counts backward from referenceDateKey (or yesterday if nothing written today yet)
  const dateSet = new Set(uniqueSortedAscDates);
  const yesterdayKey = shiftDays(referenceDateKey, -1);
  let cursor: string | null = dateSet.has(referenceDateKey)
    ? referenceDateKey
    : dateSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  let currentStreak = 0;
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDays(cursor, -1);
  }

  return { currentStreak, longestStreak };
}

export function computeDiaryStats(
  entries: readonly DiaryEntry[],
  referenceDate: Date = new Date(),
): DiaryStats {
  const totalEntries = entries.length;
  let totalWords = 0;
  const dateSet = new Set<string>();
  const moodMap = new Map<MoodKey, number>();
  const weatherMap = new Map<WeatherKey, number>();
  const tagMap = new Map<string, number>();

  for (const entry of entries) {
    totalWords += countDiaryWords(`${entry.title}\n${entry.content}`).words;
    dateSet.add(entry.entryDate);
    if (entry.mood) {
      moodMap.set(entry.mood, (moodMap.get(entry.mood) ?? 0) + 1);
    }
    if (entry.weather) {
      weatherMap.set(entry.weather, (weatherMap.get(entry.weather) ?? 0) + 1);
    }
    for (const tag of entry.tags) {
      tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
    }
  }

  const sortedDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
  const { currentStreak, longestStreak } = computeStreaks(
    sortedDates,
    formatLocalDateKey(referenceDate),
  );

  const moodCounts = Array.from(moodMap.entries())
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count || a.mood.localeCompare(b.mood));

  const weatherCounts = Array.from(weatherMap.entries())
    .map(([weather, count]) => ({ weather, count }))
    .sort((a, b) => b.count - a.count || a.weather.localeCompare(b.weather));

  const tagCounts = Array.from(tagMap.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  return {
    totalEntries,
    totalWords,
    activeDays: sortedDates.length,
    currentStreak,
    longestStreak,
    topMood: moodCounts[0]?.mood ?? null,
    topWeather: weatherCounts[0]?.weather ?? null,
    earliestDate: sortedDates[0] ?? null,
    latestDate: sortedDates[sortedDates.length - 1] ?? null,
    tagCounts,
    moodCounts,
  };
}

export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  inMonth: boolean;
  entries: DiaryEntry[];
  dominantMood: MoodKey | null;
}

function getDominantMood(entries: readonly DiaryEntry[]): MoodKey | null {
  if (entries.length === 0) return null;
  const sorted = [...entries].sort((a, b) => compareEntriesChronologically(a, b, 'newest'));
  for (const item of sorted) {
    if (item.mood) return item.mood;
  }
  return null;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  entries: readonly DiaryEntry[],
): CalendarDayCell[] {
  const byDate = new Map<string, DiaryEntry[]>();
  for (const entry of entries) {
    const list = byDate.get(entry.entryDate) ?? [];
    list.push(entry);
    byDate.set(entry.entryDate, list);
  }

  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const gridStart = new Date(year, monthIndex, 1 - startWeekday, 12, 0, 0, 0);
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i += 1) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    const dateKey = formatLocalDateKey(d);
    const dayEntries = (byDate.get(dateKey) ?? []).sort((a, b) =>
      compareEntriesChronologically(a, b, 'newest'),
    );
    cells.push({
      dateKey,
      dayNumber: d.getDate(),
      inMonth: d.getMonth() === monthIndex && d.getFullYear() === year,
      entries: dayEntries,
      dominantMood: getDominantMood(dayEntries),
    });
  }

  return cells;
}

export interface HeatmapCell {
  dateKey: string;
  weekday: number; // 0-6
  count: number;
  words: number;
  level: 0 | 1 | 2 | 3 | 4;
  dominantMood: MoodKey | null;
}

/**
 * Builds a column-oriented N-week heatmap ending on the week containing `referenceDate`.
 */
export function buildHeatmapWeeks(
  entries: readonly DiaryEntry[],
  weeks = 12,
  referenceDate: Date = new Date(),
): HeatmapCell[][] {
  const byDate = new Map<string, DiaryEntry[]>();
  for (const entry of entries) {
    const list = byDate.get(entry.entryDate) ?? [];
    list.push(entry);
    byDate.set(entry.entryDate, list);
  }

  const todayKey = formatLocalDateKey(referenceDate);
  const ref = parseLocalDateKey(todayKey);
  const refWeekday = ref.getDay();
  // End on Saturday of the reference week so columns stay aligned Sun..Sat
  const endOffset = 6 - refWeekday;
  const endDate = new Date(ref);
  endDate.setDate(ref.getDate() + endOffset);

  const totalDays = weeks * 7;
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - (totalDays - 1));

  const columns: HeatmapCell[][] = [];
  for (let w = 0; w < weeks; w += 1) {
    const col: HeatmapCell[] = [];
    for (let dayIdx = 0; dayIdx < 7; dayIdx += 1) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + w * 7 + dayIdx);
      const dateKey = formatLocalDateKey(d);
      const dayEntries = byDate.get(dateKey) ?? [];
      const count = dayEntries.length;
      const words = dayEntries.reduce(
        (sum, e) => sum + countDiaryWords(`${e.title}\n${e.content}`).words,
        0,
      );
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (count >= 3 || words >= 260) level = 4;
      else if (count === 2 || words >= 150) level = 3;
      else if (words >= 60) level = 2;
      else if (count >= 1) level = 1;

      col.push({
        dateKey,
        weekday: dayIdx,
        count,
        words,
        level,
        dominantMood: getDominantMood(dayEntries),
      });
    }
    columns.push(col);
  }

  return columns;
}

export interface OnThisDayResult {
  exactPastYears: Array<{ yearsAgo: number; entry: DiaryEntry }>;
  sameDayOtherMonths: DiaryEntry[];
  exactDateEntries: DiaryEntry[];
}

export function findOnThisDayEntries(
  entries: readonly DiaryEntry[],
  targetDateKey: string,
): OnThisDayResult {
  const [targetYear, targetMonth, targetDay] = targetDateKey.split('-').map(Number);

  const exactPastYears: Array<{ yearsAgo: number; entry: DiaryEntry }> = [];
  const sameDayOtherMonths: DiaryEntry[] = [];
  const exactDateEntries: DiaryEntry[] = [];

  for (const entry of entries) {
    const [y, m, d] = entry.entryDate.split('-').map(Number);
    if (!y || !m || !d) continue;

    if (entry.entryDate === targetDateKey) {
      exactDateEntries.push(entry);
    } else if (m === targetMonth && d === targetDay && y < targetYear) {
      exactPastYears.push({ yearsAgo: targetYear - y, entry });
    } else if (d === targetDay && !(y === targetYear && m === targetMonth)) {
      sameDayOtherMonths.push(entry);
    }
  }

  exactPastYears.sort(
    (a, b) =>
      a.yearsAgo - b.yearsAgo || compareEntriesChronologically(a.entry, b.entry, 'newest'),
  );
  sameDayOtherMonths.sort((a, b) => compareEntriesChronologically(a, b, 'newest'));
  exactDateEntries.sort((a, b) => compareEntriesChronologically(a, b, 'newest'));

  return {
    exactPastYears,
    sameDayOtherMonths,
    exactDateEntries,
  };
}
