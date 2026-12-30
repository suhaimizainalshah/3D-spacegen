# Spacegen playbook: turning inputs into scene.json

Prefer to draw it yourself? Use Spacegen Studio (`studio/`) instead; this playbook is for building a scene from a floor plan and photos.

This is the interpreter. Claude follows it inside a session (claude.ai chat or Claude Code); the code then checks every output. Nothing here calls an API.

The golden rule: **draw only what the evidence shows.** Every room, opening and object cites at least one source id, and every number says how it was obtained. When unsure, ask the person rather than guess.

## 0. Ingest (code)

```
python3 tools/ingest.py <inputs> work/<space>          # strips GPS, fixes orientation, classifies, converts 360s
python3 tools/keyframes.py walkthrough.mp4 work/<space>/frames --max 40   # if there is a video
```

Read `work/<space>/manifest.json`. Each file now has an id (`photo-…`, `plan-…`, `pano-…`). Use those ids as sources.

## 1. Read the plan (stage 3)

1. View the plan whole, then crop and enlarge each candidate unit to at least 1200 px wide before judging it.
2. List every unit that could match what the person said (floor, lift, "left", "back"). For each, say why it fits and what would rule it out.
3. Trace the chosen unit's rooms as polygons in plan pixels, clockwise, one vertex per corner, including nibs and angled walls. Note doors, windows, bulkheads and built-in cupboards.
4. Never pick the unit yourself when more than one fits.

## 2. Gate 1 (person)

Show the candidates and the traced room list. Ask the person to confirm the unit, the room names, and which way is "left". Ask once for **one tape-measure reading** (a room width wall to wall is best). Record answers as `basis: "confirmed"` or `"measured"` with source `person`.

## 3. Scale (stage 5)

- With a measurement: metres per pixel = measurement ÷ traced length. `meta.scale.basis = "measured"`, `plusMinus` 0.03.
- Without one: scale from reference objects visible in photos and drawn on the plan, in this order of trust: internal door leaf 0.76–0.83 m, bath 1.7 m, kitchen base unit 0.6 m, double bed 1.35–1.5 m. Use at least two; `plusMinus` = half the spread between them, never below 0.15 m.
- Ceiling height: count tiles (bathroom tiles are often 0.25 or 0.3 m) or door heads (2.03 m standard in the UK). Default 2.4 m, basis `default`.
- Convert all polygons to metres. Axes: x across, z along, y up; origin at the plan's top-left corner of the unit.

## 4. Read each photo (stage 6)

For every photo, 360 and keyframe, write a fragment to `work/<space>/fragments/<source id>.json`:

```json
{"source":"photo-1a2b3c","room":"main","facing":"towards the window","objects":[
  {"type":"sofa","name":"Green sofa","colour":"#59613e","wall":"right-hand long wall","near":["window","tall cupboard"],
   "size":[2.1,0.85,0.82],"sizeBasis":"compared with the 0.6 m cupboard doors","conf":0.6}]}
```

Rules:
- One object per physical thing you can see. Partly visible counts; reflections and things in other rooms do not.
- `type` comes from the library (see below) or `box` if nothing fits. Name it the way the person would ("Oak chest of drawers", not "storage unit 2").
- Colour is sampled from a lit, unshadowed patch, as hex.
- Positions are relative (which wall, what it is next to), not invented coordinates. Coordinates come in stage 7.
- Confidence: 0.8 seen clearly from two angles; 0.6 clearly from one; 0.4 partly hidden; below 0.4, leave it out and mention it at gate 2.
- People, faces and screens are never objects. Note `"faces": true` if a person appears.

Library types: box, wardrobe, cabinet, sofa, table, desk, drawers, chair, armchair, tv, bed, frame, curtain, rug, suitcase, bear, clothes, shelf, stool, rack, crate, kitchen, basin, wc, bath, towelrail. A new type needs a builder function first (task T3.2).

## 5. Reconcile (stage 7)

1. Group fragments by room. Two sightings are the same object when type matches, colour is within a similar shade, and the relative position agrees. When in doubt, keep one and note the doubt.
2. Place each object: start from the wall it stands against, then slide along the wall using its "near" neighbours; size it from the most confident sighting; set `rot` so its front faces into the room (front is +z before rotation; `rot` is degrees about y).
3. Confidence of a merged object = the highest single sighting, plus 0.1 if seen from two or more sources (cap 0.9 unless confirmed).
4. `prov.src` lists every source that showed it.
5. Run the checks and fix every error before showing anyone:

```
node tools/validate.mjs work/<space>/scene.json
node tools/build.mjs work/<space>
python3 tools/shoot.py dist/<slug>.html work/<space>/shots
```

6. Look at the contact sheet next to the photos. Fix what is clearly wrong; list what is uncertain.

## 6. Gate 2 (person)

Show the contact sheet, the list of uncertain items, and anything left out. Apply the person's corrections as `basis: "confirmed"`. Only then publish.

## 7. Privacy before sharing

- The full build carries the address and any 360s (which may show faces). Use `node tools/build.mjs <dir> --shareable` for anything leaving the person's hands.
- Published pages are private until the person shares them. GitHub Pages can be public even from a private repository on personal plans.
