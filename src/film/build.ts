/** The first world: a crane builds a website. The page stands on a striped beam on polished black stone; the crane sets a shop
 *  sign into it, lifts it off, turns it round and sets down the next one. A visitor who types their business's name sees it on
 *  the sign. Scrolling flies into the page, which has become the sky of the next world. (Mann stands in front of it: his
 *  photo is an ordinary picture on the page, pages/index.astro.) */
import {
  Box3, BufferGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, PCFShadowMap, PlaneGeometry, Quaternion, Raycaster,
  ShaderMaterial, Shape, SphereGeometry, Vector2, Vector3, type Material, type MeshPhysicalMaterial, type Texture, type WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CREAM, INK, LIME, World, backdrop, darkroom, each, flat, gloss, inCubic, mix, model, outCubic, ramp, spring, type Model, type Now } from './kit';
import { Words, lines } from './letters';
import typeUrl from '../assets/film/type.bin?url';

/** What the crane brings when nobody has typed a name. The first is on the still picture. */
export const SIGNS = ['YOUR BUSINESS', 'YOUR SALON', 'YOUR SPA', 'YOUR CLINIC', 'YOUR STUDIO', 'YOUR SHOP'];
/** Where everything stands: one plan for a wide window, one for a tall one, where the page is a phone's. The page's face is at
 *  z = 0 and its foot at FOOT. `whole` is all of it, which fills the box the page keeps for it; `me` is Mann's photo, cut out
 *  (pages/index.astro), its middle and its width; `swing` how far the crane turns to have room to turn a sign round. */
const FOOT = 0.42, DEEP = 0.46, THICK = 0.2, MIRROR = 1.3, ME = { high: 740 / 820, z: 0.1 }, REACHES = 0.14;
const PLANS = {
  wide: {
    whole: { w: 10.4, h: 9.7, x: 0.92, y: 3.9 }, page: { w: 7.6, h: 5.5, bar: 0.72 }, sign: { w: 4, h: 2.45, x: -1.6, y: 3.6 }, me: { x: 1.46, w: 4.5 },
    bars: [[-3.6, 1.98, 2.9], [-3.6, 1.62, 2]], button: [-2.65, 1.02, 1.9, 0.56], tower: { x: 5.02, y: 7.1, bays: 11, foot: 1.5 }, peak: 1.25, hang: 0.78, tip: 1.5, back: 1.25, swing: 0.36, cone: [-3.5, 1.15], gate: [1.9, 2.7], yaw: -0.3,
  },
  tall: {
    whole: { w: 7.8, h: 9.75, x: 0.62, y: 4.06 }, page: { w: 5.5, h: 6.75, bar: 0.66 }, sign: { w: 4.6, h: 2, x: 0, y: 5.42 }, me: { x: 0.4, w: 4.6 },
    bars: [[-2.36, 3.86, 1.6], [-2.36, 3.54, 1.1]], button: [-1.66, 3, 1.4, 0.48], tower: { x: 3.55, y: 7.72, bays: 12, foot: 1 }, peak: 0.85, hang: 0.5, tip: 1.2, back: 0.9, swing: 0.82, cone: [-2.55, 1.1], gate: [0.3, 2.9], yaw: -0.26,
  },
};
type Plan = (typeof PLANS)['wide'];
/** How wide each is for its height (tools/film/stills.mjs). */
export const SHAPES = { wide: PLANS.wide.whole.w / PLANS.wide.whole.h, tall: PLANS.tall.whole.w / PLANS.tall.whole.h };
/** One change of sign, in seconds: off the page, round, and back; and where in it the still picture is taken: about to land. */
const LAND = 2.95, HOLD = 2.66, EVERY = 7.2;

