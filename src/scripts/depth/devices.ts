/**
 * Round 20 "Depth", "Chosen" (docs/41-depth.md): each project's scene as a real laptop and phone, showing the same
 * screens the cards show (the cards' own pictures, so nothing more is downloaded). The laptop opens as the project comes
 * into view; pointing tilts the pair towards the pointer; dragging spins them like a turntable, and they settle back
 * facing you. A tap or click flies into the laptop's screen and opens the case study; a drag never does. Keyboard and
 * screen-reader visitors have the project's name, the one link, as before; following it flies in the same way.
 */
import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { LiveMode } from './index';
import { Draggable, EASE, gsap, ScrollTrigger } from './motion';
import { breathe, chromeMatcap, createStage, damp, mix } from './three-kit';
import { palette, sec, token } from './tokens';

/** Screen shapes (width / height), as the cards' frames have them. */
const LAPTOP = 16 / 10;
const PHONE = 9 / 19.5;
/** Pixels of drag per radian of spin. */
const PX = 140;
const TURN = Math.PI * 2;

/** A rounded rectangle with UVs across its box, for a screen with rounded corners. */
function screenGeometry(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new ShapeGeometry(s, 6);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x) / w, (pos.getY(i) - y) / h);
  return g;
}

/** The sharpest file the card's picture offers for a screen this many pixels wide (its own srcset), or what it shows. */
function sharper(img: HTMLImageElement, want: number) {
  const picture = img.parentElement?.tagName === 'PICTURE' ? img.parentElement : null;
  const sets = [...(picture?.querySelectorAll('source') ?? []), img].map((e) => (e as HTMLImageElement).srcset).filter(Boolean);
  const shown = new URL(img.currentSrc || img.src, location.href).pathname;
  const set = sets.find((x) => x.includes(shown));
  if (!set) return img.currentSrc || img.src;
  const files = set
    .split(',')
    .map((x) => x.trim().split(/\s+/))
    .map(([url, w]) => [url, parseInt(w, 10)] as const)
    .filter(([, w]) => w > 0)
    .sort((a, b) => a[1] - b[1]);
  return (files.find(([, w]) => w >= want) ?? files[files.length - 1])?.[0] ?? img.currentSrc;
}

