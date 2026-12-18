import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calendar,
  CalendarClock,
  Languages,
  PenLine,
  Sparkles,
} from 'lucide-react';
import { CalendarHeatmapView } from '@/components/CalendarHeatmapView';
import { DiaryStreamView } from '@/components/DiaryStreamView';
import { EntryEditorModal } from '@/components/EntryEditorModal';
import { EntryReaderModal } from '@/components/EntryReaderModal';
import { FlashbackView } from '@/components/FlashbackView';
import { LocalReflectionDrawer } from '@/components/LocalReflectionDrawer';
import { VaultBackupView } from '@/components/VaultBackupView';
import { mergeDiaryEntries } from '@/lib/backup';
import {
  computeDiaryStats,
  filterDiaryEntries,
  findOnThisDayEntries,
  formatLocalDateKey,
  formatLocalTimeKey,
} from '@/lib/diary-math';
import { COPY } from '@/lib/i18n';
import { attachPassiveNimiLifecycle } from '@/lib/nimi-adapter';
import { createStarterEntries } from '@/lib/seed-data';
import {
  deleteDiaryEntry,
  loadDiaryStore,
  saveDiaryStore,
  togglePinDiaryEntry,
  upsertDiaryEntry,
} from '@/lib/store';
import {
  DEFAULT_DIARY_FILTER,
  type AppTab,
  type DiaryEntry,
  type DiaryEntryDraft,
  type DiaryFilter,
  type DiaryPreferences,
  type DiaryProfile,
  type DiaryStoreData,
} from '@/lib/types';

