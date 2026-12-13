import { useCallback, useMemo, useState } from 'react';
import { type Item } from '../editor';
import { type Room } from '../room';
import { defaultLightRig, type LightChange, type LightRig, updateLight } from './lightRig';

/** The light rig with the changes made so far (switches, dimmers), and the one way to change a light. */
export function useLightRig(
  room: Room,
  items: readonly Item[],
): { rig: LightRig; setLight: (id: string, change: LightChange) => void } {
  // Changes are kept apart from the defaults and re-applied on top of them, so a new Room or arrangement
  // gets its own default lights with the same changes (by light id) still in force.
  const [changes, setChanges] = useState<Readonly<Record<string, LightChange>>>({});
  const rig = useMemo(
    () =>
      Object.entries(changes).reduce(
        (lights, [id, change]) => updateLight(lights, id, change),
        defaultLightRig(room, items),
      ),
    [room, items, changes],
  );
  const setLight = useCallback(
    (id: string, change: LightChange) => setChanges((all) => ({ ...all, [id]: { ...all[id], ...change } })),
    [],
  );
  return { rig, setLight };
}
