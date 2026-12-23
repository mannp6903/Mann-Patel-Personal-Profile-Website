/** The first world: Mann's logo, in its own colours and its own black, standing on polished stone. The first Λ is a doorway:
 *  its opening shows the sky of the next world, and scrolling flies through it. A visitor who types their business's name
 *  sees that built here instead. */
import {
  BufferAttribute, BufferGeometry, DirectionalLight, Group, Mesh, PCFShadowMap, PlaneGeometry, Raycaster, ShaderMaterial, Vector2, Vector3,
  type MeshPhysicalMaterial, type Texture, type WebGLRenderer,
} from 'three';
import { CREAM, INK, LIME, World, backdrop, clamp, darkroom, flat, gloss, inCubic, mix, model, ramp, type Model, type Now } from './kit';
import { Logo, Words, lines, type Letter } from './letters';
import logoUrl from '../assets/film/logo.bin?url';
import typeUrl from '../assets/film/type.bin?url';

export class NameWorld extends World {
  private logo!: Logo;
  private block!: Logo | Words;
  private more: Promise<Model> | null = null;
  private cream!: MeshPhysicalMaterial;
  private lime!: MeshPhysicalMaterial;
  private bg = backdrop('float d = length((p - vec2(0.5, 0.60)) * vec2(asp * 0.5, 1.0)); c = mix(lit, base, smoothstep(0.0, 0.78, d));', { lit: { value: flat('#24251f') }, base: { value: flat(INK) } });
  /** What is seen through the Λ: the next world, drawn at the same time. */
  readonly door: Mesh<BufferGeometry, ShaderMaterial> = new Mesh(new BufferGeometry(), new ShaderMaterial({
    uniforms: { map: { value: null as Texture | null }, size: { value: new Vector2(1, 1) }, a: { value: 0 }, wide: { value: 0 } }, transparent: true, toneMapped: false,
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform vec2 size; uniform float a, wide; void main(){ gl_FragColor = vec4(texture2D(map, gl_FragCoord.xy / size).rgb * mix(a, 1.0, wide), mix(1.0, a, wide)); }',
  }));
  /** The same letters upside down under the floor: the polish. */
  private under = new Group();
  // It takes the backdrop's own colour, so there is no line where the two meet
  private floor = new Mesh(new PlaneGeometry(60, 40), new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { base: { value: flat(INK) }, lit: { value: flat('#24251f') }, size: { value: new Vector2(1, 1) } },
    vertexShader: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 base, lit; uniform vec2 size; varying vec3 q; void main(){ vec2 p = gl_FragCoord.xy / size; float d = length((p - vec2(0.5, 0.60)) * vec2(size.x / size.y * 0.5, 1.0));
      gl_FragColor = vec4(mix(lit, base, smoothstep(0.0, 0.78, d)), mix(0.66, 1.0, smoothstep(0.02, 0.42, length(q.xy * vec2(0.1, 0.24))))); }`,
  }));
  private ray = new Raycaster();
  private born = -1;
  private gate = new Vector3();
  private said = '';

  async load(r: WebGLRenderer): Promise<void> {
    const set = await model(logoUrl);
    this.scene.environment = darkroom(r);
    this.cream = gloss({ color: CREAM, roughness: 0.36, envMapIntensity: 0.95 });
    this.lime = gloss({ color: LIME, roughness: 0.32, envMapIntensity: 0.95, emissive: LIME, emissiveIntensity: 0.1 });
    const sun = new DirectionalLight('#fffaf0', 2.1), side = new DirectionalLight('#dfe8ff', 0.7), c = sun.shadow.camera;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.012;
    sun.position.set(-4.2, 6.2, 6.4);
    side.position.set(6, 1, 3);
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-4, 4, 4, -3, 1, 20];
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.renderOrder = 1;
    this.under.scale.y = -1;
    this.scene.add(this.bg, sun, side, this.under, this.floor);
    this.logo = new Logo(set, (lime) => (lime ? this.lime : this.cream));
    this.show(this.logo);
  }
  private show(b: Logo | Words): void {
    this.block?.group.removeFromParent();
    this.block = b;
    this.scene.add(b.group);
    this.under.clear();
    this.door.removeFromParent();
    this.gate.set(0, b.h / 2, 0);
    for (const l of b.letters) {
      l.mesh.castShadow = l.mesh.receiveShadow = true;
      l.mesh.renderOrder = 2;
      const m = new Group().add(new Mesh(l.mesh.geometry, l.mesh.material));
      m.children[0].position.copy(l.mesh.position);
      m.children[0].scale.copy(l.mesh.scale);
      this.under.add(m);
    }
    const lam = b.letters.find((l) => l.door);
    this.door.geometry.dispose();
    this.door.material.uniforms.wide.value = lam ? 0 : 1;
    this.door.renderOrder = 2;
    if (!lam) {
      // Someone else's name has no Λ: the sky opens behind all of it, and the way through is the gap nearest the middle
      this.door.geometry = new PlaneGeometry(400, 400);
      this.door.position.set(0, 0, -0.9);
      this.scene.add(this.door);
      const gaps = b.letters.flatMap((l, i) => (b.letters[i + 1]?.y === l.y ? [{ x: (l.x + b.letters[i + 1].x) / 2, y: l.y }] : []));
      const g = gaps.sort((p, q) => Math.hypot(p.x, p.y - b.h / 2) - Math.hypot(q.x, q.y - b.h / 2))[0];
      if (g) this.gate.set(g.x, g.y, 0);
      return;
    }
    const [a, z, m, top] = lam.door!;
    this.door.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([a - 0.03, 0, 0, z + 0.03, 0, 0, m, top + 0.05, 0]), 3));
    this.door.position.set(0, -0.5, 0);
    lam.pivot.add(this.door);
    this.gate.set(lam.x + m, lam.y - 0.5 + top * 0.34, 0);
  }
  /** Builds the visitor's own name, or Mann's logo again when there is none. `ratio`: the box it should fill, wide to tall. */
  async say(s: string, ratio: number): Promise<void> {
    const want = s.toUpperCase().replace(/[’‘]/g, "'").replace(/[^A-Z0-9$,.&'\-!+ ]/g, '').replace(/\s+/g, ' ').trim();
    if (want === this.said) return;
    this.said = want;
    if (!want) return this.show(this.logo);
    const set = await (this.more ??= model(typeUrl));
    if (this.said !== want) return;
    const old = this.block instanceof Words ? this.block.letters.map((l) => l.ch) : [], b = new Words(set, (_, i) => (i === 1 ? this.lime : this.cream));
    b.put(lines(want, set, ratio));
    // Letters already standing stay as they are; a new one swings in
    b.letters.forEach((l, i) => old[i] !== l.ch && (l.turn = -Math.PI * 0.55));
    this.show(b);
  }
  tap(x: number, y: number): boolean {
    this.ray.setFromCamera(new Vector2(x, y), this.cam);
    const hit = this.ray.intersectObjects(this.block.letters.map((l) => l.mesh))[0], l = hit && this.block.letters.find((q) => q.mesh === hit.object);
    if (!l) return false;
    l.turn -= Math.PI * 2;
    return true;
  }
  /** For the still picture: on nothing but the page's own black. */
  plain(): void {
    for (const m of [this.bg, this.floor]) m.material.uniforms.lit.value = flat(INK);
  }
  /** Each letter turns once, one after another. */
  wave(): void {
    this.born = -2;
  }
  update(n: Now): void {
    const W = this.block, tall = n.tall, go = n.go, k = inCubic(go) * 0.4 + go * 0.6;
    this.bg.material.uniforms.asp.value = n.w / n.h;
    if (this.born === -2) this.born = n.t;
    // Where the camera stands to see the whole of it
    const fov = tall ? 30 : 26, asp = n.w / n.h, box = n.seat ?? (tall ? { x: 0.5, y: 0.36, w: 0.86, h: 0.5 } : { x: 0.5, y: 0.43, w: 0.86, h: 0.66 }), tan = Math.tan((fov * Math.PI) / 360);
    const far = Math.max(W.w / (2 * tan * asp * box.w), W.h / (2 * tan * box.h)) + 0.4, mid = W.h / 2;
    const sway = 1 - ramp(0, 0.5, go), yaw = (-0.24 + n.x * 0.2) * sway, up = (0.1 - n.y * 0.05) * sway;
    const from = new Vector3(Math.sin(yaw) * Math.cos(up) * far, mid + Math.sin(up) * far, Math.cos(yaw) * Math.cos(up) * far), to = new Vector3(0, mid, 0);
    // Then flies at the opening and through it
    const a = ramp(0, 0.62, go), g = this.gate, close = Math.exp(mix(Math.log(far), Math.log(0.02), k));
    from.lerp(new Vector3(g.x, g.y, close), a);
    to.lerp(g, a);
    this.frame(n, fov, mix(box.x, 0.5, a), mix(box.y, 0.5, a));
    this.cam.near = Math.min(0.05, close * 0.5);
    this.cam.position.copy(from);
    this.cam.lookAt(to);
    this.cam.rotateZ(Math.sin(go * Math.PI) * 0.09);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    this.floor.material.uniforms.size.value.set(n.w * n.dpr, n.h * n.dpr);
    const wide = this.door.material.uniforms.wide.value as number, open = wide ? ramp(0.06, 0.42, go) : ramp(0, 0.14, go);
    this.door.material.uniforms.a.value = open;
    this.under.scale.y = wide ? Math.min(-0.001, ramp(0, 0.06, go) - 1) : -1;
    this.door.visible = go > 0.001;
    // The letters: a wave of turns to say hello, a lean away from the pointer, and upright again to be flown through
    const px = new Vector3(n.x, n.y, 0.5).unproject(this.cam).sub(this.cam.position), hit = this.cam.position.clone().addScaledVector(px, -this.cam.position.z / px.z);
    W.letters.forEach((l: Letter, i) => {
      if (this.born >= 0 && n.t - this.born > 0.15 + i * 0.085 && !(l.spin & 1)) (l.spin |= 1), (l.turn -= Math.PI * 2);
      l.vx += (-l.turn * 26 - l.vx * 7.2) * n.dt;
      l.turn += l.vx * n.dt;
      const dx = l.x - hit.x, dy = l.y - hit.y, near = Math.exp(-(dx * dx + dy * dy) * 0.9) * n.on * (1 - ramp(0, 0.25, go)), e = 1 - Math.exp(-n.dt * 9);
      l.ay += (clamp(-dx, -1, 1) * near * 0.6 - l.ay) * e;
      l.ax += (clamp(dy, -1, 1) * near * 0.35 - l.ax) * e;
      l.pivot.rotation.set(l.ax, l.turn + l.ay, 0);
      l.pivot.position.z = near * 0.22;
      this.under.children[i].position.copy(l.pivot.position);
      this.under.children[i].rotation.copy(l.pivot.rotation);
    });
    for (const m of [this.cream, this.lime]) m.envMapRotation.set(n.y * 0.12, Math.sin(n.t * 0.22) * 0.5 + n.x * 0.4 + go * 1.2, 0);
  }
}
