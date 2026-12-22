/** The few WebGL 2 and matrix helpers the street needs (docs/45-the-street.md). World axes: x along the street, y away
 *  from the viewer, z up; metres. */
export type V3 = [number, number, number];
export type M4 = Float32Array;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** '#rrggbb' to linear light. */
export const lin = (h: string): V3 =>
  [1, 3, 5].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as V3;

export function mul(a: M4, b: M4, o: M4 = new Float32Array(16)): M4 {
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}
/** Vertical field of view in degrees; sx and sy slide the picture sideways (a lens shift), so words can sit beside it. */
export function persp(fov: number, aspect: number, near: number, far: number, sx = 0, sy = 0): M4 {
  const f = 1 / Math.tan((fov * Math.PI) / 360);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
}
export function look(p: V3, t: V3): M4 {
  const n = (v: V3): V3 => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const x3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const d = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = n([p[0] - t[0], p[1] - t[1], p[2] - t[2]]);
  const x = n(x3([0, 0, 1], z));
  const y = x3(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, p), -d(y, p), -d(z, p), 1]);
}
export function invert(m: M4): M4 {
  const o = new Float32Array(16);
  const [a, b, c, d, e, f, g, h, i, j, k, l, q, r, s, t] = m;
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g;
  const G = i * r - j * q, H = i * s - k * q, I = i * t - l * q, J = j * s - k * r, K = j * t - l * r, L = k * t - l * s;
  const det = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  o.set([
    (f * L - g * K + h * J) * det, (c * K - b * L - d * J) * det, (r * F - s * E + t * D) * det, (k * E - j * F - l * D) * det,
    (g * I - e * L - h * H) * det, (a * L - c * I + d * H) * det, (s * C - q * F - t * B) * det, (i * F - k * C + l * B) * det,
    (e * K - f * I + h * G) * det, (b * I - a * K - d * G) * det, (q * E - r * C + t * A) * det, (j * C - i * E - l * A) * det,
    (f * H - e * J - g * G) * det, (a * J - b * H + c * G) * det, (r * B - q * D - s * A) * det, (i * D - j * B + k * A) * det,
  ]);
  return o;
}
/** Place, turn about the vertical, tip about x, scale: enough for everything that moves here. */
export function place(x: number, y: number, z: number, yaw = 0, tip = 0, s = 1): M4 {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tip), sx = Math.sin(tip);
  return new Float32Array([cy * s, sy * s, 0, 0, -sy * cx * s, cy * cx * s, sx * s, 0, sy * sx * s, -cy * sx * s, cx * s, 0, x, y, z, 1]);
}

export class Prog {
  readonly p: WebGLProgram;
  private u = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: WebGL2RenderingContext, vs: string, fs: string) {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, `#version 300 es\nprecision highp float;precision highp int;\n${src}`);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    this.p = p;
  }
  /** Linking is checked once, after every program has been sent, so the driver can compile them side by side. */
  check(): string | null {
    const { gl, p } = this;
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return [gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s))].filter(Boolean).join('\n') || 'link failed';
  }
  use(): this {
    this.gl.useProgram(this.p);
    return this;
  }
  at(n: string): WebGLUniformLocation | null {
    let l = this.u.get(n);
    if (l === undefined) this.u.set(n, (l = this.gl.getUniformLocation(this.p, n)));
    return l;
  }
  f(n: string, ...v: number[]): this {
    const l = this.at(n), g = this.gl;
    if (v.length === 1) g.uniform1f(l, v[0]);
    else if (v.length === 2) g.uniform2f(l, v[0], v[1]);
    else if (v.length === 3) g.uniform3f(l, v[0], v[1], v[2]);
    else g.uniform4f(l, v[0], v[1], v[2], v[3]);
    return this;
  }
  i(n: string, v: number): this {
    this.gl.uniform1i(this.at(n), v);
    return this;
  }
  m(n: string, v: M4): this {
    this.gl.uniformMatrix4fv(this.at(n), false, v);
    return this;
  }
  a1(n: string, v: Float32Array): this {
    this.gl.uniform1fv(this.at(n), v);
    return this;
  }
  a3(n: string, v: Float32Array): this {
    this.gl.uniform3fv(this.at(n), v);
    return this;
  }
  a4(n: string, v: Float32Array): this {
    this.gl.uniform4fv(this.at(n), v);
    return this;
  }
  tex(n: string, unit: number, t: WebGLTexture | null): this {
    const g = this.gl;
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, t);
    g.uniform1i(this.at(n), unit);
    return this;
  }
}

/** A half-float picture to draw into, with mip levels when `mips` is set. */
export interface Target {
  fb: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
  depth?: WebGLRenderbuffer;
}
export function target(gl: WebGL2RenderingContext, w: number, h: number, opts: { mips?: boolean; depth?: boolean } = {}): Target {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const levels = opts.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
  gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opts.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const t: Target = { fb, tex, w, h };
  if (opts.depth) {
    t.depth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, t.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.depth);
  }
  return t;
}
export function drop(gl: WebGL2RenderingContext, t?: Target | null): void {
  if (!t) return;
  gl.deleteFramebuffer(t.fb);
  gl.deleteTexture(t.tex);
  if (t.depth) gl.deleteRenderbuffer(t.depth);
}
