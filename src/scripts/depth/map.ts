/**
 * Round 20 "Depth", "Found" (docs/41-depth.md): Home's "Where I work" as a 3D map of Toronto, made like an
 * architect's model in the page's own paper and ink (a white model by day, a graphite one at night). The lake sits a
 * step below the land, the shore is drawn in ink, the city is a field of low blocks that rise towards downtown, and each
 * area I work in is a lime pin (the only lime) that rises when the map comes into view. The camera glides around the
 * map as the page scrolls, always framing the pins. Pointing at a pin lifts it; clicking it opens the area's page.
 *
 * The map is decoration (aria-hidden): the hairline cells under it are the links for keyboards and screen readers, and
 * the pins come from those same links, so the map never names a page the page doesn't.
 */
import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  Raycaster,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { BOUNDS, coords, downtown, project, shore } from '../../data/map';
import type { LiveMode } from './index';
import { limeChrome } from './lambda';
import { EASE, gsap, ScrollTrigger } from './motion';
import { breathe, chromeMatcap, createStage, damp, liquidChrome, mix } from './three-kit';
import { palette, sec } from './tokens';

/** The land's thickness, and how far south the open water reaches (degrees). */
const LAND = 0.32;
const LAKE_SOUTH = 43.5;
/** Room kept around the pins in the frame, in scene units: beside them, above them (their names) and below. */
const ROOM = { side: 1.1, top: 0.75, bottom: 0.35 };

interface Pin {
  href: string;
  home: boolean;
  group: Group;
  hit: Mesh;
  label: HTMLAnchorElement;
  lw: number;
  lh: number;
  rise: number;
  lift: number;
  liftTo: number;
}

/** A small seeded random generator (mulberry32), so the city looks the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The shore's latitude at a longitude (the shore is a line from west to east). */
function shoreAt(lng: number) {
  const i = Math.min(shore.length - 1, Math.max(1, shore.findIndex(([, x]) => x >= lng)));
  const [la, lo] = shore[i - 1];
  const [lb, lob] = shore[i];
  return la + ((lng - lo) / (lob - lo || 1)) * (lb - la);
}

/** The model's finishes for the page's theme: paper, the lake a shade under it, the shore in the page's ink. */
function finishes(c: ReturnType<typeof palette>) {
  const toward = (t: number) => mix(c.bg, c.text, t);
  return c.day
    ? {
        land: chromeMatcap({ base: mix(c.bg, 'white', 0.55), light: 'white', shade: toward(0.2), rim: toward(0.08) }),
        blocks: chromeMatcap({ base: mix(c.bg, 'white', 0.7), light: 'white', shade: toward(0.24), rim: toward(0.12) }),
        lake: chromeMatcap({ base: toward(0.07), light: mix(c.bg, 'white', 0.6), shade: toward(0.16), rim: toward(0.1) }),
        shore: c.text,
      }
    : {
        land: chromeMatcap({ base: toward(0.12), light: toward(0.5), shade: c.bg, rim: toward(0.28) }),
        blocks: chromeMatcap({ base: toward(0.2), light: toward(0.72), shade: toward(0.06), rim: toward(0.38) }),
        lake: chromeMatcap({ base: toward(0.04), light: toward(0.3), shade: c.bg, rim: toward(0.14) }),
        shore: c.text,
      };
}

