/** How often to draw, and when to draw less sharply, so that things move evenly on whatever they are shown on
 *  (docs/48-film.md; tests/unit/pace.test.ts). */
const SIXTY = 1000 / 60, WINDOW = 30;

export class Pace {
  /** Milliseconds between this screen's frames while the page has nothing to do: 17 on most, 8 on a fast one, and 33 on a
   *  phone that saves its battery. It has to be asked before the 3D starts: afterwards, slow work looks the same. */
  readonly beat: number;
  /** Between one of our pictures and the next. A fast screen gets every second frame, evenly: twice the work would have a
   *  phone hot, and then slow, in a minute. */
  private readonly every: number;
  private sum = 0;
  private count = 0;
  private slow = 0;
  /** `gaps`: the times between some frames of the starting page. Work only makes them longer, so nearly the shortest is it. */
  constructor(gaps: number[]) {
    const g = gaps.filter((v) => v > 3).sort((a, b) => a - b);
    this.beat = g.length < 4 ? SIXTY : g[1];
    this.every = this.beat * Math.max(1, Math.floor((SIXTY * 1.05) / this.beat));
  }
  /** Is it time for the next picture, `gone` after the last? While nothing moves, every second one is enough. */
  time(gone: number, quiet = false): boolean {
    return gone >= this.every * (quiet ? 2 : 1) - 3;
  }
  /** Told how long each picture took. Two slow runs of them ask for a step down in sharpness; at the `lowest`, a long time
   *  of far too slow asks for the still pictures. */
  judge(ms: number, lowest: boolean): 'less' | 'stop' | null {
    if (ms > 250) return null;
    this.sum += ms;
    if (++this.count < WINDOW) return null;
    const avg = this.sum / this.count;
    this.count = this.sum = 0;
    this.slow = avg > (lowest ? 50 : Math.max(this.every, SIXTY) * 1.35) ? this.slow + 1 : 0;
    if (this.slow < (lowest ? 9 : 2)) return null;
    this.slow = 0;
    return lowest ? 'stop' : 'less';
  }
}
