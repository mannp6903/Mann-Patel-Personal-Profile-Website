/** GLSL for the bricks (docs/47-sharp.md). Every brick reads where it was and where it is going from one texture, so a
 *  whole shape changes by moving one number, and the browser's own thread does almost nothing per frame. */

/** Letters a shape can turn one by one. */
export const GROUPS = 26;

/** Shared by both passes that draw bricks: where brick i is right now. A shape and the next one each have a camera of
 *  their own, because each stands in its own spot on the page; a brick flies from one spot to the other. */
const MOVE = `
#define G ${GROUPS}
precision highp sampler2DArray;
uniform sampler2DArray uF;
uniform int uA, uB;
uniform float uT;
uniform vec4 uGP[G * 2];
/** What the letters do by themselves: 1 for a turn, how often, and each shape's own clock. */
uniform vec3 uAct[2];
uniform vec2 uUV[2];
/** The next shape's half-width and height: which brick is laid when. And how high they fly. */
uniform vec3 uTo;
uniform float uFlat;
uniform vec3 uRo, uRd; uniform float uPt;
uniform vec4 uShock[3];
uniform mat4 uVA, uVB;
layout(location=0) in vec3 aC;
layout(location=1) in vec3 aN;
struct P { vec3 p; float g; vec4 q; vec3 h; vec4 c; };
P get(int f, int i) {
  ivec3 o = ivec3((i & 255), (i >> 8) * 4, f);
  vec4 a = texelFetch(uF, o, 0), b = texelFetch(uF, o + ivec3(0,1,0), 0), c = texelFetch(uF, o + ivec3(0,2,0), 0), d = texelFetch(uF, o + ivec3(0,3,0), 0);
  return P(a.xyz, a.w, b, c.xyz, d);
}
vec3 rot(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 qm(vec4 a, vec4 b) { return vec4(a.w*b.xyz + b.w*a.xyz + cross(a.xyz, b.xyz), a.w*b.w - dot(a.xyz, b.xyz)); }
vec4 qa(vec3 x, float a) { return vec4(x * sin(a*.5), cos(a*.5)); }
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 h3(float n) { return fract(sin(vec3(n, n+17.3, n+41.7) * vec3(127.1, 311.7, 74.7)) * 43758.5453); }
float soft(float t) { t = clamp(t, 0., 1.); return t*t*t*(t*(t*6.-15.)+10.); }
/** What a shape does while you look at it: its letters turn round like ribbons, one course of bricks after another. */
void live(inout P s, int w) {
  vec3 A = uAct[w]; if (A.x == 0.) return;
  vec3 v = uGP[w * G + int(s.g + .5)].xyz;
  float a = soft((mod(A.z, A.y) - 1.2 - (v.x + 4.5) * .17 - (2.6 - s.p.z) * .3) / 1.9) * 6.28318;
  vec4 q = qa(vec3(0,0,1), a);
  s.p = v + rot(q, s.p - v); s.q = qm(q, s.q);
}
struct R { vec4 clip; vec3 w; vec3 n; vec4 c; vec4 uv; float zone; float k; };
R piece() {
  int i = gl_InstanceID; float id = float(i) + .5, r = h1(id);
  P s = get(uA, i); live(s, 0);
  vec3 pa = s.p, pb = s.p; vec4 ca = s.c, cb = s.c; float k = 0.;
  if (uT > 0.) {
    P b = get(uB, i); cb = b.c; vec3 to = b.p; live(b, 1);
    // Laid like bricks: the lowest course first, and along it from the left
    float lead = clamp(to.z / uTo.y * .6 + (to.x / uTo.x * .5 + .5) * .3 + r * .1, 0., 1.);
    k = soft(uT * 1.9 - lead * .9);
    vec3 up = sin(k * 3.14159) * uTo.z * vec3((r - .5) * .6, -.55 - r * .7, .5 + r * .5);
    pa += up; pb = b.p + up;
    vec4 qb = dot(s.q, b.q) < 0. ? -b.q : b.q;
    s.q = normalize(mix(s.q, qb, k)); s.h = mix(s.h, b.h, k);
    // Half a turn on the way: a box looks the same after it, and a picture comes round on its far side
    s.q = qm(qa(vec3(0,0,1), k < .5 ? -k * 3.14159 : (1. - k) * 3.14159), s.q);
  }
  float z = k < .5 ? 0. : 1.;
  vec3 m = z < .5 ? pa : pb, m0 = m;
  // The pointer parts them; a press sends a wave through
  vec3 d3 = m - uRo; vec3 near = d3 - uRd * dot(d3, uRd); float d = length(near), f = exp(-d * d / .72) * uPt;
  if (f > .002) { m += (near / max(d, .05)) * f * .34 - uRd * f * .5; s.q = qm(qa(normalize(h3(id) - .5), f * 1.3), s.q); }
  for (int j = 0; j < 3; j++) {
    float g = uShock[j].w; if (g <= 0. || g > 2.2) continue;
    vec3 v = m - uShock[j].xyz; float l = length(v), x = l - g * 5.6, w = exp(-x * x * 3.) * exp(-g * 1.6);
    m += (v / max(l, .1)) * w * .5 + vec3(0,0,w * .55); s.q = qm(qa(normalize(h3(id) - .5), w * 1.6), s.q);
  }
  m.z = max(m.z, min(s.h.z, .05));
  pa += m - m0; pb += m - m0;
  // Colour, or a spot on a picture
  R o; bool ia = ca.w < 0., ib = cb.w < 0.; float lay = -1., wt = 0.; vec2 uv = uUV[0], uc = ca.xy;
  vec3 col = mix(ia ? vec3(.011) : ca.rgb, ib ? vec3(.011) : cb.rgb, k);
  if (ia && ib) { if (k < .5) lay = -ca.w - 1.; else { lay = -cb.w - 1.; uc = cb.xy; uv = uUV[1]; } wt = 1.; }
  else if (ia) { lay = -ca.w - 1.; wt = 1. - smoothstep(.2, .6, k); }
  else if (ib) { lay = -cb.w - 1.; uc = cb.xy; uv = uUV[1]; wt = smoothstep(.4, .8, k); }
  // A finished picture closes its seams
  float shut = wt * uFlat; s.h.xz *= 1. + shut * .07;
  float bv = min(min(s.h.x, min(s.h.y, s.h.z)) * .3, .03) * (1. - .75 * wt) * (1. - shut);
  vec3 l = aC * max(s.h - bv, 0.) + aN * bv, off = rot(s.q, l);
  vec4 A = uVA * vec4(pa + off, 1.), B = uVB * vec4(pb + off, 1.); float w = mix(A.w, B.w, k);
  o.clip = vec4(mix(A.xyz / A.w, B.xyz / B.w, k) * w, w);
  o.w = m + off; o.n = rot(s.q, aN); o.c = vec4(col, wt); o.uv = vec4(uc + l.xz * uv, lay, aN.y); o.zone = z; o.k = k;
  return o;
}
`;

