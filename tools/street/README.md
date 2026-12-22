# Building the street

These scripts model the street, bake its light and photograph its stills. The site doesn't need them to build: their output is
committed in `src/assets/street/`. Read `docs/45-the-street.md` first.

You need Python 3.11+ with Blender's module (`pip install bpy numpy pillow`), and the project's own `node_modules`.

    export STREET_FONTS=/folder/with/the/ttf/files     # Tilt Warp, Tilt Neon, Limelight, Fredoka, Italiana (Google Fonts, OFL)
    export STREET_WORDMARK=$PWD/src/components/ui/Wordmark.astro

    cd tools/street
    python preview.py /tmp/look hero night              # a quick picture, to check the model
    python bake.py /tmp/bake 256                        # bake the light: hours on a CPU, kept per light group
    python bake.py /tmp/bake export ../../src/assets/street
    python things.py                                    # the five service objects, cut out
    cd ../.. && node tools/street/stills.mjs            # the still pictures (add names to redo only some: hero,krish)

| File | What it does |
| --- | --- |
| `kit.py` | Shapes, materials and lettering |
| `street.py` | The street: shops, studio, streetcar, customer, trees, skyline |
| `build.py`, `rig.py` | Put it together; group the lights |
| `bake.py` | Bakes each light group and writes `street.bin` and `street.json` |
| `things.py` | The service objects for `/services/` |
| `stills.mjs` | Photographs every shot in `src/street/shots.ts` with the site's own renderer, and encodes the sizes the pages use |

The lettering is turned into solid shapes in the model; no font file from this folder is shipped.
