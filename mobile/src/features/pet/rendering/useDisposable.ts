import { useEffect, useState } from 'react';

type Disposable = { dispose: () => void };

/**
 * Creates a resource once for the lifetime of the component and disposes it on unmount.
 * Used for geometries and materials that are created explicitly. Anything that changes over time
 * (such as a material color) must be updated in place, never by recreating the resource.
 */
export function useDisposable<Resource extends Disposable>(factory: () => Resource): Resource {
  const [resource] = useState(factory);

  useEffect(() => () => resource.dispose(), [resource]);

  return resource;
}
