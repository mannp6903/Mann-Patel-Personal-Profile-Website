#!/usr/bin/env python3
"""Subset the site's web fonts to the characters the site uses (round 6).

    pip install fonttools brotli
    python3 scripts/subset-fonts.py

Reads the source files in public/fonts/ (kept as the sources, and still used by
scripts/make-images.mjs) and writes the smaller files the pages load:

    geist-sans-wght.sub.woff2     Geist (Sans), from the variable file in the geist npm package
    geist-mono-wght.sub.woff2     Geist Mono, from the Fontsource latin file
    tilt-warp.sub.woff2           Tilt Warp (headings, "The street"), fixed at no rotation (XROT 0, YROT 0)
    tilt-neon.sub.woff2           Tilt Neon (the visitor's own sign), the same way

The Tilt sources are the variable files on Google Fonts (TiltWarp[XROT,YROT].ttf, TiltNeon[XROT,YROT].ttf; SIL OFL 1.1, no
Reserved Font Name). They are not kept in the repository: put them in the folder named by TILT_FONTS as TiltWarp.ttf and
TiltNeon.ttf to cut them again; without it, only Geist is cut.

Geist has no Reserved Font Name, so the subsets keep their names. (Until Nov 2026 the site used
Mona Sans, renamed "Signal Sans", and Instrument Serif Italic; see docs/20-tech-typography.md.)

Characters: printable ASCII plus the punctuation and arrows the copy uses. Anything else (for
example an accented letter typed into the form) falls back to the metric-matched system font,
because tokens.css limits each @font-face to the same unicode-range. If the copy starts using a
new character, add it to UNICODES (and to the unicode-range in src/styles/tokens.css), then
re-run this script and give the output files new names (they are cached as immutable).
"""
import os
from pathlib import Path

from fontTools import subset
from fontTools.varLib import instancer

FONTS = Path(__file__).resolve().parent.parent / "public" / "fonts"
UNICODES = (
    "U+0020-007E,U+00A0,U+00A9,U+00B0,U+00B7,U+00D7,"
    "U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+2191,U+2192,U+2193"
)

# Tilt: no arrows, bullets or degree signs in a heading. The neon sign also takes the accents a business name may have (Café).
TILT = "U+0020-007E,U+00A0,U+00A9,U+00B7,U+00D7,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026"
UNICODES_FOR = {"TiltWarp.ttf": TILT, "TiltNeon.ttf": TILT + ",U+00C0-00FF"}

JOBS = [
    ("geist-sans-wght.woff2", "geist-sans-wght.sub.woff2"),
    ("geist-mono-latin-wght.woff2", "geist-mono-wght.sub.woff2"),
]

if os.environ.get("TILT_FONTS"):
    tilt = Path(os.environ["TILT_FONTS"])
    JOBS += [(tilt / "TiltWarp.ttf", "tilt-warp.sub.woff2"), (tilt / "TiltNeon.ttf", "tilt-neon.sub.woff2")]


def main() -> None:
    for src, dst in JOBS:
        opts = subset.Options()
        opts.flavor = "woff2"
        path = src if isinstance(src, Path) else FONTS / src
        tilt_face = path.name in UNICODES_FOR
        if not tilt_face:
            opts.layout_features = ["*"]
        opts.hinting = False
        opts.desubroutinize = True
        opts.name_IDs = ["*"]
        opts.notdef_outline = True
        font = subset.load_font(str(path), opts, lazy=False)
        if tilt_face:
            font = instancer.instantiateVariableFont(font, {"XROT": 0, "YROT": 0})
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=subset.parse_unicodes(UNICODES_FOR.get(path.name, UNICODES)))
        sub.subset(font)
        subset.save_font(font, str(FONTS / dst), opts)
        print(f"{path.name} {path.stat().st_size:>7} B -> {dst} {(FONTS / dst).stat().st_size:>7} B")


if __name__ == "__main__":
    main()
