// The studio (npm start): a live LiquidMetal preview of the logo with every setting on a slider. What you see is
// what render.mjs exports: the same shader, the same two-tone (accent) pass and the same glow/shadow.
import { logoRect, mountLiquidLogo, processLogo, withDefaults } from './lib/engine.js';
import { loopSeconds } from './lib/looping-liquid-metal.js';

const PRESETS = { site: 'settings/site.json', 'paper-default': 'settings/paper-default.json' };
const LOGO = 'logo/mann-patel-mark.png';
const ACCENT_MASK = 'logo/mann-patel-mark-accent.png';

const range = (key, label, min, max, step) => ({ key, label, min, max, step });
const groups = {
  colours: [
    { key: 'colorTint', label: 'Metal tint', type: 'color' },
    { key: 'accentTint', label: 'Λ tint', type: 'color', optional: true },
    { key: 'colorBack', label: 'Background', type: 'color' },
  ],
  metal: [
    range('repetition', 'Stripes', 1, 10, 0.1),
    range('softness', 'Softness', 0, 1, 0.01),
    range('shiftRed', 'Dispersion R', -1, 1, 0.01),
    range('shiftBlue', 'Dispersion B', -1, 1, 0.01),
    range('distortion', 'Liquid', 0, 1, 0.01),
    range('contour', 'Contour', 0, 1, 0.01),
    range('angle', 'Angle', 0, 360, 1),
  ],
  motion: [range('speed', 'Speed', 0.05, 2, 0.01), range('loopCycles', 'Loop cycles', 1, 4, 1), range('scale', 'Logo size', 0.2, 1, 0.01)],
  glow: [
    { key: 'shadow.color', label: 'Colour', type: 'color' },
    range('shadow.alpha', 'Strength', 0, 1, 0.01),
    range('shadow.blur', 'Blur', 0, 0.1, 0.001),
    range('shadow.offsetY', 'Offset Y', -0.05, 0.05, 0.001),
  ],
};

const $ = (id) => document.getElementById(id);
const stage = $('stage');
let s = withDefaults();
let logoImage, accentMask, base, accent;
let lastAccentTint = '#E4FF73';

// ── shadow: stored as { color: 'rgba(r, g, b, a)', blur, offsetY }, edited as hex + strength ──
const toHex = (n) => n.toString(16).padStart(2, '0');
function splitRgba(color = 'rgba(0, 0, 0, 0)') {
  const m = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/i);
  if (m) return { hex: `#${toHex(+m[1])}${toHex(+m[2])}${toHex(+m[3])}`, alpha: m[4] === undefined ? 1 : +m[4] };
  return { hex: color.slice(0, 7), alpha: 1 };
}
const joinRgba = (hex, alpha) =>
  `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${+alpha.toFixed(2)})`;

function get(key) {
  if (!key.startsWith('shadow.')) return s[key];
  const sh = s.shadow ?? { color: 'rgba(0, 0, 0, 0)', blur: 0.02, offsetY: 0 };
  const { hex, alpha } = splitRgba(sh.color);
  return { color: hex, alpha, blur: sh.blur, offsetY: sh.offsetY ?? 0 }[key.slice(7)];
}
function set(key, value) {
  if (!key.startsWith('shadow.')) {
    s = { ...s, [key]: value };
    return;
  }
  const sh = { color: joinRgba(get('shadow.color'), get('shadow.alpha')), blur: get('shadow.blur'), offsetY: get('shadow.offsetY') };
  const part = key.slice(7);
  if (part === 'color') sh.color = joinRgba(value, get('shadow.alpha'));
  else if (part === 'alpha') sh.color = joinRgba(get('shadow.color'), value);
  else sh[part] = value;
  s = { ...s, shadow: splitRgba(sh.color).alpha > 0 ? sh : undefined };
  if (!s.shadow) delete s.shadow;
}

