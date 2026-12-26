import {
  getNimiShell,
  isNimiConnectionRequiredResult,
  requireNimiRuntime,
  waitForNimiShell,
  type NimiShellElement,
} from '@nimiplatform/app-shell';
import type {
  NimiLocalAppTextMessage,
  NimiLocalAppTextTurnEvent,
} from '@nimiplatform/sdk/app';
import type { Locale } from './types';

export const SLOT_REFLECTOR = 'reflector';

export interface StreamLocalReflectionOptions {
  locale: Locale;
  feature: string;
  messages: readonly NimiLocalAppTextMessage[];
  signal?: AbortSignal;
  onDelta: (chunk: string, fullText: string) => void;
}

export type StreamLocalReflectionResult =
  | { status: 'completed'; text: string }
  | { status: 'canceled'; text: string }
  | { status: 'connection-required' }
  | { status: 'failed'; message: string; text: string };

export async function streamLocalReflectionTurn(
  options: StreamLocalReflectionOptions,
): Promise<StreamLocalReflectionResult> {
  const runtime = await requireNimiRuntime({
    feature: options.feature,
    action: 'ai',
    slotId: SLOT_REFLECTOR,
    signal: options.signal,
  });

  if (isNimiConnectionRequiredResult(runtime)) {
    return { status: 'connection-required' };
  }

  const { scope } = runtime;
  const aborted = () => options.signal?.aborted || scope.signal.aborted;
  if (aborted()) return { status: 'canceled', text: '' };

  let fullText = '';
  let cancelStream: (() => void) | undefined;
  try {
    const { revision, effectiveSelections } = await scope.client.aiConfig.get({ slotId: SLOT_REFLECTOR });
    if (aborted()) return { status: 'canceled', text: '' };

    const selection = effectiveSelections.find((item) => item.capabilityContract === 'text.generate');
    const resource = selection?.resource;
    const unavailable = options.locale === 'zh'
      ? '请在 Nimi Center 选择可用的文本模型。'
      : 'Choose a ready text model in Nimi Center.';
    if (
      !revision ||
      selection?.state !== 'ready' ||
      (resource?.oneofKind !== 'local' && resource?.oneofKind !== 'cloud')
    ) {
      return { status: 'failed', message: unavailable, text: '' };
    }
    if (resource.oneofKind === 'cloud') {
      const { provider, label } = resource.cloud.connector;
      const { modelId } = resource.cloud.target.target;
      const question = options.locale === 'zh'
        ? `是否将所选日记的摘录、标题、日期时间、心情、天气、地点、标签及补充问题发送给云端模型？\n${provider} (${label}) · ${modelId}`
        : `Send the selected diary excerpts, titles, dates, times, moods, weather, locations, tags and any question to this cloud model?\n${provider} (${label}) · ${modelId}`;
      if (!window.confirm(question) || aborted()) return { status: 'canceled', text: '' };
    }

    const stream = await scope.client.ai.text.streamTurn({
      selection: { slotId: SLOT_REFLECTOR, expectedRevision: revision },
      ...(resource.oneofKind === 'local' && { routePolicy: 'local-only' as const }),
      messages: options.messages,
      temperature: 0.55,
      maxTokens: 900,
    });
    cancelStream = () => {
      void stream.cancel().catch(() => {});
    };
    if (aborted()) {
      cancelStream();
      return { status: 'canceled', text: '' };
    }
    options.signal?.addEventListener('abort', cancelStream, { once: true });
    scope.signal.addEventListener('abort', cancelStream, { once: true });

    for await (const event of stream as AsyncIterable<NimiLocalAppTextTurnEvent>) {
      if (aborted()) {
        return { status: 'canceled', text: fullText };
      }
      if (event.type === 'delta' && event.text) {
        fullText += event.text;
        options.onDelta(event.text, fullText);
      } else if (event.type === 'failed') {
        const hint = event.actionHint ? ` (${event.actionHint})` : '';
        return {
          status: 'failed',
          message: `${event.reasonCode || 'Reflection generation failed'}${hint}`,
          text: fullText,
        };
      } else if (event.type === 'completed') {
        return { status: 'completed', text: fullText };
      }
    }

    return aborted()
      ? { status: 'canceled', text: fullText }
      : { status: 'completed', text: fullText };
  } catch (error) {
    if (aborted()) {
      return { status: 'canceled', text: fullText };
    }
    return {
      status: 'failed',
      message: error instanceof Error ? error.message : String(error),
      text: fullText,
    };
  } finally {
    if (cancelStream) {
      options.signal?.removeEventListener('abort', cancelStream);
      scope.signal.removeEventListener('abort', cancelStream);
    }
  }
}

export interface DiaryLifecycleCallbacks {
  /**
   * Invoked on scope loss (including transient disconnect) ONLY to cancel in-flight
   * reflection streams. Local diary entries and unsent drafts MUST NEVER be cleared.
   */
  onAbortInFlightWork: () => void;
}

/**
 * Passively attaches lifecycle listeners to the sibling `<nimi-shell>`.
 * NEVER calls `requireNimiRuntime` on startup and NEVER clears local diary data on
 * `nimi:scope-change({ scope: null, retained: true })`.
 */
export function attachPassiveNimiLifecycle(
  callbacks: DiaryLifecycleCallbacks,
): () => void {
  let disposed = false;
  let boundShell: NimiShellElement | null = null;

  const onScopeChange = (event: Event) => {
    const detail = (
      event as CustomEvent<{
        scope: unknown | null;
        retained?: boolean;
        reason?: string;
      }>
    ).detail;
    if (!detail || detail.scope === null) {
      callbacks.onAbortInFlightWork();
    }
  };

  const onDisconnected = () => {
    callbacks.onAbortInFlightWork();
  };

  const onRevoked = () => {
    callbacks.onAbortInFlightWork();
  };

  const bind = (shell: NimiShellElement) => {
    if (disposed || boundShell) return;
    boundShell = shell;
    shell.addEventListener('nimi:scope-change', onScopeChange);
    shell.addEventListener('nimi:disconnected', onDisconnected);
    shell.addEventListener('nimi:revoked', onRevoked);
  };

  const existing = getNimiShell();
  if (existing) {
    bind(existing);
  } else {
    void waitForNimiShell({ timeoutMs: 8000 })
      .then((shell) => bind(shell))
      .catch(() => {
        // Standalone test or offline environment without custom element upgrade.
      });
  }

  return () => {
    disposed = true;
    if (boundShell) {
      boundShell.removeEventListener('nimi:scope-change', onScopeChange);
      boundShell.removeEventListener('nimi:disconnected', onDisconnected);
      boundShell.removeEventListener('nimi:revoked', onRevoked);
      boundShell = null;
    }
  };
}
