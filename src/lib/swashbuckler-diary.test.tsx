import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  mergeDiaryEntries,
  parseBackupJson,
  parseMarkdownImport,
  serializeBackupJson,
  serializeEntriesToMarkdown,
} from './backup';
import {
  buildHeatmapWeeks,
  buildMonthGrid,
  computeDiaryStats,
  computeStreaks,
  countDiaryWords,
  filterDiaryEntries,
  findOnThisDayEntries,
} from './diary-math';
import { parseMarkdownBlocks, stripMarkdownExcerpt } from './markdown';
import { buildReflectionMessages } from './nimi-prompts';
import { createStarterEntries, DEFAULT_PROFILE } from './seed-data';
import {
  deleteDiaryEntry,
  loadDiaryStore,
  STORAGE_KEY,
  togglePinDiaryEntry,
  upsertDiaryEntry,
} from './store';
import { DEFAULT_DIARY_FILTER, type DiaryEntry } from './types';

// Mock @nimiplatform/app-shell for controlled adapter & UI lifecycle testing
const mockRequireNimiRuntime = vi.fn();
const mockGetNimiShell = vi.fn();
const mockWaitForNimiShell = vi.fn();

vi.mock('@nimiplatform/app-shell', () => ({
  requireNimiRuntime: (...args: unknown[]) => mockRequireNimiRuntime(...args),
  getNimiShell: () => mockGetNimiShell(),
  waitForNimiShell: (...args: unknown[]) => mockWaitForNimiShell(...args),
  isNimiConnectionRequiredResult: (result: { ok?: boolean }) => result?.ok === false,
  isNimiSlotReady: (slot: { ready?: boolean } | null | undefined) => Boolean(slot?.ready),
}));

import { App } from '@/App';
import { SLOT_REFLECTOR, streamLocalReflectionTurn } from './nimi-adapter';

const FIXED_REF_DATE = new Date(2026, 5, 15, 12, 0, 0); // 2026-06-15

function createFakeShellElement(): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('data-fake-nimi-shell', 'true');
  document.body.appendChild(el);
  return el;
}

