import type { PetConfig } from '../domain/petConfig';

/** Props shared by every species model component, procedural or GLB. */
export type SpeciesModelProps = {
  config: PetConfig;
  /** Called once the model can be shown (loaded, or replaced by the fallback). */
  onReady?: () => void;
  /** A hidden model keeps loading but is not drawn. Defaults to visible. */
  visible?: boolean;
};
