/** The fourth world, for Samp Hair & Spa: a river of glossy hair, a hair dryer riding it, and the salon's real website blown
 *  in like silk. */
import { DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type WebGLRenderer } from 'three';
import { World, backdrop, clamp, dice, dress, flat, gloss, mix, model, outCubic, picture, ramp, shaded, studio, type Now } from './kit';
import { Screen } from './screen';
import dryerUrl from '../assets/film/dryer.bin?url';
import siteUrl from '../assets/film/sites/samp.webp?url';

export class HairWorld extends World {
  private bg = backdrop('c = mix(low, mid, smoothstep(0.0, 0.7, p.y)); float d = length((p - vec2(0.12, 0.95)) * vec2(asp * 0.7, 1.0)); c = mix(c, pink, 0.85 * exp(-d * 1.9)); d = length((p - vec2(0.95, 0.15)) * vec2(asp * 0.7, 1.0)); c = mix(c, rose, 0.55 * exp(-d * 2.2));', {
    low: { value: flat('#fdf1ea') }, mid: { value: flat('#fbe3df') }, pink: { value: flat('#f3a9c4') }, rose: { value: flat('#f6bfa8') },
  });
  private hair!: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private wind!: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private dryer!: Group;
  private rig = new Group();
  private site!: Screen;

