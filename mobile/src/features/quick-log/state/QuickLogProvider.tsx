import { createContext, useCallback, useContext, useMemo, useReducer, useState } from 'react';

import type { QuickLogEntry, QuickLogKind, QuickLogValuesByKind } from '../domain/quickLogEntry';
import {
  INITIAL_QUICK_LOG_STATE,
  countByKind,
  createEntryIdGenerator,
  createQuickLogEntry,
  quickLogReducer,
} from '../domain/quickLogReducer';

type QuickLogContextValue = {
  /** Entries registered in this app session (memory only, empty after a restart). */
  readonly entries: readonly QuickLogEntry[];
  readonly countByKind: Readonly<Record<QuickLogKind, number>>;
  readonly addEntry: <Kind extends QuickLogKind>(kind: Kind, values: QuickLogValuesByKind[Kind]) => QuickLogEntry;
  readonly isMenuOpen: boolean;
  readonly openQuickLogMenu: () => void;
  readonly closeQuickLogMenu: () => void;
  /** Increments every time an entry is saved; the saved banner shows when it changes. */
  readonly savedSignal: number;
};

function currentDate(): Date {
  return new Date();
}

const QuickLogContext = createContext<QuickLogContextValue | null>(null);

type QuickLogProviderProps = {
  children: React.ReactNode;
  /** Injected for deterministic tests. */
  now?: () => Date;
};

export function QuickLogProvider({ children, now = currentDate }: QuickLogProviderProps): React.JSX.Element {
  const [state, dispatch] = useReducer(quickLogReducer, INITIAL_QUICK_LOG_STATE);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [savedSignal, setSavedSignal] = useState(0);
  const [createId] = useState<() => string>(() => createEntryIdGenerator());

  const addEntry = useCallback(
    <Kind extends QuickLogKind>(kind: Kind, values: QuickLogValuesByKind[Kind]): QuickLogEntry => {
      const entry = createQuickLogEntry(kind, values, { createId, now });
      dispatch({ type: 'entryAdded', entry });
      setSavedSignal((signal) => signal + 1);
      return entry;
    },
    [createId, now],
  );

  const openQuickLogMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeQuickLogMenu = useCallback(() => setIsMenuOpen(false), []);

  const value = useMemo<QuickLogContextValue>(
    () => ({
      entries: state.entries,
      countByKind: countByKind(state.entries),
      addEntry,
      isMenuOpen,
      openQuickLogMenu,
      closeQuickLogMenu,
      savedSignal,
    }),
    [state.entries, addEntry, isMenuOpen, openQuickLogMenu, closeQuickLogMenu, savedSignal],
  );
  return <QuickLogContext.Provider value={value}>{children}</QuickLogContext.Provider>;
}

export function useQuickLog(): QuickLogContextValue {
  const value = useContext(QuickLogContext);
  if (value === null) {
    throw new Error('useQuickLog must be used inside QuickLogProvider');
  }
  return value;
}