export async function mount(slot: HTMLElement, mode: LiveMode) {
  const section = slot.closest<HTMLElement>('section') ?? slot;
  const stage = createStage(slot, { dpr: mode === 'full' ? 2 : 1.5, fov: 32, z: 10 });
  const c = palette();
  const f = finishes(c);
  await breathe();

  const world = new Group();
  stage.scene.add(world);
  // Shapes are drawn with y = north; turned to lie flat (y up), they extrude upwards.
  const flat = (m: Mesh) => {
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const xy = (lat: number, lng: number) => {
    const [x, z] = project(lat, lng);
    return [x, -z] as const;
  };
  const outline = (s: Shape) => shore.forEach(([lat, lng], i) => (i ? s.lineTo(...xy(lat, lng)) : s.moveTo(...xy(lat, lng))));

  const land = new Shape();
  outline(land);
  land.lineTo(...xy(BOUNDS.north, BOUNDS.east));
  land.lineTo(...xy(BOUNDS.north, BOUNDS.west));
  const bevel = { bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 };
  world.add(flat(new Mesh(new ExtrudeGeometry(land, { depth: LAND, ...bevel }), new MeshMatcapMaterial({ matcap: f.land }))));

  // Open water reaches further south than the land's edge, so the lake shows in front of downtown too.
  const lake = new Shape();
  outline(lake);
  lake.lineTo(...xy(LAKE_SOUTH, BOUNDS.east));
  lake.lineTo(...xy(LAKE_SOUTH, BOUNDS.west));
  const water = flat(new Mesh(new ExtrudeGeometry(lake, { depth: 0.06, bevelEnabled: false }), new MeshMatcapMaterial({ matcap: f.lake })));
  water.position.y = -0.2;
  world.add(water);

  // The shore, a fine line in the page's ink along the land's edge.
  const shoreLine = new CatmullRomCurve3(
    shore.map(([lat, lng]) => {
      const [x, z] = project(lat, lng);
      return new Vector3(x, LAND + 0.032, z);
    }),
  );
  world.add(new Mesh(new TubeGeometry(shoreLine, 160, 0.022, 6), new MeshBasicMaterial({ color: f.shore })));
  await breathe();

  // The city: low blocks, taller and closer together towards downtown.
  const rand = seeded(416);
  const count = mode === 'full' ? 900 : 420;
  const blocks = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshMatcapMaterial({ matcap: f.blocks }), count);
  const m4 = new Matrix4();
  const [dx, dz] = project(...downtown);
  for (let i = 0; i < count; i++) {
    let lat = 0;
    let lng = 0;
    for (let tries = 0; tries < 20; tries++) {
      const near = rand() < 0.45;
      lng = near ? downtown[1] + (rand() + rand() + rand() - 1.5) * 0.12 : BOUNDS.west + rand() * (BOUNDS.east - BOUNDS.west);
      lat = near ? downtown[0] + 0.012 + Math.abs(rand() + rand() - 1) * 0.16 : BOUNDS.south + rand() * (BOUNDS.north - BOUNDS.south);
      if (lat > shoreAt(lng) + 0.01 && lat < BOUNDS.north - 0.01 && lng > BOUNDS.west + 0.01 && lng < BOUNDS.east - 0.01) break;
    }
    const [x, z] = project(lat, lng);
    const d = Math.hypot(x - dx, z - dz);
    const h = 0.04 + rand() * 0.1 + Math.max(0, 1.35 - d * 0.55) * (0.3 + rand() * 0.9);
    const s = 0.07 + rand() * 0.09;
    m4.makeScale(s, h, s).setPosition(x, LAND + h / 2, z);
    blocks.setMatrixAt(i, m4);
  }
  world.add(blocks);
  await breathe();

  // The pins, one per area link on the page.
  const limeFinish = limeChrome(c);
  const head = liquidChrome(limeFinish, { freq: 3 });
  const stemGeo = new CylinderGeometry(0.022, 0.022, 1, 8);
  const headGeo = new SphereGeometry(0.15, 24, 16);
  const hitGeo = new SphereGeometry(0.42, 8, 6);
  const hitMat = new MeshBasicMaterial({ visible: false });
  const stemMat = new MeshMatcapMaterial({ matcap: limeFinish });
  const pins: Pin[] = [];
  const frame: Vector3[] = [];
  for (const a of section.querySelectorAll<HTMLAnchorElement>('a[href^="/web-design-"]')) {
    const slug = a.pathname.replace(/^\/web-design-|\/$/g, '');
    if (!coords[slug]) continue;
    const [x, z] = project(...coords[slug]);
    const home = Boolean(a.querySelector('.areas__home'));
    const height = home ? 1.15 : 0.85;
    const group = new Group();
    const stem = new Mesh(stemGeo, stemMat);
    stem.scale.y = height;
    stem.position.y = height / 2;
    const ball = new Mesh(headGeo, head.material);
    ball.position.y = height;
    ball.scale.setScalar(home ? 1.35 : 1);
    const hit = new Mesh(hitGeo, hitMat);
    hit.position.y = height;
    group.add(stem, ball, hit);
    group.position.set(x, LAND, z);
    group.scale.setScalar(0.0001);
    world.add(group);
    frame.push(new Vector3(x, LAND, z), new Vector3(x, LAND + height, z));
    const label = document.createElement('a');
    label.className = 'map-label';
    label.href = a.href;
    label.tabIndex = -1;
    label.textContent = (a.querySelector('.areas__name')?.textContent ?? slug).replace('Web design in', '').trim();
    if (home) {
      const note = document.createElement('span');
      note.textContent = 'Based here';
      label.append(note);
    }
    slot.append(label);
    pins.push({ href: a.href, home, group, hit, label, lw: 0, lh: 0, rise: 0, lift: 0, liftTo: 0 });
  }
  // Downtown and the shore in front of it stay in the frame too.
  for (const [lat, lng] of [downtown, [43.641, -79.372], [43.716, -79.205]] as const) {
    const [x, z] = project(lat, lng);
    frame.push(new Vector3(x, LAND, z));
  }
  // The names are placed home first, then in the page's order.
  const order = [...pins].sort((p, q) => Number(q.home) - Number(p.home));
  await stage.renderer.compileAsync(stage.scene, stage.camera);

  // The camera: from the south-west and high as the map arrives, coming round and lower as it leaves, at whatever
  // distance keeps every pin and its name in the frame for this screen's shape.
  const cam = { p: 0, px: 0, py: 0, tx: 0, ty: 0 };
  const centre = new Vector3();
  for (const p of frame) centre.add(p);
  centre.divideScalar(frame.length);
  const back = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const at = new Vector3();
  const place = () => {
    const e = cam.p * cam.p * (3 - 2 * cam.p);
    const az = -0.62 + e * 0.42 + cam.px * 0.1;
    const el = 0.92 - e * 0.3 - cam.py * 0.05;
    back.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    right.set(Math.cos(az), 0, -Math.sin(az));
    up.crossVectors(back, right);
    let u0 = Infinity;
    let u1 = -Infinity;
    let v0 = Infinity;
    let v1 = -Infinity;
    for (const p of frame) {
      const u = (p.x - centre.x) * right.x + (p.z - centre.z) * right.z;
      const v = (p.x - centre.x) * up.x + (p.y - centre.y) * up.y + (p.z - centre.z) * up.z;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    u0 -= ROOM.side;
    u1 += ROOM.side;
    v0 -= ROOM.bottom;
    v1 += ROOM.top;
    at.copy(centre).addScaledVector(right, (u0 + u1) / 2).addScaledVector(up, (v0 + v1) / 2);
    const tan = Math.tan((stage.camera.fov * Math.PI) / 360);
    const dist = Math.max((u1 - u0) / 2 / (tan * stage.camera.aspect), (v1 - v0) / 2 / tan) * (1.12 - e * 0.1);
    stage.camera.position.copy(at).addScaledVector(back, dist);
    stage.camera.lookAt(at);
    stage.camera.updateMatrixWorld();
  };

  // The names' sizes, read once per resize (not every frame).
  stage.onResize(() => {
    for (const p of pins) {
      p.lw = p.label.offsetWidth;
      p.lh = p.label.offsetHeight;
    }
  });

  // Pointing: the camera leans a little with the pointer; a pin under it lifts, and a click opens its page.
  const ray = new Raycaster();
  const ndc = new Vector2();
  let over: Pin | null = null;

  const amp = { now: 0.05, to: 0.05, t: 0 };
  const v = new Vector3();
  type Box = [number, number, number, number];
  const placed: Box[] = [];
  stage.onFrame((dt) => {
    cam.px = damp(cam.px, cam.tx, 3.5, dt);
    cam.py = damp(cam.py, cam.ty, 3.5, dt);
    place();
    amp.to = damp(amp.to, 0.05, 1.5, dt);
    amp.now = damp(amp.now, amp.to, 3, dt);
    amp.t += dt * (0.3 + amp.now * 3);
    head.uniforms.uAmp.value = amp.now;
    head.uniforms.uTime.value = amp.t;
    const { w, h } = stage.size();
    let moving = Math.abs(cam.px - cam.tx) > 1e-4 || Math.abs(cam.py - cam.ty) > 1e-4 || Math.abs(amp.now - 0.05) > 2e-3;
    placed.length = 0;
    // The pointed-at pin's name goes first, so it always shows.
    for (const p of over ? [over, ...order.filter((q) => q !== over)] : order) {
      p.lift = damp(p.lift, p.liftTo, 8, dt);
      if (Math.abs(p.lift - p.liftTo) > 1e-3) moving = true;
      const s = Math.max(0.0001, p.rise) * (1 + p.lift * 0.25);
      p.group.scale.setScalar(s);
      p.group.position.y = LAND - (1 - p.rise) * 0.6;
      v.copy(p.hit.position).multiplyScalar(s).add(p.group.position).project(stage.camera);
      // Above its pin, else beside it (right, then left), kept inside the map and off the names already placed; a
      // name with no free place waits (its pin and the cell below still say it).
      const px = (v.x * 0.5 + 0.5) * w;
      const py = (-v.y * 0.5 + 0.5) * h;
      const spots = [
        [px - p.lw / 2, py - p.lh - 14],
        [px + 16, py - p.lh / 2],
        [px - p.lw - 16, py - p.lh / 2],
      ];
      let spot: number[] | undefined;
      for (const [sx, sy] of spots) {
        const x = Math.min(w - p.lw - 6, Math.max(6, sx));
        const box: Box = [x - 3, sy - 3, x + p.lw + 3, sy + p.lh + 3];
        if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
        placed.push(box);
        spot = [x, sy];
        break;
      }
      if (spot) p.label.style.transform = `translate(${spot[0].toFixed(1)}px, ${spot[1].toFixed(1)}px)`;
      p.label.style.opacity = spot ? String(Math.min(1, Math.max(0, p.rise * 1.4 - 0.4))) : '0';
      p.label.style.visibility = spot ? '' : 'hidden';
    }
    return moving;
  });

  ScrollTrigger.create({
    trigger: slot,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      cam.p = self.progress;
      stage.invalidate();
    },
  });
  // The pins rise one by one when the map is a quarter of the way up the window (at once if it already is).
  let risen = false;
  const rise = () => {
    if (risen) return;
    risen = true;
    gsap.to(pins, {
      rise: 1,
      duration: sec('--dur-5'),
      ease: EASE.spring,
      stagger: sec('--stagger') * 2,
      onUpdate: stage.invalidate,
      onComplete: () => {
        amp.to = 0.3;
        stage.invalidate();
      },
    });
  };
  ScrollTrigger.create({ trigger: slot, start: 'top 75%', once: true, onEnter: rise });
  if (slot.getBoundingClientRect().top < innerHeight * 0.75) rise();

  const pick = (e: MouseEvent) => {
    const r = slot.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, stage.camera);
    const hit = ray.intersectObjects(pins.map((p) => p.hit))[0];
    return hit ? (pins.find((p) => p.hit === hit.object) ?? null) : null;
  };
  const hover = (p: Pin | null) => {
    if (p === over) return;
    if (over) {
      over.liftTo = 0;
      over.label.classList.remove('is-on');
    }
    over = p;
    if (p) {
      p.liftTo = 1;
      p.label.classList.add('is-on');
      amp.to = 0.35;
    }
    slot.style.cursor = p ? 'pointer' : '';
    stage.invalidate();
  };
  slot.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = slot.getBoundingClientRect();
    cam.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    cam.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (!(e.target as Element).closest('a')) hover(pick(e));
    stage.invalidate();
  });
  slot.addEventListener('pointerleave', () => {
    cam.tx = cam.ty = 0;
    hover(null);
  });
  slot.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) return;
    const p = pick(e);
    if (p) location.href = p.href;
  });
  for (const p of pins) {
    p.label.addEventListener('pointerenter', () => hover(p));
    p.label.addEventListener('pointerleave', () => hover(null));
  }
  stage.invalidate();
}