  async load(r: WebGLRenderer): Promise<void> {
    const [m, site] = await Promise.all([model(dryerUrl), picture(siteUrl)]);
    this.scene.environment = studio(r, {
      top: '#ffe6ef', mid: '#f7cdd6', low: '#f0b9a6', power: 0.8,
      panels: [{ at: [-10, 12, 9], size: [13, 5], c: '#ffffff', power: 10 }, { at: [14, 5, 6], size: [2.4, 14], c: '#ffffff', power: 9 }, { at: [0, -10, 10], size: [16, 5], c: '#e5488f', power: 1.4 }, { at: [-15, 0, 3], size: [3, 12], c: '#3a1836', power: 1 }, { at: [5, 2, 18], size: [10, 5], c: '#3a1836', power: 1 }],
    });
    const sun = new DirectionalLight('#fff3ea', 2.2);
    sun.position.set(-5, 9, 9);
    this.scene.add(this.bg, sun, new HemisphereLight('#ffeef3', '#f3c0b4', 0.8));
    const std = (color: string, roughness: number, metalness = 0) => shaded(new MeshStandardMaterial({ color, roughness, metalness, side: DoubleSide }));
    this.dryer = dress(m, { shell: shaded(gloss({ color: '#c2186f', roughness: 0.28, clearcoatRoughness: 0.03 })), metal: std('#f6e3d4', 0.14, 1), dark: std('#150a14', 0.6), dark2: std('#241022', 0.36) });
    this.rig.add(this.dryer);
    this.hair = this.strands(this.fine ? 1500 : 760);
    this.wind = this.gusts(26);
    // Blown silk: strong folds near the start, almost still at the end
    this.site = new Screen(site, `float e = 1.0 - uv.x; q.z += k * (sin(uv.x * 7.0 + uv.y * 2.2 + t * 4.6) * 0.17 + sin(uv.x * 13.0 - uv.y * 3.0 + t * 6.3) * 0.05); q.y += k * sin(uv.x * 5.0 + t * 3.8) * 0.09; q.x *= 1.0 - k * 0.16;
      q.z += sin(uv.x * 3.4 + t * 1.3 + uv.y) * 0.022;`, '#3a1836', [90, 44]);
    this.scene.add(this.hair, this.rig, this.wind, this.site);
  }
  /** One strand is a thin ribbon along a path; each instance is a strand with its own place in the lock. */
  private strands(n: number): Mesh<InstancedBufferGeometry, ShaderMaterial> {
    const q = new PlaneGeometry(1, 1, 84, 1), g = new InstancedBufferGeometry(), r = dice(77), of = new Float32Array(n * 4);
    g.index = q.index;
    g.setAttribute('position', q.getAttribute('position'));
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      of.set([Math.cos(a) * d, Math.sin(a) * d, r(), r()], i * 4);
    }
    g.setAttribute('of', new InstancedBufferAttribute(of, 4));
    g.instanceCount = n;
    const m = new Mesh(g, new ShaderMaterial({
      side: DoubleSide, toneMapped: false,
      uniforms: { t: { value: 0 }, lift: { value: 0 }, thick: { value: 1 }, blow: { value: new Vector3(3, 0, 0) }, sweep: { value: 0 }, tall: { value: 0 }, drop: { value: new Vector2(1.6, 0.2) } },
      vertexShader: `attribute vec4 of; uniform float t, lift, thick, sweep, tall; uniform vec2 drop; uniform vec3 blow; varying vec3 vT, vV; varying float vR, vS, vD, vSide;
        vec3 path(float s){ float x = mix(15.0, -15.0, s), w = mix(1.0, 0.62, tall); vec2 v = of.xy; float a = s * 4.4 + t * 0.10 + 0.6; float ca = cos(a), sa = sin(a); v = mat2(ca, -sa, sa, ca) * v;
          float open = 1.0 + 0.55 * sin(s * 5.0 + 1.2 + t * 0.21) * sin(s * 2.3 - 0.4); float near = exp(-pow((x - blow.x + 2.2) * 0.26, 2.0));
          vec3 p = vec3(x, 0.0, -2.6);
          p.y = sin(s * 5.3 - t * 0.42 + 0.5) * 1.15 * w + sin(s * 9.6 - t * 0.75 + of.y * 1.2) * 0.34 + lift - (1.0 - tall) * drop.y * pow(max(0.0, drop.x - x), 2.0) + near * (0.9 + 0.35 * sin(t * 2.3 + of.x * 3.0));
          p.z += cos(s * 4.2 - t * 0.35) * 1.3;
          p.yz += v * vec2(1.2, 1.1) * thick * open * w * (1.0 + near * 0.5 + sweep * 1.4);
          // Loose ends and small waves that belong to the strand itself
          p.y += sin(s * 23.0 + of.z * 6.3 - t * 1.5) * 0.05 * (0.4 + of.z) + sin(s * 41.0 + of.w * 40.0 - t * 2.3) * 0.016 + step(0.955, of.w) * sin(s * 7.0 + of.z * 20.0 - t * 0.9) * 0.85;
          p.z += cos(s * 27.0 + of.w * 9.0 - t * 1.3) * 0.05; return p; }
        void main(){ float s = position.x + 0.5; vec3 p = path(s), q = path(s + 0.004); vec4 m = modelViewMatrix * vec4(p, 1.0), k = modelViewMatrix * vec4(q, 1.0); vec3 T = normalize(k.xyz - m.xyz), V = normalize(-m.xyz), B = normalize(cross(T, V));
          m.xyz += B * position.y * 2.0 * mix(0.011, 0.030, of.z) * (1.0 + 0.5 * tall); vSide = position.y * 2.0; vT = T; vV = V; vR = length(of.xy); vS = s; vD = of.w; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec3 vT, vV; varying float vR, vS, vD, vSide; uniform float t;
        void main(){ vec3 T = normalize(vT), V = normalize(vV), L = normalize(vec3(-0.35, 0.85, 0.5)); float sh = vD * 0.10 - 0.05;
          vec3 B = normalize(cross(T, V)), N = normalize(cross(B, T) + B * vSide * 0.75); vec3 H = normalize(L + V);
          float th = dot(normalize(T + N * sh), H), s1 = pow(sqrt(max(1.0 - th * th, 0.0)), 120.0); th = dot(normalize(T + N * (sh - 0.16)), H); float s2 = pow(sqrt(max(1.0 - th * th, 0.0)), 26.0);
          float lit = clamp(dot(N, L) * 0.5 + 0.55, 0.0, 1.0), in_ = smoothstep(0.1, 0.95, vR);
          vec3 root = vec3(0.115, 0.045, 0.115), tone = mix(vec3(0.34, 0.12, 0.20), vec3(0.55, 0.23, 0.25), vD); vec3 c = mix(root, tone, lit * (0.25 + 0.75 * in_));
          c += vec3(1.0, 0.80, 0.78) * s1 * 0.72 * (0.35 + 0.65 * in_) + vec3(0.98, 0.42, 0.52) * s2 * 0.42 * (0.3 + 0.7 * in_); gl_FragColor = vec4(c, 1.0); }`,
    }));
    m.frustumCulled = false;
    return m;
  }
  /** Air: thin bright lines out of the nozzle. */
  private gusts(n: number): Mesh<InstancedBufferGeometry, ShaderMaterial> {
    const q = new PlaneGeometry(1, 1, 30, 1), g = new InstancedBufferGeometry(), r = dice(5), of = new Float32Array(n * 4);
    g.index = q.index;
    g.setAttribute('position', q.getAttribute('position'));
    for (let i = 0; i < n * 4; i++) of[i] = r();
    g.setAttribute('of', new InstancedBufferAttribute(of, 4));
    g.instanceCount = n;
    const m = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { t: { value: 0 }, a: { value: 1 } },
      vertexShader: `attribute vec4 of; uniform float t; varying float vA, vE; void main(){ float life = fract(t * (0.55 + of.z * 0.5) + of.w), s = position.x + 0.5, x = life * 9.0 + s * (0.6 + of.z * 1.8); float o = 0.25 + x * 0.17;
        vec3 p = vec3(3.4 + x, (of.x - 0.5) * 2.0 * (0.8 + x * 0.24) + sin(x * 1.3 + of.w * 9.0 + t * 3.0) * 0.10 * x * 0.4 + position.y * 0.036, (of.y - 0.5) * 0.7 * o); vA = sin(life * 3.1416) * smoothstep(0.0, 0.4, s) * smoothstep(1.0, 0.7, s); vE = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: 'uniform float a; varying float vA, vE; void main(){ gl_FragColor = vec4(1.0, 0.98, 0.97, vA * a * 0.75); }',
    }));
    m.frustumCulled = false;
    return m;
  }
  update(n: Now): void {
    const { t, p, tall } = n, wide = this.wide(n), come = outCubic(n.come), go = n.go, U = this.bg.material.uniforms;
    U.t.value = t;
    U.asp.value = n.w / n.h;
    const [fov, mid] = this.beneath(n, 34, { y: 0.607, w: 0.315 * this.site.ratio, h: 0.315 });
    this.frame(n, fov, 0.5, mid);
    this.cam.position.set(n.x * 0.4, n.y * 0.3, 17.5 - ramp(0, 0.6, go) * 5);
    this.cam.rotation.set(n.y * 0.01, -n.x * 0.02, 0);
    this.cam.updateProjectionMatrix();
    this.cam.updateMatrixWorld();
    const b = ramp(0.42, 0.78, p);
    // The dryer rides at the right, nose up to the left, then swings away up to the corner still blowing at the site
    const X = tall ? 0.75 : 4.5 * wide + 0.6, Y = tall ? -2.6 : -0.55;
    this.rig.position.set(mix(X + (1 - come) * 7, tall ? 1.6 : 7.7, b), mix(Y - (1 - come) * 3, tall ? -3.7 : 2.55, b) + Math.sin(t * 0.9) * 0.12, mix(1.2, tall ? 1.6 : 1.5, b));
    this.rig.rotation.set(0.16 + n.y * 0.08, Math.PI + mix(0.42, 0.62, b) + n.x * 0.16 + Math.sin(t * 0.6) * 0.03, mix(-0.24, tall ? -0.75 : 0.42, b) + (1 - come) * 0.9 + Math.sin(t * 0.75) * 0.025);
    this.rig.scale.setScalar(mix(tall ? 0.52 : 0.8, tall ? 0.42 : 0.66, b));
    // Close to, a breath of air pushes it back a little
    const V = this.hair.material.uniforms;
    V.t.value = t * 1.15 + p * 2.2 + go * 4;
    V.lift.value = mix(tall ? -0.75 : 1.5, tall ? -4.1 : 1.15, b) - ramp(0.1, 0.8, go) * 2.6 + (1 - come) * 3;
    V.tall.value = tall ? 1 : 0;
    V.drop.value.set(mix(1.6, 2.7, b), mix(0.2, 0.34, b));
    V.thick.value = mix(1.12, 0.95, b);
    V.sweep.value = ramp(0, 0.6, go);
    V.blow.value.set(this.rig.position.x - 1, 0, 0);
    this.wind.position.copy(this.rig.position);
    this.wind.quaternion.copy(this.rig.quaternion);
    this.wind.scale.copy(this.rig.scale);
    this.wind.material.uniforms.t.value = t;
    this.wind.material.uniforms.a.value = come * (1 - ramp(0, 0.3, go));

    const out = ramp(0.44, 0.88, p), H = tall ? 3.2 : 5.0, home = new Vector3(tall ? 0 : 3.35 * wide, tall ? -1.0 : -0.45, 2.2), from = new Vector3(this.rig.position.x - 2.6, this.rig.position.y + 0.4, 0.5);
    this.site.visible = p > 0.44;
    this.site.position.lerpVectors(from, home, outCubic(out));
    this.site.position.y += Math.sin(out * Math.PI) * 0.9;
    this.site.rotation.set(n.y * 0.05, mix(-1.1, tall ? 0 : -0.12, out) + n.x * 0.1, mix(0.9, 0.012, out));
    this.site.scale.setScalar(H * mix(0.12, 0.92, outCubic(out)));
    this.site.material.uniforms.t.value = t;
    this.site.material.uniforms.k.value = (1 - ramp(0.45, 1, out)) * 1.15 + 0.02;
    this.site.material.uniforms.a.value = ramp(0, 0.08, out);
  }
}
