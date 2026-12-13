import { useState } from 'react';
import { starterArrangement } from './editor';
import { ASHERS_ROOM } from './room';
import { cameraViews, isViewId, SceneCanvas, useModels, VIEW_ORDER, viewFromSearch } from './scene';
import { Header } from './ui';

const VIEWS = cameraViews(ASHERS_ROOM);
const ITEMS = starterArrangement(ASHERS_ROOM);

export function App() {
  const [view, setView] = useState(() => viewFromSearch(VIEWS, window.location.search));
  const models = useModels();
  return (
    <div className="app">
      {models && <SceneCanvas room={ASHERS_ROOM} items={ITEMS} models={models} view={view} />}
      <Header
        views={VIEW_ORDER.map((id) => VIEWS[id])}
        currentId={view.id}
        onSelect={(id) => {
          if (isViewId(id)) setView(VIEWS[id]);
        }}
      />
    </div>
  );
}