describe('SwashbucklerDiary domain math & CRUD', () => {
  it('seeds 8 starter entries with streak days and 1-year & 2-year On This Day flashbacks', () => {
    const entries = createStarterEntries(FIXED_REF_DATE);
    expect(entries).toHaveLength(8);

    const stats = computeDiaryStats(entries, FIXED_REF_DATE);
    expect(stats.totalEntries).toBe(8);
    expect(stats.activeDays).toBe(8);
    expect(stats.currentStreak).toBe(3); // 06-15, 06-14, 06-13
    expect(stats.longestStreak).toBe(3);

    const flashback = findOnThisDayEntries(entries, '2026-06-15');
    expect(flashback.exactDateEntries).toHaveLength(1);
    expect(flashback.exactPastYears.map((x) => x.yearsAgo)).toEqual([1, 2]);
  });

  it('supports create, edit, pin toggle, and delete immutably', () => {
    const starters = createStarterEntries(FIXED_REF_DATE);
    const { entries: afterCreate, saved } = upsertDiaryEntry(
      starters,
      {
        title: 'Midnight Jasmine Tea',
        content: 'Quiet thoughts after **midnight**.',
        entryDate: '2026-06-15',
        entryTime: '23:15',
        mood: 'grateful',
        weather: 'rainy',
        location: 'Courtyard',
        tags: ['Tea', '#tea', 'Evening'],
        pinned: false,
      },
      FIXED_REF_DATE,
    );
    expect(afterCreate).toHaveLength(9);
    expect(saved.tags).toEqual(['Tea', 'Evening']);

    const { entries: afterEdit, saved: edited } = upsertDiaryEntry(
      afterCreate,
      {
        id: saved.id,
        title: 'Midnight Jasmine Tea (Revised)',
        content: saved.content,
        entryDate: saved.entryDate,
        entryTime: saved.entryTime,
        mood: 'calm',
        weather: 'fog',
        location: 'Courtyard',
        tags: ['tea', 'night'],
        pinned: false,
      },
      FIXED_REF_DATE,
    );
    expect(afterEdit).toHaveLength(9);
    expect(edited.title).toBe('Midnight Jasmine Tea (Revised)');
    expect(edited.mood).toBe('calm');

    const afterPin = togglePinDiaryEntry(afterEdit, saved.id, FIXED_REF_DATE);
    expect(afterPin.find((e) => e.id === saved.id)?.pinned).toBe(true);

    const afterDelete = deleteDiaryEntry(afterPin, saved.id);
    expect(afterDelete).toHaveLength(8);
    expect(afterDelete.find((e) => e.id === saved.id)).toBeUndefined();
  });

  it('filters entries by search query, mood, weather, tag, pinned, date range, and sort order', () => {
    const entries = createStarterEntries(FIXED_REF_DATE);

    expect(
      filterDiaryEntries(entries, { ...DEFAULT_DIARY_FILTER, mood: 'calm' }),
    ).toHaveLength(2);

    expect(
      filterDiaryEntries(entries, { ...DEFAULT_DIARY_FILTER, weather: 'rainy' }).map(
        (e) => e.id,
      ),
    ).toEqual(['starter-rainy-restless']);

    expect(
      filterDiaryEntries(entries, { ...DEFAULT_DIARY_FILTER, tag: 'gratitude' }),
    ).toHaveLength(3);

    expect(
      filterDiaryEntries(entries, { ...DEFAULT_DIARY_FILTER, query: 'dumplings' }).map(
        (e) => e.id,
      ),
    ).toEqual(['starter-market-dumplings']);

    expect(
      filterDiaryEntries(entries, { ...DEFAULT_DIARY_FILTER, pinnedOnly: true }).map(
        (e) => e.id,
      ),
    ).toEqual(['starter-morning-tea']);

    const oldest = filterDiaryEntries(entries, {
      ...DEFAULT_DIARY_FILTER,
      sortOrder: 'oldest',
    });
    // Pinned entry stays first; remaining entries are oldest-to-newest
    expect(oldest[0].pinned).toBe(true);
    expect(oldest[1].entryDate).toBe('2024-06-15');
    expect(oldest[oldest.length - 1].entryDate).toBe('2026-06-14');

    const ranged = filterDiaryEntries(entries, {
      ...DEFAULT_DIARY_FILTER,
      dateFrom: '2026-06-13',
      dateTo: '2026-06-15',
    });
    expect(ranged).toHaveLength(3);
  });

  it('counts bilingual English + CJK words accurately and strips Markdown cleanly', () => {
    const metrics = countDiaryWords('# 晨间随笔\n\nToday I **wrote** 12 lines 写日记。');
    // 晨间随笔 (4) + Today(1) I(1) wrote(1) 12(1) lines(1) + 写日记 (3) = 12
    expect(metrics.cjkChars).toBe(7);
    expect(metrics.latinWords).toBe(5);
    expect(metrics.words).toBe(12);

    const blocks = parseMarkdownBlocks(
      '## Heading\n\n> Quoted line\n\n- [x] Done task\n- [ ] Open task\n\nPlain **bold** and `code`.',
    );
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'blockquote', 'ul', 'paragraph']);
    expect(stripMarkdownExcerpt('> **Quiet** [link](https://example.com) morning')).toBe(
      'Quiet link morning',
    );
  });

  it('computes calendar month grid, streaks across gaps, and 12-week heatmap accurately', () => {
    const streak = computeStreaks(
      ['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04', '2026-06-13', '2026-06-14'],
      '2026-06-15',
    );
    // Yesterday (06-14) keeps current streak alive at 2; longest historical streak is 4
    expect(streak.currentStreak).toBe(2);
    expect(streak.longestStreak).toBe(4);

    const entries = createStarterEntries(FIXED_REF_DATE);
    const grid = buildMonthGrid(2026, 5, entries); // June 2026
    expect(grid.length % 7).toBe(0);
    const june15 = grid.find((cell) => cell.dateKey === '2026-06-15');
    expect(june15?.inMonth).toBe(true);
    expect(june15?.entries).toHaveLength(1);
    expect(june15?.dominantMood).toBe('calm');

    const heatmap = buildHeatmapWeeks(entries, 12, FIXED_REF_DATE);
    expect(heatmap).toHaveLength(12);
    expect(heatmap.every((week) => week.length === 7)).toBe(true);
    const allCells = heatmap.flat();
    const todayHeat = allCells.find((c) => c.dateKey === '2026-06-15');
    expect(todayHeat?.count).toBe(1);
    expect(todayHeat?.level).toBeGreaterThanOrEqual(1);
    expect(todayHeat?.dominantMood).toBe('calm');
  });

  it('roundtrips JSON and Markdown local backups cleanly (merge & replace)', () => {
    const entries = createStarterEntries(FIXED_REF_DATE);
    const jsonText = serializeBackupJson({ profile: DEFAULT_PROFILE, entries }, FIXED_REF_DATE);
    const parsedJson = parseBackupJson(jsonText, FIXED_REF_DATE);
    expect(parsedJson.entries).toHaveLength(8);
    expect(parsedJson.profile?.nickname).toBe(DEFAULT_PROFILE.nickname);

    const extra: DiaryEntry = {
      ...entries[0],
      id: 'imported-extra-1',
      title: 'Imported Entry',
    };
    const merged = mergeDiaryEntries(entries, [extra, { ...entries[0], title: 'Updated' }], 'merge');
    expect(merged.added).toBe(1);
    expect(merged.updated).toBe(1);
    expect(merged.entries).toHaveLength(9);

    const replaced = mergeDiaryEntries(entries, [extra], 'replace');
    expect(replaced.entries).toHaveLength(1);

    expect(() => parseBackupJson('{bad-json')).toThrow(/Invalid JSON/i);

    const mdArchive = serializeEntriesToMarkdown(entries.slice(0, 2), DEFAULT_PROFILE);
    const importedMd = parseMarkdownImport(mdArchive, 'archive.md', FIXED_REF_DATE);
    expect(importedMd).toHaveLength(2);
    expect(importedMd[0].title).toBe(entries[0].title);
    expect(importedMd[0].mood).toBe(entries[0].mood);
    expect(importedMd[0].tags).toEqual(entries[0].tags);

    const plainMd = parseMarkdownImport('# Simple Note\n\nJust quiet lines.', 'note.md', FIXED_REF_DATE);
    expect(plainMd).toHaveLength(1);
    expect(plainMd[0].title).toBe('Simple Note');
    expect(plainMd[0].content).toBe('Just quiet lines.');
  });
});

