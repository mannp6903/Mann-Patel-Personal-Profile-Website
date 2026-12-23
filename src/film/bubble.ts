/** The third world, for Nest & Rest Cleaning: a house kept spotless inside a soap bubble, over a bank of foam. A second
 *  bubble floats the business's real website in, and pops. */
import { BackSide, DirectionalLight, Group, HemisphereLight, InstancedMesh, Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, Vector3, type Mesh, type ShaderMaterial, type WebGLRenderer } from 'three';
import { TAU, World, backdrop, clamp, dice, dress, flat, gloss, mix, model, outCubic, part, picture, ramp, shaded, studio, type Now } from './kit';
import { Screen } from './screen';
import { Bubbles, bubble, foam } from './suds';
import houseUrl from '../assets/film/house.bin?url';
import siteUrl from '../assets/film/sites/nest.webp?url';

const R = 4.15;
export class BubbleWorld extends World {
  private bg = backdrop(
    `c = mix(low, mid, smoothstep(0.0, 0.55, p.y)); c = mix(c, top, smoothstep(0.45, 1.1, p.y)); float d = length((p - vec2(0.66, 0.62)) * vec2(asp, 1.0)); c = mix(c, vec3(1.0), 0.55 * exp(-d * 2.6));
     for (int i = 0; i < 9; i++){ float f = float(i); vec2 q = vec2(fract(sin(f * 12.7) * 43.1) , fract(fract(sin(f * 7.3) * 91.7) + t * (0.004 + 0.002 * f))); float r = 0.05 + 0.11 * fract(sin(f * 3.1) * 17.9), e = length((p - q) * vec2(asp, 1.0)); c = mix(c, vec3(1.0), 0.16 * smoothstep(r, r * 0.8, e) * (0.45 + 0.55 * smoothstep(r * 0.6, r, e))); }`,
    { low: { value: flat('#dff4fb') }, mid: { value: flat('#a9def2') }, top: { value: flat('#6fc0e4') } },
  );
  private home = new Group();
  private house!: Group;
  private skin: Mesh[] = [];
  private small!: Bubbles;
  private suds!: Mesh;
  private site!: Screen;
  private shell!: Mesh;
  private drops!: InstancedMesh;
  private dir = new Vector3(0, 0, -1);

