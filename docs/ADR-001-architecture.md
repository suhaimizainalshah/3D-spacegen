# ADR-001: Interpreter, gates, builder

Status: accepted.

## Decision
Spacegen is three parts joined by one file, `scene.json` (schema in `schema/scene.schema.json`):

1. **Interpreter**: something writes the scene. Either a person in Spacegen Studio (`studio/`), or an AI agent following `PLAYBOOK.md` with a floor plan and photos.
2. **Gates**: a person confirms the unit and scale, then the finished scene.
3. **Builder** (`viewer/`, `tools/build.mjs`): deterministic. Same scene in, same page out. It never adds content.

## Conventions
- Metres. x across, z along the plan (down the page), y up. Polygons in plan order; the builder finds wall faces itself.
- Openings are segments in world coordinates. The builder cuts every wall within 17 cm of the segment, so a door between two rooms is written once and cuts both walls.
- Objects: `pos` is the footprint centre, `size` is [width, height, depth], front faces +z before `rot` (degrees about y, three.js convention). `elev` lifts wall-mounted things.
- Provenance on every room, opening, object and texture: basis (measured, confirmed, estimated, default), sources, confidence. The validator rejects any citation of an unknown source (the no-invention rule).
- Ids share one namespace across rooms, openings, objects and textures (textures start with `tx-`).

## Lessons from real use
- **Dual-fisheye 360 cameras:** detecting each lens circle from the black border is reliable. Searching for the lens field of view automatically is not: in small rooms, parallax from close objects dominates the seam score. Use a fixed value per camera (210° worked for one consumer camera) and match exposure across the seam.
- **Photos carry location data:** ingest found GPS in every phone photo of one test set. `tools/ingest.py` strips it, and `tools/check_privacy.py` fails if any is committed.
- **Texture swatches:** cut them from plain, evenly lit patches. A swatch that catches the edge of another object repeats into stripes.
- **Floor plans are schematic:** a traced plan gave proportions within 5% of a careful hand-built model, but absolute size needs one real measurement. Reference objects (door leaves, baths) narrow it to about ±20 cm.
- **Walkthrough videos for 3D reconstruction** must be slow, wide and well lit. A quick handheld clip placed only 16 of 150 frames.

## Consequences
- Cheap to rebuild and restyle: the builder can change without touching any scene.
- Quality depends on the interpreter's care, so the validator, the screenshot harness and the gates are mandatory.
