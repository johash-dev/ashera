---
status: accepted
date: 2026-12-13
---

# 0006 — Public site on GitHub Pages, phones and tablets supported

## Context

ASHERA was planned for Asher's PC browser only. The owner wants it to work on phones and tablets too, and to be reachable at a public link, johash-dev.github.io/ashera. The repository is already public, so publishing the built app reveals nothing that isn't already visible.

## Decision

- ASHERA is served as static files from GitHub Pages at `/ashera/`, rebuilt and published automatically on every merge to `main`.
- Phones and tablets get the same features as a PC: look around by touch (drag to turn, pinch to zoom, two fingers to pan) and the View buttons. On narrow screens the View buttons move to a row along the bottom; the PC layout is unchanged.
- Phones get the same look as a PC: no reduced shadows or quality, even if older phones run slowly (owner, 2026-12-13).

## Consequences

- Anyone with the link can see the Twin. Anything private must not go into the Twin while it is public.
- The app must work under a sub-path (`/ashera/`), so every asset URL goes through the build's base path.
- Every merge goes live within minutes; a broken merge is a broken public site until fixed.
- Layouts (ADR 0002) are stored per browser, so a Layout saved on Asher's phone is not on his PC; JSON export/import is the bridge.
- Old or weak phones may stutter; revisit only if Asher reports it.
