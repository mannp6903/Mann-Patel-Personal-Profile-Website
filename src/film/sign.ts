/** A few glossy letters in a page's own colour, for the pages that are not a world of their own: 404, HI, SITE. They lean
 *  away from the pointer, spin when tapped, and swing round to say something else. */
import { Color, DirectionalLight, HemisphereLight, Mesh, PCFShadowMap, PlaneGeometry, Raycaster, ShadowMaterial, Vector2, Vector3, type MeshPhysicalMaterial, type WebGLRenderer } from 'three';
import { CREAM, INK, LIME, World, clamp, darkroom, gloss, model, studio, type Model, type Now } from './kit';
import { Words, lines } from './letters';
import typeUrl from '../assets/film/type.bin?url';
import type { Room } from '../lib/rooms';

const GROUND = { ink: INK, lime: LIME, paper: CREAM } as const, SHADE = { ink: '#000000', lime: '#4a5a00', paper: '#3a382f' } as const;

export class SignWorld extends World {
  /** Set by the page before it loads: the colour of the room, and what stands there first. */
  tone: Room = 'ink';
  first = 'HI';
  private set!: Model;
  private words!: Words;
  private main!: MeshPhysicalMaterial;
  private second!: MeshPhysicalMaterial;
  private ray = new Raycaster();
  private said = '';
  private born = -1;
  private ratio = 2;

  async load(r: WebGLRenderer): Promise<void> {
    this.set = await model(typeUrl);
    const dark = this.tone === 'ink';
    this.scene.background = new Color(GROUND[this.tone]);
    this.scene.environment = dark ? darkroom(r) : studio(r, {
      top: '#ffffff', mid: '#e9e8df', low: GROUND[this.tone], power: 0.75,
      panels: [{ at: [-9, 11, 9], size: [13, 4], c: '#ffffff', power: 8 }, { at: [14, 4, 6], size: [2, 14], c: '#ffffff', power: 7 }, { at: [-3, 3, 17], size: [24, 1.6], c: '#ffffff', power: 5 }],
    });
    this.main = dark ? gloss({ color: CREAM, roughness: 0.36, envMapIntensity: 0.95 }) : gloss({ color: INK, roughness: 0.24, envMap: darkroom(r, 0.8) });
    this.second = dark ? gloss({ color: LIME, roughness: 0.32, envMapIntensity: 0.95, emissive: LIME, emissiveIntensity: 0.1 }) : this.main;
    const sun = new DirectionalLight('#fffaf0', 2.2), c = sun.shadow.camera;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    sun.position.set(-4, 5, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 6;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-6, 6, 4, -4, 1, 24];
    const wall = new Mesh(new PlaneGeometry(60, 40), new ShadowMaterial({ color: SHADE[this.tone], opacity: dark ? 0.6 : 0.28 }));
    wall.position.z = -0.75;
    wall.receiveShadow = true;
    this.words = new Words(this.set, (_, i) => (i === 1 ? this.second : this.main));
    this.scene.add(sun, new HemisphereLight('#ffffff', GROUND[this.tone], dark ? 0.2 : 1), wall, this.words.group);
    this.say(this.first, this.ratio);
  }
  /** `ratio`: the box it should fill, wide to tall. */
  say(s: string, ratio = this.ratio): void {
    this.ratio = ratio;
    if (!this.set) return void (this.first = s);
    const want = s.toUpperCase().replace(/[’‘]/g, "'").replace(/[^A-Z0-9$,.&'\-!+? ]/g, '').replace(/\s+/g, ' ').trim() || this.first;
    const now = lines(want, this.set, ratio);
    if (now.join('/') === this.said) return;
    const old = this.words.letters.map((l) => l.ch), fresh = !this.said;
    this.said = now.join('/');
    this.words.put(now);
    this.words.letters.forEach((l, i) => ((l.mesh.castShadow = l.mesh.receiveShadow = true), !fresh && old[i] !== l.ch && (l.turn = -Math.PI * 0.55)));
  }
  /** The shape of the room it needs, wide to tall. */
  get fit(): number {
    return (this.words.w + 0.25) / (this.words.h + 0.3);
  }
  wave(): void {
    this.born = -2;
  }
  tap(x: number, y: number): boolean {
    this.ray.setFromCamera(new Vector2(x, y), this.cam);
    const hit = this.ray.intersectObjects(this.words.letters.map((l) => l.mesh))[0], l = hit && this.words.letters.find((q) => q.mesh === hit.object);
    if (l) l.turn -= Math.PI * 2;
    return !!l;
  }
  update(n: Now): void {
    // From further off for a long name: up close its first and last letters are pulled out of shape
    const W = this.words, tan = Math.min(0.231, (0.42 * n.h) / n.w), fov = (Math.atan(tan) * 360) / Math.PI, q = n.seat ?? { x: 0.5, y: 0.5, w: 0.86, h: 0.8 };
    if (this.born === -2) this.born = n.t;
    const far = Math.max((W.w + 0.25) / (2 * tan * (n.w / n.h) * q.w), (W.h + 0.3) / (2 * tan * q.h)) + 0.3, mid = W.h / 2, turn = Math.min(1, 2.6 / this.fit), yaw = (-0.2 + n.x * 0.16) * turn + Math.sin(n.t * 0.5) * 0.025, up = 0.08 - n.y * 0.06;
    this.frame(n, fov, q.x, q.y);
    this.cam.position.set(Math.sin(yaw) * Math.cos(up) * far, mid + Math.sin(up) * far, Math.cos(yaw) * Math.cos(up) * far);
    this.cam.lookAt(0, mid, 0);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    const px = new Vector3(n.x, n.y, 0.5).unproject(this.cam).sub(this.cam.position), hit = this.cam.position.clone().addScaledVector(px, -this.cam.position.z / px.z);
    W.letters.forEach((l, i) => {
      if (this.born >= 0 && n.t - this.born > 0.1 + i * 0.08 && !(l.spin & 1)) (l.spin |= 1), (l.turn -= Math.PI * 2);
      l.vx += (-l.turn * 26 - l.vx * 7.2) * n.dt;
      l.turn += l.vx * n.dt;
      const dx = l.x - hit.x, dy = l.y - hit.y, near = Math.exp(-(dx * dx + dy * dy) * 0.9) * n.on, e = 1 - Math.exp(-n.dt * 9);
      l.ay += (clamp(-dx, -1, 1) * near * 0.6 - l.ay) * e;
      l.ax += (clamp(dy, -1, 1) * near * 0.35 - l.ax) * e;
      l.pivot.rotation.set(l.ax, l.turn + l.ay + Math.sin(n.t * 0.9 + i * 0.8) * 0.045, 0);
      l.pivot.position.z = near * 0.22;
    });
    for (const m of [this.main, this.second]) m.envMapRotation.set(n.y * 0.12, Math.sin(n.t * 0.22) * 0.5 + n.x * 0.4, 0);
  }
}