/* ── Shapes ── */
function slab(w: number, h: number, d: number, r: number, e = 0.03): BufferGeometry {
  const s = new Shape(), x = w / 2 - e, y = h / 2 - e, q = Math.max(0.01, Math.min(r, x, y) - e);
  s.moveTo(-x + q, -y).lineTo(x - q, -y).absarc(x - q, -y + q, q, -Math.PI / 2, 0, false).lineTo(x, y - q).absarc(x - q, y - q, q, 0, Math.PI / 2, false)
    .lineTo(-x + q, y).absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false).lineTo(-x, -y + q).absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
  // As many facets as can be seen: a corner of a tenth of a unit is four pixels on a phone
  return new ExtrudeGeometry(s, { depth: d - e * 2, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: e < 0.04 ? 2 : 3, curveSegments: q < 0.12 ? 4 : 8 }).translate(0, 0, -d / 2 + e);
}
const UP = new Vector3(0, 1, 0);
/** A round bar from one point to another. */
function bar(a: number[], b: number[], r: number): BufferGeometry {
  const p = new Vector3(...a), q = new Vector3(...b), d = q.clone().sub(p), g = new CylinderGeometry(r, r, d.length(), 8, 1);
  return g.applyMatrix4(new Matrix4().compose(p.add(q).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(UP, d.normalize()), new Vector3(1, 1, 1)));
}
/** A square lattice mast of `n` bays from the origin up, or along −x with `flat`. */
function mast(n: number, bay: number, half: number, r: number): BufferGeometry {
  const out: BufferGeometry[] = [], c = [[-half, -half], [half, -half], [half, half], [-half, half]];
  for (const [x, z] of c) out.push(bar([x, 0, z], [x, n * bay, z], r));
  for (let i = 0; i <= n; i++) c.forEach(([x, z], k) => {
    const [u, v] = c[(k + 1) % 4], y = i * bay;
    out.push(bar([x, y, z], [u, y, v], r * 0.6));
    if (i < n) out.push(i % 2 ? bar([x, y, z], [u, y + bay, v], r * 0.6) : bar([u, y, v], [x, y + bay, z], r * 0.6));
  });
  return mergeGeometries(out);
}
/** The jib: two rails below, one above, zigzags between. Along −x, its rails at y = 0. */
function jib(len: number, n: number, half: number, tall: number, r: number): BufferGeometry {
  const out = [bar([0, 0, -half], [-len, 0, -half], r), bar([0, 0, half], [-len, 0, half], r), bar([0, tall, 0], [-len + len / n / 2, tall, 0], r)], b = len / n;
  for (let i = 0; i < n; i++) {
    const x = -i * b, m = x - b / 2;
    for (const z of [-half, half]) out.push(bar([x, 0, z], [m, tall, 0], r * 0.55), bar([m, tall, 0], [x - b, 0, z], r * 0.55));
    out.push(bar([x - b, 0, -half], [x - b, 0, half], r * 0.55));
  }
  return mergeGeometries(out);
}

/** One side of the sign. */
/** A letter without the half of it that is pressed into the board: the same corners, and no triangle that lies behind them. */
const fronts = new WeakMap<BufferGeometry, BufferGeometry>();
function front(g: BufferGeometry): BufferGeometry {
  const had = fronts.get(g);
  if (had) return had;
  const out = new BufferGeometry(), z = g.attributes.position, all = g.index!.array, keep: number[] = [];
  for (let i = 0; i < all.length; i += 3) if (Math.max(z.getZ(all[i]), z.getZ(all[i + 1]), z.getZ(all[i + 2])) > 0) keep.push(all[i], all[i + 1], all[i + 2]);
  for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a);
  out.setIndex(keep);
  out.boundingSphere = g.boundingSphere;
  out.boundingBox = g.boundingBox;
  fronts.set(g, out);
  return out;
}
class Face {
  readonly group = new Group();
  text = '';
  words: Words;
  private born: number[] = [];
  constructor(private set: Model, mat: Material, private size: { w: number; h: number }) {
    this.words = new Words(set, () => mat);
    this.group.add(this.words.group);
  }
  put(s: string, t: number): void {
    if (s === this.text) return;
    const old = this.words.letters.map((l) => l.ch), w = this.size.w - 0.5, h = this.size.h - 0.5, was = this.born;
    this.text = s;
    this.words.put(lines(s, this.set, w / h));
    const k = Math.min(w / this.words.w, h / this.words.h);
    // Shallow letters, standing a little proud of the board
    this.words.group.scale.set(k, k, 0.2);
    this.words.group.position.set(0, (-this.words.h * k) / 2, THICK / 2);
    // Letters already there stay; a new one is pressed on
    this.born = this.words.letters.map((l, i) => (old[i] === l.ch ? (was[i] ?? -9) : t));
    for (const { mesh } of this.words.letters) (mesh.geometry = front(mesh.geometry)), (mesh.castShadow = mesh.receiveShadow = true);
  }
  /** True while a letter is still being pressed on. */
  update(t: number): boolean {
    this.words.letters.forEach((l, i) => {
      const k = Math.max(0.001, spring((t - this.born[i]) / 0.7));
      l.pivot.scale.set(k, k, 1);
    });
    return this.born.some((b) => t - b < 0.8);
  }
}

