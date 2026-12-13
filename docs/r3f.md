---
status: active
updated: 2026-12-05
---

# React Three Fiber rules

Target: smooth on Asher's PC; the Twin must not stutter while orbiting or dragging Items.

## Render loop

- Never call React `setState` (or store setters that re-render) inside `useFrame`. Mutate refs (`ref.current.position.x = …`) instead.
- Don't allocate in `useFrame` (no `new Vector3()` per frame) — reuse module-level or `useMemo` objects.
- Prefer `frameloop="demand"` once the scene is mostly static; call `invalidate()` after changes.

## Resources

- Declarative geometries/materials in JSX are disposed by R3F automatically. Anything created manually with `new` must be disposed in a cleanup.
- Share geometries and materials between identical meshes; use `<Instances>`/`InstancedMesh` for repeated objects (wall tiles, floor tiles).
- Draw solid parts through `MergedBoxes` (one mesh per material). `mergeBoxes` rounds every box edge by a small default radius, clamped to a quarter of its thinnest side; pass `radius: 0` where pieces form one flat surface (Wall pieces) so no seam shows. Sculpted real-object Items (the sofa, the TV, the PS5, the gaming chair) are GLB models built in Blender and loaded once before the scene starts (`models.ts`, `useModels`; ADR 0005); their material, with the code-made bouclé bump (`boucle.ts`), is made in the app.
- Textures small and power-of-two; load through Drei helpers so they are cached.

## Lighting and look

- Lights come from the light rig (`src/scene/lightRig.ts`): plain data (position, colour, intensity, on/off) that `Lights` draws and the ceiling panel's glow reads. Change a light by updating the rig, never a scene object. In dev, `window.__ASHERA__.setLight(id, change)` does it.
- A **strip** (`kind: 'strip'`) is drawn as one emissive bar plus at most one real-time `rectAreaLight` aimed along its `facing`; the bar's colour dims with the light. It is hidden by what holds it (the TV stand's under-glow `tv-stand-glow` sits under the floating stand, `tvStandGlow(stand)` places it from the stand Item), so only its glow shows. Its brightness is `intensity`, out of `maxIntensity` (100 % in the Lights panel).
- A **lamp** (`kind: 'lamp'`) is one `pointLight` (no shadows) inside a drum shade that the light draws itself, glowing softly in the lamp's colour and dimming with it. `windowLamp(lamp)` places `window-lamp` from the floor-lamp Item; the Item draws only the base and pole. The `sofa-glow` strip is placed by `sofaGlow(sofa)` along the whole sofa, hidden inside the top of its back and leaning up into the wall behind it.
- A **strip** (`kind: 'strip'`) is drawn as one emissive bar plus at most one real-time `rectAreaLight` aimed along its `facing`; the bar's colour dims with the light. It is hidden by what holds it (the TV stand's under-glow `tv-stand-glow` sits under the floating stand, `tvStandGlow(stand)` places it from the stand Item), so only its glow shows. A strip may have extra `segments` (more lines sharing its one switch and dimmer: the `beam-uplight` has one line per Beam, `beamUplight(room)`), and a line may be `lightOnly` (no bar drawn) when it is buried in what holds it (Beams, the Slat panel's `slat-wash`) so Cutaway cannot leave it bare. Its brightness is `intensity`, out of `maxIntensity` (100 % in the Lights panel).
- The Lights panel (`src/ui/LightsPanel.tsx`) is a list driven by the rig: every light with a `label` gets a row (on/off switch, dimmer). A new light needs no panel code. It changes the rig only through `useLightRig`'s `setLight`, the same path as `window.__ASHERA__.setLight`.
- Tone curve is Neutral; a code-made light-card environment (drei `Lightformer`, no image file) gives soft reflections at low strength.
- One shadow map from the key light (`keyShadow(room)` sizes it from the Room), only Items cast, floor, Walls and Items receive. It is redrawn only when the Items or the light rig change (`autoUpdate` is off, `ShadowRefresh` asks for a redraw).
- Contact shadows are one mesh of soft patches under floor-standing Items (`contactPatches`), from footprints alone.
- Few real-time lights; shadows only where they clearly add to the look, with small shadow maps.
- Fake glow/accents with emissive materials and baked or environment lighting before reaching for post-processing.

## Units and placement

- 1 unit = 1 ft, +x east, +y up, +z south, origin at floor centre (ADR 0001).
- Positions come from room data or editor state — never typed in as literals inside components.

## State

- Domain state lives outside components (room config now; editor store in Phase 2). Components subscribe to the smallest slice they need, so editing one Item doesn't re-render the room.