export const pieceVS = `${MOVE}
uniform vec3 uEA, uEB;
out vec3 vW, vN, vV; out vec4 vC, vU; flat out float vZ;
void main() {
  R r = piece();
  vW = r.w; vN = r.n; vC = r.c; vU = r.uv; vZ = r.zone; vV = mix(uEA, uEB, r.k) - r.w;
  gl_Position = r.clip;
}`;
/** The lamp's own view: the shape on the left half of the map, the next one on the right. */
export const depthVS = `${MOVE}
uniform mat4 uLA, uLB;
void main() { R r = piece(); vec4 c = (r.zone < .5 ? uLA : uLB) * vec4(r.w, 1.); c.x = clamp(c.x, -1., 1.) * .5 + (r.zone < .5 ? -.5 : .5); gl_Position = c; }`;
export const depthFS = `void main() {}`;

/** Sunlight: hard shadows that soften a little with distance. uSh: how soft, the most it spreads, a nudge off the surface, samples. */
const SHADE = `
uniform highp sampler2DShadow uS; uniform highp sampler2D uSd; uniform mat4 uLA, uLB; uniform vec4 uSh;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float shade(vec3 w, vec3 n, float zone) {
  vec4 q = (zone < .5 ? uLA : uLB) * vec4(w + n * uSh.z, 1.);
  if (any(greaterThan(abs(q.xyz), vec3(.99)))) return 1.;
  vec3 c = q.xyz * .5 + .5; vec2 half2 = vec2(.5, 1.), lo = vec2(zone * .5, 0.);
  float a = ign(gl_FragCoord.xy) * 6.28318, near = 0., m = 0.; int N = int(uSh.w);
  for (int i = 0; i < 5; i++) { float r = sqrt((float(i) + .5) / 5.), t = float(i) * 2.39996 + a; float z = texture(uSd, lo + clamp(c.xy + vec2(cos(t), sin(t)) * r * uSh.y, .001, .999) * half2).r; if (z < c.z - .0008) { near += z; m += 1.; } }
  if (m < .5) return 1.;
  float w2 = clamp((c.z - near / m) * uSh.x, uSh.y * .12, uSh.y), s = 0.;
  for (int i = 0; i < N; i++) { float r = sqrt((float(i) + .5) / float(N)), t = float(i) * 2.39996 + a; s += texture(uS, vec3(lo + clamp(c.xy + vec2(cos(t), sin(t)) * r * w2, .001, .999) * half2, c.z - .0007 - w2 * .02)); }
  return s / float(N);
}
`;