const GLOW = 'float d = length((p - mid) * vec2(asp * 0.62, 1.0)); c = mix(lit, base, smoothstep(0.0, 0.72, d));';
export class BuildWorld extends World {
  private mid = new Vector2(0.5, 0.5);
  private bg = backdrop(GLOW, { lit: { value: flat('#2a2b24') }, base: { value: flat(INK) }, mid: { value: this.mid } });
  // It takes the backdrop's own colour, so there is no line where the two meet
  private floor = new Mesh(new PlaneGeometry(80, 50), new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { base: { value: flat(INK) }, lit: { value: flat('#2a2b24') }, size: { value: new Vector2(1, 1) }, mid: { value: this.mid } },
    vertexShader: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 base, lit; uniform vec2 size, mid; varying vec3 q; void main(){ vec2 p = gl_FragCoord.xy / size; float asp = size.x / size.y; vec3 c; ${GLOW}
      gl_FragColor = vec4(c, mix(0.7, 1.0, smoothstep(0.05, 0.6, length(q.xy * vec2(0.1, 0.22))))); }`,
  }));
  /** The page, seen as an opening: the next world, drawn at the same time. */
  readonly door: Mesh<BufferGeometry, ShaderMaterial> = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    uniforms: { map: { value: null as Texture | null }, size: { value: new Vector2(1, 1) }, a: { value: 0 } }, transparent: true, toneMapped: false,
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec2 size; uniform float a; void main(){ gl_FragColor = vec4(texture2D(map, gl_FragCoord.xy / size).rgb, a); }',
  }));
  private set!: Model;
  private mats!: Record<'cream' | 'lime' | 'ink' | 'paper' | 'steel' | 'lamp', MeshPhysicalMaterial>;
  private plan: Plan | null = null;
  /** Everything that `make` builds. */
  private all = new Group();
  private board!: Group;
  private faces!: [Face, Face];
  private slew!: Group;
  private trolley!: Group;
  private ropes: Mesh[] = [];
  private hook!: Group;
  private bars: Mesh[] = [];
  private button!: Group;
  private twins: [Mesh, Mesh][] = [];
  private sun!: DirectionalLight;
  private ray = new Raycaster();
  /** Turns made, which sign comes next, when this change began (null: not moving yet), and the visitor's own name. */
  private turns = 0;
  private next = 1;
  private from: number | null = null;
  private mine = '';
  private built = true;
  private clock = 0;
  private tilt = { x: 0, v: 0 };
  private was = new Vector2();
  /** How Mann's photo moves with the page it stands on, from where the page has it: a CSS matrix, its last two numbers as
   *  parts of the window (film.ts). */
  stand = [1, 0, 0, 1, 0, 0];

  async load(r: WebGLRenderer): Promise<void> {
    this.set = await model(typeUrl);
    const { scene } = this;
    scene.environment = darkroom(r);
    this.mats = {
      cream: gloss({ color: CREAM, roughness: 0.5, envMapIntensity: 0.62, clearcoat: 0.5, clearcoatRoughness: 0.2 }), lime: gloss({ color: LIME, roughness: 0.38, envMapIntensity: 0.8, clearcoatRoughness: 0.12, emissive: LIME, emissiveIntensity: 0.08 }),
      ink: gloss({ color: INK, roughness: 0.3, envMapIntensity: 0.9 }), paper: gloss({ color: '#dcdad1', roughness: 0.7, clearcoat: 0, envMapIntensity: 0.5 }), steel: gloss({ color: '#8d8c84', roughness: 0.35, metalness: 0.4 }), lamp: gloss({ color: LIME, emissive: LIME, emissiveIntensity: 1 }),
    };
    const sun = (this.sun = new DirectionalLight('#fffaf0', 2.5)), side = new DirectionalLight('#dfe8ff', 0.55), c = sun.shadow.camera;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    sun.castShadow = true;
    // Drawn again only when something has moved (update)
    sun.shadow.autoUpdate = false;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    sun.position.set(-5, 13, 11);
    sun.target.position.set(0.8, 4, 0);
    side.position.set(8, 3, 5);
    [c.top, c.bottom, c.near, c.far] = [7, -6.5, 1, 34];
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.renderOrder = 1;
    this.door.renderOrder = 3;
    scene.add(this.bg, sun, sun.target, side, this.floor, this.all, this.door);
  }
  /** Puts it all up, as the window's shape asks. */
  private make(plan: Plan): void {
    const { all, mats } = this, { page, sign, tower } = plan, { cream, lime, ink, paper, steel, lamp } = mats, still = new Group(), slew = (this.slew = new Group()), trolley = (this.trolley = new Group()), board = (this.board = new Group()), hook = (this.hook = new Group()), button = (this.button = new Group());
    each(all, (m) => m.geometry.dispose());
    all.clear();
    this.plan = plan;
    this.bars = [];
    this.twins = [];
    // The shadows are no finer than the screen shows them: a phone's plan is narrower, and half the size
    const { shadow } = this.sun, fine = this.fine && plan === PLANS.wide, side = plan === PLANS.wide ? 7 : 5.2;
    shadow.mapSize.setScalar(fine ? 2048 : 1024);
    shadow.radius = fine ? 5 : 2.5;
    shadow.map?.dispose();
    shadow.map = null;
    [shadow.camera.left, shadow.camera.right] = [-side, side];
    shadow.camera.updateProjectionMatrix();
    const add = (to: Group, g: BufferGeometry, m: Material, x = 0, y = 0, z = 0) => {
      const q = new Mesh(g, m);
      q.position.set(x, y, z);
      q.castShadow = q.receiveShadow = true;
      to.add(q);
      return q;
    };
    /** The same for what lies flat on something: it has no shadow of its own to speak of. */
    const lay = (...a: Parameters<typeof add>) => (add(...a).castShadow = false);
    // The page: a browser's bar with three dots and an address, then the room for the sign, two lines and a button
    const line = FOOT + page.h - page.bar, mid = line + page.bar / 2 - 0.02, left = -page.w / 2;
    const sheet = add(still, slab(page.w, page.h, DEEP, 0.3, 0.05), cream, 0, FOOT + page.h / 2, -DEEP / 2), bay = (tower.y - 0.3) / tower.bays;
    lay(still, slab(page.w - 0.34, 0.05, 0.06, 0.02, 0.01), paper, 0, line, 0);
    // (What is one colour and moves as one is one thing to draw)
    const dot = (i: number) => new SphereGeometry(0.12, 20, 14).scale(1, 1, 0.45).translate(left + 0.42 + i * 0.36, mid, 0);
    add(still, dot(0), lime);
    add(still, mergeGeometries([dot(1), dot(2)]), ink);
    lay(still, slab(page.w * 0.43, 0.34, 0.1, 0.17, 0.02), paper, page.w * 0.04, mid, 0);
    lay(still, slab(sign.w + 0.14, sign.h + 0.14, 0.03, 0.2, 0.01), paper, sign.x, sign.y, 0);
    for (const [x, y, w] of plan.bars) this.bars.push(add(still, slab(w, 0.17, 0.12, 0.085, 0.02).translate(w / 2, 0, 0), ink, x, y, 0.03));
    const [bx, by, bw, bh] = plan.button;
    button.position.set(bx, by, 0.06);
    add(button, slab(bw, bh, 0.2, 0.06, 0.03), ink);
    lay(button, slab(bw / 2, 0.09, 0.05, 0.04, 0.01), cream, 0, 0, 0.1);
    still.add(button);
    // The beam it stands on, striped as such beams are
    const stripes: BufferGeometry[] = [];
    add(still, slab(page.w + 0.5, FOOT, 0.9, 0.05, 0.02), lime, 0, FOOT / 2, -DEEP / 2);
    for (let x = left - 0.05; x < -left; x += 0.62) stripes.push(new ExtrudeGeometry(new Shape().moveTo(x, 0.025).lineTo(x + 0.3, 0.025).lineTo(x + 0.55, FOOT - 0.025).lineTo(x + 0.25, FOOT - 0.025), { depth: 0.006, bevelEnabled: false }));
    lay(still, mergeGeometries(stripes), ink, 0, 0, 0.45 - DEEP / 2);
    const cone = new Group(), prof = (a: number[][]) => new LatheGeometry(a.map(([x, y]) => new Vector2(x, y)), 40);
    add(cone, slab(0.86, 0.86, 0.08, 0.1, 0.02).rotateX(-Math.PI / 2), ink, 0, 0.04, 0);
    add(cone, prof([[0.3, 0.08], [0.085, 0.98], [0.06, 1.01], [0, 1.01]]), lime);
    add(cone, prof([[0.222, 0.42], [0.156, 0.7]]), cream);
    cone.position.set(plan.cone[0], 0, plan.cone[1]);
    cone.rotation.y = 0.5;
    still.add(cone);
    // The crane's tower
    add(still, slab(tower.foot, 1.3, 0.3, 0.06, 0.03).rotateX(-Math.PI / 2), ink, tower.x, 0.15, REACHES);
    const tall = add(still, mast(tower.bays, bay, 0.25, 0.05), lime, tower.x, 0.3, REACHES);
    // What turns: the jib and its counterweight, the cab, the top and its ties
    const reach = tower.x - sign.x, len = reach + plan.tip, k = plan.back, top = plan.peak;
    slew.position.set(tower.x, tower.y, REACHES);
    add(slew, new CylinderGeometry(0.36, 0.36, 0.14, 28), ink, 0, 0.02, 0);
    add(slew, mergeGeometries([jib(len, Math.round(len / 0.68), 0.2, 0.42, 0.042).translate(0, 0.16, 0), bar([0, 0.16, -0.2], [k, 0.16, -0.2], 0.042), bar([0, 0.16, 0.2], [k, 0.16, 0.2], 0.042), bar([-0.2, 0.16, 0], [0, top, 0], 0.045), bar([0.2, 0.16, 0], [0, top, 0], 0.045)]), lime);
    add(slew, mergeGeometries([bar([0, top, 0], [-len * 0.62, 0.58, 0], 0.016), bar([0, top, 0], [k - 0.05, 0.2, 0], 0.016)]), steel);
    add(slew, slab(0.5, 0.72, 0.56, 0.05, 0.03), ink, k - 0.25, -0.14, 0);
    add(slew, slab(0.58, 0.66, 0.5, 0.08, 0.03), cream, -0.42, -0.22, 0.34);
    lay(slew, slab(0.4, 0.34, 0.06, 0.04, 0.02), ink, -0.44, -0.14, 0.58);
    add(slew, new SphereGeometry(0.085, 20, 14), lamp, 0, top + 0.08, 0).castShadow = false;
    add(trolley, slab(0.46, 0.12, 0.5, 0.04, 0.02), ink, 0, 0.06, 0);
    slew.add(trolley);
    // The sign on its ropes
    this.ropes = Array.from({ length: 4 }, () => add(all, new CylinderGeometry(0.017, 0.017, 1, 6).translate(0, -0.5, 0), steel));
    add(hook, slab(0.34, 0.4, 0.2, 0.08, 0.03), ink, 0, 0.12, 0);
    add(hook, slab(0.36, 0.09, 0.22, 0.03, 0.02), lime, 0, 0.14, 0);
    add(board, slab(sign.w, sign.h, THICK, 0.16, 0.04), lime);
    add(board, mergeGeometries([-1, 1].map((x) => new CylinderGeometry(0.07, 0.07, 0.14, 16).translate(x * (sign.w / 2 - 0.4), sign.h / 2 + 0.05, 0))), ink);
    this.faces = [new Face(this.set, ink, sign), new Face(this.set, ink, sign)];
    this.faces[1].group.rotation.y = Math.PI;
    this.faces.forEach((f) => board.add(f.group));
    this.faces[this.turns & 1].put(this.mine || SIGNS[(this.next - 1) % SIGNS.length], -9);
    this.was.set(sign.x, THICK / 2);
    // The polish: what is near the floor, upside down under it
    all.add(still, slew, board, hook);
    all.updateMatrixWorld(true);
    const box = new Box3();
    still.traverse((o) => {
      o.renderOrder = 2;
      // The floor is clear for a hand's breadth under the beam, and black beyond it: what stands higher never shows in it
      if (!(o instanceof Mesh) || box.setFromObject(o).min.y > MIRROR) return;
      const t = new Mesh(o === sheet ? slab(page.w, MIRROR, DEEP, 0.3, 0.05).translate(0, (MIRROR - page.h) / 2, 0) : o === tall ? mast(2, bay, 0.25, 0.05) : o.geometry, o.material);
      t.matrixAutoUpdate = false;
      this.twins.push([o, t]);
      all.add(t);
    });
    this.door.position.set(0, FOOT + (page.h - page.bar) / 2 + 0.02, 0.012);
    this.door.scale.set(page.w - 0.3, page.h - page.bar - 0.16, 1);
  }
  /** Puts the visitor's own name on the sign, or the crane back to work when there is none. */
  say(s: string): void {
    const want = s.toUpperCase().replace(/[’‘]/g, "'").normalize('NFD').replace(/[^A-Z0-9$,.&'\-!+ ]/g, '').replace(/\s+/g, ' ').trim();
    if (want === this.mine) return;
    this.mine = want;
    this.next = 1;
    if (!this.plan) return;
    this.faces[this.turns & 1].put(want || SIGNS[0], this.clock);
    if (this.clock - (this.from ?? 0) < LAND) this.faces[1 - (this.turns & 1)].put(want || SIGNS[0], -9);
  }
  /** For the still picture: on nothing but the page's own black. */
  plain(): void {
    for (const m of [this.bg, this.floor]) m.material.uniforms.lit.value = flat(INK);
  }
  tap(x: number, y: number): boolean {
    this.ray.setFromCamera(new Vector2(x, y), this.cam);
    if (!this.ray.intersectObject(this.board, true).length) return false;
    if (this.from !== null && this.clock - this.from > LAND) this.change();
    return true;
  }
  /** The sign in the still picture comes down, and the crane goes on from there. */
  wave(): void {
    this.from = this.clock - HOLD;
    this.moving = true;
  }
  private change(): void {
    this.from = this.clock;
    this.built = false;
    this.faces[1 - (this.turns & 1)].put(this.mine || SIGNS[this.next++ % SIGNS.length], -9);
    this.turns++;
  }
  /** Where the camera is, for a hand at `x`, `y` and a flight `go` of the way into the page. */
  private look(n: Now, x: number, y: number, go: number): void {
    const plan = this.plan!, { whole, gate: g } = plan, fov = 24, box = n.seat ?? { x: 0.5, y: 0.5, w: 0.9, h: 0.9 }, tan = Math.tan((fov * Math.PI) / 360), k = inCubic(go) * 0.4 + go * 0.6;
    const far = Math.max((whole.w * n.h) / (2 * tan * n.w * box.w), whole.h / (2 * tan * box.h)), ease = 1 - ramp(0, 0.5, go), yaw = (plan.yaw + x * 0.13) * ease, high = (0.13 - y * 0.045) * ease;
    const mid = new Vector3(whole.x, whole.y, 0), from = new Vector3(Math.sin(yaw) * Math.cos(high), Math.sin(high), Math.cos(yaw) * Math.cos(high)).multiplyScalar(far).add(mid);
    // Then it flies into the page
    const a = ramp(0, 0.62, go), gate = new Vector3(g[0], g[1], 0.012), close = Math.exp(mix(Math.log(far), Math.log(0.02), k));
    from.lerp(new Vector3(gate.x, gate.y, gate.z + close), a);
    mid.lerp(gate, a);
    this.frame(n, fov, mix(box.x, 0.5, a), mix(box.y, 0.5, a));
    this.cam.near = Math.min(0.1, close * 0.5);
    this.cam.position.copy(from);
    this.cam.lookAt(mid);
    this.cam.rotateZ(Math.sin(go * Math.PI) * 0.06);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    this.mid.set(box.x, 1 - box.y);
  }
  /** A point of the scene as parts of the window, from its top left. */
  private on(p: Vector3): [number, number] {
    const q = p.clone().project(this.cam);
    return [(q.x + 1) / 2, (1 - q.y) / 2];
  }
  /** Mann's feet, and a step to his left and one up, as he faces the camera at rest. */
  private feet(): Vector3[] {
    const { me } = this.plan!, o = new Vector3(me.x, FOOT, ME.z);
    return [o, ...[0, 1].map((i) => new Vector3().setFromMatrixColumn(this.cam.matrixWorld, i).add(o))];
  }
  /** For the page (tools/film/stills.mjs): as parts of the box it all stands in, Mann's photo and the sign that is about to
   *  land. `cut` is how much the line of his feet rises across the photo, as part of its height; `turn` the sign's slope. */
  places(): { r: number; me: Record<'x' | 'y' | 'w' | 'cut', number>; sign: Record<'x' | 'y' | 'w' | 'h' | 'turn', number> } {
    const { whole, me, sign } = this.plan!, r = whole.w / whole.h, [o, a] = this.feet().map((p) => this.on(p)), w = (a[0] - o[0]) * me.w, foot = [-1, 1].map((s) => this.on(new Vector3(me.x + (s * me.w) / 2, FOOT, ME.z)));
    const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => this.on(new Vector3((x * sign.w) / 2, (y * sign.h) / 2, THICK / 2).applyMatrix4(this.board.matrixWorld))), at = (i: number) => c.reduce((t, p) => t + p[i], 0) / 4, rise = (c[1][1] - c[0][1] + c[2][1] - c[3][1]) / 2, wide = (c[1][0] - c[0][0] + c[2][0] - c[3][0]) / 2;
    const s4 = (v: number) => Math.round(v * 1e4) / 1e4, tidy = <T extends Record<string, number>>(o: T) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, s4(v)])) as T;
    return { r: s4(r), me: tidy({ x: o[0], y: o[1], w, cut: (foot[0][1] - foot[1][1]) / (w * r * ME.high) }), sign: tidy({ x: at(0), y: at(1), w: wide, h: (c[3][1] - c[0][1] + c[2][1] - c[1][1]) / 2, turn: (Math.atan(rise / r / wide) * 180) / Math.PI }) };
  }
  update(n: Now): void {
    this.clock = n.t;
    const plan = n.tall ? PLANS.tall : PLANS.wide, { go } = n;
    if (plan !== this.plan) this.make(plan);
    if (this.from !== null && n.t - this.from > EVERY && !this.mine && !go && !this.hold) this.change();
    /* ── The crane ── */
    const { sign, tower } = plan, reach = tower.x - sign.x, u = this.from === null ? HOLD : n.t - this.from, first = !this.turns;
    const lift = 0.62 * ramp(0, 0.5, first ? 9 : u) * (1 - ramp(2.35, LAND, u)), slew = plan.swing * ramp(0.25, 1.25, first ? 9 : u) * (1 - ramp(1.5, 2.72, u));
    const spin = Math.PI * (this.turns - (first ? 0 : 1 - ramp(0.45, 2.1, u))), air = Math.min(1, lift / 0.12);
    // The trolley rolls out as the crane turns, so the sign keeps to its side of the page
    const out = reach + (slew / plan.swing) * (plan.tip - 0.5);
    this.slew.rotation.y = slew;
    this.trolley.position.x = -out;
    const hx = tower.x - out * Math.cos(slew), hz = REACHES + out * Math.sin(slew) - (REACHES - THICK / 2) * (1 - air);
    // It hangs: when the crane moves, it follows a little late
    const push = n.dt ? (hx - this.was.x + (hz - this.was.y)) / n.dt : 0, dt = Math.min(n.dt, 0.04);
    this.was.set(hx, hz);
    this.tilt.v += (-this.tilt.x * 22 - this.tilt.v * 2.6 - push * 0.9) * dt;
    this.tilt.x += this.tilt.v * dt;
    this.board.position.set(hx, sign.y + lift, hz);
    this.board.rotation.set(n.y * 0.04 * air, spin + (n.x * 0.1 * n.on - (first ? 0.1 : 0)) * air, (this.tilt.x * 0.55 + Math.sin(n.t * 1.1) * 0.006) * air);
    // The ropes: two from the trolley to the hook, two from the hook to the sign
    this.board.updateMatrixWorld();
    const up = new Vector3(hx, sign.y + lift + sign.h / 2 + plan.hang, hz), jy = tower.y + 0.14, face = Math.sign(Math.cos(spin)) * 0.1, sx = Math.cos(spin) * face, sz = -Math.sin(spin) * face;
    this.hook.position.copy(up);
    this.hook.rotation.y = spin;
    const ends = [-1, 1].map((x) => new Vector3(x * (sign.w / 2 - 0.4), sign.h / 2 + 0.1, 0).applyMatrix4(this.board.matrixWorld));
    const pairs: [Vector3, Vector3][] = [[new Vector3(hx - 0.1, jy, hz), up.clone().add(new Vector3(-sx, 0.28, -sz))], [new Vector3(hx + 0.1, jy, hz), up.clone().add(new Vector3(sx, 0.28, sz))], [up, ends[0]], [up, ends[1]]];
    pairs.forEach(([a, b], i) => {
      const d = b.clone().sub(a), q = this.ropes[i];
      q.position.copy(a);
      q.scale.y = d.length();
      q.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), d.normalize());
    });
    const pressing = this.faces.map((f) => f.update(n.t)).some(Boolean);
    /* ── The page answers: with each sign, its lines are written again and its button pops up ── */
    if (!this.built && u > LAND) this.built = true;
    const since = u - LAND, off = first ? 0 : ramp(0.1, 0.45, u);
    const size = (o: Group | Mesh, k: number) => ((o.visible = k > 0.03), o.scale.set(Math.max(k, 0.01), o === this.button ? Math.max(k, 0.01) : 1, 1));
    this.bars.forEach((b, i) => size(b, first ? 1 : since < 0 ? 1 - off : outCubic((since - i * 0.16) / 0.5)));
    size(this.button, first ? 1 : since < 0 ? 1 - off : spring((since - 0.42) / 0.8));
    this.mats.lamp.emissiveIntensity = 0.5 + 2.2 * Math.max(0, Math.sin(n.t * 2.4)) ** 6;
    // Once its button is up, all of it stands still until the next change, and so do its shadows
    const was = this.moving || pressing || !this.quiet;
    this.moving = this.from !== null && u < LAND + 1.3;
    this.quiet = !this.moving && !pressing && !go;
    this.sun.shadow.needsUpdate ||= was || !this.quiet;
    /* ── The camera: first at rest, to know where the page has Mann's photo; then where it is ── */
    this.look(n, 0, 0, 0);
    const feet = this.feet(), rest = feet.map((p) => this.on(p)), wide = rest[1][0] - rest[0][0], tall = rest[2][1] - rest[0][1], asp = n.w / n.h;
    this.look(n, n.x, n.y, go);
    const now = feet.map((p) => this.on(p));
    this.stand = [(now[1][0] - now[0][0]) / wide, (now[1][1] - now[0][1]) / wide / asp, ((now[2][0] - now[0][0]) / tall) * asp, (now[2][1] - now[0][1]) / tall, now[0][0] - rest[0][0], now[0][1] - rest[0][1]];
    // The side of the sign that is turned away, letters and all, need not be drawn
    const away = this.cam.position.clone().sub(this.board.position).normalize(), side = new Vector3().setFromMatrixColumn(this.board.matrixWorld, 2).dot(away);
    this.faces.forEach((f, i) => (f.group.visible = (i ? -side : side) > -0.4));
    this.bg.material.uniforms.asp.value = asp;
    this.floor.material.uniforms.size.value.set(n.w * n.dpr, n.h * n.dpr);
    this.door.material.uniforms.a.value = ramp(0.04, 0.34, go);
    this.door.visible = go > 0.001;
    const flip = new Matrix4().makeScale(1, -1, 1);
    for (const [o, t] of this.twins) (t.visible = o.visible && o.parent!.visible), o.updateWorldMatrix(true, false), t.matrix.multiplyMatrices(flip, o.matrixWorld);
  }
}
