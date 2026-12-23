/** What the letters say where they can't be drawn: flat, in lines broken only between words, and as large as fits the room. */
export function fill(el: HTMLElement, s: string, room: HTMLElement): void {
  const words = s.split(/\s+/).filter(Boolean), chars = words.join(' ').length;
  let best = '', size = 0;
  for (let n = 1; n <= Math.min(4, words.length); n++) {
    // The shortest lines that make no more than n of them
    let rows: string[] = [];
    for (let most = Math.ceil(chars / n); most <= chars; most++) {
      rows = words.reduce<string[]>((a, w) => (a.length && `${a.at(-1)} ${w}`.length <= most ? [...a.slice(0, -1), `${a.at(-1)} ${w}`] : [...a, w]), []);
      if (rows.length <= n) break;
    }
    el.textContent = rows.join('\n');
    const fits = Math.min(room.clientWidth / el.offsetWidth, room.clientHeight / el.offsetHeight);
    if (Number.isFinite(fits) && fits > size) (size = fits), (best = el.textContent);
  }
  el.textContent = best || s;
  el.style.transform = size ? `scale(${size.toFixed(3)})` : '';
}
