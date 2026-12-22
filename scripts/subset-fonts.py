#!/usr/bin/env python3
"""Cut the site's two web fonts to what the site uses ("Sharp", docs/47-sharp.md).

    pip install fonttools brotli
    python3 scripts/subset-fonts.py

Reads the variable files in tools/fonts/ (the latin width-and-weight files of the Fontsource packages
@fontsource-variable/anybody and @fontsource-variable/archivo, 5.3.1).

Writes public/fonts/anybody-heavy.woff2 (one cut: width 112, weight 800; tokens.css serves it as 600, the site's
heading weight) and public/fonts/archivo-text.woff2 (weights 400 to 600 at normal width), and the same two as .ttf in
tools/fonts/ for the sharing cards. Neither family has a Reserved
Font Name, so both keep theirs; the family name is written plainly so scripts/og-images.mjs can ask for it.

Characters: printable ASCII plus the punctuation the copy uses. Anything else (an accented letter typed into a form)
falls back to a system font scaled to the same widths, because tokens.css limits each @font-face to the same
unicode-range. If the copy starts using a new character, add it here and there, and give the files new names (they are
cached as immutable).
"""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
OUT, SRC = ROOT / "public" / "fonts", ROOT / "tools" / "fonts"
UNICODES = "U+0020-007E,U+00A0,U+00A9,U+00B0,U+00B7,U+00D7,U+00E9,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026"
JOBS = [
    ("anybody-latin-wdth.woff2", {"wdth": 112, "wght": 800}, "Anybody", "anybody-heavy.woff2"),
    ("archivo-latin-wdth.woff2", {"wdth": 100, "wght": (400, 600)}, "Archivo", "archivo-text.woff2"),
]


def main() -> None:
    for src, axes, family, dst in JOBS:
        font = instancer.instantiateVariableFont(TTFont(SRC / src), axes)
        opts = subset.Options()
        opts.flavor = "woff2"
        opts.layout_features = ["kern", "liga", "calt", "tnum", "ccmp", "locl", "mark"]
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=subset.parse_unicodes(UNICODES))
        sub.subset(font)
        for name_id, value in ((1, family), (4, family), (16, family)):
            font["name"].setName(value, name_id, 3, 1, 0x409)
        subset.save_font(font, str(OUT / dst), opts)
        # The same cut unpacked, for the sharing cards: sharp's own font reader doesn't open woff2
        font.flavor = None
        font.save(SRC / dst.replace(".woff2", ".ttf"))
        print(f"{dst} {(OUT / dst).stat().st_size} B")


if __name__ == "__main__":
    main()
