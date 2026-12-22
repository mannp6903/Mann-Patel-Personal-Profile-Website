/** GLSL for the pieces (docs/46-pieces.md). Every piece reads where it was and where it is going from one texture, so a
 *  whole scene changes shape by moving one number, and the browser's own thread does almost nothing per frame. */

/** Shared by every pass that draws pieces: where piece i is right now. */
const MOVE = `
precision highp sampler2DArray;
uniform sampler2DArray uF;
uniform int uA, uB;
uniform float uT, uTime, uHead;
uniform vec4 uGQ[24], uGT[24], uGP[24];
uniform vec4 uAct[2];
uniform vec2 uUV[2];
uniform vec4 uFly;
uniform float uFlip;
uniform vec3 uRo, uRd;
uniform vec4 uPt;
uniform vec4 uShock[3];
uniform mat4 uVP;
layout(location=0) in vec3 aC;
layout(location=1) in vec3 aN;
struct P { vec3 p; float g; vec4 q; vec3 h; float e; vec4 c; };
P get(int f, int i) {
  ivec3 o = ivec3((i & 255) , (i >> 8) * 4, f);
  vec4 a = texelFetch(uF, o, 0), b = texelFetch(uF, o + ivec3(0,1,0), 0), c = texelFetch(uF, o + ivec3(0,2,0), 0), d = texelFetch(uF, o + ivec3(0,3,0), 0);
  return P(a.xyz, a.w, b, c.xyz, c.w, d);
}
vec3 rot(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 qm(vec4 a, vec4 b) { return vec4(a.w*b.xyz + b.w*a.xyz + cross(a.xyz, b.xyz), a.w*b.w - dot(a.xyz, b.xyz)); }
vec4 qa(vec3 x, float a) { return vec4(x * sin(a*.5), cos(a*.5)); }
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 h3(float n) { return fract(sin(vec3(n, n+17.3, n+41.7) * vec3(127.1, 311.7, 74.7)) * 43758.5453); }
float soft(float t) { t = clamp(t, 0., 1.); return t*t*t*(t*(t*6.-15.)+10.); }
/** What a shape does while you look at it. */
void live(inout P s, int w, float id) {
  vec4 A = uAct[w]; int g = w * 12 + int(s.g + .5); float r = h1(id);
  if (A.x == 1.) {
    // Letters turn like ribbons, one row of bricks after another
    vec3 v = uGP[g].xyz;
    float ph = mod(uTime * A.z, 10.) - v.x * .16 - (s.p.z - v.z) * .5 - 1.6;
    float a = soft(ph / 2.1) * 6.28318 * A.y;
    vec4 q = qa(vec3(0,0,1), a);
    s.p = v + rot(q, s.p - v); s.q = qm(q, s.q);
  } else if (A.x == 2.) {
    // The wall breathes, and a sweep turns a line of tiles over now and then
    float d = length(s.p.xz - vec2(0., 2.6));
    float y = sin(d * 1.9 - uTime * 1.5) * .5 + sin(s.p.x * 1.1 + uTime * .9 + s.p.z * .8) * .5;
    float bare = s.c.w < 0. ? .16 : 1.;
    s.p.y += y * A.y * bare;
    s.q = qm(qa(vec3(0,0,1), cos(s.p.x * 1.1 + uTime * .9 + s.p.z * .8) * A.y * .3 * bare), s.q);
  } else if (A.x == 3.) {
    // Dominoes: down one after another, then up again
    float cyc = mod(uTime * A.z, 9.), k = s.e;
    float dn = clamp((cyc - .5 - k * 3.) * 3.4, 0., 1.), up = soft((cyc - 6.3 - (1. - k) * 1.) / 1.3);
    float a = dn * dn * 1.22 * (1. - up) * A.y;
    vec3 b = rot(s.q, vec3(0, s.h.y, -s.h.z));
    vec4 q = qm(s.q, qa(vec3(1,0,0), -a));
    s.p = s.p + b - rot(q, vec3(0, s.h.y, -s.h.z));
    s.q = q; s.e = 0.;
  } else if (A.x == 4.) {
    // Hanging in the air, slightly apart
    vec3 o = h3(id) - .5;
    s.p += (o * .5 + vec3(sin(uTime * .7 + r * 40.), cos(uTime * .6 + r * 30.), sin(uTime * .8 + r * 20.)) * .09) * A.y * (.4 + r * r * 3.);
    s.q = qm(qa(normalize(o + .01), (sin(uTime * .5 + r * 9.) * .5 + r) * A.y), s.q);
  } else if (A.x == 5.) {
    // A band of tiles spins all the way round as it passes
    float ph = mod(uTime * A.z, 9.) - (s.p.x * .22 + s.p.z * .3) - 1.8 + r * .25;
    float a = soft(ph / 1.5);
    s.q = qm(qa(vec3(0,0,1), a * 6.28318), s.q);
    s.p.y -= sin(a * 3.14159) * .5 * A.y;
  }
  if (A.x != 1. || g != w * 12) {
    vec3 v = uGP[g].xyz;
    s.p = uGT[g].xyz + v + rot(uGQ[g], s.p - v) * uGT[g].w; s.h *= uGT[g].w; s.q = qm(uGQ[g], s.q);
  }
}
struct R { vec3 w; vec3 n; vec4 c; vec4 uv; float e; vec3 l; };
R piece() {
  int i = gl_InstanceID; float id = float(i) + .5, r = h1(id);
  P a = get(uA, i), s = a; float fl = 0.; vec4 ca = a.c, cb = a.c; float lay = -1., wt = 0., k = 0.; vec2 uv = uUV[0], uc = a.c.xy;
  live(s, 0, id);
  if (uT > 0. && uA != uB) {
    P b = get(uB, i); cb = b.c;
    live(b, 1, id);
    // Pieces leave one after another, from where the change starts
    float lead = clamp(uFly.z < 0. ? r : length(a.p - vec3(uFly.z - 3., 0., 1.6)) * .12, 0., 1.);
    float t = clamp((uT * 1.75 - lead * .55 - r * .2), 0., 1.); k = soft(t);
    float arc = sin(k * 3.14159);
    vec3 m = mix(s.p, b.p, k), o = h3(id) - .5;
    // Up and round on the way
    float an = arc * uFly.x * (.5 + r); vec2 c = m.xy; float cs = cos(an), sn = sin(an);
    m.xy = mat2(cs, sn, -sn, cs) * c * (1. + arc * .35 * uFly.x);
    m += arc * (o * vec3(3.2, 2.6, 2.4) * uFly.y + vec3(0., 0., .9 * uFly.y));
    vec4 qb = dot(s.q, b.q) < 0. ? -b.q : b.q;
    s.q = normalize(mix(s.q, qb, k));
    if (uFlip > 0.) {
      // Picture to picture: each tile turns over, and has the next picture on its back
      float f = k < .5 ? k * 3.14159 : (k - 1.) * 3.14159;
      s.q = qm(s.q, qa(vec3(1,0,0), f)); m = mix(s.p, b.p, k); m.y -= arc * .55;
    } else s.q = qm(qa(normalize(o + .001), k * 6.28318 * uFly.w), s.q);
    s.p = m; s.h = mix(s.h, b.h, k); s.e = mix(s.e, b.e, k);
  }
  R o;
  bool pa = ca.w < 0., pb = cb.w < 0.;
  vec3 col = mix(pa ? vec3(.011) : ca.rgb, pb ? vec3(.011) : cb.rgb, k);
  if (pa && pb) { if (k < .5) lay = -ca.w - 1.; else { lay = -cb.w - 1.; uc = cb.xy; uv = uUV[1]; } wt = 1.; }
  else if (pa) { lay = -ca.w - 1.; wt = 1. - smoothstep(.0, .55, k); }
  else if (pb) { lay = -cb.w - 1.; uc = cb.xy; uv = uUV[1]; wt = smoothstep(.45, 1., k); }
  // The first moments: everything drops in
  if (uHead < 1.) {
    float t = clamp(uHead * 1.9 - r * .5 - s.p.z * .05, 0., 1.), q = 1. - pow(1. - t, 3.);
    s.p.z += (1. - q) * (7. + r * 7.); s.q = qm(qa(normalize(h3(id) - .5), (1. - q) * 5.), s.q); s.h *= smoothstep(0., .08, t);
  }
  // The pointer pushes them aside; a click sends a wave through
  vec3 to = s.p - uRo; float al = dot(to, uRd); vec3 near = to - uRd * al; float d = length(near), f = exp(-d * d / (uPt.x * uPt.x)) * uPt.y;
  if (f > .002) {
    s.p += (near / max(d, .05)) * f * .32 - uRd * f * .62;
    s.q = qm(qa(normalize(h3(id) - .5), f * 1.5), s.q); s.e += f * uPt.z;
  }
  for (int j = 0; j < 3; j++) {
    float g = uShock[j].w; if (g <= 0. || g > 2.4) continue;
    vec3 v = s.p - uShock[j].xyz; float l = length(v), x = l - g * 5.2, w = exp(-x * x * 3.) * exp(-g * 1.5);
    s.p += (v / max(l, .1)) * w * .95 + vec3(0,0,w * .4); s.q = qm(qa(normalize(h3(id) - .5), w * 2.6), s.q); s.e += w * uPt.z * .8;
  }
  s.p.z = max(s.p.z, min(s.h.z, .05));
  float bv = min(min(s.h.x, min(s.h.y, s.h.z)) * .34, .028) * mix(1., .3, wt);
  vec3 l = aC * max(s.h - bv, 0.) + aN * bv;
  o.w = s.p + rot(s.q, l); o.n = rot(s.q, aN); o.c = vec4(col, wt); o.uv = vec4(uc + l.xz * uv, lay, aN.y); o.e = s.e; o.l = l;
  return o;
}
`;

