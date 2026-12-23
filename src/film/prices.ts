/** The fifth world: the price of the chosen package, as large numbers on a turning lime disc. */
import { Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, LatheGeometry, Mesh, PCFShadowMap, PlaneGeometry, ShadowMaterial, Vector2, type MeshPhysicalMaterial, type WebGLRenderer } from 'three';
import { CREAM, INK, LIME, World, backdrop, clamp, darkroom, flat, gloss, mix, model, outCubic, ramp, studio, type Model, type Now } from './kit';
import { Words } from './letters';
import typeUrl from '../assets/film/type.bin?url';

const R = 3.5;
export class PricesWorld extends World {
  private bg = backdrop('float d = length((p - vec2(0.68, 0.56)) * vec2(asp * 0.7, 1.0)); c = mix(vec3(1.0), base, smoothstep(0.0, 0.85, d));', { base: { value: flat('#e9e7df') } });
  private set!: Model;
  private big!: Words;
  private sub!: Words;
  private ink!: MeshPhysicalMaterial;
  private lime!: MeshPhysicalMaterial;
  private table = new Group();
  private stand = new Group();
  private said = '$0';
  private next: { text: string; sub: string } | null = null;
  private left = 0;
  private born = 0;
  /** Set on by the page: the price to show, and a word or two under it. */
  first = { text: '$1,290', sub: '' };

