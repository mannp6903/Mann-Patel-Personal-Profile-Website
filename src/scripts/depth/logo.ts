/**
 * Round 20 "Depth" (docs/41-depth.md): the footer's MΛNN PΛTEL in 3D. The letters are cut from the wordmark's own
 * outlines (glyphs.ts) and given depth, in chrome of the page's ink (graphite by day, cream at night), with the two Λ's
 * in the liquid lime chrome of the opening. They stand up one by one when the footer comes into view; on a laptop the
 * letters near the pointer turn towards it, like a hand passing over them, and settle when it leaves.
 *
 * At rest the 3D letters sit exactly where the flat wordmark is (the camera is set from its box), so nothing moves when
 * one takes over from the other. The flat wordmark stays under it, for print and for anything that can't draw 3D.
 */
import { ExtrudeGeometry, Group, Mesh, MeshMatcapMaterial } from 'three';
import { LETTERS, WORDMARK } from './glyphs';
import type { LiveMode } from './index';
import { limeChrome } from './lambda';
import { EASE, gsap, ScrollTrigger } from './motion';
import { breathe, chromeMatcap, createStage, damp, glyphShapes, liquidChrome, mix } from './three-kit';
import { palette, sec } from './tokens';

/** How deep the letters are, in the wordmark's units (710 tall). */
const DEPTH = 150;

export async function mount(slot: HTMLElement, mode: LiveMode) {
  const flat = slot.parentElement?.querySelector<SVGSVGElement>('svg');
  if (!flat) throw new Error('logo: no wordmark beside the slot');
  const stage = createStage(slot, { dpr: mode === 'full' ? 2 : 1.5, fov: 10, z: 40 });
  const c = palette();
  const ink = getComputedStyle(flat).color || c.text;
  const letterFinish = chromeMatcap(
    c.day
      ? { base: ink, light: mix(ink, 'white', 0.55), shade: mix(ink, 'black', 0.6), rim: mix(ink, 'white', 0.25) }
      : { base: ink, light: 'white', shade: mix(ink, c.bg, 0.6), rim: mix(ink, 'white', 0.4) },
  );
  const letterMat = new MeshMatcapMaterial({ matcap: letterFinish });
  const lam = liquidChrome(limeChrome(c), { freq: 2.6 / 710 });
  lam.uniforms.uAmp.value = 0;
  await breathe();

  // Each letter on its own pivot (its centre, half way up and half way back), so it can turn in place.
  const word = new Group();
  const letters = LETTERS.map((g) => {
    const geo = new ExtrudeGeometry(glyphShapes(g.d), {
      depth: DEPTH,
      bevelEnabled: true,
      bevelThickness: 10,
      bevelSize: 6,
      bevelSegments: 3,
      curveSegments: 6,
    });
    geo.translate(-g.c, -355, -DEPTH / 2);
    const mesh = new Mesh(geo, g.lam ? lam.material : letterMat);
    const pivot = new Group();
    pivot.position.set(g.c - (WORDMARK.x + WORDMARK.width / 2), 0, 0);
    pivot.add(mesh);
    word.add(pivot);
    return { pivot, lam: Boolean(g.lam), x: pivot.position.x, turn: 0, tilt: 0, rise: 1 };
  });
  // The outlines are drawn y-down (SVG); the scene is y-up.
  word.scale.set(1, -1, 1);
  const holder = new Group();
  holder.add(word);
  stage.scene.add(holder);
  await stage.renderer.compileAsync(stage.scene, stage.camera);

  // Lay the 3D word over the flat one: one world unit per wordmark unit, scaled and moved to the flat wordmark's box.
  stage.onResize((w, h) => {
    const box = flat.getBoundingClientRect();
    const own = slot.getBoundingClientRect();
    if (!box.width) return;
    const v = stage.view();
    const perPx = v.h / h;
    const s = (box.width * perPx) / WORDMARK.width;
    holder.scale.setScalar(s);
    holder.position.set(
      (box.left + box.width / 2 - (own.left + w / 2)) * perPx,
      -(box.top + box.height / 2 - (own.top + h / 2)) * perPx,
      0,
    );
  });

  // The pointer, in wordmark units across the word (full mode only), and how lively the Λ's are.
  const st = { px: 0, py: 0, near: 0, nearTo: 0, amp: 0, ampTo: 0, t: 0 };
  stage.onFrame((dt) => {
    st.near = damp(st.near, st.nearTo, 5, dt);
    st.ampTo = damp(st.ampTo, 0, 1.6, dt);
    st.amp = damp(st.amp, st.ampTo, 4, dt);
    st.t += dt * (0.4 + st.amp * 3);
    lam.uniforms.uAmp.value = st.amp;
    lam.uniforms.uTime.value = st.t;
    let moving = Math.abs(st.near - st.nearTo) > 1e-3 || st.amp > 2e-3;
    for (const l of letters) {
      // A letter turns towards the pointer the closer it is, and leans back a little with the pointer's height.
      const d = (st.px - l.x) / 900;
      const pull = Math.exp(-d * d) * st.near;
      const turnTo = Math.max(-0.9, Math.min(0.9, -d * 0.9)) * pull;
      const tiltTo = st.py * 0.35 * pull;
      l.turn = damp(l.turn, turnTo, 7, dt);
      l.tilt = damp(l.tilt, tiltTo, 7, dt);
      if (Math.abs(l.turn - turnTo) > 1e-4 || Math.abs(l.tilt - tiltTo) > 1e-4) moving = true;
      l.pivot.rotation.set(l.tilt - (1 - l.rise) * 1.45, l.turn + (l.lam ? (1 - l.rise) * Math.PI * 2 : 0), 0);
      l.pivot.position.y = (1 - l.rise) * 220;
    }
    return moving;
  });

  // The letters stand up, left to right, when the footer comes into view (at once if it already is).
  const inView = slot.getBoundingClientRect().top < innerHeight;
  if (!inView) {
    for (const l of letters) l.rise = 0;
    ScrollTrigger.create({
      trigger: slot,
      start: 'top 92%',
      once: true,
      onEnter: () =>
        gsap.to(letters, {
          rise: 1,
          duration: sec('--dur-5'),
          ease: EASE.spring,
          stagger: sec('--stagger') * 1.5,
          onUpdate: stage.invalidate,
          onComplete: () => {
            st.ampTo = 0.3;
            stage.invalidate();
          },
        }),
    });
  }

  if (mode === 'full') {
    const area = slot.parentElement!;
    area.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const box = flat.getBoundingClientRect();
      st.px = ((e.clientX - box.left) / box.width - 0.5) * WORDMARK.width;
      st.py = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1));
      st.nearTo = 1;
      st.ampTo = Math.min(0.4, st.ampTo + Math.hypot(e.movementX, e.movementY) * 0.004);
      stage.invalidate();
    });
    area.addEventListener('pointerleave', () => {
      st.nearTo = 0;
      stage.invalidate();
    });
  }
  stage.invalidate();
}
