import { useMemo, useRef, useState } from 'react';
import {
  Bold,
  CheckSquare,
  Code,
  Columns2,
  Eye,
  Heading2,
  Italic,
  List,
  MapPin,
  Minus,
  PenLine,
  Pin,
  Plus,
  Quote,
  Save,
  Tag,
  X,
} from 'lucide-react';
import { MOOD_LIST, WEATHER_LIST } from '@/lib/catalog';
import { countDiaryWords, formatLocalDateKey, formatLocalTimeKey } from '@/lib/diary-math';
import { COPY } from '@/lib/i18n';
import type { DiaryEntry, DiaryEntryDraft, Locale, MoodKey, WeatherKey } from '@/lib/types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface EntryEditorModalProps {
  locale: Locale;
  initialEntry: DiaryEntry | null;
  defaultDateKey?: string;
  suggestedTags: readonly string[];
  onSave: (draft: DiaryEntryDraft) => void;
  onCancel: () => void;
}

type EditorMode = 'write' | 'split' | 'preview';

export function EntryEditorModal({
  locale,
  initialEntry,
  defaultDateKey,
  suggestedTags,
  onSave,
  onCancel,
}: EntryEditorModalProps) {
  const t = COPY[locale].editor;
  const now = new Date();

  const [title, setTitle] = useState(initialEntry?.title ?? '');
  const [content, setContent] = useState(initialEntry?.content ?? '');
  const [entryDate, setEntryDate] = useState(
    initialEntry?.entryDate ?? defaultDateKey ?? formatLocalDateKey(now),
  );
  const [entryTime, setEntryTime] = useState(initialEntry?.entryTime ?? formatLocalTimeKey(now));
  const [mood, setMood] = useState<MoodKey | null>(initialEntry?.mood ?? null);
  const [weather, setWeather] = useState<WeatherKey | null>(initialEntry?.weather ?? null);
  const [location, setLocation] = useState(initialEntry?.location ?? '');
  const [tags, setTags] = useState<string[]>(initialEntry?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [pinned, setPinned] = useState(initialEntry?.pinned ?? false);
  const [mode, setMode] = useState<EditorMode>('write');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const metrics = useMemo(() => countDiaryWords(`${title}\n${content}`), [title, content]);
  const canSave = title.trim().length > 0 || content.trim().length > 0;

  const insertMarkdown = (prefix: string, suffix = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const next = `${content.slice(0, start)}${prefix}${selected}${suffix}${content.slice(end)}`;
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const handleAddTag = (raw: string) => {
    const clean = raw.trim().replace(/^#+/, '').slice(0, 32);
    if (!clean) return;
    if (!tags.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((item) => item !== tagToRemove));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    onSave({
      id: initialEntry?.id,
      title,
      content,
      entryDate,
      entryTime,
      mood,
      weather,
      location,
      tags,
      pinned,
    });
  };

  const unusedSuggestedTags = suggestedTags
    .filter((tag) => !tags.some((existing) => existing.toLowerCase() === tag.toLowerCase()))
    .slice(0, 8);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={initialEntry ? t.editTitle : t.newTitle}
      data-testid="swash-editor-modal"
    >
      <form
        onSubmit={handleSubmit}
        className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-border)] bg-[var(--sd-bg-elevated)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <PenLine className="h-4 w-4 text-[var(--sd-accent)]" aria-hidden="true" />
            <h2 className="font-serif-diary text-base font-semibold">
              {initialEntry ? t.editTitle : t.newTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Write / Split / Preview switcher */}
            <div className="inline-flex rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-0.5 text-xs">
              {(
                [
                  { id: 'write', label: t.modeWrite, icon: PenLine },
                  { id: 'split', label: t.modeSplit, icon: Columns2 },
                  { id: 'preview', label: t.modePreview, icon: Eye },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`swash-editor-mode-${id}`}
                  onClick={() => setMode(id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                    mode === id
                      ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs'
                      : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPinned((prev) => !prev)}
              aria-pressed={pinned}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
                pinned
                  ? 'border-[var(--sd-accent)] bg-[var(--sd-accent-soft)] text-[var(--sd-accent)]'
                  : 'border-[var(--sd-border)] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.pinLabel}</span>
            </button>

            <button
              type="button"
              data-testid="swash-editor-cancel"
              onClick={onCancel}
              aria-label={t.cancel}
              className="rounded-lg p-1.5 text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Metadata bar */}
        <div className="space-y-3 border-b border-[var(--sd-border)] bg-[var(--sd-bg)]/60 px-5 py-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <label className="flex items-center gap-2 rounded-xl border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-1.5 text-xs">
              <span className="text-[var(--sd-text-muted)]">{t.dateLabel}</span>
              <input
                type="date"
                data-testid="swash-editor-date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full bg-transparent text-xs font-medium text-[var(--sd-text)] outline-none"
              />
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-1.5 text-xs">
              <span className="text-[var(--sd-text-muted)]">{t.timeLabel}</span>
              <input
                type="time"
                data-testid="swash-editor-time"
                value={entryTime}
                onChange={(e) => setEntryTime(e.target.value)}
                className="w-full bg-transparent text-xs font-medium text-[var(--sd-text)] outline-none"
              />
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-[var(--sd-border)] bg-[var(--sd-surface)] px-3 py-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--sd-text-muted)]" aria-hidden="true" />
              <input
                type="text"
                data-testid="swash-editor-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t.locationPlaceholder}
                className="w-full bg-transparent text-xs text-[var(--sd-text)] outline-none placeholder:text-[var(--sd-text-muted)]/70"
              />
            </label>
          </div>

          {/* Mood & Weather pickers */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--sd-text-muted)]">
                {t.moodLabel}
              </span>
              {MOOD_LIST.map((option) => {
                const selected = mood === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    data-testid={`swash-editor-mood-${option.key}`}
                    onClick={() => setMood(selected ? null : option.key)}
                    title={option.label[locale]}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                      selected
                        ? 'border-[var(--sd-accent)] bg-[var(--sd-accent-soft)] font-semibold text-[var(--sd-accent)]'
                        : 'border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-text-muted)] hover:border-[var(--sd-border-strong)] hover:text-[var(--sd-text)]'
                    }`}
                  >
                    <span>{option.emoji}</span>
                    <span className="hidden sm:inline">{option.label[locale]}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--sd-text-muted)]">
                {t.weatherLabel}
              </span>
              {WEATHER_LIST.map((option) => {
                const selected = weather === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    data-testid={`swash-editor-weather-${option.key}`}
                    onClick={() => setWeather(selected ? null : option.key)}
                    title={option.label[locale]}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                      selected
                        ? 'border-[var(--sd-sage)] bg-[var(--sd-sage-soft)] font-semibold text-[var(--sd-sage)]'
                        : 'border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-text-muted)] hover:border-[var(--sd-border-strong)]'
                    }`}
                  >
                    <span>{option.emoji}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-[var(--sd-text-muted)]" aria-hidden="true" />
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--sd-accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--sd-accent)]"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove ${tag}`}
                  className="hover:opacity-70"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}

            <div className="inline-flex items-center gap-1 rounded-full border border-[var(--sd-border)] bg-[var(--sd-surface)] px-2.5 py-0.5">
              <input
                type="text"
                data-testid="swash-editor-tag-input"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag(tagInput);
                  }
                }}
                placeholder={t.addTagPlaceholder}
                className="w-24 bg-transparent text-xs outline-none placeholder:text-[var(--sd-text-muted)]/70"
              />
              <button
                type="button"
                data-testid="swash-editor-tag-add"
                onClick={() => handleAddTag(tagInput)}
                className="inline-flex items-center text-xs font-semibold text-[var(--sd-accent)] hover:opacity-80"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {unusedSuggestedTags.map((suggested) => (
              <button
                key={suggested}
                type="button"
                onClick={() => handleAddTag(suggested)}
                className="rounded-full border border-dashed border-[var(--sd-border-strong)] px-2 py-0.5 text-[11px] text-[var(--sd-text-muted)] hover:border-[var(--sd-accent)] hover:text-[var(--sd-accent)]"
              >
                +{suggested}
              </button>
            ))}
          </div>
        </div>

        {/* Markdown toolbar (visible when writing or split) */}
        {mode !== 'preview' && (
          <div className="flex flex-wrap items-center gap-1 border-b border-[var(--sd-border)] bg-[var(--sd-surface)] px-5 py-1.5">
            {(
              [
                { icon: Heading2, label: 'Heading', action: () => insertMarkdown('\n## ', '', 'Heading') },
                { icon: Bold, label: 'Bold', action: () => insertMarkdown('**', '**', 'bold') },
                { icon: Italic, label: 'Italic', action: () => insertMarkdown('*', '*', 'italic') },
                { icon: Quote, label: 'Quote', action: () => insertMarkdown('\n> ', '', 'Quote') },
                { icon: List, label: 'List', action: () => insertMarkdown('\n- ', '', 'Item') },
                { icon: CheckSquare, label: 'Checklist', action: () => insertMarkdown('\n- [ ] ', '', 'Task') },
                { icon: Code, label: 'Inline code', action: () => insertMarkdown('`', '`', 'note') },
                { icon: Minus, label: 'Divider', action: () => insertMarkdown('\n---\n', '', '') },
              ] as const
            ).map(({ icon: Icon, label, action }) => (
              <button
                key={label}
                type="button"
                onClick={action}
                title={label}
                aria-label={label}
                className="rounded-lg p-1.5 text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        )}

        {/* Writing & Preview Canvas */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <input
            type="text"
            data-testid="swash-editor-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.titlePlaceholder}
            className="font-serif-diary mb-3 w-full border-b border-[var(--sd-border)]/70 bg-transparent pb-2 text-2xl font-bold text-[var(--sd-text)] outline-none placeholder:text-[var(--sd-text-muted)]/55"
          />

          <div
            className={`grid h-[calc(100%-3.5rem)] gap-5 ${
              mode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {mode !== 'preview' && (
              <textarea
                ref={textareaRef}
                data-testid="swash-editor-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t.contentPlaceholder}
                className="min-h-[260px] w-full resize-none bg-transparent text-[15px] leading-relaxed text-[var(--sd-text)] outline-none placeholder:text-[var(--sd-text-muted)]/55"
              />
            )}

            {mode !== 'write' && (
              <div
                data-testid="swash-editor-preview"
                className={`min-h-[260px] overflow-y-auto rounded-xl bg-[var(--sd-bg)]/60 p-4 ${
                  mode === 'split' ? 'border border-[var(--sd-border)]' : ''
                }`}
              >
                {content.trim() ? (
                  <MarkdownRenderer content={content} />
                ) : (
                  <p className="text-sm italic text-[var(--sd-text-muted)]">{t.emptyPreview}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sd-border)] bg-[var(--sd-bg-elevated)] px-5 py-3">
          <div
            data-testid="swash-editor-wordcount"
            className="tabular-nums text-xs text-[var(--sd-text-muted)]"
          >
            {metrics.words} {t.wordsCount} · {metrics.chars} {t.charsCount}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-[var(--sd-border)] px-4 py-2 text-xs font-semibold text-[var(--sd-text)] transition hover:bg-[var(--sd-surface-subtle)]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              data-testid="swash-editor-save"
              disabled={!canSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--sd-accent-hover)] disabled:opacity-45"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.save}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