export const pieceVS = `${MOVE}
uniform float uMirror;
out vec3 vW, vN; out vec4 vC; out vec4 vU; out float vE;
void main() {
  R r = piece();
  vW = r.w; vN = r.n; vC = r.c; vU = r.uv; vE = r.e;
  vec3 w = r.w; w.z *= uMirror;
  gl_Position = uVP * vec4(w, 1.);
}`;
export const depthVS = `${MOVE}
void main() { gl_Position = uVP * vec4(piece().w, 1.); }`;
export const depthFS = `void main() {}`;

/** The two colours of the room, and which one this pixel is in: a change of scene opens as a circle. */
const ROOM = `
uniform vec3 uBgA, uBgB; uniform vec3 uWipe; uniform vec2 uRes; uniform vec4 uRoomA, uRoomB;
float room() { vec2 p = (gl_FragCoord.xy / uRes * 2. - 1.) * vec2(uRes.x / uRes.y, 1.); return uWipe.z <= 0. ? 0. : smoothstep(0., .006, uWipe.z - length(p - uWipe.xy)); }
`;
/** Soft shadow from the one big lamp: how far the thing in the way is decides how soft. */
const SHADE = `
uniform highp sampler2DShadow uS; uniform highp sampler2D uSd; uniform mat4 uL; uniform vec4 uSh;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float shade(vec3 w, vec3 n) {
  vec4 q = uL * vec4(w + n * uSh.z, 1.); vec3 c = q.xyz * .5 + .5;
  if (any(greaterThan(abs(q.xyz), vec3(.995)))) return 1.;
  float a = ign(gl_FragCoord.xy) * 6.28318, near = 0., m = 0.; int N = int(uSh.w);
  for (int i = 0; i < 6; i++) { float r = sqrt((float(i) + .5) / 6.), t = float(i) * 2.39996 + a; float z = texture(uSd, c.xy + vec2(cos(t), sin(t)) * r * uSh.y).r; if (z < c.z - .0006) { near += z; m += 1.; } }
  if (m < .5) return 1.;
  float w2 = clamp((c.z - near / m) * uSh.x, uSh.y * .05, uSh.y), s = 0.;
  for (int i = 0; i < N; i++) { float r = sqrt((float(i) + .5) / float(N)), t = float(i) * 2.39996 + a; s += texture(uS, vec3(c.xy + vec2(cos(t), sin(t)) * r * w2, c.z - .0005 - w2 * .02)); }
  return s / float(N);
}
`;