export function App() {
  const [store, setStore] = useState<DiaryStoreData>(() => loadDiaryStore());
  const [activeTab, setActiveTab] = useState<AppTab>('stream');
  const [filter, setFilter] = useState<DiaryFilter>(DEFAULT_DIARY_FILTER);

  // Modals & on-demand Local Reflection drawer
  const [readingEntryId, setReadingEntryId] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<{
    open: boolean;
    entry: DiaryEntry | null;
    defaultDateKey?: string;
  }>({ open: false, entry: null });
  const [reflectionDrawer, setReflectionDrawer] = useState<{
    open: boolean;
    entryId: string | null;
  }>({ open: false, entryId: null });
  const [abortGenerationToken, setAbortGenerationToken] = useState(0);

  const locale = store.preferences.locale;
  const t = COPY[locale];

  // Persist locally on every state update
  useEffect(() => {
    saveDiaryStore(store);
  }, [store]);

  // Apply explicit light/dark theme preference while preserving `surface_tone: auto`
  useEffect(() => {
    const root = document.documentElement;
    if (store.preferences.theme === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', store.preferences.theme);
    }
  }, [store.preferences.theme]);

  // Passive Nimi lifecycle: ONLY abort in-flight local AI streams on scope loss.
  // NEVER clear diary entries, filters, or active editor/reflection drafts!
  useEffect(() => {
    return attachPassiveNimiLifecycle({
      onAbortInFlightWork: () => {
        setAbortGenerationToken((n) => n + 1);
      },
    });
  }, []);

  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);

  const stats = useMemo(() => computeDiaryStats(store.entries), [store.entries]);

  const filteredEntries = useMemo(
    () => filterDiaryEntries(store.entries, filter),
    [store.entries, filter],
  );

  const onThisDayPastCount = useMemo(
    () => findOnThisDayEntries(store.entries, todayKey).exactPastYears.length,
    [store.entries, todayKey],
  );

  const readingEntry = useMemo(
    () =>
      readingEntryId
        ? store.entries.find((e) => e.id === readingEntryId) ?? null
        : null,
    [store.entries, readingEntryId],
  );

  const suggestedTags = useMemo(
    () => stats.tagCounts.map((item) => item.tag),
    [stats.tagCounts],
  );

  const handleOpenCompose = (defaultDateKey?: string) => {
    setReadingEntryId(null);
    setEditorState({ open: true, entry: null, defaultDateKey });
  };

  const handleOpenEdit = (entry: DiaryEntry) => {
    setReadingEntryId(null);
    setEditorState({ open: true, entry });
  };

  const handleSaveEntry = (draft: DiaryEntryDraft) => {
    setStore((prev) => {
      const { entries } = upsertDiaryEntry(prev.entries, draft);
      return { ...prev, entries };
    });
    setEditorState({ open: false, entry: null });
  };

  const handleDeleteEntry = (id: string) => {
    setStore((prev) => ({
      ...prev,
      entries: deleteDiaryEntry(prev.entries, id),
    }));
    if (readingEntryId === id) {
      setReadingEntryId(null);
    }
  };

  const handleTogglePin = (id: string) => {
    setStore((prev) => ({
      ...prev,
      entries: togglePinDiaryEntry(prev.entries, id),
    }));
  };

  const handleSaveProfile = (profile: DiaryProfile) => {
    setStore((prev) => ({ ...prev, profile }));
  };

  const handleUpdatePreferences = (patch: Partial<DiaryPreferences>) => {
    setStore((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  };

  const handleImportEntries = (
    incoming: DiaryEntry[],
    mode: 'merge' | 'replace',
    importedProfile?: DiaryProfile,
  ) => {
    let resultSummary = { added: 0, updated: 0 };
    setStore((prev) => {
      const merged = mergeDiaryEntries(prev.entries, incoming, mode);
      resultSummary = { added: merged.added, updated: merged.updated };
      return {
        ...prev,
        profile: importedProfile ?? prev.profile,
        entries: merged.entries,
      };
    });
    return resultSummary;
  };

  const handleResetStarters = () => {
    setStore((prev) => ({
      ...prev,
      entries: createStarterEntries(new Date()),
    }));
  };

  const handleOpenReflection = (entry?: DiaryEntry) => {
    setReadingEntryId(null);
    setReflectionDrawer({ open: true, entryId: entry?.id ?? null });
  };

  const handleSaveReflectionAsEntry = (title: string, markdownContent: string) => {
    const now = new Date();
    setStore((prev) => {
      const { entries } = upsertDiaryEntry(
        prev.entries,
        {
          title,
          content: markdownContent,
          entryDate: formatLocalDateKey(now),
          entryTime: formatLocalTimeKey(now),
          mood: 'calm',
          weather: null,
          location: '',
          tags: ['reflection'],
          pinned: false,
        },
        now,
      );
      return { ...prev, entries };
    });
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: typeof BookOpen;
    badge?: number;
  }> = [
    { id: 'stream', label: t.nav.stream, icon: BookOpen },
    { id: 'calendar', label: t.nav.calendar, icon: Calendar },
    {
      id: 'flashback',
      label: t.nav.flashback,
      icon: CalendarClock,
      badge: onThisDayPastCount > 0 ? onThisDayPastCount : undefined,
    },
    { id: 'vault', label: t.nav.vault, icon: Archive },
  ];

  return (
    <div
      data-testid="swash-app-root"
      className="flex min-h-screen flex-col bg-[var(--sd-bg)] text-[var(--sd-text)] md:flex-row"
    >
      {/* Left Navigation Rail (faithful to SwashbucklerDiary minimalist layout) */}
      <aside className="sticky top-0 z-20 flex shrink-0 items-center justify-between border-b border-[var(--sd-border)] bg-[var(--sd-bg-elevated)] px-4 py-2.5 md:h-screen md:w-60 md:flex-col md:items-stretch md:border-r md:border-b-0 md:px-4 md:py-5">
        {/* Brand */}
        <div className="flex items-center gap-3 md:mb-6">
          <img
            src="./logo.png"
            alt={t.appName}
            className="h-9 w-9 rounded-xl border border-[var(--sd-border)] bg-white object-cover p-0.5 shadow-xs"
          />
          <div className="min-w-0">
            <h1 className="font-serif-diary truncate text-base font-bold leading-tight">
              {store.profile.nickname || t.appName}
            </h1>
            <p className="hidden truncate text-[11px] text-[var(--sd-text-muted)] md:block">
              {locale === 'zh' ? '私密本地生活日记' : 'Private Local Life Diary'}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 md:flex-1 md:flex-col md:items-stretch md:gap-1.5"
        >
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`swash-nav-${id}`}
                onClick={() => setActiveTab(id)}
                className={`relative flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition md:py-2.5 md:text-sm ${
                  active
                    ? 'bg-[var(--sd-accent-soft)] font-semibold text-[var(--sd-accent)]'
                    : 'text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{label}</span>
                </span>
                {badge !== undefined && (
                  <span className="tabular-nums hidden rounded-full bg-[var(--sd-accent)] px-1.5 py-0.5 text-[10px] font-bold text-white md:inline">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions (Desktop rail) */}
        <div className="hidden space-y-2 border-t border-[var(--sd-border)] pt-4 md:block">
          <button
            type="button"
            data-testid="swash-compose-btn"
            onClick={() => handleOpenCompose()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sd-accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[var(--sd-accent-hover)]"
          >
            <PenLine className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.write}</span>
          </button>

          <button
            type="button"
            data-testid="swash-reflect-open-btn"
            onClick={() => handleOpenReflection()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--sd-sage)]/40 bg-[var(--sd-sage-soft)]/70 px-4 py-2 text-xs font-semibold text-[var(--sd-sage)] transition hover:bg-[var(--sd-sage-soft)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.reflect}</span>
          </button>

          <button
            type="button"
            data-testid="swash-locale-toggle"
            onClick={() =>
              handleUpdatePreferences({ locale: locale === 'en' ? 'zh' : 'en' })
            }
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--sd-border)] px-3 py-1.5 text-xs font-medium text-[var(--sd-text-muted)] transition hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]"
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale === 'en' ? '切换到中文' : 'Switch to English'}</span>
          </button>
        </div>

        {/* Compact mobile actions */}
        <div className="flex items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={() => handleOpenReflection()}
            aria-label={t.nav.reflect}
            className="rounded-xl bg-[var(--sd-sage-soft)] p-2 text-[var(--sd-sage)]"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenCompose()}
            aria-label={t.nav.write}
            className="rounded-xl bg-[var(--sd-accent)] p-2 text-white"
          >
            <PenLine className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div className="mx-auto max-w-6xl">
          {activeTab === 'stream' && (
            <DiaryStreamView
              entries={filteredEntries}
              totalEntryCount={store.entries.length}
              stats={stats}
              filter={filter}
              locale={locale}
              privacyBlur={store.preferences.privacyBlur}
              onThisDayCount={onThisDayPastCount}
              onChangeFilter={(patch) =>
                setFilter((prev) => ({ ...prev, ...patch }))
              }
              onResetFilters={() => setFilter(DEFAULT_DIARY_FILTER)}
              onOpenEntry={(entry) => setReadingEntryId(entry.id)}
              onEditEntry={handleOpenEdit}
              onTogglePin={handleTogglePin}
              onReflectEntry={(entry) => handleOpenReflection(entry)}
              onComposeNew={() => handleOpenCompose()}
              onJumpFlashback={() => setActiveTab('flashback')}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarHeatmapView
              entries={store.entries}
              locale={locale}
              onOpenEntry={(entry) => setReadingEntryId(entry.id)}
              onWriteForDate={(dateKey) => handleOpenCompose(dateKey)}
            />
          )}

          {activeTab === 'flashback' && (
            <FlashbackView
              entries={store.entries}
              locale={locale}
              onOpenEntry={(entry) => setReadingEntryId(entry.id)}
              onReflectEntry={(entry) => handleOpenReflection(entry)}
            />
          )}

          {activeTab === 'vault' && (
            <VaultBackupView
              profile={store.profile}
              preferences={store.preferences}
              entries={store.entries}
              onSaveProfile={handleSaveProfile}
              onUpdatePreferences={handleUpdatePreferences}
              onImportEntries={handleImportEntries}
              onResetStarters={handleResetStarters}
            />
          )}
        </div>
      </main>

      {/* Modals & On-Demand Local Reflection Drawer */}
      {readingEntry && (
        <EntryReaderModal
          entry={readingEntry}
          locale={locale}
          onEdit={handleOpenEdit}
          onTogglePin={handleTogglePin}
          onDelete={handleDeleteEntry}
          onReflectEntry={(entry) => handleOpenReflection(entry)}
          onClose={() => setReadingEntryId(null)}
        />
      )}

      {editorState.open && (
        <EntryEditorModal
          locale={locale}
          initialEntry={editorState.entry}
          defaultDateKey={editorState.defaultDateKey}
          suggestedTags={suggestedTags}
          onSave={handleSaveEntry}
          onCancel={() => setEditorState({ open: false, entry: null })}
        />
      )}

      {reflectionDrawer.open && (
        <LocalReflectionDrawer
          entries={store.entries}
          initialSelectedEntryId={reflectionDrawer.entryId}
          locale={locale}
          abortGenerationToken={abortGenerationToken}
          onClose={() => setReflectionDrawer({ open: false, entryId: null })}
          onSaveReflectionAsEntry={handleSaveReflectionAsEntry}
        />
      )}
    </div>
  );
}
