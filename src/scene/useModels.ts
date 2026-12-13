import { useEffect, useState } from 'react';
import { loadModels, type Models } from './models';

/**
 * The Blender models, null until they have loaded. The scene starts only after, so every Item is there on the
 * first frame and the baked light's atlas and the test handle's `ready` never miss one. A failed load throws.
 */
export function useModels(): Models | null {
  const [models, setModels] = useState<Models | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  useEffect(() => {
    loadModels().then(setModels, setFailure);
  }, []);
  if (failure) throw failure instanceof Error ? failure : new Error(String(failure));
  return models;
}
