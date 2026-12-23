/** Soap: the film of a bubble (its colours, its window of light) and foam. Shared by the bubble world and its transition. */
import { FrontSide, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type Side } from 'three';
import { dice } from './kit';

export const SOAP = `
  vec3 soap(float th, float nv){ return 0.5 + 0.5 * cos(6.2832 * (th * vec3(2.1, 2.7, 3.5) / max(nv, 0.4) + vec3(0.0, 0.34, 0.62))); }
  float pane(vec2 q, vec2 at, vec2 b){ vec2 d = abs(q - at) - b; float o = 1.0 - smoothstep(-0.02, 0.02, max(d.x, d.y)); vec2 g = abs(q - at); return o * smoothstep(0.006, 0.02, min(g.x, g.y)); }`;
/** Small ones are not modelled: each is a flat square facing the camera, and every pixel of it works out where its line of
 *  sight meets the sphere. Perfectly round at any size, and two triangles instead of hundreds. */
const BALL_V = `varying vec3 vP; varying vec4 vC; varying float vS;
  void ball(mat4 mv, float grow){ vec3 c = mv[3].xyz; float r = length(mv[0].xyz) * grow, q = r * r / dot(c, c); vC = vec4(c, r); vS = instanceMatrix[3].x * 3.7 + instanceMatrix[3].z * 2.3;
    vec3 w = normalize(c), u = normalize(cross(w, vec3(0.0, 1.0, 0.0))); vP = c * (1.0 - q) + (u * position.x + cross(u, w) * position.y) * r * sqrt(max(1.0 - q, 0.0)) * 1.06; gl_Position = q > 0.9 || c.z > 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(vP, 1.0); }`;
const BALL_F = `varying vec3 vP; varying vec4 vC; varying float vS;
  float ball(out vec3 n, out vec3 v){ vec3 d = normalize(vP); float b = dot(d, vC.xyz), h = (vC.w * vC.w - dot(vC.xyz, vC.xyz) + b * b) / (vC.w * vC.w); n = (d * (b - sqrt(max(h, 0.0)) * vC.w) - vC.xyz) / vC.w; v = -d; return clamp(h / (fwidth(h) + 1e-5) + 0.5, 0.0, 1.0); }`;
const FILM = `uniform float t, a; ${SOAP}
  float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  vec4 skin(vec3 n, vec3 v, vec3 o, float seed){ float nv = abs(dot(n, v)), f = pow(1.0 - nv, 2.1);
    float sw = sin(o.y * 5.0 + sin(o.x * 3.0 + t * 0.5 + seed) * 1.4 + t * 0.35) * 0.5 + sin(o.x * 4.0 - o.z * 3.0 + t * 0.4) * 0.3; float th = 0.30 + 0.20 * (1.0 - o.y) + sw * 0.09;
    vec3 c = mix(vec3(1.0), soap(th, nv), 0.62); vec3 r = reflect(-v, n); vec2 q = r.xy / (1.35 + r.z);
    float w = pane(q, vec2(-0.44, 0.46), vec2(0.085, 0.105)) + 0.45 * pane(q, vec2(0.40, -0.45), vec2(0.06, 0.08)); w += smoothstep(0.06, 0.0, length(q - vec2(0.5, 0.42))) * 0.6;
    float al = clamp(0.05 + f * 0.92 + 0.08 * smoothstep(0.2, 0.9, soap(th, nv).r), 0.0, 1.0); c = mix(c, vec3(1.0), clamp(w, 0.0, 1.0)); return vec4(c, max(al, clamp(w, 0.0, 1.0) * 0.95)); }`;
const soapy = { transparent: true, depthWrite: false, toneMapped: false };

/** One large bubble. */
export function bubble(side: Side = FrontSide): Mesh<IcosahedronGeometry, ShaderMaterial> {
  return new Mesh(new IcosahedronGeometry(1, 24), new ShaderMaterial({
    ...soapy, side, uniforms: { t: { value: 0 }, wob: { value: 0.02 }, a: { value: 1 }, burst: { value: 0 } },
    vertexShader: `uniform float t, wob; varying vec3 vN, vP, vO; void main(){ vec3 n = normalize(position), q = position; q += n * wob * (sin(n.y * 3.0 + t * 1.7) + sin(n.x * 4.0 - t * 1.3) + sin(n.z * 3.6 + t * 1.1)) * 0.5; vO = n;
      vec4 m = modelViewMatrix * vec4(q, 1.0); vN = normalize(mat3(modelViewMatrix) * n); vP = m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float burst; varying vec3 vN, vP, vO; ${FILM} void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec4 c = skin(n, normalize(-vP), vO, 0.0); if (!gl_FrontFacing) c.a *= 0.35;
      if (burst > 0.001){ float e = h3(floor(vO * 14.0)) * 0.35 + (vO.y * 0.5 + 0.5) * 0.65; if (e > 1.0 - burst * 1.05) discard; } gl_FragColor = vec4(c.rgb, c.a * a); }`,
  }));
}