/** The card's picture as a screen: covering the screen's shape and showing the top of the page, as the card does. */
async function screenTexture(img: HTMLImageElement | null, aspect: number, want: number) {
  if (!img) return null;
  const im = new Image();
  im.src = sharper(img, want);
  await im.decode();
  const w = im.naturalWidth;
  const h = im.naturalHeight;
  let sw = w;
  let sh = w / aspect;
  if (sh > h) {
    sh = h;
    sw = h * aspect;
  }
  const c = document.createElement('canvas');
  c.width = Math.round(sw);
  c.height = Math.round(sh);
  c.getContext('2d')!.drawImage(im, (w - sw) / 2, 0, sw, sh, 0, 0, c.width, c.height);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export async function mount(slot: HTMLElement, mode: LiveMode) {
  const card = slot.closest<HTMLElement>('.wc');
  const stage3 = slot.closest<HTMLElement>('.wc__stage');
  const link = card?.querySelector<HTMLAnchorElement>('.wc__link');
  if (!card || !stage3 || !link) throw new Error('devices: not in a project card');
  const flip = card.classList.contains('wc--flip') ? -1 : 1;
  const px = slot.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, mode === 'full' ? 2 : 1.5);
  const [deskTex, phoneTex] = await Promise.all([
    screenTexture(card.querySelector('.wc__desk img'), LAPTOP, px * 0.75),
    screenTexture(card.querySelector('.wc__hand img'), PHONE, px * 0.22),
  ]);

  const stage = createStage(slot, { dpr: mode === 'full' ? 2 : 1.5, fov: 24, z: 12 });
  const c = palette();
  // Aluminium in the page's paper, keys and bezels in the frames' own black (tokens.css → --frame-bezel).
  const bezel = token('--frame-bezel') || c.ink;
  const metal = new MeshMatcapMaterial({
    matcap: chromeMatcap({ base: mix(c.cream, c.ink, 0.2), light: 'white', shade: mix(c.cream, c.ink, 0.55), rim: mix(c.cream, c.ink, 0.1) }),
  });
  const black = new MeshMatcapMaterial({
    matcap: chromeMatcap({ base: bezel, light: mix(bezel, 'white', 0.35), shade: mix(bezel, 'black', 0.5), rim: mix(bezel, 'white', 0.18) }),
  });
  const glass = (t: Texture | null) => new MeshBasicMaterial({ map: t, color: t ? 'white' : (token('--frame-screen') || 'white') });
  await breathe();

  // The laptop, 4 units wide: the base on the floor, the lid on a hinge at its back edge.
  const laptop = new Group();
  const base = new Mesh(new RoundedBoxGeometry(4, 0.13, 2.7, 3, 0.06), metal);
  base.position.y = 0.065;
  const deck = new Mesh(new PlaneGeometry(3.5, 1.25), black);
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.131, -0.42);
  const pad = new Mesh(new PlaneGeometry(1.25, 0.78), new MeshMatcapMaterial({ matcap: metal.matcap }));
  pad.material.color.set(mix(c.cream, c.ink, 0.12));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.131, 0.76);
  const hinge = new Group();
  hinge.position.set(0, 0.13, -1.33);
  const lid = new Mesh(new RoundedBoxGeometry(4, 2.62, 0.08, 3, 0.04), metal);
  lid.position.set(0, 1.31, 0);
  const frame = new Mesh(screenGeometry(3.94, 2.56, 0.06), black);
  frame.position.set(0, 1.31, 0.041);
  const sw = 3.72;
  const screen = new Mesh(screenGeometry(sw, sw / LAPTOP, 0.03), glass(deskTex));
  screen.position.set(0, 1.35, 0.043);
  hinge.add(lid, frame, screen);
  laptop.add(base, deck, pad, hinge);

  // The phone, standing in front of the laptop on the side of the project's colour disc.
  const phone = new Group();
  const pw = 0.98;
  const ph = pw / PHONE;
  const body = new Mesh(new RoundedBoxGeometry(pw, ph, 0.1, 4, 0.13), black);
  const face = new Mesh(screenGeometry(pw - 0.07, ph - 0.07, 0.1), glass(phoneTex));
  face.position.z = 0.051;
  phone.add(body, face);
  phone.position.set(1.95 * flip, ph / 2, 1.25);
  phone.rotation.set(0, -0.32 * flip, 0.06 * flip);

  const pair = new Group();
  pair.add(laptop, phone);
  pair.position.set(-0.2 * flip, 0, 0);
  const turn = new Group();
  turn.add(pair);
  stage.scene.add(turn);
  await stage.renderer.compileAsync(stage.scene, stage.camera);

  // Where everything is: the lid's opening (0 closed, 1 open), the turntable's spin, the pointer's tilt, the fly-in.
  const st = { open: 0, rise: 0, spin: 0, tx: 0, ty: 0, x: 0, y: 0, fly: 0 };
  const REST = 0.22 * flip;
  const eye = new Vector3(0.25 * flip, 2.6, 12);
  const look = new Vector3(0.15 * flip, 1.05, 0.2);
  const into = new Vector3();
  const normal = new Vector3();
  const aim = new Vector3();
  stage.onResize((w, h) => {
    // Far enough back that the pair fits the stage's width and height.
    const tan = Math.tan((stage.camera.fov * Math.PI) / 360);
    const d = Math.max(3.25 / (tan * (w / h)), 2.15 / tan);
    eye.set(0.25 * flip, 2.6, d);
  });
  stage.onFrame((dt) => {
    st.x = damp(st.x, st.tx, 4, dt);
    st.y = damp(st.y, st.ty, 4, dt);
    hinge.rotation.x = mix01(Math.PI / 2 - 0.02, -0.3, st.open);
    phone.position.y = ph / 2 + (1 - st.rise) * -0.6;
    phone.scale.setScalar(0.0001 + st.rise * 0.9999);
    turn.rotation.y = REST + st.spin + st.x * 0.28 + (1 - st.open) * 0.5 * flip;
    turn.rotation.x = st.y * 0.08;
    // The fly-in: towards the middle of the laptop's screen, as if stepping into the website.
    turn.updateMatrixWorld();
    screen.getWorldPosition(into);
    screen.getWorldDirection(normal);
    aim.copy(look).lerp(into, st.fly);
    stage.camera.position.copy(eye).lerp(into.addScaledVector(normal, 1.6), st.fly * st.fly);
    stage.camera.lookAt(aim);
    return Math.abs(st.x - st.tx) > 1e-4 || Math.abs(st.y - st.ty) > 1e-4;
  });

  // The laptop opens and the phone stands up when the project is a fifth of the way up the window.
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    gsap.to(st, { open: 1, duration: sec('--dur-5') * 1.5, ease: EASE.out, onUpdate: stage.invalidate });
    gsap.to(st, { rise: 1, duration: sec('--dur-5'), delay: sec('--dur-3'), ease: EASE.spring, onUpdate: stage.invalidate });
  };
  ScrollTrigger.create({ trigger: stage3, start: 'top 80%', once: true, onEnter: show });
  if (stage3.getBoundingClientRect().top < innerHeight * 0.8) show();

  // The scene sits over the name's stretched link, so its own taps and drags are its own; the HTML pictures under it fade
  // out (WorkCards.astro), still there for screen readers.
  stage3.classList.add('wc__stage--depth');

  // Opening the case study: fly in, then go. A visit back from the case study (the back button) finds the scene as it was.
  let leaving = false;
  const go = () => {
    if (!leaving) return;
    location.href = link.href;
  };
  const open = (e?: MouseEvent | KeyboardEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
      window.open(link.href, '_blank', 'noopener');
      return;
    }
    if (leaving) return;
    leaving = true;
    gsap.to(st, { fly: 1, duration: sec('--dur-4'), ease: EASE.in, onUpdate: stage.invalidate, onComplete: go });
    setTimeout(go, 1200);
  };
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    leaving = false;
    gsap.killTweensOf(st, 'fly');
    st.fly = 0;
    stage.invalidate();
  });
  link.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open();
  });
  slot.addEventListener('auxclick', (e) => e.button === 1 && window.open(link.href, '_blank', 'noopener'));

  // Drag to spin, with the throw's momentum; then back to facing you. A press that doesn't move is a tap: open.
  const proxy = document.createElement('div');
  let settle: gsap.core.Tween | null = null;
  const follow = function (this: Draggable) {
    st.spin = this.x / PX;
    stage.invalidate();
  };
  const [drag] = Draggable.create(proxy, {
    type: 'x',
    trigger: slot,
    inertia: true,
    cursor: 'grab',
    activeCursor: 'grabbing',
    allowContextMenu: true,
    onPress() {
      settle?.kill();
    },
    onDrag: follow,
    onThrowUpdate: follow,
    onClick(e: MouseEvent) {
      open(e);
    },
    onRelease() {
      if (!this.isThrowing) home();
    },
    onThrowComplete: () => home(),
  });
  const home = () => {
    const to = Math.round(st.spin / TURN) * TURN * PX;
    settle = gsap.to(proxy, {
      x: to,
      duration: sec('--dur-5'),
      ease: EASE.spring,
      onUpdate: () => {
        drag.update();
        st.spin = drag.x / PX;
        stage.invalidate();
      },
    });
  };

  // Pointing (a mouse only): the pair leans towards the pointer. Focus on the name leans it a little too.
  if (mode === 'full') {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = stage3.getBoundingClientRect();
      st.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      st.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      stage.invalidate();
    });
    card.addEventListener('pointerleave', () => {
      st.tx = st.ty = 0;
      stage.invalidate();
    });
  }
  card.addEventListener('focusin', () => {
    st.tx = -0.35 * flip;
    stage.invalidate();
  });
  card.addEventListener('focusout', () => {
    st.tx = 0;
    stage.invalidate();
  });
  stage.invalidate();
}

function mix01(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