export const pieceFS = `
precision highp sampler2DArray;
${SHADE}
in vec3 vW, vN, vV; in vec4 vC, vU; flat in float vZ;
uniform sampler2DArray uPic; uniform vec3 uSun; uniform float uFlat;
/** The rooms above and below a line across the window: their colours, and which are dark. */
uniform vec3 uUp, uDown; uniform vec3 uEdge;
layout(location=0) out vec4 o;
float box(vec3 r, vec3 d, vec3 u, vec2 s, float e) {
  float k = dot(r, d); if (k <= 0.) return 0.;
  vec3 v = normalize(cross(u, d)), t = cross(d, v); vec2 p = abs(vec2(dot(r, v), dot(r, t)) / k) - s;
  return smoothstep(e, 0., max(p.x, p.y));
}
void main() {
  float in2 = step(gl_FragCoord.y, uEdge.x), dark = mix(uEdge.y, uEdge.z, in2); vec3 bg = mix(uUp, uDown, in2);
  vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n);
  float sh = shade(vW, n, vZ), nl = max(dot(n, uSun), 0.);
  // Sun, sky, and the floor's own colour bounced back up
  vec3 up = mix(vec3(1.), bg, .25) * mix(.6, .3, dark), dn = bg * mix(.6, .12, dark) + .02;
  vec3 amb = mix(dn * mix(.55, 1., smoothstep(0., .6, vW.z)), up, n.z * .5 + .5);
  vec3 lit = vC.rgb * (amb + nl * sh * mix(1.02, 1.4, dark));
  float F = mix(.014, .035, dark) + .4 * pow(1. - max(dot(n, v), 0.), 5.);
  vec3 env = mix(bg * .5, mix(bg, vec3(1.), .3) * mix(1., .35, dark), smoothstep(-.35, .75, r.z)) + 2.6 * box(r, normalize(vec3(-.62,-.5,.62)), vec3(0,0,1), vec2(.5,.3), .3);
  lit += env * F * mix(.45, 1., sh);
  if (vC.w > .001) {
    vec3 t = texture(uPic, vec3(vU.x, 1. - vU.y, floor(vU.z + .5))).rgb;
    lit = mix(lit, t * mix(.55 + .5 * nl * sh, 1., uFlat) + env * F * .3 * (1. - uFlat), smoothstep(.4, .9, -vU.w) * vC.w);
  }
  // Bright spots roll off; everything a brand colour can be passes through untouched
  float p = max(lit.r, max(lit.g, lit.b)), s = .95;
  if (p > s) { float d = 1. - s, q = 1. - d * d / (p + d - s); lit *= q / p; lit = mix(vec3(q), lit, 1. / (.12 * (p - q) + 1.)); }
  o = vec4(mix(lit * 12.92, 1.055 * pow(max(lit, vec3(.0031)), vec3(1. / 2.4)) - .055, step(.0031308, lit)), 1.);
}`;

/** The floor is the page itself: only the shadows on it are drawn. */
export const floorVS = `uniform mat4 uV; uniform float uR; out vec3 vW; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vW = vec3(p * uR, 0.); gl_Position = uV * vec4(vW, 1.); }`;
export const floorFS = `${SHADE}
in vec3 vW; uniform vec3 uFloor; uniform vec4 uEdge2; layout(location=0) out vec4 o;
void main() {
  float s = 1. - shade(vW, vec3(0,0,1), uFloor.x), a = s * uFloor.y * mix(uEdge2.y, uEdge2.z, step(gl_FragCoord.y, uEdge2.x)) * (1. - smoothstep(uFloor.z * .8, uFloor.z, length(vW.xy)));
  o = vec4(vec3(.012, .02, 0.) * a, a);
}`;
