import { isValidMood, isValidWeather } from './catalog';
import { formatLocalDateKey, formatLocalTimeKey } from './diary-math';
import { createStarterEntries, DEFAULT_PROFILE } from './seed-data';
import type {
  DiaryEntry,
  DiaryEntryDraft,
  DiaryPreferences,
  DiaryStoreData,
  Locale,
  ThemeMode,
} from './types';

export const STORAGE_KEY = 'swashbuckler-diary:vault:v1';

export function detectDefaultLocale(): Locale {
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }
  return 'en';
}

export function createInitialStoreData(
  referenceDate: Date = new Date(),
  locale: Locale = detectDefaultLocale(),
): DiaryStoreData {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    preferences: {
      locale,
      theme: 'auto',
      privacyBlur: false,
    },
    entries: createStarterEntries(referenceDate),
  };
}

export function normalizeTagList(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const raw of tags) {
    const clean = raw.trim().replace(/^#+/, '').slice(0, 32);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(clean);
    }
  }
  return normalized;
}

export function sanitizeEntry(raw: unknown, fallbackDate: Date = new Date()): DiaryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const content = typeof obj.content === 'string' ? obj.content : '';
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title && !content.trim()) return null;

  const entryDate =
    typeof obj.entryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.entryDate)
      ? obj.entryDate
      : formatLocalDateKey(fallbackDate);

  const entryTime =
    typeof obj.entryTime === 'string' && /^\d{2}:\d{2}$/.test(obj.entryTime)
      ? obj.entryTime
      : formatLocalTimeKey(fallbackDate);

  const nowIso = fallbackDate.toISOString();

  return {
    id:
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    content,
    entryDate,
    entryTime,
    mood: isValidMood(obj.mood) ? obj.mood : null,
    weather: isValidWeather(obj.weather) ? obj.weather : null,
    location: typeof obj.location === 'string' ? obj.location.trim().slice(0, 120) : '',
    tags: Array.isArray(obj.tags)
      ? normalizeTagList(obj.tags.filter((t): t is string => typeof t === 'string'))
      : [],
    pinned: Boolean(obj.pinned),
    createdAt: typeof obj.createdAt === 'string' && obj.createdAt ? obj.createdAt : nowIso,
    updatedAt: typeof obj.updatedAt === 'string' && obj.updatedAt ? obj.updatedAt : nowIso,
  };
}

function sanitizePreferences(raw: unknown): DiaryPreferences {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const locale: Locale = obj.locale === 'zh' || obj.locale === 'en' ? obj.locale : detectDefaultLocale();
  const theme: ThemeMode =
    obj.theme === 'light' || obj.theme === 'dark' || obj.theme === 'auto' ? obj.theme : 'auto';
  return {
    locale,
    theme,
    privacyBlur: Boolean(obj.privacyBlur),
  };
}

export function loadDiaryStore(
  storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined' ? window.localStorage : null,
  referenceDate: Date = new Date(),
): DiaryStoreData {
  if (!storage) {
    return createInitialStoreData(referenceDate);
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialStoreData(referenceDate);
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawEntries = Array.isArray(parsed.entries) ? parsed.entries : [];
    const entries = rawEntries
      .map((item) => sanitizeEntry(item, referenceDate))
      .filter((item): item is DiaryEntry => item !== null);

    const rawProfile =
      parsed.profile && typeof parsed.profile === 'object'
        ? (parsed.profile as Record<string, unknown>)
        : {};

    return {
      version: 1,
      profile: {
        nickname:
          typeof rawProfile.nickname === 'string' && rawProfile.nickname.trim()
            ? rawProfile.nickname.trim()
            : DEFAULT_PROFILE.nickname,
        signature:
          typeof rawProfile.signature === 'string'
            ? rawProfile.signature.trim()
            : DEFAULT_PROFILE.signature,
      },
      preferences: sanitizePreferences(parsed.preferences),
      entries,
    };
  } catch {
    return createInitialStoreData(referenceDate);
  }
}

export function saveDiaryStore(
  data: DiaryStoreData,
  storage: Pick<Storage, 'setItem'> | null = typeof window !== 'undefined' ? window.localStorage : null,
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode write restrictions gracefully.
  }
}

export function upsertDiaryEntry(
  entries: readonly DiaryEntry[],
  draft: DiaryEntryDraft,
  now: Date = new Date(),
): { entries: DiaryEntry[]; saved: DiaryEntry } {
  const nowIso = now.toISOString();
  const cleanTags = normalizeTagList(draft.tags);

  if (draft.id) {
    const existing = entries.find((e) => e.id === draft.id);
    if (existing) {
      const updated: DiaryEntry = {
        ...existing,
        title: draft.title.trim(),
        content: draft.content,
        entryDate: draft.entryDate || existing.entryDate,
        entryTime: draft.entryTime || existing.entryTime,
        mood: draft.mood,
        weather: draft.weather,
        location: draft.location.trim(),
        tags: cleanTags,
        pinned: draft.pinned,
        updatedAt: nowIso,
      };
      return {
        entries: entries.map((e) => (e.id === existing.id ? updated : e)),
        saved: updated,
      };
    }
  }

  const created: DiaryEntry = {
    id: draft.id?.trim() || `entry-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    title: draft.title.trim(),
    content: draft.content,
    entryDate: draft.entryDate || formatLocalDateKey(now),
    entryTime: draft.entryTime || formatLocalTimeKey(now),
    mood: draft.mood,
    weather: draft.weather,
    location: draft.location.trim(),
    tags: cleanTags,
    pinned: draft.pinned,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    entries: [created, ...entries],
    saved: created,
  };
}

export function deleteDiaryEntry(
  entries: readonly DiaryEntry[],
  id: string,
): DiaryEntry[] {
  return entries.filter((entry) => entry.id !== id);
}

export function togglePinDiaryEntry(
  entries: readonly DiaryEntry[],
  id: string,
  now: Date = new Date(),
): DiaryEntry[] {
  const nowIso = now.toISOString();
  return entries.map((entry) =>
    entry.id === id ? { ...entry, pinned: !entry.pinned, updatedAt: nowIso } : entry,
  );
}
