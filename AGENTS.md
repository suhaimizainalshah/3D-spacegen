# Working on Spacegen (for Claude, Gemini, Claude Code or any other agent)

Read this before opening anything else. It keeps sessions short and stops agents from undoing decisions.

## Read in this order, and stop when you have enough

| File | What it is for |
|---|---|
| `docs/ADR-001-architecture.md` | Why it is built this way. Read first. |
| `schema/scene.schema.json` | The contract. Everything reads or writes this shape. |
| `PLAYBOOK.md` | How to turn a plan and photos into a scene. |
| `studio/studio.js` | The Studio editor. Large: open only the part you are changing. |
| `viewer/app.js` | The 3D page. Large: open only the part you are changing. |
| `tools/validate.mjs`, `tools/check_privacy.py` | The checks that must keep passing. |

Do not paste `viewer/app.js`, `studio/studio.js`, a scene file or anything under `dist/` or `site/` into a prompt whole. Search for the function or id you need.

## Rules that are not up for renegotiation

1. **No invention.** Every room, opening, object and texture cites a listed source. Never weaken `tools/validate.mjs` to make a scene pass.
2. **One namespace.** Room, opening, object and texture ids must all differ (textures start with `tx-`).
3. **Privacy first.** Real homes, photos and 360s live in `private/` folders, which git ignores. Run `npm run privacy` before any push.
4. **Studio stays one file and offline-capable.** No build-time frameworks, no network calls besides the pinned font.
5. **Do not delete to tidy.** Flag duplication or clutter and let a maintainer decide.
6. **British English** in anything a person reads.

## Before saying a change is done

```
npm test
python3 tools/test_studio.py            # desktop, with screenshots in work/studio-shots
python3 tools/test_studio.py --mobile   # phone
```

If a check fails, fix the cause. Never edit a check so that it passes.
