import { createContext, useContext, useMemo, useState } from 'react';

import type { PetConfig } from '@/features/pet';

type PetProfileContextValue = {
  /** The pet saved in this app session, or `null` before the user configures one. */
  readonly petConfig: PetConfig | null;
  readonly savePetConfig: (config: PetConfig) => void;
};

const PetProfileContext = createContext<PetProfileContextValue | null>(null);

/**
 * Session pet profile. Memory only: the pet is forgotten when the app restarts until UX-003 adds
 * local persistence. The pet feature itself stays unaware of this module.
 */
export function PetProfileProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [petConfig, setPetConfig] = useState<PetConfig | null>(null);
  const value = useMemo<PetProfileContextValue>(() => ({ petConfig, savePetConfig: setPetConfig }), [petConfig]);
  return <PetProfileContext.Provider value={value}>{children}</PetProfileContext.Provider>;
}

export function usePetProfile(): PetProfileContextValue {
  const value = useContext(PetProfileContext);
  if (value === null) {
    throw new Error('usePetProfile must be used inside PetProfileProvider');
  }
  return value;
}