interface One { p: Vector3; v: Vector3; r: number; pop: number; w: number }
/** Many small ones: they rise, wander, make way for the pointer and pop when touched. */
export class Bubbles extends InstancedMesh<PlaneGeometry, ShaderMaterial> {
  readonly all: One[];
  private pops: InstancedBufferAttribute;
  private r = dice(31);
  private m = new Matrix4();
  constructor(n: number, readonly box: { x: number; y0: number; y1: number; z0: number; z1: number }) {
    super(new PlaneGeometry(2, 2), new ShaderMaterial({
      ...soapy, uniforms: { t: { value: 0 }, a: { value: 1 }, top: { value: new Vector2(2, 3) } },
      // `top`: they are gone by this height of the window, −1 to 1
      vertexShader: `attribute float pop; uniform vec2 top; varying float vPop, vGone; ${BALL_V} void main(){ vPop = pop; mat4 mv = modelViewMatrix * instanceMatrix; vec4 c = projectionMatrix * mv[3]; vGone = 1.0 - smoothstep(top.x, top.y, c.y / c.w + length(mv[0].xyz) * projectionMatrix[1][1] / c.w); ball(mv, 1.0 + pop * 0.35); }`,
      fragmentShader: `varying float vPop, vGone; ${BALL_F} ${FILM} void main(){ vec3 n, v; float e = ball(n, v); if (e <= 0.0 || (vPop > 0.001 && h3(floor(n * 9.0)) < vPop * 1.3)) discard; vec4 c = skin(n, v, n, vS); gl_FragColor = vec4(c.rgb, c.a * a * vGone * e * (1.0 - smoothstep(0.0, 0.8, vPop))); }`,
    }), n);
    this.pops = new InstancedBufferAttribute(new Float32Array(n), 1);
    this.geometry.setAttribute('pop', this.pops);
    this.frustumCulled = false;
    this.all = Array.from({ length: n }, () => this.fresh({ p: new Vector3(), v: new Vector3(), r: 0, pop: 0, w: 0 }, true));
  }
  private fresh(b: One, any = false): One {
    const { r, box } = this;
    b.r = 0.07 + r() ** 3.2 * 0.5;
    b.p.set((r() - 0.5) * 2 * box.x, any ? box.y0 + r() * (box.y1 - box.y0) : box.y0 - r() * 2, box.z0 + r() * (box.z1 - box.z0));
    b.v.set(0, 0, 0);
    b.pop = 0;
    b.w = r() * 6.28;
    return b;
  }
  step(t: number, dt: number, from: Vector3, dir: Vector3, on: number): void {
    this.all.forEach((b, i) => {
      if (b.pop > 0) (b.pop += dt * 5), b.pop > 1 && this.fresh(b);
      // Where the pointer's line of sight passes the bubble
      const to = b.p.clone().sub(from), off = to.addScaledVector(dir, -to.dot(dir)), d = off.length(), near = Math.exp(-((d / (0.9 + b.r)) ** 2)) * on;
      b.v.x += (Math.sin(t * 0.6 + b.w) * 0.16 - b.v.x) * Math.min(1, dt * 1.2) + (off.x / (d + 0.01)) * near * dt * 9;
      b.v.y += (0.26 + 0.24 * (1 - b.r) - b.v.y) * Math.min(1, dt * 1.2) + (off.y / (d + 0.01)) * near * dt * 9;
      b.v.z += (Math.cos(t * 0.5 + b.w) * 0.1 - b.v.z) * Math.min(1, dt * 1.2);
      b.p.addScaledVector(b.v, dt);
      if (b.p.y > this.box.y1 + 1) this.fresh(b);
      this.setMatrixAt(i, this.m.makeScale(b.r, b.r, b.r).setPosition(b.p));
      this.pops.setX(i, b.pop);
    });
    this.instanceMatrix.needsUpdate = true;
    this.pops.needsUpdate = true;
    this.material.uniforms.t.value = t;
  }
  /** Pops the ones on this line of sight. */
  hit(from: Vector3, dir: Vector3): boolean {
    const b = this.all.filter((o) => !o.pop && o.p.clone().sub(from).cross(dir).length() < o.r * 1.25 + 0.06).sort((a, c) => a.p.distanceTo(from) - c.p.distanceTo(from))[0];
    if (b) b.pop = 0.001;
    return !!b;
  }
}

/** A bank of foam: hundreds of small wet white domes. */
export function foam(n: number, place: (i: number, r: () => number) => [number, number, number, number]): InstancedMesh<PlaneGeometry, ShaderMaterial> {
  const r = dice(8), m = new Matrix4(), f = new InstancedMesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    toneMapped: false, alphaToCoverage: true, uniforms: { t: { value: 0 }, low: { value: new Vector3(0.6, 0.83, 0.92) } },
    vertexShader: `${BALL_V} void main(){ ball(modelViewMatrix * instanceMatrix, 1.0); }`,
    fragmentShader: `uniform float t; uniform vec3 low; ${BALL_F} ${SOAP} void main(){ vec3 n, v; float e = ball(n, v); if (e <= 0.0) discard; float nv = max(dot(n, v), 0.0);
      float up = smoothstep(-0.75, 0.85, n.y * 0.8 + n.x * -0.2); vec3 c = mix(low, vec3(1.0), up); c = mix(c, soap(0.32 + n.y * 0.12 + sin(vS + t * 0.3) * 0.06, nv), pow(1.0 - nv, 1.6) * 0.32); vec3 r = reflect(-v, n); vec2 q = r.xy / (1.35 + r.z);
      c += pane(q, vec2(-0.40, 0.46), vec2(0.08, 0.10)) * 0.55; c *= mix(0.9, 1.0, nv); gl_FragColor = vec4(c, e); }`,
  }), n);
  for (let i = 0; i < n; i++) {
    const [x, y, z, s] = place(i, r);
    f.setMatrixAt(i, m.makeScale(s, s, s).setPosition(x, y, z));
  }
  f.frustumCulled = false;
  return f;
}