export const pieceFS = `
precision highp sampler2DArray;
${ROOM}${SHADE}
in vec3 vW, vN; in vec4 vC; in vec4 vU; in float vE;
uniform sampler2DArray uPic; uniform vec3 uEye, uSun; uniform float uMirror, uScreen;
layout(location=0) out vec4 o;
float box(vec3 r, vec3 d, vec3 u, vec2 s, float e) {
  float k = dot(r, d); if (k <= 0.) return 0.;
  vec3 v = normalize(cross(u, d)), t = cross(d, v); vec2 p = abs(vec2(dot(r, v), dot(r, t)) / k) - s;
  return smoothstep(e, 0., max(p.x, p.y));
}
/** The studio the pieces reflect: two soft lamps, a strip behind, and the room's own colour. */
vec3 studio(vec3 r, vec3 bg, float dark, float e) {
  vec3 c = mix(bg * .5, mix(bg, vec3(1.), .25) * mix(1., .35, dark), smoothstep(-.35, .75, r.z));
  c += vec3(1.) * 3.4 * box(r, normalize(vec3(-.62,-.5,.62)), vec3(0,0,1), vec2(.55,.34), e);
  c += vec3(1.) * 1.7 * box(r, normalize(vec3(.92,-.32,.22)), vec3(0,0,1), vec2(.13,.8), e);
  c += mix(vec3(1.), uRoomA.yyy, 0.) * 1.5 * box(r, normalize(vec3(.1,.86,.5)), vec3(0,0,1), vec2(1.1,.12), e);
  return c;
}
void main() {
  float in2 = room(); vec3 bg = mix(uBgA, uBgB, in2); vec4 rm = mix(uRoomA, uRoomB, in2); float dark = rm.x;
  vec3 n = normalize(vN), v = normalize(uEye - vec3(vW.xy, vW.z)), r = reflect(-v, n);
  float sh = uMirror < 0. ? 1. : shade(vW, n), nl = max(dot(n, uSun), 0.);
  vec3 a = vC.rgb;
  // The lamp, the sky, and the floor's colour bounced back up
  vec3 up = mix(vec3(1.), bg, .3) * mix(.62, .3, dark), dn = bg * mix(.62, .1, dark) + .02;
  float low = mix(.55, 1., smoothstep(0., .5, vW.z));
  vec3 amb = mix(dn * low, up, n.z * .5 + .5);
  vec3 lit = a * (amb + vec3(1.) * nl * sh * mix(.86, 1.42, dark));
  float F = .035 + .55 * pow(1. - max(dot(n, v), 0.), 5.);
  lit += studio(r, bg, dark, .34) * F * mix(.45, 1., sh);
  lit += a * studio(r, bg, dark, .9) * .05;
  // A lit window from behind: an edge of light in the dark
  lit += dark * vec3(.5) * pow(1. - max(dot(n, v), 0.), 3.) * max(n.y * .6 + n.z * .5, 0.);
  if (vC.w > .001) {
    float front = smoothstep(.4, .9, -vU.w);
    vec3 t = texture(uPic, vec3(vU.x, 1. - vU.y, floor(vU.z + .5))).rgb;
    vec3 p = t * uScreen * (.8 + .2 * smoothstep(-.2, .9, nl * sh + .25)) + studio(r, bg, dark, .4) * F * .35;
    lit = mix(lit, p, front * vC.w);
  }
  lit = mix(lit, a * (.62 + .5 * nl * sh) + a * studio(r, bg, dark, .5) * .1, clamp(vE * 1.3, 0., .8)) + a * vE * .5;
  o = vec4(lit, uMirror < 0. ? 1. : vE);
}`;

