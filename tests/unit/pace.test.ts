import { describe, expect, it } from 'vitest';
import { Pace } from '../../src/film/pace';

/**
 * 2 Jan 2027: on Mann's phone the crane "is not smooth, the speed is lagging". Part of it was this: a phone that could only
 * manage 30 frames a second was taken for one that saves its battery, and was left as it was (docs/48-film.md).
 */
const steady = (ms: number, n = 24) => Array.from({ length: n }, () => ms);
/** What the pace asks for over `n` frames that each took `ms`. */
const asks = (p: Pace, ms: number, n: number, lowest = false) => Array.from({ length: n }, () => p.judge(ms, lowest)).filter(Boolean);

describe('pace: how often to draw', () => {
  it('about sixty evenly spaced times a second, whatever the screen can show', () => {
    // Screens of 60, 120, 144 and 240 frames a second
    for (const hz of [60, 120, 144, 240]) {
      const p = new Pace(steady(1000 / hz)), drawn: number[] = [];
      for (let t = 0, last = 0; t < 1000; t += 1000 / hz) if (p.time(t - last)) drawn.push(t - last), (last = t);
      expect(Math.max(...drawn) - Math.min(...drawn), `${hz} Hz`).toBeLessThan(0.01);
      expect(drawn.length, `${hz} Hz`).toBeGreaterThan(55);
      expect(drawn.length, `${hz} Hz`).toBeLessThan(75);
    }
  });
  it('every frame of a screen of ninety, which two frames each would leave at 45', () => {
    expect(new Pace(steady(11.1)).time(11.1)).toBe(true);
  });
  it('half as often while nothing moves', () => {
    const p = new Pace(steady(16.7));
    expect([p.time(16.7, true), p.time(33.4, true)]).toEqual([false, true]);
  });
  it('reads the screen past the long frames of a page that is still starting, and expects sixty when it has seen nothing', () => {
    expect(new Pace([16.7, 120, 50, 16.7, 300, 33, 16.6, 70]).beat).toBeCloseTo(16.7, 0);
    expect(new Pace([]).beat).toBeCloseTo(16.7, 0);
  });
});

describe('pace: when to draw less sharply', () => {
  it('a phone that only manages 30 on a screen of 60 is helped within about two seconds, and again if that was not enough', () => {
    const p = new Pace(steady(16.7));
    expect(asks(p, 33.3, 66)).toEqual(['less']);
    expect(asks(p, 33.3, 66)).toEqual(['less']);
  });
  it('a phone that saves its battery shows 30 whatever it is given, so it keeps its sharpness', () => {
    expect(asks(new Pace(steady(33.3)), 33.3, 900)).toEqual([]);
  });
  it('a smooth one is left alone, and so is one long stop in a smooth run', () => {
    const p = new Pace(steady(16.7));
    expect([...asks(p, 16.7, 300), ...asks(p, 400, 1), ...asks(p, 16.7, 300)]).toEqual([]);
  });
  it('one that is still far too slow at its plainest gets the pictures back', () => {
    const p = new Pace(steady(16.7));
    expect(asks(p, 90, 400, true)[0]).toBe('stop');
    expect(asks(new Pace(steady(16.7)), 30, 900, true)).toEqual([]);
  });
});
