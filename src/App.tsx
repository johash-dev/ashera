import { useState } from 'react';
import { starterArrangement } from './editor';
import { ASHERS_ROOM } from './room';
import {
  cameraViews,
  isViewId,
  lightRowChange,
  lightRows,
  SceneCanvas,
  useLightRig,
  useLightMaps,
  useModels,
  VIEW_ORDER,
  viewFromSearch,
} from './scene';
import { Header, LightsPanel, type LightRowChange } from './ui';

const VIEWS = cameraViews(ASHERS_ROOM);
const ITEMS = starterArrangement(ASHERS_ROOM);

export function App() {
  const [view, setView] = useState(() => viewFromSearch(VIEWS, window.location.search));
  const models = useModels();
  const lightMaps = useLightMaps();
  const { rig, setLight } = useLightRig(ASHERS_ROOM, ITEMS);
  // The Lights panel lists every light that has a name, and changes the rig only through `setLight`.
  const rows = lightRows(rig);
  const changeLight = (id: string, change: LightRowChange) => {
    const light = rig.find((candidate) => candidate.id === id);
    if (light) setLight(id, lightRowChange(light, change));
  };
  return (
    <div className="app">
      {models && lightMaps && (
        <SceneCanvas
          room={ASHERS_ROOM}
          items={ITEMS}
          rig={rig}
          onLightChange={setLight}
          models={models}
          lightMaps={lightMaps}
          view={view}
        />
      )}
      <Header
        views={VIEW_ORDER.map((id) => VIEWS[id])}
        currentId={view.id}
        onSelect={(id) => {
          if (isViewId(id)) setView(VIEWS[id]);
        }}
      />
      <LightsPanel lights={rows} onChange={changeLight} />
    </div>
  );
}