export const floorVS = `uniform mat4 uVP; out vec3 vW; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vW = vec3(p * 70., 0.); gl_Position = uVP * vec4(vW, 1.); }`;
export const floorFS = `
${ROOM}${SHADE}
in vec3 vW; uniform sampler2D uM; uniform vec3 uEye; uniform float uRefl;
layout(location=0) out vec4 o;
void main() {
  float in2 = room(); vec3 bg = mix(uBgA, uBgB, in2); vec4 rm = mix(uRoomA, uRoomB, in2);
  float far = length(vW.xy) , fade = 1. - smoothstep(7., 17., far);
  float s = mix(1., shade(vW, vec3(0,0,1)), fade);
  vec3 c = bg * mix(rm.z, 1., s);
  // In the dark a pool of light, so shadows have something to fall on
  c += rm.x * vec3(.017, .0172, .0155) * exp(-far * far * .03) * s;
  if (uRefl > 0.) {
    vec3 v = normalize(uEye - vW); float F = mix(rm.y, 1., pow(1. - max(v.z, 0.), 4.) * .6) * fade;
    vec2 uv = gl_FragCoord.xy / uRes; vec4 m = vec4(0.);
    float j = ign(gl_FragCoord.xy) * 6.28318; for (int i = 0; i < 6; i++) { float a = float(i) * 2.39996 + j, q = sqrt((float(i) + .5) / 6.); m += textureLod(uM, uv + vec2(cos(a), sin(a) * 1.8) * q * .0045, 1.4); }
    m /= 6.; c = mix(c, m.rgb + bg * (1. - m.a), F * uRefl * min(m.a, 1.));
  }
  o = vec4(c, 0.);
}`;

