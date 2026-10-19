import { createElement } from 'react';

import type { PetConfig } from '../domain/petConfig';
import { getSpeciesModel } from './speciesModelRegistry';

type PetModelProps = {
  config: PetConfig;
};

/** Resolves the model of the configured species through the registry. */
export function PetModel({ config }: PetModelProps): React.JSX.Element {
  return createElement(getSpeciesModel(config.speciesId), { config });
}
