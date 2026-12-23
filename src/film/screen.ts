/** A client's real website, as a sheet that each world carries in its own way: towed, floated or blown in. */
import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from 'three';

export class Screen extends Mesh<PlaneGeometry, ShaderMaterial> {
  readonly ratio: number;
  /** `wave`: the arithmetic that bends it. It may move `q` (the point, 0,0 at the middle, 1 tall) and reads uv, t and k. */
  constructor(map: Texture, wave = '', back = '#0b0b0a', detail: [number, number] = [72, 36]) {
    const im = map.image as { width: number; height: number }, ratio = im.width / im.height;
    super(new PlaneGeometry(ratio, 1, ...detail), new ShaderMaterial({
      side: DoubleSide, transparent: true, toneMapped: false,
      uniforms: { map: { value: map }, t: { value: 0 }, k: { value: 1 }, a: { value: 1 }, ratio: { value: ratio }, glow: { value: 0 }, back: { value: [parseInt(back.slice(1, 3), 16) / 255, parseInt(back.slice(3, 5), 16) / 255, parseInt(back.slice(5, 7), 16) / 255] } },
      vertexShader: `uniform float t, k, ratio; varying vec2 vUv; varying vec3 vN, vP;
        vec3 bend(vec2 uv){ vec3 q = vec3((uv.x - 0.5) * ratio, uv.y - 0.5, 0.0); ${wave} return q; }
        void main(){ vUv = uv; vec3 q = bend(uv), a = bend(uv + vec2(0.01, 0.0)) - q, b = bend(uv + vec2(0.0, 0.01)) - q;
          vN = normalize(normalMatrix * cross(a, b)); vec4 m = modelViewMatrix * vec4(q, 1.0); vP = m.xyz; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform sampler2D map; uniform float ratio, a, glow; uniform vec3 back; varying vec2 vUv; varying vec3 vN, vP;
        void main(){ vec2 e = (0.5 - abs(vUv - 0.5)) * vec2(ratio, 1.0); float r = 0.028, d = length(max(r - e, 0.0)) - r, w = fwidth(d) + 1e-5; float edge = 1.0 - smoothstep(-w, 0.0, d);
          vec3 n = normalize(vN), v = normalize(-vP); if (dot(n, v) < 0.0) n = -n;
          vec3 c = gl_FrontFacing ? pow(texture2D(map, vUv).rgb, vec3(1.0 / 2.2)) : back;
          float l = dot(n, normalize(vec3(-0.35, 0.55, 0.75))); c *= mix(0.62, 1.04, smoothstep(0.1, 0.86, l));
          c += pow(max(dot(reflect(-normalize(vec3(-0.45, 0.6, 0.66)), n), v), 0.0), 40.0) * 0.16 + glow; gl_FragColor = vec4(c, edge * a); }`,
    }));
    this.ratio = ratio;
    // Fading out, it must not hide what is behind it
    this.onBeforeRender = () => void (this.material.depthWrite = this.material.uniforms.a.value > 0.99);
  }
}
