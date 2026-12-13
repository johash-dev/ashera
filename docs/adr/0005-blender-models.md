---
status: accepted
date: 2026-12-13
---

# 0005 — Real objects are modelled in Blender and loaded as GLB files

## Context

Items built from boxes and rounded shapes in code (the sofa, twice) read as "rounded boxes making up a similar shape", not as the real object (owner, 2026-12-13). The likeness rule asks for Items that look like the owner's real things; code-built primitives can't reach that for soft or sculpted objects. The owner has Blender and the Blender MCP connection running and directed: "use Blender from here onwards for creating 3D objects".

## Decision

An Item modelled on a real object that needs a sculpted shape is modelled in Blender and shown in the Twin as a GLB file. Flat or boxy Items (desk, TV stand, frames) stay code-built.

- **Source of truth is a script**, `scripts/blender/<item>.py`, run inside Blender; it is repeatable and writes the file. The `.blend` is not committed.
- **The file** goes in `public/models/<item>.glb`, one mesh, one material, no embedded textures, about 300 KB or less.
- **Units and frame**: metres, standing on the floor in the middle of its footprint, front facing north (-z in the app). The app scales by feet per metre and turns it to the Item's facing (`src/scene/models.ts`).
- **Material is made in the app**, not taken from the file (glTF drops Blender's procedural nodes). The model carries UVs where one unit is one fabric tile.
- **Loading**: three's `GLTFLoader` (already a dependency; no new package). Not drei's `useGLTF`, which fetches a Draco decoder from a CDN. All models load once before the scene starts (`useModels`), so shadows and the test handle's `ready` never miss one.
- **Checked by a unit test** that parses the real file: size equals the Catalog size to within an inch, it stands on the floor, centred, facing north.

## Consequences

- Blender (5.x) is needed to change a model, not to run the app.
- Binary files enter git, small ones only. Larger models need compression (Draco or meshopt, with a local decoder) decided separately.
- Each new Blender Item needs: its script, its GLB, its Catalog entry, one branch in the scene's Item switch and its row in the model test.
- One-way door (asset format and pipeline): reversing means rebuilding the models as code shapes.
