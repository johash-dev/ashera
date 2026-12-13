---
status: active
updated: 2026-12-14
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
- A **strip** (`kind: 'strip'`) casts **no real-time light**: a `rectAreaLight` per strip made the CI renderer (SwiftShader) and would make phones too slow to draw frames. It is drawn as an emissive bar, hidden by what holds it (the TV stand's under-glow `tv-stand-glow` sits under the floating stand, `tvStandGlow(stand)` places it from the stand Item), plus **glow cards**: each `StripLine` has `glow` data (`GlowCard`: surface, centre, normal, up, width, height, fade), computed by the pure placement functions in `lightRig.ts`, and `Lights` draws each as a plane on the receiving surface (floor, Wall, Slat panel face, ceiling) in the light's colour, with a code-made falloff alpha map (`useFalloffTexture`, no image file), `toneMapped={false}`, `depthWrite={false}`, a hair off the surface. Its opacity is the light's `intensity` (0 to 1 for strips) times the card's `weight`, 0 when off; `additive` cards add to the dark Slat panel so its ribs still show, the others tint a light surface. Wall and ceiling cards are drawn inside that Wall's or the ceiling's group (`wallContents`, `ceilingContents`), so Cutaway hides them with it; floor cards are drawn with the lights.
- A **lamp** (`kind: 'lamp'`) is a drum shade that the light draws itself, glowing softly in the lamp's colour and dimming with it, and glow cards like a strip's (a pool on the floor round its foot, a fainter wash on the nearest Wall): no real-time light, because a `pointLight` alone kept CI's software renderer from settling a frame in the close Views. `windowLamp(lamp, room)` places `window-lamp` from the floor-lamp Item; the Item draws only the base and pole. The `sofa-glow` strip is placed by `sofaGlow(sofa)` along the whole sofa, hidden inside the top of its back and leaning up into the wall behind it.
- A strip may have extra `segments` (more lines sharing its one switch and dimmer: the `beam-uplight` has one line per Beam, `beamUplight(room)`), and a line may be `lightOnly` (no bar drawn) when it is buried in what holds it (Beams, the Slat panel's `slat-wash`) so Cutaway cannot leave it bare. Its brightness is `intensity`, out of `maxIntensity` (100 % in the Lights panel).
- The Lights panel (`src/ui/LightsPanel.tsx`) is a list driven by the rig: every light with a `label` gets a row (on/off switch, dimmer). A new light needs no panel code. It changes the rig only through `useLightRig`'s `setLight`, the same path as `window.__ASHERA__.setLight`.
- Tone curve is Neutral; a code-made light-card environment (drei `Lightformer`, no image file) gives soft reflections at low strength.
- **Baked light** (ADR 0007) lights the Room; there is no real-time light, shadow map or contact shadow. `npm run bake-light` (`scripts/bake-light.mjs`, dev server running) takes the scene from the app (`window.__ASHERA__.exportBake`), bakes each light in `BAKED_LIGHT_IDS` alone in Blender (`scripts/blender/bake_light.py`, Cycles, direct + bounced light without the surface colour) and writes `public/light/light-map-*.png` and `src/scene/bakeRecord.json`. Each light is stored brightness-only as v = √(light / scale) in one colour channel, three lights per image.
- `LightMaps` (rendered after the Room and Items) lays out the light-map atlas (`lightmapAtlas.ts`, `bakeMeshes.ts`) over every **lit** mesh: one opaque `MeshStandardMaterial` that does not glow and is not `userData.noBake` (screens). Glowing meshes and screens only block light in the bake; see-through ones, lines and glow cards play no part. Each lit mesh gets its own unshared geometry with light-map coordinates in `uv1` (copies `LightMaps` made are disposed by it); the light maps have no mipmaps (charts sit a few texels apart); each lit material's light-map shader is swapped for a sum of the baked maps, each times its light's colour × dimmer weight (`bakedLightWeights`) × `BAKED_LIGHT_EXPOSURE`. Switching or dimming changes only those weights.
- A lit mesh's geometry must not be rebuilt on re-render (memoise it on the Room or Items): a new geometry has no light-map coordinates. Instanced meshes are not lit; draw repeated parts as merged boxes instead (the Slat panel).
- The bake is only right for the scene it was made from: the unit test compares `bakeInputs` (Room, Items, baked lights' places) with the record, and `window.__ASHERA__.bake.stale` says whether the app's atlas fingerprint (every corner's place) matches the baked one. Move anything → bake again.
- No real-time lights for the light rig: light and shadow come from the bake; glow is emissive or painted.
- Fake glow/accents with emissive materials and baked or environment lighting before reaching for post-processing. Strips and the lamp still paint glow cards until their light is baked (`docs/specs/natural-light.md`).

## Units and placement

- 1 unit = 1 ft, +x east, +y up, +z south, origin at floor centre (ADR 0001).
- Positions come from room data or editor state — never typed in as literals inside components.

## State

- Domain state lives outside components (room config now; editor store in Phase 2). Components subscribe to the smallest slice they need, so editing one Item doesn't re-render the room.
