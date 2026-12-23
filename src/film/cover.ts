/** How one world becomes the next: clouds, a bursting bubble, a sweep of hair, a flood of lime. Each is one picture drawn
 *  over the window by arithmetic, from s = 0 (nothing) through 0.5 (everything) to 1 (nothing again). */
import { GLSL3, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, type Texture, type WebGLRenderer } from 'three';
import { LIME, flat, grain } from './kit';
import { SOAP } from './suds';

export type Kind = 'clouds' | 'pop' | 'sweep' | 'flood' | 'fade';
const HEAD = `precision highp float; uniform float s, t, asp; uniform vec2 heart; uniform sampler2D map, grain; in vec2 vUv; out vec4 o;
  float n1(vec2 p){ return texture(grain, p / 128.0).r; } float ramp(float a, float b, float v){ return smoothstep(a, b, v); }
  float fbm(vec2 p){ float a = 0.5, r = 0.0; for (int i = 0; i < 5; i++){ r += a * n1(p); p = p * 2.03 + 17.1; a *= 0.5; } return r / 0.97; }`;
const BODY: Record<Kind, string> = {
  // The camera has dived into the sea of cloud: it closes from below, and rises away over what is next
  clouds: `void main(){ vec2 q = vec2(vUv.x * asp, vUv.y - s * 1.5) * 3.4; float f = fbm(q), g = fbm(q * 1.7 + 9.0); float up = ramp(0.12, 0.5, s) * 2.0 - vUv.y * 0.6 - (1.0 - f) * 0.9, off = (1.0 - ramp(0.48, 0.88, s)) * 2.0 - vUv.y * 0.0 - (1.0 - vUv.y) * 0.6 - (1.0 - f) * 0.9;
    float a = min(smoothstep(0.0, 0.34, up), smoothstep(0.0, 0.34, off)); vec3 c = mix(vec3(1.0, 0.93, 0.87), vec3(0.93, 0.98, 1.0), ramp(0.36, 0.62, s)); c -= (1.0 - g) * vec3(0.10, 0.07, 0.03); o = vec4(c, a); }`,
  // Seen from inside, the skin tears open where it is thinnest, and what is next is behind it
  pop: `${SOAP} void main(){ vec2 q = (vUv - heart) * vec2(asp, 1.0); float an = atan(q.y, q.x), d = length(q), k = ramp(0.40, 0.80, s); float j = fbm(vec2(an * 2.2 + 40.0, k * 2.0)) * 0.20 + sin(an * 9.0 + 2.0) * 0.018 + sin(an * 23.0) * 0.008;
    float r = k * k * 2.1 * max(1.0, asp * 0.62) * (0.72 + j * 1.4), e = d - r, w = fwidth(d) + 0.001; float hole = 1.0 - smoothstep(-w, w, e); vec3 c = texture(map, vUv).rgb;
    float rim = smoothstep(0.05 * k + 0.012, 0.0, abs(e)) * step(0.001, k) * (1.0 - ramp(0.6, 0.8, s)); vec3 film = mix(soap(0.3 + an * 0.14 + d * 0.6, 0.7), vec3(1.0), 0.45);
    vec2 cell = floor(q * 26.0), f = fract(q * 26.0) - 0.5; float h = fract(sin(dot(cell, vec2(12.98, 78.23))) * 43758.5); float drop = step(0.86, h) * (1.0 - smoothstep(0.16, 0.26, length(f + (vec2(h, fract(h * 7.0)) - 0.5) * 0.4))) * smoothstep(0.34, 0.02, abs(e - 0.13)) * (1.0 - ramp(0.55, 0.78, s)) * step(0.02, k);
    c = mix(c, film, rim * 0.9); float a = max(hole, max(rim * 0.9, drop * 0.85)); c = mix(c, vec3(1.0), drop * 0.85 * (1.0 - hole)); o = vec4(c, a); }`,
  // A curtain of hair, blown across from the right
  sweep: `float one(float v, float f, float c){ return n1(vec2(v * f, c)); }
  void main(){ float bend = 0.05 * sin(vUv.x * 4.0 + s * 9.0) + 0.02 * sin(vUv.x * 9.0 - s * 7.0), v = vUv.y + vUv.x * 0.20 + bend; float lock = one(v, 9.0, 3.5), mid = one(v, 41.0, 11.5), fine = one(v, 170.0, 21.5), hair = one(v, 390.0, 37.5);
    float tip = (lock - 0.5) * 1.1 + (mid - 0.5) * 0.42 + (fine - 0.5) * 0.30, tail = (one(v, 7.0, 51.5) - 0.5) * 1.1 + (one(v, 47.0, 61.5) - 0.5) * 0.42 + (one(v, 160.0, 71.5) - 0.5) * 0.30;
    float d1 = vUv.x - mix(1.75, -0.80, ramp(0.0, 0.5, s)) - tip, d2 = vUv.x - mix(1.75, -0.80, ramp(0.5, 1.0, s)) - tail; float a = smoothstep(-0.7, 0.7, d1 / (fwidth(d1) + 1e-5)) * (1.0 - smoothstep(-0.7, 0.7, d2 / (fwidth(d2) + 1e-5)));
    float soft = clamp(1.4 - fwidth(v) * 390.0, 0.0, 1.0), strand = 0.55 + 0.9 * (fine - 0.5) + 1.1 * (hair - 0.5) * soft;
    float hi = exp(-pow((vUv.x - 0.62 + (lock - 0.5) * 0.9 + (mid - 0.5) * 0.16 + (s - 0.5) * 0.5) * 3.4, 2.0)), hi2 = exp(-pow((vUv.x - 0.12 + (lock - 0.5) * 0.7 + (fine - 0.5) * 0.12 + (s - 0.5) * 0.7) * 4.6, 2.0)) * 0.6;
    vec3 c = mix(vec3(0.13, 0.04, 0.11), vec3(0.56, 0.19, 0.28), clamp(strand * (0.35 + 0.9 * lock), 0.0, 1.0)); c += vec3(1.0, 0.60, 0.67) * (hi + hi2) * clamp(0.16 + 0.62 * strand, 0.0, 1.0) * 0.72; c *= 1.0 - 0.45 * smoothstep(0.10, 0.0, d1); o = vec4(c, a); }`,
  flood: `uniform vec3 lime; void main(){ float d = length((vUv - 0.5) * vec2(asp, 1.0)), r = ramp(0.30, 0.49, s) * 1.25 * max(1.0, asp); o = vec4(lime, max(1.0 - smoothstep(r - 0.12, r, d), step(0.49, s)) * step(0.3, s) * (1.0 - ramp(0.5, 0.62, s))); }`,
  fade: `void main(){ o = vec4(texture(map, vUv).rgb, ramp(0.3, 0.7, s)); }`,
};
/** These uncover the next world as they go, so both are drawn; the others hide the change completely. */
export const both = (k: Kind) => k === 'pop' || k === 'fade';

