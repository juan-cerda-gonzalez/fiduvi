import { QUICK_LOG_KINDS } from './quickLogEntry';
import type { QuickLogEntry, QuickLogKind, QuickLogValuesByKind } from './quickLogEntry';

export type QuickLogState = { readonly entries: readonly QuickLogEntry[] };

export type QuickLogAction = { readonly type: 'entryAdded'; readonly entry: QuickLogEntry };

export const INITIAL_QUICK_LOG_STATE: QuickLogState = { entries: [] };

export type EntryFactoryOptions = {
  readonly createId: () => string;
  readonly now: () => Date;
};

export function createQuickLogEntry<Kind extends QuickLogKind>(
  kind: Kind,
  values: QuickLogValuesByKind[Kind],
  { createId, now }: EntryFactoryOptions,
): QuickLogEntry {
  return { id: createId(), kind, createdAt: now().toISOString(), values } as QuickLogEntry;
}

/** Returns an id generator producing `log-<timestamp>-<sequence>`, unique within the session. */
export function createEntryIdGenerator(currentTimeMs: () => number = Date.now): () => string {
  let sequence = 0;
  return () => {
    sequence += 1;
    return `log-${currentTimeMs()}-${sequence}`;
  };
}

export function quickLogReducer(state: QuickLogState, action: QuickLogAction): QuickLogState {
  switch (action.type) {
    case 'entryAdded':
      if (state.entries.some((entry) => entry.id === action.entry.id)) {
        return state;
      }
      return { entries: [...state.entries, action.entry] };
  }
}

export function countByKind(entries: readonly QuickLogEntry[]): Record<QuickLogKind, number> {
  const counts = Object.fromEntries(QUICK_LOG_KINDS.map((kind) => [kind, 0])) as Record<QuickLogKind, number>;
  entries.forEach((entry) => {
    counts[entry.kind] += 1;
  });
  return counts;
}
