import { useRef, useState } from 'react';
import {
  Check,
  Download,
  EyeOff,
  FileJson,
  FileText,
  Globe,
  Palette,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  parseBackupJson,
  parseMarkdownImport,
  serializeBackupJson,
  serializeEntriesToMarkdown,
  triggerFileDownload,
} from '@/lib/backup';
import { formatLocalDateKey } from '@/lib/diary-math';
import { COPY } from '@/lib/i18n';
import type {
  DiaryEntry,
  DiaryPreferences,
  DiaryProfile,
  Locale,
  ThemeMode,
} from '@/lib/types';

interface VaultBackupViewProps {
  profile: DiaryProfile;
  preferences: DiaryPreferences;
  entries: readonly DiaryEntry[];
  onSaveProfile: (profile: DiaryProfile) => void;
  onUpdatePreferences: (patch: Partial<DiaryPreferences>) => void;
  onImportEntries: (
    incoming: DiaryEntry[],
    mode: 'merge' | 'replace',
    importedProfile?: DiaryProfile,
  ) => { added: number; updated: number };
  onResetStarters: () => void;
}

export function VaultBackupView({
  profile,
  preferences,
  entries,
  onSaveProfile,
  onUpdatePreferences,
  onImportEntries,
  onResetStarters,
}: VaultBackupViewProps) {
  const locale = preferences.locale;
  const t = COPY[locale].vault;

  const [nickname, setNickname] = useState(profile.nickname);
  const [signature, setSignature] = useState(profile.signature);
  const [profileSaved, setProfileSaved] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const mdInputRef = useRef<HTMLInputElement | null>(null);

  const handleProfileSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSaveProfile({
      nickname: nickname.trim() || profile.nickname,
      signature: signature.trim(),
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleExportJson = () => {
    const dateSlug = formatLocalDateKey(new Date());
    const payload = serializeBackupJson({ profile, entries: [...entries] });
    triggerFileDownload(
      `swashbuckler-diary-backup-${dateSlug}.json`,
      payload,
      'application/json;charset=utf-8',
    );
    setStatusMessage({
      kind: 'ok',
      text:
        locale === 'zh'
          ? `已导出包含 ${entries.length} 篇日记的 JSON 备份。`
          : `Exported JSON backup with ${entries.length} local entries.`,
    });
  };

  const handleExportMarkdown = () => {
    const dateSlug = formatLocalDateKey(new Date());
    const payload = serializeEntriesToMarkdown(entries, profile);
    triggerFileDownload(
      `swashbuckler-diary-archive-${dateSlug}.md`,
      payload,
      'text/markdown;charset=utf-8',
    );
    setStatusMessage({
      kind: 'ok',
      text:
        locale === 'zh'
          ? `已导出包含 ${entries.length} 篇日记的 Markdown 合集。`
          : `Exported Markdown archive with ${entries.length} local entries.`,
    });
  };

  const handleJsonFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      const summary = onImportEntries(parsed.entries, importMode, parsed.profile);
      setStatusMessage({
        kind: 'ok',
        text:
          locale === 'zh'
            ? `JSON 导入完成：新增 ${summary.added} 篇，更新 ${summary.updated} 篇。`
            : `JSON import complete: ${summary.added} added, ${summary.updated} updated.`,
      });
    } catch (error) {
      setStatusMessage({
        kind: 'error',
        text: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const handleMdFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseMarkdownImport(text, file.name);
      const summary = onImportEntries(parsed, importMode);
      setStatusMessage({
        kind: 'ok',
        text:
          locale === 'zh'
            ? `Markdown 导入完成：新增 ${summary.added} 篇，更新 ${summary.updated} 篇。`
            : `Markdown import complete: ${summary.added} added, ${summary.updated} updated.`,
      });
    } catch (error) {
      setStatusMessage({
        kind: 'error',
        text: error instanceof Error ? error.message : String(error),
      });
    }
  };

  return (
    <div data-testid="swash-vault-view" className="mx-auto max-w-4xl space-y-5">
      <div>
        <h2 className="font-serif-diary text-xl font-bold">{t.title}</h2>
        <p className="mt-1 text-xs text-[var(--sd-text-muted)]">{t.subtitle}</p>
      </div>

      {statusMessage && (
        <div
          role="status"
          data-testid="swash-vault-status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            statusMessage.kind === 'ok'
              ? 'border-[var(--sd-sage)]/40 bg-[var(--sd-sage-soft)] text-[var(--sd-sage)]'
              : 'border-[var(--sd-danger)]/40 bg-[var(--sd-danger-soft)] text-[var(--sd-danger)]'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Journal Identity Card (SwashbucklerDiary emblem + profile) */}
      <form
        onSubmit={handleProfileSubmit}
        className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs"
      >
        <div className="mb-4 flex items-center gap-4">
          <img
            src="./logo.png"
            alt={t.profileTitle}
            className="h-14 w-14 rounded-2xl border border-[var(--sd-border)] bg-white object-cover p-1"
          />
          <div>
            <h3 className="font-serif-diary text-base font-semibold">{t.profileTitle}</h3>
            <p className="text-xs text-[var(--sd-text-muted)]">{profile.signature}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--sd-text-muted)]">{t.nicknameLabel}</span>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-3 py-2 text-sm text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--sd-text-muted)]">{t.signatureLabel}</span>
            <input
              type="text"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              className="w-full rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] px-3 py-2 text-sm text-[var(--sd-text)] outline-none focus:border-[var(--sd-accent)]"
            />
          </label>
        </div>

        <div className="mt-3.5 flex items-center gap-3">
          <button
            type="submit"
            className="rounded-xl bg-[var(--sd-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--sd-accent-hover)]"
          >
            {t.saveProfile}
          </button>
          {profileSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sd-sage)]">
              <Check className="h-3.5 w-3.5" />
              {t.savedToast}
            </span>
          )}
        </div>
      </form>

      {/* Export & Import Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <div className="mb-2 flex items-center gap-2">
            <Download className="h-4 w-4 text-[var(--sd-accent)]" aria-hidden="true" />
            <h3 className="font-serif-diary text-base font-semibold">{t.exportTitle}</h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--sd-text-muted)]">{t.exportDesc}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="swash-export-json"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--sd-accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--sd-accent-hover)]"
            >
              <FileJson className="h-4 w-4" aria-hidden="true" />
              <span>{t.exportJsonBtn}</span>
            </button>

            <button
              type="button"
              data-testid="swash-export-md"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sd-border)] px-3.5 py-2 text-xs font-semibold text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{t.exportMdBtn}</span>
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <div className="mb-2 flex items-center gap-2">
            <Upload className="h-4 w-4 text-[var(--sd-sage)]" aria-hidden="true" />
            <h3 className="font-serif-diary text-base font-semibold">{t.importTitle}</h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--sd-text-muted)]">{t.importDesc}</p>

          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
              />
              <span>{t.importModeMerge}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
              />
              <span>{t.importModeReplace}</span>
            </label>
          </div>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            data-testid="swash-import-json-input"
            onChange={handleJsonFileChange}
            className="hidden"
          />
          <input
            ref={mdInputRef}
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            data-testid="swash-import-md-input"
            onChange={handleMdFileChange}
            className="hidden"
          />

          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sd-border)] px-3.5 py-2 text-xs font-semibold text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <FileJson className="h-4 w-4" aria-hidden="true" />
              <span>{t.importJsonBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => mdInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sd-border)] px-3.5 py-2 text-xs font-semibold text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{t.importMdBtn}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Preferences: Language, Theme, Privacy Blur */}
      <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
        <h3 className="font-serif-diary mb-4 text-base font-semibold">{t.preferencesTitle}</h3>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              <Globe className="h-4 w-4 text-[var(--sd-text-muted)]" aria-hidden="true" />
              <span>{t.languageLabel}</span>
            </div>
            <div className="inline-flex rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-0.5 text-xs">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'zh', label: '简体中文' },
                ] as { id: Locale; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePreferences({ locale: opt.id })}
                  className={`rounded-lg px-3 py-1 font-medium transition ${
                    preferences.locale === opt.id
                      ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs'
                      : 'text-[var(--sd-text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sd-border)] pt-3.5">
            <div className="flex items-center gap-2 text-xs font-medium">
              <Palette className="h-4 w-4 text-[var(--sd-text-muted)]" aria-hidden="true" />
              <span>{t.themeLabel}</span>
            </div>
            <div className="inline-flex rounded-xl border border-[var(--sd-border)] bg-[var(--sd-bg)] p-0.5 text-xs">
              {(
                [
                  { id: 'auto', label: t.themeAuto },
                  { id: 'light', label: t.themeLight },
                  { id: 'dark', label: t.themeDark },
                ] as { id: ThemeMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePreferences({ theme: opt.id })}
                  className={`rounded-lg px-3 py-1 font-medium transition ${
                    preferences.theme === opt.id
                      ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs'
                      : 'text-[var(--sd-text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sd-border)] pt-3.5">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium">
                <EyeOff className="h-4 w-4 text-[var(--sd-text-muted)]" aria-hidden="true" />
                <span>{t.privacyBlurLabel}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--sd-text-muted)]">{t.privacyBlurDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences.privacyBlur}
              data-testid="swash-privacy-blur-toggle"
              onClick={() => onUpdatePreferences({ privacyBlur: !preferences.privacyBlur })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                preferences.privacyBlur ? 'bg-[var(--sd-accent)]' : 'bg-[var(--sd-border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition ${
                  preferences.privacyBlur ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Reset & AGPL-3.0 Legal Notice */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--sd-text)]">
            <RotateCcw className="h-4 w-4 text-[var(--sd-danger)]" aria-hidden="true" />
            <span>{t.dangerTitle}</span>
          </div>
          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="mt-2 rounded-xl border border-[var(--sd-danger)]/40 px-3.5 py-2 text-xs font-semibold text-[var(--sd-danger)] hover:bg-[var(--sd-danger-soft)]"
            >
              {t.resetStarterBtn}
            </button>
          ) : (
            <div className="mt-2 space-y-2.5 text-xs">
              <p className="text-[var(--sd-danger)]">{t.resetStarterConfirm}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="rounded-lg border border-[var(--sd-border)] px-3 py-1 font-medium"
                >
                  {COPY[locale].editor.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetStarters();
                    setConfirmingReset(false);
                  }}
                  className="rounded-lg bg-[var(--sd-danger)] px-3 py-1 font-semibold text-white"
                >
                  {t.resetStarterBtn}
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--sd-border)] bg-[var(--sd-surface)] p-5 shadow-xs">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--sd-text)]">
            <ShieldCheck className="h-4 w-4 text-[var(--sd-sage)]" aria-hidden="true" />
            <span>{t.licenseTitle}</span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--sd-text-muted)]">{t.licenseBody}</p>
        </section>
      </div>
    </div>
  );
}
