/** Words in the film's 3D letters (tools/film/letters.py): set in lines, sized to a box, each letter free to turn. */
import { Group, Mesh, type BufferGeometry, type Material } from 'three';
import type { Model } from './kit';

/** `door`: the opening under a Λ (its two feet, its middle and its top). */
export interface Letter { ch: string; door?: [number, number, number, number]; pivot: Group; mesh: Mesh; x: number; y: number; w: number; i: number; turn: number; spin: number; vx: number; ax: number; ay: number }
const GAP = 0.055, LEAD = 1.07;

export class Words {
  readonly group = new Group();
  letters: Letter[] = [];
  /** Size of the whole block, at a letter height of 1. */
  w = 1;
  h = 1;
  constructor(private set: Model, private mat: (ch: string, i: number) => Material) {}
  has(s: string): boolean {
    return [...s].every((c) => c === ' ' || !!this.set.parts[c]);
  }
  put(lines: string[]): void {
    this.group.clear();
    this.letters = [];
    const G = this.set.glyphs!;
    const wide = lines.map((l) => [...l].reduce((a, c) => a + (c === ' ' ? 0.42 : G[c][1] - G[c][0] + GAP), -GAP));
    this.w = Math.max(...wide);
    this.h = lines.length * LEAD - (LEAD - 1);
    lines.forEach((l, r) => {
      // Lines close in length are drawn out to the same width, as on a sign
      const k = wide[r] > this.w * 0.86 ? this.w / wide[r] : 1, y = (lines.length - 1 - r) * LEAD;
      let x = (-wide[r] * k) / 2;
      for (const ch of l) {
        if (ch === ' ') {
          x += 0.42 * k;
          continue;
        }
        const w = (G[ch][1] - G[ch][0]) * k, pivot = new Group(), i = this.letters.length, mesh = new Mesh(this.set.parts[ch] as BufferGeometry, this.mat(ch, i));
        mesh.scale.x = k;
        mesh.position.y = -0.5;
        pivot.position.set(x + w / 2, y + 0.5, 0);
        pivot.add(mesh);
        this.group.add(pivot);
        this.letters.push({ ch, pivot, mesh, x: x + w / 2, y: y + 0.5, w, i, turn: 0, spin: 0, vx: 0, ax: 0, ay: 0 });
        x += w + GAP * k;
      }
    });
  }
}
/** Mann's logo: every letter exactly where the logo has it (tools/film/logo.py). */
export class Logo {
  readonly group = new Group();
  letters: Letter[] = [];
  w: number;
  h: number;
  constructor(set: Model, mat: (lime: boolean) => Material) {
    const L = set.logo!;
    [this.w, this.h] = [L.w, L.h];
    let k = 0;
    L.letters.forEach((l, i) => {
      const id = `${i < 4 ? 0 : 1}${i < 4 ? i : i - 4}`, pivot = new Group(), mesh = new Mesh(set.parts[id] as BufferGeometry, mat(l.lime));
      mesh.position.y = -0.5;
      pivot.position.set(l.x, l.y + 0.5, 0);
      pivot.add(mesh);
      this.group.add(pivot);
      this.letters.push({ ch: l.ch, pivot, mesh, x: l.x, y: l.y + 0.5, w: l.w, i: k++, turn: 0, spin: 0, vx: 0, ax: 0, ay: 0, door: l.door });
    });
  }
}
/** Breaks a name into the lines that fill a box best. */
export function lines(s: string, set: Model, ratio: number): string[] {
  const words = s.split(' ').filter(Boolean), G = set.glyphs!, len = (t: string) => [...t].reduce((a, c) => a + (c === ' ' ? 0.42 : G[c][1] - G[c][0] + GAP), 0);
  let best = [s], score = 0;
  for (let m = 0; m < 1 << Math.max(0, words.length - 1); m++) {
    const out = [words[0]];
    for (let i = 1; i < words.length; i++) (m >> (i - 1)) & 1 ? out.push(words[i]) : (out[out.length - 1] += ` ${words[i]}`);
    const h = out.length * LEAD, size = Math.min(ratio / Math.max(...out.map(len)), 1 / h);
    if (size > score) (score = size), (best = out);
  }
  return best;
}
