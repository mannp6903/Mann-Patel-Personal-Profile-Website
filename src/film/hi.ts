/** The last world: Mann, from Mann's own photo, standing between the letters of a very large HI. */
import { DirectionalLight, HemisphereLight, LinearFilter, Mesh, PCFShadowMap, PlaneGeometry, Raycaster, ShaderMaterial, ShadowMaterial, Vector2, type MeshPhysicalMaterial, type WebGLRenderer } from 'three';
import { INK, LIME, World, backdrop, clamp, darkroom, flat, gloss, model, outCubic, picture, ramp, studio, type Now } from './kit';
import { Words } from './letters';
import typeUrl from '../assets/film/type.bin?url';
import mannUrl from '../assets/film/mann.webp?url';

export class HiWorld extends World {
  private bg = backdrop('float d = length((p - vec2(0.7, 0.6)) * vec2(asp * 0.6, 1.0)); c = base + vec3(0.05, 0.03, 0.10) * (1.0 - smoothstep(0.0, 0.8, d));', { base: { value: flat(LIME) } });
  private hi!: Words;
  private ink!: MeshPhysicalMaterial;
  private mann!: Mesh<PlaneGeometry, ShaderMaterial>;
  private ray = new Raycaster();
  private ratio = 1;
  private said = false;

  async load(r: WebGLRenderer): Promise<void> {
    const [set, photo] = await Promise.all([model(typeUrl), picture(mannUrl)]);
    this.scene.environment = studio(r, { top: '#ffffff', mid: '#eef3cf', low: LIME, power: 0.75, panels: [{ at: [-9, 11, 9], size: [13, 4], c: '#ffffff', power: 8 }, { at: [14, 4, 6], size: [2, 14], c: '#ffffff', power: 7 }, { at: [-3, 3, 17], size: [24, 1.6], c: '#ffffff', power: 9, roll: -0.5 }] });
    this.ink = gloss({ color: INK, roughness: 0.24, envMap: darkroom(r, 0.8) });
    const sun = new DirectionalLight('#fffaf0', 2.3), c = sun.shadow.camera;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    sun.position.set(-5, 6, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 6;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-7, 7, 6, -6, 1, 28];
    const wall = new Mesh(new PlaneGeometry(60, 40), new ShadowMaterial({ color: '#4a5a00', opacity: 0.3 }));
    wall.position.z = -1.6;
    wall.receiveShadow = true;
    this.hi = new Words(set, () => this.ink);
    this.hi.put(['HI']);
    for (const l of this.hi.letters) l.mesh.castShadow = l.mesh.receiveShadow = true;
    const im = photo.image as { width: number; height: number };
    this.ratio = im.width / im.height;
    photo.minFilter = LinearFilter;
    // The photo as it is: its own colours, nothing lit or altered
    this.mann = new Mesh(new PlaneGeometry(this.ratio, 1), new ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, uniforms: { map: { value: photo } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 u; void main(){ vec4 c = texture2D(map, u); gl_FragColor = vec4(mix(c.rgb * 12.92, 1.055 * pow(c.rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c.rgb)), c.a); }',
    }));
    this.mann.geometry.translate(0, 0.5, 0);
    this.mann.renderOrder = 5;
    this.scene.add(this.bg, sun, new HemisphereLight('#ffffff', LIME, 1), wall, this.hi.group, this.mann);
  }
  tap(x: number, y: number): boolean {
    this.ray.setFromCamera(new Vector2(x, y), this.cam);
    const hit = this.ray.intersectObjects(this.hi.letters.map((l) => l.mesh))[0], l = hit && this.hi.letters.find((q) => q.mesh === hit.object);
    if (l) l.turn -= Math.PI * 2;
    return !!l;
  }
  update(n: Now): void {
    const { t, dt, tall } = n, come = clamp((n.come - 0.4) / 0.6);
    this.bg.material.uniforms.asp.value = n.w / n.h;
    this.frame(n, 28, tall ? 0.5 : 0.738, 0.5);
    this.cam.position.set(n.x * 0.9, n.y * 0.4, 16);
    this.cam.lookAt(0, 0, 0);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    // The window at z = 0, in the scene's own measure
    const half = Math.tan((28 * Math.PI) / 360) * 16, W = half * 2 * (n.w / n.h), room = tall ? W : W * 0.49;
    const free = tall && n.seat ? n.seat.h * 2 * half : half * 1.12, h = Math.min(tall ? free * 0.94 : half * 1.62, (room * 1.02) / this.ratio), up = outCubic(come), foot = tall && n.seat ? half - (n.seat.y + n.seat.h / 2) * 2 * half : -half;
    // The letters stand either side of the head, drawn apart to make room. Beside the words they start a quarter of the way
    // down, so the menu is clear of them at the very end of Home too, where the footer has pushed all this up
    const [a, b] = this.hi.letters, gap = h * this.ratio * 0.19, s = Math.min(h * (tall ? 0.72 : 0.62), (room * 0.95 - gap * 2) / (a.w + b.w)), y = Math.min(foot - half * 0.03 + h * 0.98 - s * 0.6, tall ? foot + free - s * 1.06 : half * 0.52 - s), mid = ((a.w - b.w) * s) / 2;
    // From the top of the letters to the foot of the photo
    if (tall && n.seat) this.held = { x: 0.5, y: n.seat.y + n.seat.h / 2 - (y + s * 1.03 - foot) / half / 4, w: 1, h: (y + s * 1.03 - foot) / half / 2 };
    this.mann.scale.setScalar(h);
    this.mann.position.set(mid + n.x * -0.12, foot - half * 0.03 - (1 - up) * h * 1.15, 1.4);
    this.hi.group.scale.setScalar(s);
    this.hi.group.position.set(mid, y, 0);
    if (come > 0.55 && !this.said) (this.said = true), (a.turn -= Math.PI * 2), (b.turn += Math.PI * 2);
    if (come < 0.1) this.said = false;
    [a, b].forEach((l, i) => {
      l.vx += (-l.turn * 26 - l.vx * 7.2) * dt;
      l.turn += l.vx * dt;
      const side = i ? 1 : -1, x = side * (gap / s + l.w / 2), pop = outCubic(clamp((come - 0.15 - i * 0.12) / 0.6));
      l.pivot.position.set(x + side * (1 - pop) * 3, 0.5 + Math.sin(t * 1.1 + i * 2) * 0.012, -0.05);
      l.pivot.rotation.set(n.y * -0.08, l.turn + side * -0.1 + n.x * 0.22, side * -0.035 + Math.sin(t * 0.9 + i * 1.7) * 0.02);
    });
  }
}
