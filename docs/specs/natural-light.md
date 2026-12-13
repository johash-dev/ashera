---
status: in-progress # draft | approved | in-progress | done | superseded
updated: 2026-12-14
phase: 3
---

# Natural light

## Goal

Asher sees the room's lights behave like real light: the ceiling light, LED strips and TV backlight bounce off the walls, the furniture catches their glow and casts soft shadows. Every light still switches and dims on its own in the Lights panel ([ADR 0007](../adr/0007-baked-light.md)).

## User stories

- As Asher, I can see the sofa, desk, chair and TV stand catch the light of the strips and the ceiling light, so the room looks like a real room at night.
- As Asher, I can see each strip's glow start where its strip hides (under the TV stand, behind the sofa back, behind the monitor) and fade away from it, as a real strip's would.
- As Asher, I can still switch and dim every light from the Lights panel and see the baked light follow.

## Invariants

- The light is baked from the real arrangement: Item places, the Room from `room.config.ts`, the light rig. When any of them no longer matches what was baked, a test fails (no silently stale light).
- One light map per light plus the base light; the app adds them up by each light's on/off state and dimmer. No real-time lights for the rig's lights.
- Nothing lights a screen from the front; screens are left out of the bake.
- Every View stays under 100 draw calls; CI's software renderer settles every View.
- The bake is repeatable from a script under `scripts/blender/`; the `.blend` is not committed (ADR 0005).

## Out of scope

- Moving furniture (on hold, ADR 0007), daylight, curtains, colour pickers, saving panel settings, scenes.
- New lights or changes to where the strips sit, apart from removing the floor lamp.
- Re-modelling any Item.

## Data model

- No change to the light rig's lights apart from removing `window-lamp` and the floor-lamp Item from the Catalog: eight lights plus `ceiling-light`.
- A **light map** set: for each light, an image of how much of its light lands on each lit surface, stored brightness-only and tinted in the app by the light's colour (three lights share one image, one per colour channel, so the app stays within what phones can read at once). Kept small; all images together at most 4 MB.
- A bake record next to the images: what the bake was made from (Room, Item places, rig placements), so the stale-bake test can compare it with the current app.
- The lit surfaces get a second set of texture coordinates for the light maps, laid out in the app (`lightmapAtlas`, one atlas for every lit mesh, deterministic) and sent to Blender with the scene, so the app and the bake use the same layout without shipping geometry. (Changed in slice 1 from "made in Blender and shipped as a GLB": laying it out in the app keeps the Room and Items code-built and needs no geometry file.) A fingerprint of the whole layout goes in the bake record.
- Glow cards and the painted lamp are removed once their light is baked.

## Testing seams

- Unit: the bake record matches the current Room, Items and rig (the stale-bake test); each light's weight in the sum follows its on/off and dimmer; every rig light has a light map channel; the atlas lays out charts without overlap at one texel size, deterministically, and its fingerprint changes when any shape changes; the light-map images stay within the size budget.
- e2e: `window.__ASHERA__.bake.stale` is false (the app's layout fingerprint equals the baked one); `window.__ASHERA__.lights` lists the eight light ids plus `ceiling-light`; switching each from the panel changes the picture; the ceiling dimmer at 20 % darkens it; draw calls under 100 in every View.
- Visual baselines for every View (via the `update-snapshots` workflow).

## Done when

All must pass:

- [ ] `npm run verify` prints ALL GREEN
- [ ] `window.__ASHERA__.lights` has exactly the eight strip ids and `ceiling-light`; no `window-lamp`, no floor lamp in the room
- [ ] The Lights panel turns each light on and off and dims it; e2e checks each one changes the picture
- [ ] The stale-bake unit test fails when an Item, the Room or a light is moved without baking again (checked once by hand on a throwaway change)
- [ ] All light-map images together are at most 4 MB (unit test)
- [ ] No glow cards remain in the scene
- [ ] Every View under 100 draw calls (`window.__ASHERA__.drawCalls`)
- [ ] No new real-world measurements (bake settings are chosen for the look and marked so)
- [ ] Owner said "looks good" on before/after screenshots of every View
- [ ] docs updated (`docs/r3f.md` lighting section, GLOSSARY: light map, Lamp removed, Strip updated), `docs/log.md` entry added

## Slices

1. Tracer bullet: bake the ceiling light alone through the whole path (Blender script, baked surfaces, light map, dimmer, stale-bake test); the strips keep their painted glows for now. _You'll see: in every View, the ceiling light lighting the room softly, with light falling off into the corners and soft shadows under and round the sofa, desk and TV stand. The ceiling dimmer still darkens it._
2. TV wall: the TV stand glow, TV backlight and Slat wash baked; their painted glows removed. _You'll see: in the overview and entrance Views, amber light pooling under the TV stand onto the floor, white light spreading round the TV across the slats, and the slats' ribs lit from above._
3. Desk and sofa walls, and the lamp removed: monitor glow, pegboard halo and sofa glow baked; the floor lamp gone. _You'll see: in the left and right Views, a warm wash rising from behind the sofa back and catching the frames, an amber halo round the pegboard spilling onto the desk, and an empty window corner._
4. Ceiling and evening tune: Beam uplight baked, last painted glows removed, and the ceiling light's default dimmer level and overall brightness set so the accents read. _You'll see: in every View, a soft warm band on the ceiling beside the Beams and a cosier, darker room in which the coloured lights stand out._

## Open questions

- The ceiling light's default level at night: set by eye in slice 4, judged on the Approval card.
- Soft shadows from the ceiling light depend on its real size and spot, which are still placeholders (`docs/room-spec.md`); measuring them later means baking again.