  async load(r: WebGLRenderer): Promise<void> {
    const [m, site] = await Promise.all([model(houseUrl), picture(siteUrl)]);
    this.scene.environment = studio(r, { top: '#bfe6f7', mid: '#eaf7fc', low: '#cfeaf5', power: 0.95, panels: [{ at: [-10, 12, 10], size: [10, 7], c: '#ffffff', power: 6 }, { at: [14, 5, 4], size: [3, 12], c: '#ffffff', power: 4 }] });
    const sun = new DirectionalLight('#fff4e2', 2.5);
    sun.position.set(-6, 8, 9);
    this.scene.add(this.bg, sun, new HemisphereLight('#eaf8ff', '#cfe6ee', 1.1));
    const s = (color: string, roughness = 0.55, more = {}) => shaded(new MeshStandardMaterial({ color, roughness, ...more }));
    this.house = dress(m, {
      wall: s('#fff0d2', 0.6), trim: s('#ffffff', 0.4), navy: s('#123a7a', 0.45), teal: shaded(gloss({ color: '#0f8f8c', roughness: 0.35 })), teal2: s('#0b7a78', 0.45), snow: s('#ffffff', 0.62), stone: s('#ccd5db', 0.7), brick: s('#b9593f', 0.75),
      mortar: s('#e6d9cf', 0.8), glass: shaded(new MeshPhysicalMaterial({ color: '#2f6f9e', roughness: 0.06, metalness: 0.1, clearcoat: 1, emissive: '#ffd98a', emissiveIntensity: 0.25 })), metal: s('#e9edf0', 0.2, { metalness: 1 }), tree: s('#1e7a57', 0.6), bark: s('#7a5236', 0.8), wood: s('#d9a566', 0.6),
      yellow: shaded(gloss({ color: '#ffc62e', roughness: 0.35 })), suds: s('#ffffff', 0.25),
    });
    this.house.position.y = -1.42;
    this.skin = [bubble(BackSide), bubble()];
    this.skin.forEach((b, i) => (b.scale.setScalar(R), (b.renderOrder = i ? 5 : 1)));
    this.home.add(this.house, ...this.skin);
    this.small = new Bubbles(56, { x: 9.5, y0: -7, y1: 7.5, z0: -7, z1: 5 });
    this.small.renderOrder = 6;
    // Rows of foam, the front ones lower; and more under them for the tallest windows
    this.suds = foam(620, (i, q) => {
      if (i >= 430) return [(q() - 0.5) * 22, -7.4 - q() * 4.6, 6.4 + q() * 1.4, 0.45 + q() ** 1.6 * 0.95];
      const row = (i % 5) / 4, x = (q() - 0.5) * 34, z = mix(-5, 6, row) + q() * 1.6, heap = Math.sin(x * 0.55 + row * 4) * 0.4 + Math.sin(x * 1.3 + row * 9) * 0.22;
      return [x, -5.9 - row * 0.62 + heap + q() * 0.75, z, 0.32 + q() ** 1.6 * 0.95];
    });
    this.site = new Screen(site, 'float e = (uv.x - 0.5) * 2.0; q.z += k * (0.16 * (1.0 - e * e) + sin(t * 1.4 + uv.x * 4.0) * 0.012);', '#123a7a');
    this.shell = bubble();
    this.shell.renderOrder = 7;
    this.drops = new InstancedMesh(new SphereGeometry(0.05, 10, 8), new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.85 }), 60);
    this.drops.frustumCulled = false;
    this.scene.add(this.home, this.small, this.suds, this.site, this.shell, this.drops);
  }
  /** The screen's bubble bursts: drops fly out from its edge. */
  private burst(at: Vector3, r: number, k: number): void {
    const q = dice(4), m = new Matrix4();
    this.drops.visible = k > 0 && k < 1;
    if (!this.drops.visible) return;
    for (let i = 0; i < this.drops.count; i++) {
      const a = q() * TAU, z = q() * 2 - 1, h = Math.sqrt(1 - z * z), d = r * (1 + outCubic(k) * (0.25 + q() * 0.6)), s = (0.4 + q() * 1.5) * (1 - k);
      this.drops.setMatrixAt(i, m.makeScale(s, s, s).setPosition(at.x + Math.cos(a) * h * d, at.y + Math.sin(a) * h * d - k * k * 1.6, at.z + z * d));
    }
    this.drops.instanceMatrix.needsUpdate = true;
  }
  tap(x: number, y: number): boolean {
    const d = new Vector3(x, y, 0.5).unproject(this.cam).sub(this.cam.position).normalize();
    return this.small.hit(this.cam.position, d);
  }
  /** Where the big bubble is on the window (0–1), for the pop into the next world. */
  heart(): [number, number] {
    const v = this.home.position.clone().project(this.cam);
    return [v.x * 0.5 + 0.5, v.y * 0.5 + 0.5];
  }
  update(n: Now): void {
    const { t, p, tall } = n, wide = this.wide(n), come = n.come, go = n.go, U = this.bg.material.uniforms;
    U.t.value = t;
    U.asp.value = n.w / n.h;
    const [fov, mid] = this.beneath(n, 34, { y: 0.606, w: 0.31 * this.site.ratio, h: 0.31 });
    this.frame(n, fov, 0.5, mid);
    const near = ramp(0, 0.42, go), b = ramp(0.4, 0.78, p);
    // The house on the right; then it drifts up and back, and the site takes its place
    const X = tall ? 0 : 3.35 * wide, Y = tall ? -1.0 : 0.35, S = tall ? 0.62 : 0.94;
    const at = new Vector3(mix(X, tall ? 1.1 : 5.9, b), mix(Y, tall ? -6.4 : 2.0, b) + Math.sin(t * 0.8) * 0.12, mix(0, tall ? -5 : -6, b));
    // Leaving: the camera goes into the big bubble
    at.lerp(new Vector3(0, 0, 0), near);
    this.home.position.copy(at);
    this.home.scale.setScalar(mix(mix(S, S * 0.9, b), 1.25, near));
    this.house.rotation.y = -0.62 + Math.sin(t * 0.24) * 0.22 + p * 0.9 + n.x * 0.35 + (1 - come) * 1.6;
    this.house.rotation.x = n.y * -0.05;
    this.cam.position.set(n.x * 0.35, 0.35 + n.y * 0.25 + (1 - come) * -1.2, mix(17.5, 6.2, near));
    this.cam.rotation.set(-0.012 + n.y * 0.01, -n.x * 0.02, 0);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    for (const s of this.skin) {
      (s.material as ShaderMaterial).uniforms.t.value = t;
      (s.material as ShaderMaterial).uniforms.wob.value = 0.012 + (1 - come) * 0.03;
      s.rotation.y = t * 0.05;
    }
    this.suds.position.y = mix(13, tall ? 1.0 : 0.7, outCubic(come)) - near * 1.5 - (tall ? 0.4 : 0);
    ((this.suds.material as ShaderMaterial).uniforms.t.value = t);
    this.dir.set(n.x, n.y, 0.5).unproject(this.cam).sub(this.cam.position).normalize();
    // Gone before they reach the words
    const clear = tall && n.seat ? 1 - n.seat.y + n.seat.h / 2 : 0.9, up = (y: number) => ((y - part.y) / part.w) * 2 - 1;
    this.small.material.uniforms.top.value.set(up(clear - 0.09), up(clear - 0.02));
    this.small.step(t, n.dt, this.cam.position, this.dir, n.on);

    const out = ramp(0.36, 0.74, p), H = tall ? 3.2 : 5.0, home = new Vector3(tall ? 0 : 3.35 * wide, tall ? -0.95 : -0.05, 0.6), r = (Math.hypot(H, H * this.site.ratio) / 2) * 1.03;
    this.site.visible = p > 0.34;
    this.site.position.lerpVectors(new Vector3(home.x + (tall ? 0.5 : 2.5), -12.5, 1.5), home, out);
    this.site.position.y += Math.sin(t * 0.9) * 0.08;
    this.site.rotation.set(n.y * 0.05 + (1 - out) * 0.3, mix(0.8, tall ? 0 : -0.13, out) + n.x * 0.1, mix(-0.35, 0.012, out));
    this.site.scale.setScalar(H);
    this.site.material.uniforms.t.value = t;
    this.site.material.uniforms.a.value = 1 - ramp(0.05, 0.3, go);
    const pop = clamp((p - 0.8) / 0.14);
    this.shell.visible = this.site.visible && pop < 0.55;
    this.shell.position.copy(this.site.position);
    this.shell.scale.setScalar(r * (1 + pop * 0.25));
    const V = (this.shell.material as ShaderMaterial).uniforms;
    V.t.value = t + 9;
    V.wob.value = 0.018;
    V.burst.value = clamp(pop / 0.5);
    this.burst(this.site.position, r, pop);
  }
}
