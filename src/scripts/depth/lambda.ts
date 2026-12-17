/**
 * Round 20 "Depth", the opening (docs/41-depth.md): the two Λ's of the MΛNN PΛTEL wordmark, extruded and cast in lime
 * chrome, float behind the headline. They rise in once, turn towards the pointer (on a spring), ripple like liquid
 * while they move and settle when they stop, and drift up and away as the opening scrolls off. Nothing moves while the
 * visitor does nothing. Phones and tablets (lite) get the same scene at a lower resolution, moved by the scroll only.
 * The headline's words lift a little in 3D as the pointer passes over them (full mode).
 */
import { ExtrudeGeometry, Group, Mesh } from 'three';
import type { LiveMode } from './index';
import { EASE, gsap, ScrollTrigger } from './motion';
import { LETTERS } from './glyphs';
import { breathe, chromeMatcap, createStage, damp, glyphShapes, liquidChrome, mix } from './three-kit';
import { palette, sec } from './tokens';

const REST = 0.14;

export async function mount(slot: HTMLElement, mode: LiveMode) {
  const hero = slot.closest<HTMLElement>('.hero') ?? slot;
  const stage = createStage(slot, { dpr: mode === 'full' ? 2 : 1.5, fov: 26, z: 12 });
  const colors = palette();
  await breathe();

  // One Λ outline (two pieces: the signal gap), extruded with a soft bevel, centred, one unit tall.
  const geo = new ExtrudeGeometry(glyphShapes(LETTERS.find((l) => l.lam)!.d), {
    depth: 150,
    bevelEnabled: true,
    bevelThickness: 28,
    bevelSize: 14,
    bevelSegments: mode === 'full' ? 8 : 4,
    curveSegments: 4,
  });
  geo.center();
  // The ripple's scale is in the outline's own units (710 to the letter's height).
  const liquid = liquidChrome(limeChrome(colors), { freq: 2.6 / 710 });
  const make = (s: number) => {
    const m = new Mesh(geo, liquid.material);
    // The outline is y-down: a negative y scale turns it up (the renderer flips the winding for it).
    m.scale.set(s / 710, -s / 710, s / 710);
    return m;
  };
  const front = make(1);
  front.position.set(-0.18, -0.1, 0.2);
  front.rotation.set(0.12, -0.42, 0.06);
  const back = make(0.5);
  back.position.set(-1.45, 0.62, -1.2);
  back.rotation.set(-0.2, 0.66, -0.22);
  const pair = new Group();
  pair.add(front, back);
  const rig = new Group();
  rig.add(pair);
  stage.scene.add(rig);
  await breathe();
  // Compiled off the main thread where the browser can (KHR_parallel_shader_compile), before the first frame needs it.
  await stage.renderer.compileAsync(stage.scene, stage.camera);

  // Where the pair sits: to the right of the headline on wide screens, above it on phones.
  let home = { x: 0, y: 0, s: 1, vh: 1 };
  stage.onResize((w) => {
    const v = stage.view();
    const wide = w >= 768;
    home = wide
      ? { x: v.w * 0.34, y: v.h * 0.13, s: v.h * 0.46, vh: v.h }
      : { x: v.w * 0.22, y: v.h * 0.29, s: Math.min(v.h * 0.25, v.w * 0.48), vh: v.h };
  });

  // State the frame reads: the entrance (0 → 1), the scroll (0 → 1), the pointer's pull and the ripple.
  const st = { intro: 0, scroll: 0, rx: 0, ry: 0, tx: 0, ty: 0, amp: 0.5, ampTo: REST, t: 0 };
  stage.onFrame((dt) => {
    st.rx = damp(st.rx, st.tx, 4.5, dt);
    st.ry = damp(st.ry, st.ty, 4.5, dt);
    st.ampTo = damp(st.ampTo, REST, 1.6, dt);
    st.amp = damp(st.amp, st.ampTo, 3, dt);
    st.t += dt * (0.35 + st.amp * 3.5);
    liquid.uniforms.uAmp.value = st.amp;
    liquid.uniforms.uTime.value = st.t;
    const p = st.intro;
    const lift = (1 - p) * -0.9 * home.vh + st.scroll * 0.35 * home.vh;
    rig.position.set(home.x, home.y + lift, 0);
    rig.scale.setScalar(home.s * (0.55 + 0.45 * p));
    rig.rotation.set(st.rx + st.scroll * 0.7, st.ry + (1 - p) * -2.6 - st.scroll * 0.5, (1 - p) * 0.4);
    return Math.abs(st.rx - st.tx) > 1e-4 || Math.abs(st.ry - st.ty) > 1e-4 || Math.abs(st.amp - REST) > 2e-3;
  });

  gsap.to(st, { intro: 1, duration: sec('--dur-5') * 1.9, ease: EASE.out, onUpdate: stage.invalidate });
  ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: 'bottom top',
    onUpdate: (self) => {
      st.scroll = self.progress;
      st.ampTo = Math.max(st.ampTo, Math.min(0.3, Math.abs(self.getVelocity()) / 6000));
      stage.invalidate();
    },
  });

  if (mode === 'full') {
    let lx = 0;
    let ly = 0;
    addEventListener(
      'pointermove',
      (e) => {
        const r = hero.getBoundingClientRect();
        if (e.clientY > r.bottom + 200) return;
        st.ty = ((e.clientX / innerWidth) * 2 - 1) * 0.6;
        st.tx = ((e.clientY - r.top) / r.height - 0.5) * 0.5;
        const speed = Math.hypot(e.clientX - lx, e.clientY - ly);
        lx = e.clientX;
        ly = e.clientY;
        st.ampTo = Math.max(st.ampTo, Math.min(0.42, speed / 160));
        stage.invalidate();
      },
      { passive: true },
    );
    wave(hero.querySelector<HTMLElement>('.hero__h'));
  }
  stage.invalidate();
}

