# Spacegen

Turn a home into an interactive 3D model you can walk through. Draw it in your browser, or have an AI agent build it from a floor plan and photos.

**Try it:** open `site/index.html` after `npm run studio`, or the hosted Studio once GitHub Pages is on (see below). A fictional example lives at `site/demo.html`.

## Two ways to make a space

**1. Spacegen Studio (no install, no account).** A floor plan editor in one web page.

1. **Rooms.** Drag out rectangles, draw any shape, or trace over a photo of a floor plan and set its scale with one known measurement.
2. **Doors and windows.** Click on a wall. The first door becomes the front door, where the walk and tour begin.
3. **Furniture.** Pick from 27 pieces. Most snap against the nearest wall, facing into the room.
4. **See it in 3D.** Orbit, read the plan, walk through, play the tour. Then download a single page that works offline, or a scene file to keep editing later.

Everything stays in your browser. Nothing is uploaded, and a traced floor plan image is never put into your downloads.

**2. From a floor plan and photos (AI agent).** `PLAYBOOK.md` walks an agent (Claude, Gemini, Claude Code) through reading the plan, reading each photo and writing the scene, with two points where you check its work. Every object must cite the photo that shows it; `tools/validate.mjs` rejects anything that does not.

## What the 3D page does

Model view with a cutaway, a labelled floor plan, a first-person walk (drag to look, tap the floor to move), an automatic tour with captions, 360° photos if you have them, day and evening light, a switch to hide belongings, and tapping anything to see what it is and where its size came from. One HTML file, roughly 0.7 MB without photos.

## Before you share a page of your home

A model shows your layout and anything you named or placed in it. Leave out what you would not want strangers to know, keep real scenes and photos in a `private/` folder (git ignores every `private/` folder), and run `npm run privacy` before pushing. It fails if a committed file has GPS data, looks like a 360 photo, or contains any word listed in your own `private/terms.txt`.

## For developers

```
npm ci
npm test            # validate the example, build the demo and the Studio, privacy check
npm run studio      # site/index.html (Studio) and site/demo.html
node tools/build.mjs path/to/scene-folder [--no-360] [--shareable]
python3 tools/test_studio.py                 # end-to-end Studio test with screenshots
python3 tools/test_studio.py --mobile
```

| Path | What it is |
|---|---|
| `studio/` | Spacegen Studio source (one page: HTML, CSS, JS) |
| `viewer/` | The 3D page builder (Three.js) |
| `schema/scene.schema.json` | The scene format everything reads and writes |
| `examples/demo-one-bed/` | A fictional flat used for the demo and as a Studio starting point |
| `tools/validate.mjs` | Schema plus no-invention, placement and id checks |
| `tools/build.mjs`, `tools/build-studio.mjs` | Single-file builds |
| `tools/ingest.py`, `fisheye.py`, `keyframes.py`, `swatch.py`, `redact.py` | Photo pipeline: strip GPS, convert 360s, pick video frames, cut textures, blur faces |
| `tools/check_privacy.py` | Pre-push privacy check |
| `PLAYBOOK.md`, `AGENTS.md` | Instructions for AI agents |
| `docs/ADR-001-architecture.md` | Design decisions and lessons learned |
| `trackb/` | Experimental photo-real version from a video (COLMAP + Brush) |

**Publish the Studio:** push to `main`, then in the repository's Settings > Pages choose "GitHub Actions". `.github/workflows/pages.yml` builds and publishes `site/`.

## Licence

MIT. See `LICENSE`.