  async load(r: WebGLRenderer): Promise<void> {
    this.set = await model(typeUrl);
    this.scene.environment = studio(r, {
      top: '#ffffff', mid: '#d9d7cf', low: '#8b8a84', power: 0.8,
      panels: [{ at: [-9, 12, 9], size: [14, 4], c: '#ffffff', power: 9 }, { at: [14, 5, 6], size: [2, 14], c: '#ffffff', power: 8 }, { at: [-15, 3, 3], size: [2, 14], c: '#ffffff', power: 5 }, { at: [-2, 2.6, 17], size: [24, 1.4], c: '#ffffff', power: 8, roll: -0.5 }, { at: [0, -9, 9], size: [18, 6], c: LIME, power: 1.6 }],
    });
    this.ink = gloss({ color: INK, roughness: 0.24, envMap: darkroom(r, 0.8) });
    this.lime = gloss({ color: LIME, roughness: 0.4, clearcoatRoughness: 0.06, emissive: LIME, emissiveIntensity: 0.12 });
    const sun = new DirectionalLight('#fffaf0', 2.6), c = sun.shadow.camera;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    sun.position.set(-4.5, 9, 6.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-6, 6, 6, -5, 1, 24];
    // The disc: a rounded edge, and marks round its rim so its turning shows
    const e = 0.09, T = 0.42, prof = [new Vector2(0, 0), new Vector2(R - e, 0)];
    for (let i = 0; i <= 8; i++) prof.push(new Vector2(R - e + Math.sin((i / 8) * Math.PI * 0.5) * e, -e + Math.cos((i / 8) * Math.PI * 0.5) * e));
    for (let i = 0; i <= 8; i++) prof.push(new Vector2(R - e + Math.cos((i / 8) * Math.PI * 0.5) * e, -T + e - Math.sin((i / 8) * Math.PI * 0.5) * e));
    prof.push(new Vector2(0, -T));
    const disc = new Mesh(new LatheGeometry(prof.reverse(), 160), this.lime), base = new Mesh(new CylinderGeometry(R * 0.93, R * 0.93, 0.3, 120), this.ink);
    base.position.y = -T - 0.15;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2, m = new Mesh(new CylinderGeometry(i % 5 ? 0.025 : 0.05, i % 5 ? 0.025 : 0.05, 0.012, 14), this.ink);
      m.position.set(Math.cos(a) * (R - 0.27), 0.002, Math.sin(a) * (R - 0.27));
      this.table.add(m);
    }
    const ground = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ color: '#3a382f', opacity: 0.3 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -T - 0.3;
    this.table.add(disc, base);
    for (const m of [disc, base, ground]) m.receiveShadow = true;
    disc.castShadow = base.castShadow = true;
    this.stand.add(this.table);
    this.scene.add(this.bg, sun, new HemisphereLight('#ffffff', CREAM, 0.9), ground, this.stand);
    this.big = new Words(this.set, () => this.ink);
    this.sub = new Words(this.set, () => this.ink);
    this.stand.add(this.big.group, this.sub.group);
    this.build(this.first, false);
  }
  private build(q: { text: string; sub: string }, swing = true): void {
    this.said = q.text + q.sub;
    this.big.put([q.text]);
    this.sub.put(q.sub ? [q.sub] : ['']);
    for (const l of [...this.big.letters, ...this.sub.letters]) (l.mesh.castShadow = l.mesh.receiveShadow = true), swing && (l.turn = Math.PI * 0.5);
  }
  /** The shape of the room it needs, wide to tall. */
  fit = 7.5 / 4.5;
  private mid = 1.05;
  private boxed = false;
  /** On nothing but the page's own paper: it stands in a box among the words. */
  plain(): void {
    this.bg.visible = false;
    this.fit = 7.9 / 5.5;
    this.boxed = true;
    this.scene.background = new Color(CREAM);
  }
  /** Turns the numbers over to another price. */
  show(text: string, sub = ''): void {
    if (!this.set) return void (this.first = { text, sub });
    if (this.said === text + sub && !this.next) return;
    if (!this.next) this.left = 0;
    this.next = { text, sub };
  }
  update(n: Now): void {
    const { t, tall, go, dt } = n, come = outCubic(n.come), wide = clamp((n.w / n.h - 0.6) / 1.1), U = this.bg.material.uniforms;
    U.asp.value = n.w / n.h;
    const dive = ramp(0, 0.5, go), d = dive * dive * (0.6 + 0.4 * dive);
    // Out with the old number edge-on, in with the new one
    if (this.next && (this.left += dt) > 0.2) {
      this.build(this.next);
      this.next = null;
      this.born = t;
    }
    const all = [...this.big.letters, ...this.sub.letters];
    all.forEach((l, i) => {
      if (this.next) return void ((l.turn += (-Math.PI * 0.5 - l.turn) * (1 - Math.exp(-dt * 16))), (l.vx = 0), (l.pivot.rotation.y = l.turn));
      if (t - this.born > i * 0.035) (l.vx += (-l.turn * 95 - l.vx * 11) * dt), (l.turn += l.vx * dt);
      l.pivot.rotation.y = l.turn;
    });
    const has = this.sub.letters.length > 0, H = Math.min(2.5, 6.1 / this.big.w), h = 0.62, top = has ? h + 0.24 : 0;
    this.big.group.scale.setScalar(H);
    this.big.group.position.set(0, top + (1 - come) * 7, has ? -0.15 : 0);
    this.sub.group.scale.setScalar(h);
    this.sub.group.position.set(0, (1 - come) * 9, 0.25);
    // In a box it stands in the very middle: a price with a second line is taller
    if (this.boxed) this.mid += ((top + H - 1.5) / 2 - this.mid) * (this.said && this.mid !== 1.05 ? 1 - Math.exp(-dt * 6) : 1);
    this.table.rotation.y = t * 0.18 + n.p * 1.6;
    this.stand.rotation.y = -0.3 + n.x * 0.22 + Math.sin(t * 0.4) * 0.05 + (1 - come) * 1.2;
    this.stand.position.y = (1 - come) * -5;
    // The camera ends by falling onto the disc, until there is nothing but lime
    const q = n.seat ?? { x: tall ? 0.5 : mix(0.5, 0.71, wide), y: tall ? 0.34 : 0.52, w: tall ? 1 : 0.5, h: 0.6 };
    this.frame(n, 30, mix(q.x, 0.5, dive), mix(q.y, 0.5, dive));
    const { mid } = this, far = Math.max(7.5 / (0.536 * (n.w / n.h) * q.w), (7.5 / this.fit / (0.536 * q.h)) * (tall && !this.boxed ? 1.3 : 1)), up = mix(0.24 - n.y * 0.05, 1.35, dive), z = mix(far, 0.8, d);
    if (tall) this.held = { x: q.x, y: q.y, w: 7.5 / (0.536 * (n.w / n.h) * far), h: ((7.5 / this.fit) * 1.3) / (0.536 * far) };
    this.cam.position.set(0, mix(mid, 0.0, d) + Math.sin(up) * z, Math.cos(up) * z + d * 1.7);
    this.cam.lookAt(0, mix(mid, 0, d), d * 1.7);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
  }
}