const localAIConfig = {
  get: vi.fn().mockResolvedValue({
    revision: '1',
    effectiveSelections: [
      { capabilityContract: 'text.generate', state: 'ready', resource: { oneofKind: 'local' } },
    ],
  }),
};

describe('Reflection adapter & prompt builder', () => {
  beforeEach(() => {
    mockRequireNimiRuntime.mockReset();
    mockGetNimiShell.mockReset();
    mockWaitForNimiShell.mockReset();
  });

  it('requires fresh cloud consent and binds each confirmed request to its revision', async () => {
    const controller = new AbortController();
    const selection = {
      state: 'ready',
      capabilityContract: 'text.generate',
      resource: {
        oneofKind: 'cloud',
        cloud: {
          connector: { provider: 'provider-a', label: 'My endpoint' },
          target: { target: { modelId: 'model-a' } },
        },
      },
    };
    const get = vi.fn().mockResolvedValue({
      revision: '3',
      effectiveSelections: [selection],
    });
    const streamTurn = vi.fn().mockResolvedValue({
      cancel: vi.fn(),
      async *[Symbol.asyncIterator]() { yield { type: 'completed' }; },
    });
    const runtime = {
      ok: true,
      scope: {
        signal: controller.signal,
        client: { aiConfig: { get }, ai: { text: { streamTurn } } },
      },
    };
    mockRequireNimiRuntime.mockResolvedValue(runtime);
    const run = () => streamLocalReflectionTurn({
      locale: 'zh',
      feature: 'Test',
      messages: [{ role: 'user', text: 'A private note' }],
      onDelta: vi.fn(),
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    try {
      get.mockResolvedValueOnce({
        revision: '2',
        effectiveSelections: [{ ...selection, state: 'blocked' }],
      });
      expect((await run()).status).toBe('failed');
      expect(confirm).not.toHaveBeenCalled();
      expect((await run()).status).toBe('canceled');
      expect(streamTurn).not.toHaveBeenCalled();
      expect(confirm).toHaveBeenCalledWith(expect.stringContaining('日记'));
      expect(confirm).toHaveBeenCalledWith(expect.stringContaining('provider-a (My endpoint) · model-a'));
      expect((await run()).status).toBe('completed');
      expect(confirm).toHaveBeenCalledTimes(2);
      expect(get).toHaveBeenCalledWith({ slotId: 'reflector' });
      expect(streamTurn.mock.calls[0][0].selection).toEqual({
        slotId: 'reflector',
        expectedRevision: '3',
      });
      expect(streamTurn.mock.calls[0][0].routePolicy).toBeUndefined();

      get.mockImplementationOnce(async () => {
        controller.abort();
        return { revision: '4', effectiveSelections: [selection] };
      });
      expect((await run()).status).toBe('canceled');
      expect(confirm).toHaveBeenCalledTimes(2);
      expect(streamTurn).toHaveBeenCalledTimes(1);
    } finally {
      confirm.mockRestore();
    }
  });

  it('builds grounded, non-clinical reflection prompts in EN and ZH', () => {
    const entries = createStarterEntries(FIXED_REF_DATE).slice(0, 2);
    const enMessages = buildReflectionMessages('weekly', entries, 'Notice calm moments', 'en');
    expect(enMessages).toHaveLength(2);
    expect(enMessages[0].role).toBe('system');
    expect(enMessages[0].text).toMatch(/NOT a therapist/i);
    expect(enMessages[1].text).toContain('Morning Tea & Writing Without an Audience');
    expect(enMessages[1].text).toContain('Notice calm moments');

    const zhMessages = buildReflectionMessages('patterns', entries, '', 'zh');
    expect(zhMessages[0].text).toContain('不是心理医生');
    expect(zhMessages[1].text).toContain('情绪脉络');
  });

  it('streams local reflector output via `reflector` slot and handles connection-required', async () => {
    mockRequireNimiRuntime.mockResolvedValueOnce({
      ok: false,
      reason: 'disconnected',
      reasonCode: 'NIMI_CONNECTION_REQUIRED',
      prompted: true,
    });

    const notConnected = await streamLocalReflectionTurn({
      locale: 'en',
      feature: 'Gentle journaling prompts',
      messages: [{ role: 'user', text: 'Hello' }],
      onDelta: vi.fn(),
    });
    expect(notConnected.status).toBe('connection-required');
    expect(mockRequireNimiRuntime).toHaveBeenCalledWith(
      expect.objectContaining({ slotId: SLOT_REFLECTOR, action: 'ai' }),
    );

    const scopeController = new AbortController();
    const cancelSpy = vi.fn().mockResolvedValue(undefined);
    const mockStream = {
      cancel: cancelSpy,
      async *[Symbol.asyncIterator]() {
        yield { type: 'delta', text: 'Quiet ' };
        yield { type: 'delta', text: 'reflection.' };
        yield { type: 'completed' };
      },
    };
    const streamTurnSpy = vi.fn().mockResolvedValue(mockStream);
    mockRequireNimiRuntime.mockResolvedValueOnce({
      ok: true,
      scope: {
        signal: scopeController.signal,
        client: { aiConfig: localAIConfig, ai: { text: { streamTurn: streamTurnSpy } } },
      },
    });

    const deltas: string[] = [];
    const res = await streamLocalReflectionTurn({
      locale: 'en',
      feature: 'Gentle journaling prompts',
      messages: [{ role: 'user', text: 'Reflect' }],
      onDelta: (_chunk, full) => deltas.push(full),
    });

    expect(res).toEqual({ status: 'completed', text: 'Quiet reflection.' });
    expect(deltas).toEqual(['Quiet ', 'Quiet reflection.']);
    expect(streamTurnSpy).toHaveBeenCalledWith(
      expect.objectContaining({ selection: { slotId: 'reflector', expectedRevision: '1' }, routePolicy: 'local-only' }),
    );
  });

  it('cancels active reflection stream immediately on AbortSignal or scope.signal abort', async () => {
    const callerController = new AbortController();
    const scopeController = new AbortController();
    let canceled = false;
    let releaseWait: (() => void) | null = null;

    const cancelSpy = vi.fn().mockImplementation(async () => {
      canceled = true;
      releaseWait?.();
    });

    const mockStream = {
      cancel: cancelSpy,
      async *[Symbol.asyncIterator]() {
        yield { type: 'delta', text: 'First line...' };
        if (!canceled) {
          await new Promise<void>((resolve) => {
            releaseWait = resolve;
          });
        }
        yield { type: 'delta', text: 'Should not arrive' };
      },
    };

    mockRequireNimiRuntime.mockResolvedValueOnce({
      ok: true,
      scope: {
        signal: scopeController.signal,
        client: { aiConfig: localAIConfig, ai: { text: { streamTurn: vi.fn().mockResolvedValue(mockStream) } } },
      },
    });

    const promise = streamLocalReflectionTurn({
      locale: 'en',
      feature: 'Emotional pattern reflection',
      messages: [{ role: 'user', text: 'Reflect' }],
      signal: callerController.signal,
      onDelta: () => {
        callerController.abort();
      },
    });

    const result = await promise;
    expect(result.status).toBe('canceled');
    if (result.status === 'canceled') {
      expect(result.text).toBe('First line...');
    }
    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });
});

describe('SwashbucklerDiary UI integration, <nimi-model-pill> placement & transient disconnect safety', () => {
  let fakeShell: HTMLElement | null = null;

  beforeEach(() => {
    window.localStorage.clear();
    mockRequireNimiRuntime.mockReset();
    fakeShell = createFakeShellElement();
    mockGetNimiShell.mockReturnValue(fakeShell);
    mockWaitForNimiShell.mockResolvedValue(fakeShell);
  });

  afterEach(() => {
    cleanup();
    if (fakeShell && fakeShell.parentNode) {
      fakeShell.parentNode.removeChild(fakeShell);
    }
    fakeShell = null;
  });

  it('opens immediately in guest-preview with zero login walls, zero cold-load runtime calls, and mounts <nimi-model-pill> ONLY inside AI Reflection drawer', async () => {
    render(<App />);

    // Cold launch renders starter diary entries directly
    expect(screen.getByTestId('swash-entry-list')).toBeInTheDocument();
    expect(screen.getByText('Morning Tea & Writing Without an Audience')).toBeInTheDocument();

    // Never prompts Nimi runtime on cold load and never renders model pill outside drawer
    expect(mockRequireNimiRuntime).not.toHaveBeenCalled();
    expect(document.querySelector('nimi-model-pill')).toBeNull();

    // Open on-demand AI Reflection drawer -> model pill mounts inside drawer ONLY
    fireEvent.click(screen.getByTestId('swash-reflect-open-btn'));
    const drawer = screen.getByTestId('swash-reflection-drawer');
    expect(drawer).toBeInTheDocument();
    const pill = drawer.querySelector('nimi-model-pill');
    expect(pill).not.toBeNull();
    expect(pill?.getAttribute('slot-id')).toBe('reflector');
  });

  it('creates a new Markdown diary entry, previews it, persists to localStorage, and never clears local entries on transient disconnect', async () => {
    // Prepare a slow mock local reflection stream so we can verify transient disconnect cancels stream ONLY
    const scopeController = new AbortController();
    const cancelSpy = vi.fn().mockResolvedValue(undefined);
    let unblockStream: (() => void) | null = null;

    const slowStream = {
      cancel: cancelSpy,
      async *[Symbol.asyncIterator]() {
        yield { type: 'delta', text: 'Gentle local insight...' };
        await new Promise<void>((resolve) => {
          unblockStream = resolve;
        });
        yield { type: 'completed' };
      },
    };

    mockRequireNimiRuntime.mockResolvedValue({
      ok: true,
      scope: {
        signal: scopeController.signal,
        client: { aiConfig: localAIConfig, ai: { text: { streamTurn: vi.fn().mockResolvedValue(slowStream) } } },
      },
    });

    render(<App />);

    // 1. Write a new private entry through Composer modal
    fireEvent.click(screen.getByTestId('swash-compose-btn'));
    expect(screen.getByTestId('swash-editor-modal')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('swash-editor-title'), {
      target: { value: 'Lantern Walk Along the Canal' },
    });
    fireEvent.change(screen.getByTestId('swash-editor-content'), {
      target: { value: 'Walked slowly beside the **quiet water** tonight.' },
    });
    fireEvent.click(screen.getByTestId('swash-editor-mood-calm'));
    fireEvent.click(screen.getByTestId('swash-editor-weather-rainy'));

    // Toggle live Markdown preview
    fireEvent.click(screen.getByTestId('swash-editor-mode-preview'));
    expect(screen.getByTestId('swash-editor-preview')).toHaveTextContent('quiet water');

    // Save entry
    fireEvent.click(screen.getByTestId('swash-editor-save'));
    expect(screen.queryByTestId('swash-editor-modal')).not.toBeInTheDocument();
    expect(screen.getByText('Lantern Walk Along the Canal')).toBeInTheDocument();

    // Verify persisted in localStorage
    const savedStore = loadDiaryStore(window.localStorage);
    expect(savedStore.entries.some((e) => e.title === 'Lantern Walk Along the Canal')).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('Lantern Walk Along the Canal');

    // 2. Open AI Reflection Drawer and start streaming
    fireEvent.click(screen.getByTestId('swash-reflect-open-btn'));
    fireEvent.change(screen.getByTestId('swash-reflection-focus'), {
      target: { value: 'Keep my draft safe' },
    });
    fireEvent.click(screen.getByTestId('swash-reflection-run'));

    await waitFor(() => {
      expect(screen.getByTestId('swash-reflection-output')).toHaveTextContent(
        'Gentle local insight...',
      );
    });

    // 3. Fire transient disconnect: nimi:scope-change({ scope: null, retained: true })
    act(() => {
      fakeShell?.dispatchEvent(
        new CustomEvent('nimi:scope-change', {
          detail: { scope: null, retained: true, reason: 'transient-disconnect' },
        }),
      );
      unblockStream?.();
    });

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledTimes(1);
    });

    // Prompt input, partial output, AND all local diary entries remain 100% intact!
    expect(screen.getByTestId('swash-reflection-focus')).toHaveValue('Keep my draft safe');
    expect(screen.getByTestId('swash-reflection-output')).toHaveTextContent(
      'Gentle local insight...',
    );

    // Close drawer and verify diary entry is untouched in DOM & localStorage
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(screen.getByText('Lantern Walk Along the Canal')).toBeInTheDocument();
    const afterDisconnectStore = loadDiaryStore(window.localStorage);
    expect(afterDisconnectStore.entries).toHaveLength(9);
  });

  it('switches cleanly between EN and ZH UI and saves a completed local reflection as a diary entry', async () => {
    const scopeController = new AbortController();
    const mockStream = {
      cancel: vi.fn().mockResolvedValue(undefined),
      async *[Symbol.asyncIterator]() {
        yield { type: 'delta', text: '## Evening Reflection\n\n- Notice the quiet tea ritual.' };
        yield { type: 'completed' };
      },
    };
    mockRequireNimiRuntime.mockResolvedValue({
      ok: true,
      scope: {
        signal: scopeController.signal,
        client: { aiConfig: localAIConfig, ai: { text: { streamTurn: vi.fn().mockResolvedValue(mockStream) } } },
      },
    });

    render(<App />);

    // Toggle EN -> ZH
    fireEvent.click(screen.getByTestId('swash-locale-toggle'));
    expect(screen.getByTestId('swash-nav-stream')).toHaveTextContent('日记');
    expect(screen.getByTestId('swash-nav-flashback')).toHaveTextContent('历史上的今天');

    // Open reflection drawer, run, and save reflection as a new diary entry
    fireEvent.click(screen.getByTestId('swash-reflect-open-btn'));
    fireEvent.click(screen.getByTestId('swash-reflection-run'));

    await waitFor(() => {
      expect(screen.getByTestId('swash-reflection-save-entry')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('swash-reflection-save-entry'));
    const updatedStore = loadDiaryStore(window.localStorage);
    expect(updatedStore.entries).toHaveLength(9);
    expect(updatedStore.entries[0].tags).toContain('reflection');
    expect(updatedStore.entries[0].content).toContain('Notice the quiet tea ritual.');
  });

  it('navigates smoothly across Calendar Heatmap, On This Day Flashback, and Vault Backup views', () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('swash-nav-calendar'));
    expect(screen.getByTestId('swash-calendar-view')).toBeInTheDocument();
    expect(screen.getByTestId('swash-heatmap-grid')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('swash-heatmap-mode-mood'));

    fireEvent.click(screen.getByTestId('swash-nav-flashback'));
    expect(screen.getByTestId('swash-flashback-view')).toBeInTheDocument();
    expect(screen.getByTestId('swash-flashback-past-list')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('swash-nav-vault'));
    expect(screen.getByTestId('swash-vault-view')).toBeInTheDocument();
    expect(screen.getByTestId('swash-export-json')).toBeInTheDocument();
    expect(screen.getByTestId('swash-export-md')).toBeInTheDocument();
  });
});
