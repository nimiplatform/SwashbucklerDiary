import {
  getNimiShell,
  isNimiConnectionRequiredResult,
  isNimiSlotReady,
  requireNimiRuntime,
  waitForNimiShell,
  type NimiShellElement,
  type NimiShellSlotState,
} from '@nimiplatform/app-shell';
import type {
  NimiLocalAppTextMessage,
  NimiLocalAppTextTurnEvent,
} from '@nimiplatform/sdk/app';

/**
 * Declared in nimi.app.yaml with `local_only: true` (`allowed_routes: [local]`)
 * so personal diary entries never leave the user's PC for a cloud LLM.
 */
export const SLOT_REFLECTOR = 'reflector';

const LOCAL_CONFIGURED_POSTURES = new Set(['local-configured']);

export function isLocalReflectorSlotReady(
  slot: NimiShellSlotState | null | undefined,
): boolean {
  if (!slot) return false;
  if (isNimiSlotReady(slot)) return true;
  return LOCAL_CONFIGURED_POSTURES.has(slot.posture);
}

export interface StreamLocalReflectionOptions {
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

/**
 * Streams an on-demand Local Reflection Companion turn strictly through Nimi Runtime's
 * local-only `reflector` slot. Never prompts on cold load; cancels cleanly on caller
 * abort or `scope.signal` abort.
 */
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
  if (options.signal?.aborted || scope.signal.aborted) {
    return { status: 'canceled', text: '' };
  }

  let fullText = '';
  let aborted = false;

  const stream = await scope.client.ai.text.streamTurn({
    selection: { slotId: SLOT_REFLECTOR },
    messages: options.messages,
    temperature: 0.55,
    maxTokens: 900,
  });

  const cancelStream = () => {
    aborted = true;
    void stream.cancel().catch(() => {});
  };

  options.signal?.addEventListener('abort', cancelStream, { once: true });
  scope.signal.addEventListener('abort', cancelStream, { once: true });

  try {
    for await (const event of stream as AsyncIterable<NimiLocalAppTextTurnEvent>) {
      if (aborted || options.signal?.aborted || scope.signal.aborted) {
        return { status: 'canceled', text: fullText };
      }
      if (event.type === 'delta' && event.text) {
        fullText += event.text;
        options.onDelta(event.text, fullText);
      } else if (event.type === 'failed') {
        const hint = event.actionHint ? ` (${event.actionHint})` : '';
        return {
          status: 'failed',
          message: `${event.reasonCode || 'Local reflection generation failed'}${hint}`,
          text: fullText,
        };
      } else if (event.type === 'completed') {
        return { status: 'completed', text: fullText };
      }
    }

    return aborted
      ? { status: 'canceled', text: fullText }
      : { status: 'completed', text: fullText };
  } catch (error) {
    if (aborted || options.signal?.aborted || scope.signal.aborted) {
      return { status: 'canceled', text: fullText };
    }
    return {
      status: 'failed',
      message: error instanceof Error ? error.message : String(error),
      text: fullText,
    };
  } finally {
    options.signal?.removeEventListener('abort', cancelStream);
    scope.signal.removeEventListener('abort', cancelStream);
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
