/** The second world, for Krish Consultancy: an evening above the clouds. An airliner comes over the camera, banks round, and
 *  tows the client's real website across the sky. */
import {
  AdditiveBlending, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedBufferAttribute, InstancedBufferGeometry, Line, LineBasicMaterial, BufferGeometry, BufferAttribute, Mesh,
  MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Vector3, Vector4, type WebGLRenderer,
} from 'three';
import { TAU, World, backdrop, clamp, dice, dress, flat, gloss, mix, model, outCubic, part, picture, ramp, shaded, studio, type Now } from './kit';
import { Screen } from './screen';
import planeUrl from '../assets/film/plane.bin?url';
import cloudUrl from '../assets/film/clouds.webp?url';
import siteUrl from '../assets/film/sites/krish.webp?url';

/** Where the low sun stands. */
const SUN = new Vector3(0.62, 0.1, -0.78).normalize();
/** How far the clouds run before they come round again. */
const RUN = 150;

export class SkyWorld extends World {
  private bg = backdrop(
    `float y = p.y + lift; c = mix(low, gold, smoothstep(0.04, 0.20, y)); c = mix(c, rose, smoothstep(0.17, 0.33, y)); c = mix(c, blue, smoothstep(0.27, 0.50, y)); c = mix(c, navy, smoothstep(0.42, 0.95, y));
     vec2 s = (p - sun.xy) * vec2(asp, 1.0); float d = length(s); c += vec3(1.0, 0.72, 0.36) * (0.50 * exp(-d * 4.2) + 0.26 * exp(-d * 1.5)); c = mix(c, vec3(1.0, 0.97, 0.86), smoothstep(0.052, 0.046, d));
     vec2 g = floor(p * vec2(asp, 1.0) * 110.0); float r = hash(g); vec2 f = fract(p * vec2(asp, 1.0) * 110.0) - 0.5; c += step(0.985, r) * smoothstep(0.34, 0.0, length(f)) * smoothstep(0.62, 0.95, y) * smoothstep(0.93, 0.90, p.y) * step(1.0, asp) * (0.35 + 0.4 * sin(t * 1.4 + r * 900.0)) ; // no specks among the header's words, nor a phone's
     `,
    { lift: { value: 0 }, sun: { value: new Vector3(0.8, 0.4, 0) }, low: { value: flat('#c97c4a') }, gold: { value: flat('#f3b562') }, rose: { value: flat('#c08a86') }, blue: { value: flat('#34568a') }, navy: { value: flat('#0a1f42') } },
  );
  private plane!: Group;
  private rig = new Group();
  private fans: Mesh[] = [];
  private clouds!: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private site!: Screen;
  private ropes: Line[] = [];
  private lamp!: Mesh;

