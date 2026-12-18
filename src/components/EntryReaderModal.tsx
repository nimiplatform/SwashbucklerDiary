import { useState } from 'react';
import {
  Calendar,
  Download,
  MapPin,
  PenLine,
  Pin,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { serializeSingleEntryToMarkdown, triggerFileDownload } from '@/lib/backup';
import { MOOD_MAP, WEATHER_MAP } from '@/lib/catalog';
import { countDiaryWords } from '@/lib/diary-math';
import { COPY, formatReadableDate } from '@/lib/i18n';
import type { DiaryEntry, Locale } from '@/lib/types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface EntryReaderModalProps {
  entry: DiaryEntry;
  locale: Locale;
  onEdit: (entry: DiaryEntry) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onReflectEntry: (entry: DiaryEntry) => void;
  onClose: () => void;
}

export function EntryReaderModal({
  entry,
  locale,
  onEdit,
  onTogglePin,
  onDelete,
  onReflectEntry,
  onClose,
}: EntryReaderModalProps) {
  const t = COPY[locale].reader;
  const streamT = COPY[locale].stream;
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const moodInfo = entry.mood ? MOOD_MAP[entry.mood] : null;
  const weatherInfo = entry.weather ? WEATHER_MAP[entry.weather] : null;
  const wordMetrics = countDiaryWords(`${entry.title}\n${entry.content}`);

  const handleExportMd = () => {
    const slug = (entry.title || 'diary-entry')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    triggerFileDownload(
      `${entry.entryDate}-${slug || 'entry'}.md`,
      serializeSingleEntryToMarkdown(entry),
      'text/markdown;charset=utf-8',
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={entry.title || streamT.untitled}
      data-testid="swash-reader-modal"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-2xl">
        {/* Header toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-border)] bg-[var(--sd-bg-elevated)] px-5 py-3">
          <div className="flex items-center gap-2 text-xs text-[var(--sd-text-muted)]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {formatReadableDate(entry.entryDate, locale)} · {entry.entryTime}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="swash-reader-reflect"
              onClick={() => onReflectEntry(entry)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--sd-sage)]/40 bg-[var(--sd-sage-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--sd-sage)] transition hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.reflectThis}</span>
            </button>

            <button
              type="button"
              data-testid="swash-reader-edit"
              onClick={() => onEdit(entry)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--sd-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.edit}</span>
            </button>

            <button
              type="button"
              onClick={() => onTogglePin(entry.id)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--sd-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{entry.pinned ? t.unpin : t.pin}</span>
            </button>

            <button
              type="button"
              onClick={handleExportMd}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--sd-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.exportMd}</span>
            </button>

            <button
              type="button"
              data-testid="swash-reader-delete"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--sd-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--sd-danger)] hover:bg-[var(--sd-danger-soft)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.delete}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="rounded-lg p-1.5 text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Confirm delete inline banner */}
        {confirmingDelete && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-danger)]/30 bg-[var(--sd-danger-soft)] px-5 py-3 text-xs text-[var(--sd-danger)]">
            <span className="max-w-xl leading-relaxed">{t.confirmDelete}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-1 font-medium text-[var(--sd-text)]"
              >
                {COPY[locale].editor.cancel}
              </button>
              <button
                type="button"
                data-testid="swash-reader-confirm-delete"
                onClick={() => onDelete(entry.id)}
                className="rounded-lg bg-[var(--sd-danger)] px-3 py-1 font-semibold text-white"
              >
                {t.delete}
              </button>
            </div>
          </div>
        )}

        {/* Literary reading surface */}
        <article className="flex-1 overflow-y-auto px-6 py-6 sm:px-9">
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
            {entry.pinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sd-accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--sd-accent)]">
                <Pin className="h-3 w-3" />
                {streamT.pinned}
              </span>
            )}
            {moodInfo && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium"
                style={{ backgroundColor: moodInfo.softBg, color: moodInfo.color }}
              >
                <span>{moodInfo.emoji}</span>
                <span>{moodInfo.label[locale]}</span>
              </span>
            )}
            {weatherInfo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sd-surface-subtle)] px-2.5 py-0.5 text-[var(--sd-text-muted)]">
                <span>{weatherInfo.emoji}</span>
                <span>{weatherInfo.label[locale]}</span>
              </span>
            )}
            {entry.location && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sd-surface-subtle)] px-2.5 py-0.5 text-[var(--sd-text-muted)]">
                <MapPin className="h-3 w-3" />
                <span>{entry.location}</span>
              </span>
            )}
            <span className="tabular-nums text-[var(--sd-text-muted)]">
              {wordMetrics.words} {streamT.wordsUnit}
            </span>
          </div>

          <h1 className="font-serif-diary mb-5 text-2xl font-bold leading-snug sm:text-3xl">
            {entry.title || streamT.untitled}
          </h1>

          <MarkdownRenderer content={entry.content} />

          {entry.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-1.5 border-t border-[var(--sd-border)] pt-4">
              {entry.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[var(--sd-surface-subtle)] px-3 py-0.5 text-xs font-medium text-[var(--sd-text-muted)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
