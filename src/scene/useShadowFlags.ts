import { type RefObject, useEffect } from 'react';
import { type Group, type Mesh } from 'three';

function isMesh(object: object): object is Mesh {
  return 'isMesh' in object && object.isMesh === true;
}

/** Makes every mesh under `group` cast and/or receive shadows; re-applied when `dependency` changes (new meshes). */
export function useShadowFlags(
  group: RefObject<Group | null>,
  flags: { cast?: boolean; receive?: boolean },
  dependency: unknown,
): void {
  const { cast = false, receive = false } = flags;
  useEffect(() => {
    group.current?.traverse((object) => {
      if (!isMesh(object)) return;
      object.castShadow = cast;
      object.receiveShadow = receive;
    });
  }, [group, cast, receive, dependency]);
}