  async load(r: WebGLRenderer): Promise<void> {
    const [m, sheet, site] = await Promise.all([model(planeUrl), picture(cloudUrl, false), picture(siteUrl)]);
    this.scene.environment = studio(r, {
      top: '#173a6e', mid: '#e0a066', low: '#b98f86', power: 1.5,
      panels: [{ at: [18, 4, -20], size: [9, 9], c: '#ffcf8a', power: 16 }, { at: [-14, 14, 8], size: [16, 5], c: '#cfe0ff', power: 5 }, { at: [6, 3, 18], size: [22, 2.6], c: '#ffe9cc', power: 6 }],
    });
    const sun = new DirectionalLight('#ffc27a', 3.4), fill = new DirectionalLight('#dfe8ff', 2.6);
    sun.position.copy(SUN).multiplyScalar(20).add(new Vector3(0, 5, 6));
    fill.position.set(-7, 5, 14);
    this.scene.add(this.bg, sun, fill, new HemisphereLight('#9dbcf0', '#f0b080', 1.5));
    this.plane = this.dressed(m);
    // The airliner's nose is +x; the rig turns it
    this.rig.add(this.plane);
    this.scene.add(this.rig);
    this.clouds = this.sky(sheet);
    this.scene.add(this.clouds);
    this.site = new Screen(site, `float s = 1.0 - uv.x; float g = smoothstep(0.0, 0.35, s) * (0.35 + 0.65 * s) * k;
      q.z += (sin(s * 7.0 - t * 5.2 + uv.y * 0.9) * 0.085 + sin(s * 12.0 - t * 7.4 - uv.y * 1.6) * 0.022) * g; q.y += sin(s * 5.2 - t * 4.4) * 0.035 * g; q.x += (1.0 - cos(s * 7.0 - t * 5.2)) * 0.012 * g;`, '#0a2147');
    this.scene.add(this.site);
    for (let i = 0; i < 2; i++) {
      const l = new Line(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(24 * 3), 3)), new LineBasicMaterial({ color: '#f6e3c0', transparent: true, opacity: 0.75 }));
      l.frustumCulled = false;
      this.ropes.push(l);
      this.scene.add(l);
    }
  }

  private dressed(m: Awaited<ReturnType<typeof model>>): Group {
    const std = (p: ConstructorParameters<typeof MeshStandardMaterial>[0]) => shaded(new MeshStandardMaterial(p));
    // Windows, doors and the gold line are drawn on the hull by its own coordinates: u from nose to tail, v round it
    const body = shaded(gloss({ color: '#f1f2f4', roughness: 0.34, clearcoatRoughness: 0.08 }), (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; varying float vX;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = uv; vX = position.x;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vH; varying float vX; float lit = 0.0;
          float box(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
          float ink(float d){ return 1.0 - smoothstep(-fwidth(d), fwidth(d), d); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float a = abs(vH.y - 0.5) * 6.2832 * 0.62;            // up from the crown, along the skin
          float h = 0.62 * 1.5708 - a;                         // height above the middle of the side
          vec3 navy = vec3(0.012, 0.045, 0.13), gold = vec3(0.80, 0.47, 0.10);
          float swoop = smoothstep(-2.0, -4.9, vX) * 0.9;
          diffuseColor.rgb = mix(diffuseColor.rgb, navy, ink(h + 0.20 - swoop * 1.3) );
          diffuseColor.rgb = mix(diffuseColor.rgb, gold, ink(abs(h + 0.165 - swoop * 1.3) - 0.022));
          float cell = 0.1375, x = mod(vX, cell) - cell * 0.5, row = step(-3.35, vX) * step(vX, 3.55);
          float door = min(min(abs(vX - 3.28), abs(vX - 0.42)), abs(vX + 3.1)); row *= step(0.13, door);
          float win = ink(box(vec2(x, h - 0.12), vec2(0.028, 0.044), 0.024)) * row; lit = win * step(0.22, fract(sin(floor(vX / cell) * 91.7) * 437.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.028, 0.045), win);
          float dl = abs(box(vec2(door, h - 0.02), vec2(0.075, 0.2), 0.03)) - 0.004; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.33, 0.38), ink(dl));
          float ck = ink(box(vec2(vX - 4.43, h - 0.26 + (vX - 4.43) * 0.42), vec2(0.15, 0.058), 0.02)); float post = ink(abs(mod(vX - 4.29, 0.15) - 0.075) - 0.062); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.016, 0.026), ck * post);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.72, 0.36) * lit * 1.1;');
    }, 'hull');
    const fin = shaded(gloss({ color: '#0a2147', roughness: 0.3 }), (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vX;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvX = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vX;').replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = vX.xy - vec2(-3.98, 1.46); float d = length(q), w = fwidth(d); vec3 gold = vec3(0.80, 0.47, 0.10);
        diffuseColor.rgb = mix(diffuseColor.rgb, gold, 1.0 - smoothstep(0.27 - w, 0.27 + w, d)); float ray = abs(q.y - q.x * 0.9 + 1.02); diffuseColor.rgb = mix(diffuseColor.rgb, gold, 1.0 - smoothstep(0.05, 0.05 + fwidth(ray), ray));`);
    }, 'fin');
    const g = dress(m, {
      body, fin, wing: std({ color: '#cfd4dc', roughness: 0.36, metalness: 0.35 }), belly: std({ color: '#0d2244', roughness: 0.4 }), cowl: shaded(gloss({ color: '#0a2147', roughness: 0.3 })),
      chrome: std({ color: '#e8eaee', roughness: 0.16, metalness: 1 }), dark: std({ color: '#0a0c10', roughness: 0.7 }), fan: std({ color: '#5d6673', roughness: 0.35, metalness: 0.9, side: DoubleSide }),
    });
    this.fans = g.children.filter((c) => c.name === 'fan') as Mesh[];
    // Wing-tip lights
    this.lamp = new Mesh(new PlaneGeometry(1.5, 1.5), new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv - 0.5; vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float a; varying vec2 u; void main(){ float d = length(u); gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * a * (exp(-d * 26.0) + 0.16 * exp(-d * 9.0)) * smoothstep(0.5, 0.3, d), 1.0); }' }));
    this.lamp.position.set(-1.9, 1.08, 5.42);
    g.add(this.lamp);
    return g;
  }

  /** The clouds: flat pictures that always face the camera, each lit by the sun from wherever it stands. */
  private sky(sheet: Awaited<ReturnType<typeof picture>>): Mesh<InstancedBufferGeometry, ShaderMaterial> {
    const q = new PlaneGeometry(1, 0.5), g = new InstancedBufferGeometry(), r = dice(12), N = 118;
    g.index = q.index;
    g.setAttribute('position', q.getAttribute('position'));
    g.setAttribute('uv', q.getAttribute('uv'));
    const at = new Float32Array(N * 4), of = new Float32Array(N * 4);
    const put = Array.from({ length: N }, (_, i) => {
      // Two thirds are the sea of cloud below; the rest drift past at the camera's own height
      const sea = i < N * 0.78, z = -r() * RUN, side = r() < 0.5 ? -1 : 1;
      return sea ? [(r() - 0.5) * 120, -9.5 - r() * 3.4, z, 17 + r() * 17] : [side * (9 + r() * 34), -5.5 + r() * 10, z, 6 + r() * 11];
    }).sort((a, b) => a[2] - b[2]);
    put.forEach((p, i) => (at.set(p, i * 4), of.set([Math.floor(r() * 8), r() < 0.5 ? -1 : 1, 0.82 + r() * 0.3, r()], i * 4)));
    g.setAttribute('at', new InstancedBufferAttribute(at, 4));
    g.setAttribute('of', new InstancedBufferAttribute(of, 4));
    g.instanceCount = N;
    const m = new Mesh(g, new ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      uniforms: { map: { value: sheet }, move: { value: 0 }, sun: { value: SUN }, warm: { value: new Color('#ffc588').convertLinearToSRGB() }, dive: { value: 0 }, words: { value: new Vector4() }, far: { value: flat('#d99c74') } },
      vertexShader: `attribute vec4 at, of; uniform float move, dive; uniform vec3 sun; varying vec2 vUv; varying vec3 vL, vW; varying float vFar, vNear, vFlip; varying vec2 vCell; varying vec3 vAt;
        void main(){ vec3 c = at.xyz; c.z = mod(c.z + move, ${RUN}.0) - ${RUN - 12}.0; c.y += dive * 1.0; vec4 m = viewMatrix * vec4(c, 1.0); vec2 q = position.xy * at.w; q.y *= of.z; m.xy += q;
          vCell = vec2(mod(of.x, 2.0), floor(of.x / 2.0)); vUv = uv; vFlip = of.y; vL = (viewMatrix * vec4(sun, 0.0)).xyz; vFar = smoothstep(26.0, ${RUN - 20}.0, -m.z); vNear = smoothstep(1.5, 9.0, -m.z) * smoothstep(${RUN}.0 - 14.0, ${RUN}.0 - 44.0, -m.z); vW = c; gl_Position = projectionMatrix * m; vAt = vec3(gl_Position.xy / gl_Position.w * 0.5 + 0.5, step(-7.0, at.y)); }`,
      // `words`: left of x to y, and above z to w, the drifting ones clear out of the way of what is written there
      fragmentShader: `uniform sampler2D map; uniform vec3 far; uniform vec4 words; varying vec3 vAt; varying vec2 vUv, vCell; varying vec3 vL, vW; varying float vFar, vNear, vFlip;
        vec3 sheet(vec2 u, float s){ return texture2D(map, vec2((vCell.x + u.x) / 2.0, 1.0 - (s * 4.0 + vCell.y + 1.0 - u.y) / 12.0)).rgb; }
        void main(){ vec2 u = clamp(vUv, 0.006, 0.994); if (vFlip < 0.0) u.x = 1.0 - u.x; float a = sheet(u, 2.0).r * vNear * (1.0 - vAt.z * (1.0 - smoothstep(words.x, words.y, vAt.x)) * smoothstep(words.z, words.w, vAt.y)); if (a < 0.004) discard;
          vec3 A = sheet(u, 0.0), B = sheet(u, 1.0), l = normalize(vL); float left = vFlip < 0.0 ? A.g : A.r, right = vFlip < 0.0 ? A.r : A.g;
          float s = max(-l.x, 0.0) * left + max(l.x, 0.0) * right + max(l.y, 0.0) * A.b + max(-l.y, 0.0) * B.r + max(l.z, 0.0) * B.g + max(-l.z, 0.0) * B.b;
          vec3 c = vec3(0.13, 0.17, 0.30) * (0.35 + B.g * 0.8 + A.b * 0.6) + vec3(1.30, 0.78, 0.40) * pow(s, 1.5) * 1.35 + vec3(0.36, 0.20, 0.18) * A.b * 0.55; c = c / (0.44 + c * 0.72);
          c = mix(c, far, vFar * 0.72); gl_FragColor = vec4(c, a); }`,
    }));
    m.frustumCulled = false;
    m.renderOrder = -10;
    return m;
  }

  update(n: Now): void {
    const { p, t, tall } = n, come = outCubic(n.come), go = n.go, U = this.bg.material.uniforms;
    const wide = this.wide(n);
    U.t.value = t;
    U.asp.value = n.w / n.h;
    const dive = ramp(0, 0.5, go), pan = n.x * 0.05;
    // On a tall window the airliner and the site behind it are one thing, from the tip of its tail to the foot of the site
    const [fov, mid] = this.beneath(n, 38, { y: 0.66, w: 0.29 * this.site.ratio, h: 0.49 }), zoom = Math.tan((38 * Math.PI) / 360) / Math.tan((fov * Math.PI) / 360);
    this.frame(n, fov, 0.5, mid);
    this.cam.position.set(n.x * 0.5, 0.4 + n.y * 0.25 - dive * 8.5, 14 - dive * 3);
    this.cam.rotation.set((tall ? 0.105 : 0.085) + n.y * 0.012 - dive * 0.22, -pan, 0);
    this.cam.near = 0.2;
    this.cam.updateProjectionMatrix();
    // The backdrop's own horizon stays with the clouds'
    U.lift.value = n.y * 0.012 - dive * 0.3 + (tall ? 0.03 + mid + 0.2 * zoom - 0.7 : 0);
    const s = SUN.clone().multiplyScalar(100).add(this.cam.position);
    this.cam.updateMatrixWorld();
    s.project(this.cam);
    U.sun.value.set(mix(tall ? 0.86 : 0.93, part.x + (s.x * 0.5 + 0.5) * part.z, 0.25), part.y + (s.y * 0.5 + 0.5) * part.w - 0.06, 0);
    const clear = n.seat ? 1 - n.seat.y + n.seat.h / 2 : 0.66;
    if (tall) this.clouds.material.uniforms.words.value.set(1.2, 1.3, (clear - 0.06 - part.y) / part.w + dive, (clear + 0.04 - part.y) / part.w + dive);
    else this.clouds.material.uniforms.words.value.set(0.42, 0.56, 0.26 + dive, 0.36 + dive);
    this.clouds.material.uniforms.move.value = t * 3.4 + p * 34 + n.come * 26 + dive * 20;

    // 1. It comes in over the camera from behind; 2. stands on the right, banking; 3. moves ahead with the site behind it
    const a = come, b = ramp(0.36, 0.72, p), X = tall ? 0 : 4.5 * wide + 0.3, Y = tall ? 0.5 : 1.65;
    const P = new Vector3(mix(mix(-7, X, a), tall ? 1.6 : 6.4, b), mix(mix(6.5, Y, a), tall ? 2.55 : 3.95, b) + Math.sin(t * 0.9) * 0.1, mix(mix(20, tall ? -7.5 : -2.2, a), tall ? -11 : -7.5, b));
    this.rig.position.copy(P);
    this.rig.rotation.order = 'YXZ';
    this.rig.rotation.set(mix(-0.55, mix(-0.34, -0.12, b), a) + Math.sin(t * 0.7) * 0.03 + n.y * 0.06, mix(1.35, mix(0.62, 0.16, b), a) + n.x * 0.1, mix(-0.12, mix(0.14, 0.05, b), a) + Math.sin(t * 0.55) * 0.02);
    this.rig.scale.setScalar(tall ? 0.8 : 1);
    for (const f of this.fans) f.rotation.x = 0;
    ((this.lamp.material as ShaderMaterial).uniforms.a.value = Math.pow(Math.max(0, Math.sin(t * 3.1)), 24) * 1.6);

    // The site, towed: it unrolls behind the tail and settles facing you
    const out = ramp(0.4, 0.82, p), H = tall ? 3.5 : 4.7, W = H * this.site.ratio;
    const home = new Vector3(tall ? 0 : 3.75 * wide, tall ? -0.85 : 0.15, tall ? -3.4 : -1.4), from = new Vector3(P.x - 16, P.y - 1.2, P.z - 3);
    this.site.position.lerpVectors(from, home, out);
    // On a wide window the words stand on the left: it passes over them, small and high, and comes down beside them
    const down = tall ? out : ramp(0.5, 1, out), size = tall ? 1 : mix(0.42, 1, down);
    if (!tall) this.site.position.set(mix(from.x + 5, home.x, 1 - (1 - out) ** 2), mix(4, home.y, down), mix(from.z, home.z, out));
    this.site.position.y += Math.sin(t * 0.8) * 0.06;
    this.site.rotation.set(0.02 + n.y * 0.05, mix(0.7, tall ? 0.05 : -0.14, out) + n.x * 0.12, mix(0.1, tall ? 0.02 : 0.035, out));
    this.site.scale.setScalar(H * size);
    this.site.visible = p > 0.38;
    const V = this.site.material.uniforms;
    V.t.value = t;
    V.k.value = mix(1.7, 0.72, out);
    V.a.value = 1;
    this.site.updateMatrixWorld();
    this.rig.updateMatrixWorld();
    const tail = new Vector3(-4.95, 0.36, 0).applyMatrix4(this.plane.matrixWorld);
    this.ropes.forEach((l, i) => {
      l.visible = this.site.visible;
      const end = new Vector3(W / H / 2, i ? -0.46 : 0.46, 0).applyMatrix4(this.site.matrixWorld), pos = l.geometry.getAttribute('position') as BufferAttribute;
      for (let j = 0; j < 24; j++) {
        const u = j / 23, q = tail.clone().lerp(end, u);
        q.y -= Math.sin(u * Math.PI) * 0.22 + Math.sin(u * TAU * 1.5 - t * 5) * 0.05 * Math.sin(u * Math.PI);
        pos.setXYZ(j, q.x, q.y, q.z);
      }
      pos.needsUpdate = true;
    });
  }
}