/** Lime chrome: the brand's lime lit from above, an olive horizon, a bright lime rim. */
export function limeChrome(c: ReturnType<typeof palette>) {
  return chromeMatcap({ base: c.lime, light: mix(c.cream, 'white', 0.5), shade: mix(c.lime, c.ink, 0.62), rim: c.limeStrong });
}

/** The headline's words lift towards the reader near the pointer, as if the page bent under it. */
function wave(h1: HTMLElement | null) {
  if (!h1) return;
  const words = [...h1.querySelectorAll<HTMLElement>('.w')];
  const movers = words.map((w) => ({
    el: w,
    y: gsap.quickTo(w, 'y', { duration: sec('--dur-4'), ease: EASE.out }),
    z: gsap.quickTo(w, 'z', { duration: sec('--dur-4'), ease: EASE.out }),
    r: gsap.quickTo(w, 'rotationX', { duration: sec('--dur-4'), ease: EASE.out }),
  }));
  gsap.set(words, { transformPerspective: 900 });
  let centres: { x: number; y: number }[] = [];
  const measure = () => {
    centres = words.map((w) => {
      const r = w.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
  };
  let raf = 0;
  let px = 0;
  let py = 0;
  const paint = () => {
    raf = 0;
    if (centres.length !== words.length) measure();
    const spread = Math.max(140, h1.getBoundingClientRect().width / 7);
    movers.forEach((m, i) => {
      const dx = px - centres[i].x;
      const dy = (py - centres[i].y) * 1.6;
      const g = Math.exp(-(dx * dx + dy * dy) / (2 * spread * spread));
      m.y(-g * 10);
      m.z(g * 60);
      m.r(g * -14);
    });
  };
  h1.addEventListener('pointerenter', measure);
  addEventListener('scroll', () => (centres = []), { passive: true });
  addEventListener('resize', () => (centres = []), { passive: true });
  h1.addEventListener('pointermove', (e) => {
    px = e.clientX;
    py = e.clientY;
    if (!raf) raf = requestAnimationFrame(paint);
  });
  h1.addEventListener('pointerleave', () => {
    px = py = -1e5;
    if (!raf) raf = requestAnimationFrame(paint);
  });
}