export const quadVS = `out vec2 vP; void main() { vP = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(vP * 2. - 1., .9999, 1.); }`;
export const backFS = `${ROOM} layout(location=0) out vec4 o; void main() { o = vec4(mix(uBgA, uBgB, room()), 0.); }`;
export const brightFS = `in vec2 vP; uniform sampler2D uC; layout(location=0) out vec4 o; void main() { vec4 c = vec4(0.); vec2 px = 1. / vec2(textureSize(uC, 0)); for (int i = 0; i < 4; i++) c += texture(uC, vP + (vec2(i & 1, i >> 1) * 2. - 1.) * px); c *= .25; o = vec4(min(c.rgb, 6.) * clamp(c.a, 0., 1.) + max(c.rgb - 1.5, 0.) * .25, 1.); }`;
export const lastFS = `
${ROOM}
in vec2 vP; uniform sampler2D uC, uG; uniform vec4 uEnd; layout(location=0) out vec4 o;
vec3 g(float l) { vec2 px = exp2(l) / vec2(textureSize(uG, 0)); vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += textureLod(uG, vP + (vec2(i & 1, i >> 1) - .5) * px, l).rgb; return c * .25; }
void main() {
  vec3 c = texture(uC, vP).rgb; float in2 = room(); vec4 rm = mix(uRoomA, uRoomB, in2);
  if (uEnd.x > 0.) c += (g(1.) * .3 + g(2.) * .3 + g(3.) * .26 + g(4.) * .22 + g(5.) * .18) * rm.w * uEnd.x;
  // Bright spots roll off; everything a brand colour can be passes through untouched
  float p = max(c.r, max(c.g, c.b)), s = .95;
  if (p > s) { float d = 1. - s, n = 1. - d * d / (p + d - s); c *= n / p; c = mix(vec3(n), c, 1. / (.12 * (p - n) + 1.)); }
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float n = fract(sin(dot(gl_FragCoord.xy + uEnd.y * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5;
  o = vec4(c + n * uEnd.z, 1.);
}`;
