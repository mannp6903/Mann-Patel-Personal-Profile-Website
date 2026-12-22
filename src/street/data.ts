/** Unpacks public/street/street.bin (written by tools/street/bake.py): delta-coded planes, gzipped. */
export interface MeshInfo {
  v: number;
  i: number;
  min: [number, number, number];
  span: number;
  pos: number[];
  nor: number[];
  mat: number[];
  light: number[];
  idx: number;
}
export interface StreetInfo {
  scale: number[];
  palette: [number, number, number][];
  meshes: Record<string, MeshInfo>;
  probe: { x0: number; step: number; n: number; at: number };
  anchors: Record<string, number[]> & { lamps: number[][]; shelf: number[][] };
  bytes: number;
}
export const STRIDE = 24;

export function unpackMesh(raw: Uint8Array, m: MeshInfo): { verts: Uint8Array; index: Uint32Array } {
  const n = m.v;
  const out = new Uint8Array(n * STRIDE);
  const u16 = new Uint16Array(out.buffer);
  for (let c = 0; c < 3; c++) {
    const lo = m.pos[c], hi = lo + n;
    for (let k = 0, a = 0; k < n; k++) {
      a = (a + (raw[lo + k] | (raw[hi + k] << 8))) & 65535;
      u16[k * 12 + c] = a;
    }
  }
  for (let c = 0; c < 2; c++) for (let k = 0, o = m.nor[c]; k < n; k++) out[k * STRIDE + 6 + c] = raw[o + k];
  for (let c = 0; c < 4; c++) for (let k = 0, o = m.mat[c]; k < n; k++) out[k * STRIDE + 8 + c] = raw[o + k];
  for (let c = 0; c < 9; c++) {
    const o = m.light[c];
    if (o < 0) continue;
    for (let k = 0, a = 0; k < n; k++) out[k * STRIDE + 12 + c] = a = (a + raw[o + k]) & 255;
  }
  const ni = m.i, index = new Uint32Array(ni), a = m.idx, b = a + ni, d = b + ni;
  for (let k = 0, high = 0; k < ni; k++) {
    const v = high - (raw[a + k] | (raw[b + k] << 8) | (raw[d + k] << 16));
    index[k] = v;
    if (v >= high) high = v + 1;
  }
  return { verts: out, index };
}

export async function loadStreet(binUrl: string, jsonUrl: string, signal?: AbortSignal): Promise<{ info: StreetInfo; raw: Uint8Array }> {
  const [bin, info] = await Promise.all([fetch(binUrl, { signal }), fetch(jsonUrl, { signal }).then((r) => r.json() as Promise<StreetInfo>)]);
  if (!bin.ok || !bin.body) throw new Error(`street data: ${bin.status}`);
  const raw = new Uint8Array(await new Response(bin.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (raw.length !== info.bytes) throw new Error('street data: wrong length');
  return { info, raw };
}
