// Design upgrade gates that read the source (DESIGN_UPGRADE_PLAN.md §5). Added in Phase 1 (17 Nov 2026).
//   T1: every font size is a --fs-* token (or inherit), apart from the allow-listed exceptions.
//   C2: no hex colours in CSS outside src/styles/tokens.css.
// Phase 4 (17 Nov 2026):
//   M1: one motion token set, and no literal durations in component CSS or in the options of script animations.
//   M4: page transitions take at most 450ms.
// Phase 5 (17 Nov 2026):
//   G3: one frame system for captures (MediaFrame.astro), with backdrops and the one media shadow from tokens.
//   G4 (retired in round 12 with the scenes it checked; see G5).
// Round 12 "Plain" (Dec 2026):
//   G5: lime marks only the main action, the focus ring, the wordmark and live status.
// Phase 9 (18 Nov 2026, the re-audit's fixes):
//   M8: every :hover rule has a :focus-visible (or :focus-within / :focus) twin, apart from Phase 4's hover-only list.
//   C6: DESIGN.md → Colour lists every colour token in tokens.css with its value.
// Round 17 "Colour" (13 Dec 2026, docs/37-colour.md):
//   C7: the two tones (lime, and mono since round 19) set a fill, the colour on it, an ink, a wash and a mark, and
//       every pair a visitor reads passes 4.5:1.
// "CSS" here is every .css file and every <style> block and style="" attribute in .astro files under src/components,
// src/pages and src/layouts, plus src/styles/global.css. Comments are ignored.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SCANNED_DIRS = ['src/components', 'src/pages', 'src/layouts'];
// Round 14 "Live": live.css held Home's scroll-driven motion and was checked here too; round 15 "Day and night"
// (docs/35-day-and-night.md) removed it with the Home it moved.
const EXTRA_FILES = ['src/styles/global.css'];

function walk(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return /\.(astro|css)$/.test(entry.name) ? [path] : [];
  });
}

/** The CSS in a file, with line numbers kept so failures point at the source. */
function cssOf(file: string): { css: string; source: string } {
  const source = readFileSync(join(ROOT, file), 'utf8');
  let css: string;
  if (file.endsWith('.css')) css = source;
  else {
    // Blank out everything that isn't inside a <style> block or a style="" attribute, keeping newlines.
    const keep = new Array<boolean>(source.length).fill(false);
    for (const m of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)) {
      const start = m.index! + m[0].indexOf(m[1]);
      for (let i = start; i < start + m[1].length; i++) keep[i] = true;
    }
    for (const m of source.matchAll(/\sstyle=(["'])([\s\S]*?)\1/g)) {
      const start = m.index! + m[0].indexOf(m[2]);
      for (let i = start; i < start + m[2].length; i++) keep[i] = true;
    }
    css = [...source].map((ch, i) => (keep[i] || ch === '\n' ? ch : ' ')).join('');
  }
  // Drop comments, keeping their newlines.
  css = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  return { css, source };
}

type Decl = { file: string; line: number; prop: string; value: string };

function declarations(): Decl[] {
  const files = [...SCANNED_DIRS.flatMap(walk), ...EXTRA_FILES];
  const out: Decl[] = [];
  for (const file of files) {
    const { css } = cssOf(file);
    for (const m of css.matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;{}]+?)\s*(?=;|}|$)/gm)) {
      const line = css.slice(0, m.index).split('\n').length;
      out.push({ file: relative(ROOT, join(ROOT, file)), line, prop: m[1], value: m[2].replace(/\s*!important$/, '').trim() });
    }
  }
  return out;
}

const DECLS = declarations();
const where = (d: Decl) => `${d.file}:${d.line}  ${d.prop}: ${d.value}`;

