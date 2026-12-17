// Round 20 "Depth" (docs/41-depth.md): which version of the 3D layer a visitor gets.
import { describe, expect, it } from 'vitest';
import { chooseDepth, type DepthEnv } from '../../src/scripts/depth/gate';

const laptop: DepthEnv = { reducedMotion: false, saveData: false, webgl: true, finePointer: true, width: 1440 };

describe('chooseDepth', () => {
  it('is off with reduced motion, Save-Data or no WebGL', () => {
    expect(chooseDepth({ ...laptop, reducedMotion: true })).toBe('off');
    expect(chooseDepth({ ...laptop, saveData: true })).toBe('off');
    expect(chooseDepth({ ...laptop, webgl: false })).toBe('off');
  });
  it('is full on a laptop or desktop with a mouse, from 1024px, when memory and cores are unknown or at least 4', () => {
    expect(chooseDepth(laptop)).toBe('full');
    expect(chooseDepth({ ...laptop, width: 1024 })).toBe('full');
    expect(chooseDepth({ ...laptop, memory: 4, cores: 4 })).toBe('full');
  });
  it('is lite on touch screens, narrow windows and small machines', () => {
    expect(chooseDepth({ ...laptop, finePointer: false })).toBe('lite');
    expect(chooseDepth({ ...laptop, width: 1023 })).toBe('lite');
    expect(chooseDepth({ ...laptop, memory: 2 })).toBe('lite');
    expect(chooseDepth({ ...laptop, cores: 2 })).toBe('lite');
  });
});