export class Cover {
  private scene = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mats = new Map<Kind, ShaderMaterial>();
  private quad = new Mesh(new PlaneGeometry(2, 2));
  private u = { s: { value: 0 }, t: { value: 0 }, asp: { value: 1 }, heart: { value: new Vector2(0.5, 0.5) }, map: { value: null as Texture | null }, grain: { value: grain() }, lime: { value: flat(LIME) } };
  constructor() {
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  private mat(k: Kind): ShaderMaterial {
    let m = this.mats.get(k);
    if (!m) this.mats.set(k, (m = new ShaderMaterial({ glslVersion: GLSL3, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: HEAD + BODY[k] })));
    return m;
  }
  ready(r: WebGLRenderer, k: Kind): void {
    this.quad.material = this.mat(k);
    r.compile(this.scene, this.cam);
  }
  draw(r: WebGLRenderer, k: Kind, s: number, t: number, asp: number, heart: [number, number], map: Texture | null): void {
    const u = this.u;
    (u.s.value = s), (u.t.value = t), (u.asp.value = asp), u.heart.value.set(...heart), (u.map.value = map);
    this.quad.material = this.mat(k);
    const clear = r.autoClear;
    r.autoClear = false;
    r.render(this.scene, this.cam);
    r.autoClear = clear;
  }
}
