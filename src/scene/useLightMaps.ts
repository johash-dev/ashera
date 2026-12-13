import { useEffect, useState } from 'react';
import { LinearFilter, NoColorSpace, type Texture, TextureLoader } from 'three';
import { BAKE_RECORD } from './bakedLight';

/** The light-map images of the bake, null until loaded. A failed load throws: a missing file is a broken build. */
export function useLightMaps(): readonly Texture[] | null {
  const [maps, setMaps] = useState<readonly Texture[] | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  useEffect(() => {
    let current = true;
    let loaded: readonly Texture[] = [];
    const loader = new TextureLoader();
    Promise.all(
      BAKE_RECORD.images.map((file) => loader.loadAsync(`${import.meta.env.BASE_URL}light/${file}`)),
    ).then(
      (textures) => {
        for (const texture of textures) {
          texture.colorSpace = NoColorSpace; // the stored values are light, not colours
          texture.flipY = false; // Blender writes the atlas top row first
          texture.channel = 1; // read at the light-map coordinates
          // No mipmaps: charts are a few texels apart, so smaller levels would mix neighbouring charts' light.
          texture.generateMipmaps = false;
          texture.minFilter = LinearFilter;
        }
        loaded = textures;
        if (current) setMaps(textures);
        else for (const texture of textures) texture.dispose();
      },
      (error: unknown) => {
        if (current) setFailure(error);
      },
    );
    return () => {
      current = false;
      for (const texture of loaded) texture.dispose();
    };
  }, []);
  if (failure) throw failure instanceof Error ? failure : new Error(String(failure));
  return maps;
}
