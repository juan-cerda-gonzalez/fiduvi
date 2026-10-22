import { createElement, useState } from 'react';

import type { PetConfig } from '../domain/petConfig';
import { getSpeciesModel } from './speciesModelRegistry';

type PetModelProps = {
  config: PetConfig;
};

/**
 * Resolves the model of the configured species through the registry. While a new species is
 * loading, the previous one stays visible; the new one is rendered hidden and takes over when it
 * reports that it is ready, so switching never leaves an empty canvas.
 */
export function PetModel({ config }: PetModelProps): React.JSX.Element {
  const [shownSpeciesId, setShownSpeciesId] = useState(config.speciesId);
  const speciesIds =
    shownSpeciesId === config.speciesId ? [shownSpeciesId] : [shownSpeciesId, config.speciesId];

  return (
    <>
      {speciesIds.map((speciesId) =>
        createElement(getSpeciesModel(speciesId), {
          key: speciesId,
          config: { ...config, speciesId },
          visible: speciesId === shownSpeciesId,
          onReady: () => setShownSpeciesId(speciesId),
        }),
      )}
    </>
  );
}
