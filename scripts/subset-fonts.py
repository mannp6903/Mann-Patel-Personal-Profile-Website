#!/usr/bin/env python3
"""Subset the site's web fonts to the characters the site uses (round 6).

    pip install fonttools brotli
    python3 scripts/subset-fonts.py

Reads the source files in public/fonts/ (kept as the sources, and still used by
scripts/make-images.mjs) and writes the smaller files the pages load:

    geist-sans-wght.sub.woff2     Geist (Sans), from the variable file in the geist npm package
    geist-mono-wght.sub.woff2     Geist Mono, from the Fontsource latin file
    newsreader-400.sub.woff2      Newsreader Regular at its 16pt optical size (display, round 15 "Day and
                                  night"), from the Google Fonts latin file (Newsreader v26, SIL OFL 1.1),
                                  fixed at opsz 16 with fontTools' instancer
    newsreader-400-italic.sub.woff2  Newsreader Italic at 16pt (labels and captions, round 15), the same way

(Round 13 "Proof" to round 15's first pass used Instrument Serif; it was replaced by the wider, quieter
Newsreader text cut on 11 Dec 2026, to match the reference portfolio's headline type.)

Geist has no Reserved Font Name, so the subsets keep their names. (Until Nov 2026 the site used
Mona Sans, renamed "Signal Sans", and Instrument Serif Italic; see docs/20-tech-typography.md.)

Characters: printable ASCII plus the punctuation and arrows the copy uses. Anything else (for
example an accented letter typed into the form) falls back to the metric-matched system font,
because tokens.css limits each @font-face to the same unicode-range. If the copy starts using a
new character, add it to UNICODES (and to the unicode-range in src/styles/tokens.css), then
re-run this script and give the output files new names (they are cached as immutable).
"""
from pathlib import Path

from fontTools import subset

FONTS = Path(__file__).resolve().parent.parent / "public" / "fonts"
UNICODES = (
    "U+0020-007E,U+00A0,U+00A9,U+00B0,U+00B7,U+00D7,"
    "U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+2191,U+2192,U+2193"
)

JOBS = [
    ("geist-sans-wght.woff2", "geist-sans-wght.sub.woff2"),
    ("geist-mono-latin-wght.woff2", "geist-mono-wght.sub.woff2"),
    # Round 15 "Day and night" (11 Dec 2026): Newsreader (SIL OFL 1.1, no Reserved Font Name), Regular and Italic,
    # from Google Fonts' latin files (v26), fixed at the 16pt optical size (opsz 16) with fontTools' instancer.
    ("newsreader-latin-400-opsz16.woff2", "newsreader-400.sub.woff2"),
    ("newsreader-latin-400-italic-opsz16.woff2", "newsreader-400-italic.sub.woff2"),
]


def main() -> None:
    for src, dst in JOBS:
        opts = subset.Options()
        opts.flavor = "woff2"
        opts.layout_features = ["*"]
        opts.hinting = False
        opts.desubroutinize = True
        opts.name_IDs = ["*"]
        opts.notdef_outline = True
        font = subset.load_font(str(FONTS / src), opts)
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=subset.parse_unicodes(UNICODES))
        sub.subset(font)
        subset.save_font(font, str(FONTS / dst), opts)
        print(f"{src} {(FONTS / src).stat().st_size:>7} B -> {dst} {(FONTS / dst).stat().st_size:>7} B")


if __name__ == "__main__":
    main()
