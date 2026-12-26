import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { MOOD_MAP } from '@/lib/catalog';
import {
  compareEntriesChronologically,
  formatLocalDateKey,
  shiftDays,
} from '@/lib/diary-math';
import { COPY } from '@/lib/i18n';
import { SLOT_REFLECTOR, streamLocalReflectionTurn } from '@/lib/nimi-adapter';
import {
  buildReflectionMessages,
  formatDiaryContextForReflection,
} from '@/lib/nimi-prompts';
import type { DiaryEntry, Locale, ReflectionMode } from '@/lib/types';
import { MarkdownRenderer } from './MarkdownRenderer';

type ScopePreset = 'selected' | 'week' | 'month' | 'custom';

interface LocalReflectionDrawerProps {
  entries: readonly DiaryEntry[];
  initialSelectedEntryId: string | null;
  locale: Locale;
  abortGenerationToken: number;
  onClose: () => void;
  onSaveReflectionAsEntry: (title: string, markdownContent: string) => void;
}

export function LocalReflectionDrawer({
  entries,
  initialSelectedEntryId,
  locale,
  abortGenerationToken,
  onClose,
  onSaveReflectionAsEntry,
}: LocalReflectionDrawerProps) {
  const t = COPY[locale].reflection;
  const streamT = COPY[locale].stream;

  const [mode, setMode] = useState<ReflectionMode>('prompts');
  const [scopePreset, setScopePreset] = useState<ScopePreset>(
    initialSelectedEntryId ? 'selected' : 'week',
  );
  const [customIds, setCustomIds] = useState<string[]>(() =>
    initialSelectedEntryId
      ? [initialSelectedEntryId]
      : entries.slice(0, 3).map((e) => e.id),
  );
  const [focus, setFocus] = useState('');
  const [output, setOutput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showContextPreview, setShowContextPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialSelectedEntryId) {
      setScopePreset('selected');
      setCustomIds([initialSelectedEntryId]);
    }
  }, [initialSelectedEntryId]);

  // On transient disconnect (abortGenerationToken increments): ONLY abort any active AI stream.
  // NEVER clear user diary entries, prompt focus text, or existing reflection output!
  useEffect(() => {
    if (abortGenerationToken > 0 && abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      setIsStreaming(false);
    }
  }, [abortGenerationToken]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => compareEntriesChronologically(a, b, 'newest')),
    [entries],
  );

  const selectedEntries = useMemo(() => {
    const todayKey = formatLocalDateKey(new Date());
    if (scopePreset === 'selected') {
      const target =
        (initialSelectedEntryId
          ? sortedEntries.find((e) => e.id === initialSelectedEntryId)
          : sortedEntries[0]) ?? null;
      return target ? [target] : [];
    }
    if (scopePreset === 'week') {
      const cutoff = shiftDays(todayKey, -7);
      const recent = sortedEntries.filter((e) => e.entryDate >= cutoff);
      return recent.length > 0 ? recent : sortedEntries.slice(0, 5);
    }
    if (scopePreset === 'month') {
      const cutoff = shiftDays(todayKey, -30);
      const recent = sortedEntries.filter((e) => e.entryDate >= cutoff);
      return recent.length > 0 ? recent : sortedEntries.slice(0, 8);
    }
    const idSet = new Set(customIds);
    return sortedEntries.filter((e) => idSet.has(e.id));
  }, [scopePreset, initialSelectedEntryId, sortedEntries, customIds]);

  const contextPreview = useMemo(
    () => formatDiaryContextForReflection(selectedEntries, locale),
    [selectedEntries, locale],
  );

  const modeMeta = t.modes[mode];

  const toggleCustomEntry = (id: string) => {
    setCustomIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleRun = async () => {
    if (selectedEntries.length === 0) {
      setErrorMessage(t.emptySelectionWarning);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMessage(null);
    setSavedNotice(false);
    setOutput('');
    setIsStreaming(true);

    const messages = buildReflectionMessages(mode, selectedEntries, focus, locale);

    try {
      const result = await streamLocalReflectionTurn({
        feature: modeMeta.feature,
        locale,
        messages,
        signal: controller.signal,
        onDelta: (_chunk, fullText) => {
          setOutput(fullText);
        },
      });

      if (abortRef.current !== controller) return;
      if (result.status === 'connection-required') {
        // Nimi Center handles model / connection guidance without redundant app banners.
        return;
      }
      if (result.status === 'failed') {
        setErrorMessage(result.message);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  };

  const handleCopy = async () => {
    if (!output.trim()) return;
    try {
      await navigator.clipboard.writeText(output.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const handleSaveAsEntry = () => {
    if (!output.trim()) return;
    onSaveReflectionAsEntry(modeMeta.defaultEntryTitle, output.trim());
    setSavedNotice(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
      data-testid="swash-reflection-drawer"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[var(--sd-border)] bg-[var(--sd-surface)] shadow-2xl">
        {/* Drawer Header — `<nimi-model-pill slot-id="reflector">` is mounted ONLY here */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sd-border)] bg-[var(--sd-bg-elevated)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[var(--sd-sage)]" aria-hidden="true" />
            <div>
              <h2 className="font-serif-diary text-base font-bold leading-tight">
                {t.title}
              </h2>
              <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[var(--sd-sage)]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{t.subtitle}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nimi-model-pill slot-id={SLOT_REFLECTOR} />
            <button
              type="button"
              onClick={onClose}
              aria-label={COPY[locale].reader.close}
              className="rounded-lg p-1.5 text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Reflection Mode Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--sd-border)] bg-[var(--sd-bg)] px-5 py-2.5">
          {(['prompts', 'weekly', 'patterns'] as const).map((key) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                data-testid={`swash-reflection-mode-${key}`}
                disabled={isStreaming}
                onClick={() => {
                  setMode(key);
                  setErrorMessage(null);
                  setSavedNotice(false);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[var(--sd-accent)] text-white'
                    : 'text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface)] hover:text-[var(--sd-text)]'
                }`}
              >
                {t.modes[key].label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Reflection privacy */}
          <div className="flex gap-2.5 rounded-xl border border-[var(--sd-sage)]/30 bg-[var(--sd-sage-soft)]/65 p-3.5 text-xs leading-relaxed text-[var(--sd-text)]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sd-sage)]"
              aria-hidden="true"
            />
            <div>
              <strong className="font-semibold text-[var(--sd-sage)]">
                {t.privacyHeadline}
              </strong>
              <p className="mt-1 text-[var(--sd-text-muted)]">{t.privacyBody}</p>
            </div>
          </div>

          {/* Entry Scope Selector */}
          <div className="space-y-2 rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)]/70 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--sd-text)]">{t.scopeLabel}</span>
              <span className="tabular-nums text-[11px] font-medium text-[var(--sd-sage)]">
                {t.entriesIncluded(selectedEntries.length)}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'selected', label: t.scopeSelected },
                  { id: 'week', label: t.scopeWeek },
                  { id: 'month', label: t.scopeMonth },
                  { id: 'custom', label: t.scopeCustom },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`swash-reflection-scope-${id}`}
                  disabled={isStreaming}
                  onClick={() => setScopePreset(id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    scopePreset === id
                      ? 'border-[var(--sd-accent)] bg-[var(--sd-accent-soft)] text-[var(--sd-accent)]'
                      : 'border-[var(--sd-border)] bg-[var(--sd-surface)] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {scopePreset === 'custom' && (
              <div className="mt-2 max-h-36 space-y-1 overflow-y-auto border-t border-[var(--sd-border)] pt-2">
                {sortedEntries.map((entry) => {
                  const checked = customIds.includes(entry.id);
                  const moodEmoji = entry.mood ? MOOD_MAP[entry.mood].emoji : '';
                  return (
                    <label
                      key={entry.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-[var(--sd-surface)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={isStreaming}
                        onChange={() => toggleCustomEntry(entry.id)}
                      />
                      <span className="tabular-nums text-[var(--sd-text-muted)]">
                        {entry.entryDate}
                      </span>
                      <span>{moodEmoji}</span>
                      <span className="truncate font-medium text-[var(--sd-text)]">
                        {entry.title || streamT.untitled}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible Transparent Local Prompt Context Preview */}
          <div className="rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)]">
            <button
              type="button"
              onClick={() => setShowContextPreview((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]"
            >
              <span>{t.inspectContext}</span>
              {showContextPreview ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showContextPreview && (
              <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap border-t border-[var(--sd-border)] px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--sd-text-muted)]">
                {contextPreview}
              </pre>
            )}
          </div>

          {/* Optional Focus Prompt */}
          <div>
            <label
              htmlFor="swash-reflection-focus"
              className="mb-1.5 block text-xs font-semibold text-[var(--sd-text-muted)]"
            >
              {t.focusLabel}
            </label>
            <textarea
              id="swash-reflection-focus"
              data-testid="swash-reflection-focus"
              rows={2}
              value={focus}
              disabled={isStreaming}
              onChange={(e) => setFocus(e.target.value)}
              placeholder={modeMeta.placeholder}
              className="w-full rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-3 text-sm text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            />
          </div>

          {/* Static Action Controls (never altered by Nimi connection status) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="swash-reflection-run"
              disabled={isStreaming}
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--sd-accent-hover)] disabled:opacity-50"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{t.runButton}</span>
            </button>

            <button
              type="button"
              data-testid="swash-reflection-stop"
              disabled={!isStreaming}
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sd-border)] px-3.5 py-2 text-sm font-medium text-[var(--sd-text)] transition hover:bg-[var(--sd-surface-subtle)] disabled:opacity-40"
            >
              <Square className="h-3.5 w-3.5" />
              <span>{t.stopButton}</span>
            </button>
          </div>

          {errorMessage && (
            <div className="rounded-xl border border-[var(--sd-danger)]/40 bg-[var(--sd-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--sd-danger)]">
              {errorMessage}
            </div>
          )}

          {/* Output Surface */}
          {(output || isStreaming) && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sd-text-muted)]">
                  {t.outputLabel}
                </span>
                {output.trim() && (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--sd-border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--sd-surface-subtle)]"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-[var(--sd-sage)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copied ? t.copied : t.copy}</span>
                  </button>
                )}
              </div>

              <div
                data-testid="swash-reflection-output"
                className="max-h-80 overflow-y-auto rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-4"
              >
                {output ? (
                  <MarkdownRenderer content={output} />
                ) : (
                  <p className="text-xs italic text-[var(--sd-text-muted)]">
                    {t.streamingPlaceholder}
                  </p>
                )}
              </div>

              {output.trim() && !isStreaming && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sd-border)] bg-[var(--sd-surface-subtle)] p-3">
                  <button
                    type="button"
                    data-testid="swash-reflection-save-entry"
                    onClick={handleSaveAsEntry}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-sage)] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    <span>{t.saveAsEntry}</span>
                  </button>

                  {savedNotice && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sd-sage)]">
                      <Check className="h-4 w-4" />
                      <span>{t.savedEntryToast}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