// ── controls ──
const inputs = new Map();
for (const [group, list] of Object.entries(groups)) {
  for (const c of list) {
    const row = document.createElement('label');
    row.className = 'row';
    row.append(Object.assign(document.createElement('span'), { textContent: c.label }));
    const input = document.createElement('input');
    const out = document.createElement('output');
    if (c.type === 'color') {
      input.type = 'color';
      input.addEventListener('input', () => {
        if (c.optional && !inputs.get(c.key).toggle.checked) return;
        set(c.key, input.value.toUpperCase());
        apply();
      });
      if (c.optional) {
        const toggle = Object.assign(document.createElement('input'), { type: 'checkbox', title: 'Two-tone: the Λ’s in their own tint' });
        toggle.addEventListener('change', () => {
          if (toggle.checked) set(c.key, input.value.toUpperCase());
          else {
            lastAccentTint = s[c.key] ?? lastAccentTint;
            delete s[c.key];
          }
          apply();
        });
        out.append(toggle);
        inputs.set(c.key, { input, out, c, toggle });
      } else inputs.set(c.key, { input, out, c });
    } else {
      Object.assign(input, { type: 'range', min: c.min, max: c.max, step: c.step });
      input.addEventListener('input', () => {
        set(c.key, Number(input.value));
        apply();
      });
      inputs.set(c.key, { input, out, c });
    }
    row.append(input, out);
    $(group).append(row);
  }
}

function syncControls() {
  for (const [key, { input, out, c, toggle }] of inputs) {
    if (c.type === 'color') {
      const v = key === 'accentTint' ? (s.accentTint ?? lastAccentTint) : get(key);
      input.value = String(v).slice(0, 7).toLowerCase();
      if (toggle) {
        toggle.checked = Boolean(s.accentTint) && Boolean(accentMask);
        toggle.disabled = !accentMask;
        input.disabled = !toggle.checked;
      }
    } else {
      input.value = get(key);
      out.value = Number(get(key)).toFixed(c.step >= 1 ? 0 : c.step >= 0.01 ? 2 : 3);
    }
  }
}

// ── preview ──
function apply({ fromJson = false } = {}) {
  syncControls();
  stage.style.background = s.colorBack;
  base?.update(s, { transparent: true });
  const sh = s.shadow;
  const w = stage.clientWidth;
  $('base').style.filter = sh ? `drop-shadow(0 ${(sh.offsetY ?? 0) * w}px ${sh.blur * w}px ${sh.color})` : '';
  const twoTone = Boolean(s.accentTint && accentMask && accent);
  $('accent').hidden = !twoTone;
  if (twoTone) {
    // The two passes run on separate clocks: line them up again if the accent was paused while hidden.
    if (Math.abs(accent.mount.getCurrentFrame() - base.mount.getCurrentFrame()) > 30) accent.mount.setFrame(base.mount.getCurrentFrame());
    accent.update({ ...s, colorTint: s.accentTint }, { transparent: true });
    const r = logoRect(100, 100, accentMask, s.scale); // in % of the square stage
    $('accent').style.maskSize = `${r.w}% ${r.h}%`;
  }
  $('loop').textContent = `Loop: ${loopSeconds(s.loopCycles, s.speed).toFixed(2)} s`;
  if (!fromJson) $('json').value = JSON.stringify(s, null, 2);
}

async function loadLogo(url, maskUrl) {
  $('status').textContent = 'Processing logo…';
  logoImage = await processLogo(url);
  accentMask = null;
  if (maskUrl) {
    const img = new Image();
    img.src = maskUrl;
    accentMask = await img.decode().then(() => img, () => null);
  }
  $('accent').style.maskImage = accentMask ? `url(${maskUrl})` : '';
  if (!base) {
    base = mountLiquidLogo($('base'), s, logoImage, { transparent: true });
    accent = mountLiquidLogo($('accent'), { ...s, colorTint: s.accentTint ?? lastAccentTint }, logoImage, { transparent: true });
  } else {
    base.setImage(logoImage);
    accent.setImage(logoImage);
  }
  // Keep the two passes on the same clock.
  base.mount.setFrame(0);
  accent.mount.setFrame(0);
  $('status').textContent = accentMask ? 'Your mark, two-tone (drop another logo to swap)' : 'Custom logo (one tint: no Λ mask for it)';
  apply();
}

async function loadPreset(name) {
  const res = await fetch(PRESETS[name]);
  s = withDefaults(await res.json());
  apply();
  base?.mount.setFrame(0);
  accent?.mount.setFrame(0);
}

