---
status: accepted
date: 2026-12-14
---

# 0007 — Room light is baked in Blender, one light map per light

## Context

After the lighting preview (#59) the owner found the lights unnatural: each strip's glow is a flat patch painted on a surface (glow cards, `docs/r3f.md`), nothing else catches it, the sofa and desk stay dark beside a glowing wall, and the ceiling light lights every white wall evenly so the accents don't read. Real-time lights were tried first and dropped: CI's software renderer (SwiftShader) and phones could not draw them fast enough. The owner wants light that behaves like real light — bounce, soft shadows, furniture catching the glow — while every light keeps its own switch and dimmer (owner, 2026-12-14).

## Decision

- The room's light is **baked**: rendered once in Blender (Cycles) from a repeatable script under `scripts/blender/`, and stored as **one light map per light** (and one for the room's base light). A light map is an image of how much of that light lands on each surface.
- The app shows each surface lit by the sum of its light maps, each weighted by its light's on/off state and dimmer level, so the Lights panel still switches and dims every light separately. Light maps are plain images; drawing them needs no real-time lights, which CI and phones can afford.
- Baked light is worked out for the **real arrangement** of the room. Furniture is fixed in place: moving furniture in the app (roadmap feature 4) is on hold and needs its own decision, since moved furniture would leave its baked light and shadows behind (owner, 2026-12-14).
- The floor lamp is removed; eight lights remain plus the ceiling light (owner, 2026-12-14).
- Look goal: real-looking light, stylized objects (`docs/concept.md`).
- Night only: the window is dark and the room is lit by its own lights. Daylight is out of scope.

## Consequences

- Changing a light's place or colour, an Item's place or the Room's shape means baking again in Blender (Blender 5.x is needed to change the light, not to run the app). The light maps go stale silently, so a test must fail when the room or rig no longer matches what was baked.
- Image files enter git; each light map is kept small (soft light needs little detail) so all of them together stay a modest first download on a phone.
- Glow cards and the painted lamp go away once their light is baked.
- Reversing means going back to painted glows, or to real-time lights on devices that can afford them.