describe('design tokens (DESIGN_UPGRADE_PLAN.md §5)', () => {
  it('scans the component, page and layout CSS', () => {
    expect(DECLS.filter((d) => d.prop === 'font-size').length).toBeGreaterThan(100);
  });

  it('T1: every font size is a --fs-* token or inherit', () => {
    // Allowed exceptions, each with its reason (plan §4, task 1.2).
    const ALLOWED: { file: string; value: string; why: string }[] = [
      { file: 'src/styles/global.css', value: '112.5%', why: 'presenter mode (?present=1) scales the root size for a projector' },
    ];
    const ok = (d: Decl) =>
      /^var\(--fs-[a-z0-9-]+\)$/.test(d.value) || d.value === 'inherit' || ALLOWED.some((a) => a.file === d.file && a.value === d.value);
    const offenders = DECLS.filter((d) => d.prop === 'font-size' && !ok(d)).map(where);
    expect(offenders).toEqual([]);
    // The `font` shorthand can set a size too: only `inherit` is used.
    expect(DECLS.filter((d) => d.prop === 'font' && d.value !== 'inherit').map(where)).toEqual([]);
    // No SVG <text font-size>: the agent graph, the one place that sized labels in its own viewBox units, was removed
    // on 22 Nov 2026 (the hero is Mann's photo now).
    const svgSizes = [...SCANNED_DIRS.flatMap(walk)].filter((f) => / font-size=\{/.test(readFileSync(join(ROOT, f), 'utf8')));
    expect(svgSizes).toEqual([]);
  });

  it('T1: the type scale exists in tokens.css with the plan’s values', () => {
    const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8');
    for (const name of ['--fs-hero', '--fs-h1', '--fs-h2', '--fs-h3', '--fs-lead', '--fs-base', '--fs-sm', '--fs-label'])
      expect(tokens, name).toMatch(new RegExp(`${name}:`));
    expect(tokens).toMatch(/--fs-label:\s*0\.8125rem;/);
    expect(tokens).toMatch(/--track-hero:\s*-0\.035em;/);
    expect(tokens).toMatch(/--track-head:\s*-0\.025em;/);
    expect(tokens).toMatch(/--w-body:\s*400;/);
    expect(tokens).toMatch(/--w-ui:\s*500;/);
    expect(tokens).toMatch(/--w-head:\s*600;/);
    expect(tokens).toMatch(/--section-tight:/);
    expect(tokens).toMatch(/--head-gap-1:/);
    expect(tokens).toMatch(/--head-gap-2:/);
  });

  it('C2: no hex colours outside tokens.css', () => {
    const hex = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|%23[0-9a-f]{6}(?![0-9a-f])/i;
    const offenders = DECLS.filter((d) => hex.test(d.value)).map(where);
    expect(offenders).toEqual([]);
  });

  it('weights: only 400, 500 and 600 (plan task 1.3)', () => {
    const offenders = DECLS.filter((d) => d.prop === 'font-weight')
      .filter((d) => !/^(var\(--w-(body|ui|head)\)|inherit|normal|400|500|600|100 900)$/.test(d.value))
      .map(where);
    expect(offenders).toEqual([]);
  });

  it('M1: one motion token set in tokens.css, with the plan’s values, all 0 under reduced motion', () => {
    const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8');
    // "Cut" (21 Dec 2026, docs/44-cut.md): the brief asks for quieter motion: 120–200ms feedback on links and buttons,
    // and 280–420ms for the one transition that shows something change (the Krish switch). No load-in rises and no page
    // transitions, so the long reveal values (520ms, 800ms) and the page pair (220/420ms) came down. Same token set,
    // same rules: one set, nothing literal, all 0 under reduced motion.
    const want: Record<string, string> = {
      '--ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
      '--ease-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
      '--ease-in': 'cubic-bezier(0.7, 0, 0.84, 0)',
      '--ease-spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      '--dur-1': '140ms',
      '--dur-2': '200ms',
      '--dur-3': '280ms',
      '--dur-4': '380ms',
      '--dur-5': '420ms',
      '--stagger': '40ms',
      '--dur-loop': '4200ms',
      '--dur-page-out': '160ms',
      // "Pieces" (22 Dec 2026): the next page opens as a circle from where you clicked (was a 240ms fade). M4's 450ms holds.
      '--dur-page-in': '420ms',
    };
    for (const [name, value] of Object.entries(want)) expect(tokens, name).toContain(`${name}: ${value};`);
    // Every duration token, and only those, is in the set above.
    const durations = [...new Set([...tokens.matchAll(/(--[a-z0-9-]+):\s*\d+m?s;/g)].map((m) => m[1]))].sort();
    expect(durations).toEqual(Object.keys(want).filter((k) => !k.startsWith('--ease')).sort());
    // Reduced motion sets every one of them to 0.
    const reduced = tokens.slice(tokens.indexOf('@media (prefers-reduced-motion: reduce)'));
    for (const name of durations) expect(reduced, name).toMatch(new RegExp(`${name}:\\s*0ms;`));
    // The old sets are gone everywhere.
    const old = /--(?:t-(?:fast|base|slow|reveal)|dur-(?:instant|fast|base|slow|hero)|ease-standard)\b/;
    const files = [...SCANNED_DIRS.flatMap(walk), ...EXTRA_FILES, 'src/styles/tokens.css'];
    expect(files.filter((f) => old.test(readFileSync(join(ROOT, f), 'utf8')))).toEqual([]);
  });

  it('M1: no literal durations in component CSS (animation and transition timing comes from the tokens)', () => {
    const timing = /^(animation|animation-duration|animation-delay|transition|transition-duration|transition-delay)$/;
    // A non-zero time: 0s and 0ms (switching something off) are not durations.
    const literal = /(?<![\w.-])(?!0*\.?0+m?s\b)\d*\.?\d+m?s\b/;
    const offenders = DECLS.filter((d) => timing.test(d.prop) && literal.test(d.value)).map(where);
    expect(offenders).toEqual([]);
  });

  it('M1: no literal durations in script animations (element.animate options read the tokens)', () => {
    const scripts: { file: string; code: string }[] = [];
    const walkTs = (dir: string): string[] =>
      readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
        const path = join(dir, e.name);
        return e.isDirectory() ? walkTs(path) : /\.ts$/.test(e.name) ? [path] : [];
      });
    for (const file of walkTs('src/scripts')) scripts.push({ file, code: readFileSync(join(ROOT, file), 'utf8') });
    for (const file of SCANNED_DIRS.flatMap(walk).filter((f) => f.endsWith('.astro')))
      for (const m of readFileSync(join(ROOT, file), 'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) scripts.push({ file, code: m[1] });
    const offenders: string[] = [];
    for (const { file, code } of scripts) {
      // The options object of every .animate(keyframes, { ... }) call.
      for (const m of code.matchAll(/\.animate\(([\s\S]*?)\)\s*[;),]/g)) {
        const call = m[1];
        for (const opt of call.matchAll(/\b(duration|delay|endDelay)\s*:\s*([^,}\n]+)/g))
          if (/^\s*\d/.test(opt[2])) offenders.push(`${file}: ${opt[1]}: ${opt[2].trim()}`);
      }
      // Durations written into inline styles from scripts.
      for (const m of code.matchAll(/style\.(?:transition|animation)\w*\s*=\s*[`'"][^`'"]*?\d+m?s/g)) offenders.push(`${file}: ${m[0]}`);
    }
    expect(offenders).toEqual([]);
    // Sanity: the scripts are in scope (the agent graph, the last .animate() caller, was removed on 22 Nov 2026).
    expect(scripts.length).toBeGreaterThan(5);
  });

  it('M4: page transitions take at most 450ms and read only the page-transition tokens', () => {
    const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8');
    for (const name of ['--dur-page-out', '--dur-page-in']) {
      const ms = Number(tokens.match(new RegExp(`${name}:\\s*(\\d+)ms;`))?.[1]);
      expect(ms, name).toBeGreaterThan(0);
      expect(ms, name).toBeLessThanOrEqual(450);
    }
    const { css } = cssOf('src/styles/global.css');
    const blocks = [...css.matchAll(/::view-transition-[\w-]+\([^)]*\)\s*\{([^}]*)\}/g)];
    expect(blocks.length).toBeGreaterThan(3);
    for (const b of blocks)
      for (const m of b[1].matchAll(/animation-duration\s*:\s*([^;]+);/g))
        expect(m[1].trim(), b[0].split('{')[0].trim()).toMatch(/^(var\(--dur-page-(out|in)\)|0s)$/);
    // No shorthand animation on the root transition, so every duration is one of the above.
    for (const b of blocks.filter((x) => /\(root\)/.test(x[0]))) expect(b[1]).not.toMatch(/(^|[\s;])animation\s*:/);
  });

  it('G3: every shadow is a token (media, pop-up, glow), a focus ring, or a lime glow on a live mark', () => {
    const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8');
    // One plain shadow, no spread, so it works in box-shadow and in drop-shadow() alike.
    expect(tokens).toMatch(/--shadow-media:\s*0 \d+px \d+px rgb\([^)]*\);/);
    const ring = /^(inset )?0 0 0 [\d.]+px [^,]+$/;
    // Round 15 "Day and night" (docs/35-day-and-night.md): the main pill's raised shadow is one more token, so it can be
    // lime-lit at night and ink by day.
    const tokenShadow = /^var\(--(shadow-media|shadow-pop|signal-glow|pill-shadow)\)$/;
    const parts = (v: string) => v.split(/,(?![^(]*\))/).map((x) => x.trim());
    const boxOffenders = DECLS.filter((d) => d.prop === 'box-shadow' && d.value !== 'none')
      .filter((d) => !parts(d.value).every((p) => tokenShadow.test(p) || ring.test(p)))
      .map(where);
    expect(boxOffenders).toEqual([]);
    // drop-shadow(): the media shadow, or a glow (no offset) in lime, which marks something live (the graph's signal).
    const dropOffenders = DECLS.filter((d) => d.prop === 'filter' && /drop-shadow/.test(d.value))
      .filter((d) => !/^drop-shadow\(var\(--shadow-media\)\)$/.test(d.value) && !/^drop-shadow\(0 0 [\d.]+px (rgb\(212 248 74 \/ [\d.]+\)|var\(--signal-a\d+\))\)$/.test(d.value))
      .map(where);
    expect(dropOffenders).toEqual([]);
  });

  it('G3: one frame system: captures are drawn only by MediaFrame.astro, on token backdrops', () => {
    const frameFiles = ['src/components/work/MediaFrame.astro', 'src/components/work/ProjectMedia.astro'];
    for (const f of frameFiles) {
      const { css } = cssOf(f);
      // Colours, backdrops and shadows come from tokens only.
      expect(css, f).not.toMatch(/rgb\(|hsl\(|#[0-9a-f]{3,8}\b|color-mix\(/i);
    }
    expect(cssOf('src/components/work/MediaFrame.astro').css).toMatch(/box-shadow:\s*var\(--shadow-media\)/);
    // Any page or component that reads the capture data hands the images to MediaFrame (no <Image>/<Picture> of its own).
    // Round 13 "Proof" (docs/33-proof-redesign.md): the proof components magnify and pull back real crops, which a frame
    // would hide, so they draw their own <Picture>; their colours still come from tokens only.
    const PROOF = /^src\/components\/proof\//;
    // (A type-only import reads no images.)
    const readers = SCANNED_DIRS.flatMap(walk).filter((f) =>
      /^import (?!type\b)[^;]*from ['"][./]*data\/captures['"]/m.test(readFileSync(join(ROOT, f), 'utf8')),
    );
    expect(readers.length).toBeGreaterThanOrEqual(2);
    for (const f of readers.filter((r) => !PROOF.test(r))) expect(readFileSync(join(ROOT, f), 'utf8'), f).not.toMatch(/<(Image|Picture)\b/);
    const proofFiles = SCANNED_DIRS.flatMap(walk).filter((f) => PROOF.test(f) && f.endsWith('.astro'));
    expect(proofFiles.length).toBeGreaterThanOrEqual(4);
    for (const f of proofFiles) expect(cssOf(f).css, f).not.toMatch(/rgb\(|hsl\(|#[0-9a-f]{3,8}\b|color-mix\(/i);
  });

  // Round 12 "Plain" (Dec 2026, docs/32-plain-redesign.md) removed the services scenes and the promise icons that the
  // old G4 checked. Its replacement, G5: lime is kept for the main action, the focus ring, the wordmark's Λ, a live
  // status dot and the preview-only draft note. Everything else is cream, grey or a hairline.
  // Round 13 "Proof" adds one more: the fine annotation (a 1px leader, the held corner, the caption tick) on the proof
  // crops, and the footer's rule that lines up with it.
  // Round 14 "Live" (docs/34-live-redesign.md) adds two, both on Home: the light behind Mann's portrait with the one tap
  // ripple on the booking moment (Stage.astro), and the dot that travels the found → chosen → booked path (live.css).
  // Round 15 "Day and night" removed both with the round 14 Home.
  // Round 16 (12 Dec 2026, docs/36-calculator-and-samp-demo.md): Mann asked for the site's third colour to appear in the
  // price calculator and the Samp booking demo, so those two components may use lime for what is chosen (the package,
  // the day and time), the answer's total and top edge, the progress bar and the done tick. It is still the same lime:
  // --signal as a fill, --signal-ink (the darker lime on paper) as a line or text. No new colour.
  // Round 17 "Colour" (13 Dec 2026, docs/37-colour.md): Mann asked for the whole site to be colourful. Lime and three
  // friendly colours became a code for the services (gate C7), read through --tone*, --lime* and the other tone tokens.
  // Round 19 (docs/39-black-white-lime.md) cut them to black, white and lime. This gate still holds for --signal*: the
  // brand lime of the main action, focus, the wordmark and live status.
  it('G5: lime marks only the main action, focus, the wordmark, live status and the proof annotation', () => {
    const ALLOWED_FILES = [
      'src/styles/global.css',
      'src/components/ui/Wordmark.astro',
      'src/components/DraftNote.astro',
      'src/components/proof/ProofFigure.astro',
      'src/components/proof/DetailFigure.astro',
      'src/components/Footer.astro',
      'src/components/plain/PriceCalculator.astro',
      'src/components/proof/SampDemo.astro',
    ];
    const lime = DECLS.filter((d) => /var\(--signal/.test(d.value));
    expect(lime.length).toBeGreaterThan(0);
    expect(lime.filter((d) => !ALLOWED_FILES.includes(d.file)).map(where)).toEqual([]);
    // In global.css: the button fill, the skip link, the text selection, form focus and the live dot.
    expect(lime.filter((d) => d.file === 'src/styles/global.css').length).toBeLessThanOrEqual(12);
  });

  it('M8: every hover state has a keyboard twin (:focus-visible, :focus-within or :focus)', () => {
    // Hover-only by design (Phase 4's review): the vision page's rows (not controls) and form fields, which have their
    // own :focus styles. (The pointer spotlight was removed on 22 Nov 2026, upgrade report R8.1.)
    const HOVER_ONLY = ['.vi-venture:hover', '.input:hover', '.textarea:hover', '.select:hover'];
    const splitTop = (sel: string) => {
      const parts: string[] = [];
      let depth = 0;
      let cur = '';
      for (const ch of sel) {
        if (ch === '(' || ch === '[') depth++;
        if (ch === ')' || ch === ']') depth--;
        if (ch === ',' && depth === 0) {
          parts.push(cur.trim());
          cur = '';
        } else cur += ch;
      }
      parts.push(cur.trim());
      return parts.map((p) => p.replace(/\s+/g, ' '));
    };
    const offenders: string[] = [];
    const files = [...SCANNED_DIRS.flatMap(walk), ...EXTRA_FILES, 'src/styles/tokens.css'];
    let hovers = 0;
    for (const file of files) {
      const { css } = cssOf(file);
      // Greedy and anchored on the brace, so long blank runs (the blanked-out template) stay linear.
      const selectors = [...css.matchAll(/([^{};@]+)\{/g)]
        .map((m) => ({ sel: m[1].trim(), at: m.index! + m[1].length - m[1].trimStart().length }))
        .filter((x) => x.sel);
      const all = new Set(selectors.flatMap((x) => splitTop(x.sel)));
      for (const { sel, at } of selectors)
        for (const part of splitTop(sel)) {
          if (!part.includes(':hover') || HOVER_ONLY.some((h) => part.includes(h))) continue;
          hovers++;
          if (![':focus-visible', ':focus-within', ':focus'].some((f) => all.has(part.replaceAll(':hover', f))))
            offenders.push(`${file}:${css.slice(0, at).split('\n').length}  ${part}`);
        }
    }
    // Round 12 "Plain" removed most hover effects (cards, rolls, the quick menu); every one left has a twin.
    expect(hovers).toBeGreaterThan(25);
    expect(offenders).toEqual([]);
  });

  it('C6: DESIGN.md → Colour lists every colour token in tokens.css, with the same value', () => {
    const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const design = readFileSync(join(ROOT, 'DESIGN.md'), 'utf8');
    const colour = design.slice(design.indexOf('\n## Colour'), design.indexOf('\n## ', design.indexOf('\n## Colour') + 5));
    const rows = colour.split('\n').filter((l) => l.startsWith('| `--'));
    expect(rows.length).toBeGreaterThan(20);
    // Colour tokens: a hex, rgb() or color-mix() value, or another colour token (--focus: var(--signal)).
    const colourValue = /^(#[0-9a-f]{3,8}|rgb\([^)]*\)|color-mix\(.*\)|var\(--(signal|ink|paper|text|bg)[\w-]*\))$/i;
    const missing: string[] = [];
    for (const m of tokens.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)) {
      const [, name, value] = m;
      if (!colourValue.test(value.trim())) continue;
      // The row whose first column names the token itself, else its numbered pair (`--paper-text` / `-2` / `-3`), else
      // its family (`--frame-*`).
      const first = (r: string) => r.split('|')[1];
      const [, base, n] = name.match(/^(--[\w-]+?)-(\d)$/) ?? [];
      const family = `--${name.split('-')[2]}-*`;
      const row =
        rows.find((r) => first(r).includes('`' + name + '`')) ??
        (base ? rows.find((r) => first(r).includes('`' + base) && first(r).includes('`-' + n + '`')) : undefined) ??
        rows.find((r) => first(r).includes('`' + family + '`'));
      // The value appears in that row (hex compared without case; color-mix() and var() as written).
      const v = value.trim();
      if (!row || !row.toLowerCase().includes(v.toLowerCase())) missing.push(`${name}: ${v}`);
    }
    expect(missing).toEqual([]);
  });
  it('C7: the two tones (lime, and mono since round 19) set every part, and every pair a visitor reads passes 4.5:1', () => {
    const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    // The values a token takes at night (the first :root that sets it) and by day (the day block that sets it).
    // "Cut" (21 Dec 2026): each surface block also names its band class (`:root, .ink` and
    // `:root[data-theme='day'], .paper`), so a band can switch inside a page; the block is read by its :root selector.
    const blocks = [...tokens.matchAll(/(:root(?:\[data-theme='day'\])?)(?:,\s*\.(?:ink|paper))?\s*\{([^}]*)\}/g)];
    const value = (name: string, day: boolean): string | undefined => {
      const set = (sel: string) =>
        blocks.filter(([, s]) => s === sel).map(([, , body]) => body.match(new RegExp(`(?:^|[;\\s])${name}:\\s*([^;]+);`))?.[1].trim());
      const atNight = set(':root').find(Boolean);
      return day ? (set(":root[data-theme='day']").filter(Boolean).pop() ?? atNight) : atNight;
    };
    const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const rgb = (v: string, under: number[]): number[] => {
      if (v.startsWith('#')) return hex(v);
      const m = v.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/);
      expect(m, v).toBeTruthy();
      const a = Number(m![4]);
      return [1, 2, 3].map((i, k) => (Number(m![i]) / 255) * a + under[k] * (1 - a));
    };
    const lum = (c: number[]) => {
      const [r, g, b] = c.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: number[], b: number[]) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const paper = hex('#f2f1ec');
    const night = hex('#0b0b0a');
    const nightSurface = hex('#1a1a17');
    const ink = hex('#181a13');
    const fails: string[] = [];
    const need = (label: string, r: number) => r >= 4.5 || fails.push(`${label}: ${r.toFixed(2)}:1`);
    // Round 19 (docs/39-black-white-lime.md): three colours only. Sky, coral and lilac are gone for good.
    expect(tokens).not.toMatch(/--(sky|coral|lilac)\b|\.tone-(sky|coral|lilac)\b/);
    for (const t of ['lime', 'mono']) {
      expect(tokens, `.tone-${t}`).toMatch(
        new RegExp(`\\.tone-${t}\\s*\\{[^}]*--tone:[^}]*--tone-on:[^}]*--tone-ink:[^}]*--tone-wash:[^}]*--tone-mark:`),
      );
    }
    // Lime: ink on the fill (an icon tile, a highlighted word); by day its ink on the paper and on its wash, and text on
    // the wash; at night its ink on the page, the surface and its wash.
    const lime = value('--lime', false);
    expect(lime, '--lime').toMatch(/^#[0-9a-f]{6}$/i);
    need('ink on --lime', ratio(ink, hex(lime!)));
    const dayInk = hex(value('--lime-ink', true)!);
    const dayWash = rgb(value('--lime-wash', true)!, paper);
    need('--lime-ink on paper', ratio(dayInk, paper));
    need('--lime-ink on --lime-wash', ratio(dayInk, dayWash));
    need('text on --lime-wash', ratio(ink, dayWash));
    const nightInk = hex(value('--lime-ink', false)!);
    need('--lime-ink on the night page', ratio(nightInk, night));
    need('--lime-ink on the night surface', ratio(nightInk, nightSurface));
    need('--lime-ink on its night wash', ratio(nightInk, rgb(value('--lime-wash', false)!, night)));
    // Mono is the page's own text colour: the page colour on it (a number pill, an icon tile), and the text on its wash
    // by day and at night, and on its highlighter (18% of the text colour, mixed here in sRGB as an estimate).
    const cream = hex('#f2f1ec');
    need('the day page on the mono fill', ratio(paper, ink));
    need('the night page on the mono fill', ratio(night, cream));
    need('text on --mono-wash by day', ratio(ink, rgb(value('--mono-wash', true)!, paper)));
    need('text on --mono-wash at night', ratio(cream, rgb(value('--mono-wash', false)!, night)));
    need('text on --mono-wash on the night surface', ratio(cream, rgb(value('--mono-wash', false)!, nightSurface)));
    const mark = (text: number[], page: number[]) => text.map((c, k) => c * 0.18 + page[k] * 0.82);
    need('text on the mono mark by day', ratio(ink, mark(ink, paper)));
    need('text on the mono mark at night', ratio(cream, mark(cream, night)));
    expect(fails).toEqual([]);
  });
});