// ── liquid.paper.design links: its controls map onto LiquidMetal's (dispersion × 20, blur ÷ 0.05, speed ÷ 0.3) ──
function importPaperLink(text) {
  let q;
  try {
    const t = text.trim();
    q = new URL(/^https?:\/\//.test(t) ? t : `https://${t}`).searchParams;
  } catch {
    return false;
  }
  const num = (k) => (q.has(k) && !Number.isNaN(Number(q.get(k))) ? Number(q.get(k)) : undefined);
  const next = { ...s };
  if (num('refraction') !== undefined) next.shiftRed = next.shiftBlue = +(num('refraction') * 20).toFixed(3);
  if (num('edge') !== undefined) next.contour = num('edge'); // close, not identical: its Edge also thins the shape
  if (num('patternBlur') !== undefined) next.softness = +(num('patternBlur') / 0.05).toFixed(3);
  if (num('liquid') !== undefined) next.distortion = num('liquid');
  if (num('speed') !== undefined) next.speed = +(num('speed') / 0.3).toFixed(3);
  if (num('patternScale') !== undefined) next.repetition = num('patternScale');
  const bg = q.get('background');
  if (bg) next.colorBack = { metal: '#D3D3D3', white: '#FFFFFF', black: '#000000' }[bg] ?? (/^#[0-9a-f]{6}$/i.test(bg) ? bg.toUpperCase() : next.colorBack);
  s = next;
  apply();
  return true;
}

// ── React snippet: two stacked <LiquidMetal>, the top one masked to the Λ's, as the exporter composites them ──
function reactSnippet() {
  const props = (tint) =>
    [
      `image="/brand/mann-patel-mark.png"`,
      `colorBack="#00000000"`,
      `colorTint="${tint}"`,
      ...['repetition', 'softness', 'shiftRed', 'shiftBlue', 'distortion', 'contour', 'angle', 'speed', 'scale'].map((k) => `${k}={${s[k]}}`),
    ].join('\n        ');
  const px = 480;
  const sh = s.shadow ? `, filter: 'drop-shadow(0 ${Math.round((s.shadow.offsetY ?? 0) * px)}px ${Math.round(s.shadow.blur * px)}px ${s.shadow.color})'` : '';
  const r = logoRect(100, 100, accentMask ?? logoImage, s.scale);
  const accentPart = s.accentTint
    ? `
      <LiquidMetal
        ${props(s.accentTint)}
        style={{ position: 'absolute', inset: 0, maskImage: 'url(/brand/mann-patel-mark-accent.png)', maskSize: '${r.w.toFixed(1)}% ${r.h.toFixed(1)}%', maskPosition: 'center', maskRepeat: 'no-repeat' }}
      />`
    : '';
  return `import { LiquidMetal } from '@paper-design/shaders-react';

// Copy logo/mann-patel-mark.png${s.accentTint ? ' and logo/mann-patel-mark-accent.png' : ''} into public/brand/ first.
export function LiquidLogo() {
  return (
    <div style={{ position: 'relative', width: ${px}, aspectRatio: '1', background: '${s.colorBack}' }}>
      <LiquidMetal
        ${props(s.colorTint)}
        style={{ position: 'absolute', inset: 0${sh} }}
      />${accentPart}
    </div>
  );
}
`;
}

// ── wiring ──
for (const name of Object.keys(PRESETS)) $('preset').append(new Option(name, name));
$('preset').addEventListener('change', (e) => loadPreset(e.target.value));
$('import').addEventListener('change', (e) => {
  if (importPaperLink(e.target.value)) {
    e.target.value = '';
  } else {
    e.target.setCustomValidity('That is not a liquid.paper.design link');
    e.target.reportValidity();
    e.target.setCustomValidity('');
  }
});
$('json').addEventListener('input', (e) => {
  try {
    s = withDefaults(JSON.parse(e.target.value));
    apply({ fromJson: true });
  } catch {}
});
const copy = (text, button) => navigator.clipboard.writeText(text).then(() => {
  const was = button.textContent;
  button.textContent = 'Copied';
  setTimeout(() => (button.textContent = was), 1200);
});
$('copy').addEventListener('click', (e) => copy($('json').value, e.target));
$('react').addEventListener('click', (e) => copy(reactSnippet(), e.target));
$('download').addEventListener('click', () => {
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([`${JSON.stringify(s, null, 2)}\n`], { type: 'application/json' })),
    download: 'my-look.json',
  });
  a.click();
  URL.revokeObjectURL(a.href);
});
const useFile = (file) => file && /^image\/(png|svg\+xml)$/.test(file.type) && loadLogo(URL.createObjectURL(file), null);
$('file').addEventListener('change', (e) => useFile(e.target.files[0]));
stage.addEventListener('dragover', (e) => (e.preventDefault(), stage.setAttribute('data-drag', '')));
stage.addEventListener('dragleave', () => stage.removeAttribute('data-drag'));
stage.addEventListener('drop', (e) => {
  e.preventDefault();
  stage.removeAttribute('data-drag');
  useFile(e.dataTransfer.files[0]);
});
new ResizeObserver(() => apply({ fromJson: true })).observe(stage);

await loadPreset('site');
await loadLogo(LOGO, ACCENT_MASK);
