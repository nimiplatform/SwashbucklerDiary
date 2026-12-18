import { isValidMood, isValidWeather } from './catalog';
import { compareEntriesChronologically, formatLocalDateKey } from './diary-math';
import { normalizeTagList, sanitizeEntry } from './store';
import type { DiaryEntry, DiaryProfile, DiaryStoreData } from './types';

export interface DiaryJsonBackupEnvelope {
  app: 'swashbuckler-diary';
  formatVersion: 1;
  exportedAt: string;
  profile: DiaryProfile;
  entries: DiaryEntry[];
}

export function serializeBackupJson(
  data: Pick<DiaryStoreData, 'profile' | 'entries'>,
  exportedAt: Date = new Date(),
): string {
  const envelope: DiaryJsonBackupEnvelope = {
    app: 'swashbuckler-diary',
    formatVersion: 1,
    exportedAt: exportedAt.toISOString(),
    profile: data.profile,
    entries: [...data.entries].sort((a, b) => compareEntriesChronologically(a, b, 'newest')),
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseBackupJson(
  rawText: string,
  referenceDate: Date = new Date(),
): { profile?: DiaryProfile; entries: DiaryEntry[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid JSON file. Please select a valid Swashbuckler Diary backup.');
  }

  // Accept either full envelope or raw array of entries
  let rawList: unknown[] = [];
  let profile: DiaryProfile | undefined;

  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.entries)) {
      throw new Error('Backup JSON does not contain an entries array.');
    }
    rawList = obj.entries;
    if (obj.profile && typeof obj.profile === 'object') {
      const p = obj.profile as Record<string, unknown>;
      if (typeof p.nickname === 'string' && p.nickname.trim()) {
        profile = {
          nickname: p.nickname.trim(),
          signature: typeof p.signature === 'string' ? p.signature.trim() : '',
        };
      }
    }
  } else {
    throw new Error('Unsupported JSON backup format.');
  }

  const entries = rawList
    .map((item) => sanitizeEntry(item, referenceDate))
    .filter((item): item is DiaryEntry => item !== null);

  if (entries.length === 0) {
    throw new Error('No readable diary entries were found in this backup file.');
  }

  return { profile, entries };
}

export function mergeDiaryEntries(
  existing: readonly DiaryEntry[],
  incoming: readonly DiaryEntry[],
  mode: 'merge' | 'replace',
): { entries: DiaryEntry[]; added: number; updated: number } {
  if (mode === 'replace') {
    return {
      entries: [...incoming].sort((a, b) => compareEntriesChronologically(a, b, 'newest')),
      added: incoming.length,
      updated: 0,
    };
  }

  const byId = new Map<string, DiaryEntry>();
  for (const item of existing) {
    byId.set(item.id, item);
  }

  let added = 0;
  let updated = 0;

  for (const item of incoming) {
    if (byId.has(item.id)) {
      byId.set(item.id, item);
      updated += 1;
    } else {
      byId.set(item.id, item);
      added += 1;
    }
  }

  return {
    entries: Array.from(byId.values()).sort((a, b) =>
      compareEntriesChronologically(a, b, 'newest'),
    ),
    added,
    updated,
  };
}

export function serializeSingleEntryToMarkdown(entry: DiaryEntry): string {
  const frontmatter: string[] = [
    '---',
    `id: ${entry.id}`,
    `date: ${entry.entryDate}`,
    `time: ${entry.entryTime}`,
  ];
  if (entry.mood) frontmatter.push(`mood: ${entry.mood}`);
  if (entry.weather) frontmatter.push(`weather: ${entry.weather}`);
  if (entry.location) frontmatter.push(`location: ${entry.location}`);
  if (entry.tags.length > 0) frontmatter.push(`tags: [${entry.tags.join(', ')}]`);
  if (entry.pinned) frontmatter.push('pinned: true');
  frontmatter.push('---');

  const heading = entry.title ? `# ${entry.title}\n\n` : '';
  return `${frontmatter.join('\n')}\n\n${heading}${entry.content.trim()}\n`;
}

const ARCHIVE_SEPARATOR = '\n\n<!-- swashbuckler-entry -->\n\n';

export function serializeEntriesToMarkdown(
  entries: readonly DiaryEntry[],
  profile?: DiaryProfile,
): string {
  const sorted = [...entries].sort((a, b) => compareEntriesChronologically(a, b, 'newest'));
  const header = profile
    ? `<!-- Swashbuckler Diary Archive: ${profile.nickname} -->\n\n`
    : '';
  return header + sorted.map((entry) => serializeSingleEntryToMarkdown(entry)).join(ARCHIVE_SEPARATOR);
}

/**
 * Parses either a single Markdown note (with or without YAML frontmatter) or a
 * multi-entry Swashbuckler Diary Markdown archive back into DiaryEntry objects.
 */
export function parseMarkdownImport(
  rawText: string,
  filename = 'imported-note.md',
  referenceDate: Date = new Date(),
): DiaryEntry[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    throw new Error('The selected Markdown file is empty.');
  }

  const strippedHeader = normalized.replace(/^<!--\s*Swashbuckler Diary Archive:[\s\S]*?-->\s*/i, '');
  const segments = strippedHeader
    .split(/\n*<!--\s*swashbuckler-entry\s*-->\n*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const fallbackDate = formatLocalDateKey(referenceDate);
  const nowIso = referenceDate.toISOString();
  const entries: DiaryEntry[] = [];

  segments.forEach((segment, idx) => {
    let body = segment;
    const meta: Record<string, string> = {};

    const fmMatch = /^---\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(segment);
    if (fmMatch) {
      for (const line of fmMatch[1].split('\n')) {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0) {
          const key = line.slice(0, colonIdx).trim().toLowerCase();
          const val = line.slice(colonIdx + 1).trim();
          meta[key] = val;
        }
      }
      body = fmMatch[2].trim();
    }

    let title = meta.title ?? '';
    if (!title) {
      const h1Match = /^#\s+(.+)\n+([\s\S]*)$/.exec(body);
      if (h1Match) {
        title = h1Match[1].trim();
        body = h1Match[2].trim();
      } else {
        const singleH1 = /^#\s+(.+)$/.exec(body);
        if (singleH1) {
          title = singleH1[1].trim();
          body = '';
        }
      }
    }

    if (!title && segments.length === 1) {
      title = filename.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ').trim();
    }

    if (!title && !body) return;

    const rawTags = meta.tags
      ? meta.tags
          .replace(/^\[|\]$/g, '')
          .split(',')
          .map((t) => t.trim())
      : [];

    const entryDate =
      meta.date && /^\d{4}-\d{2}-\d{2}$/.test(meta.date) ? meta.date : fallbackDate;
    const entryTime =
      meta.time && /^\d{2}:\d{2}$/.test(meta.time) ? meta.time : '12:00';

    entries.push({
      id:
        meta.id && meta.id.trim()
          ? meta.id.trim()
          : `md-${referenceDate.getTime()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      content: body,
      entryDate,
      entryTime,
      mood: isValidMood(meta.mood) ? meta.mood : null,
      weather: isValidWeather(meta.weather) ? meta.weather : null,
      location: meta.location ?? '',
      tags: normalizeTagList(rawTags),
      pinned: meta.pinned === 'true',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  });

  if (entries.length === 0) {
    throw new Error('Could not extract a diary entry from this Markdown file.');
  }

  return entries;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
