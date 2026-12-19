import { describe, expect, it } from 'vitest';
import { DEFAULT_COVER, moveCover, resizeCover } from '../../src/lesson/cover';

const c = { ...DEFAULT_COVER, enabled: true, x: 0.1, y: 0.7, w: 0.8, h: 0.2 };

describe('ô che phụ đề', () => {
  it('kéo không ra khỏi khung', () => {
    expect(moveCover(c, -1, 0).x).toBe(0);
    expect(moveCover(c, 1, 0).x).toBeCloseTo(0.2);
    expect(moveCover(c, 0, 1).y).toBeCloseTo(0.8);
    expect(moveCover(c, 0, -1).y).toBe(0);
    const m = moveCover(c, 0.05, -0.1);
    expect(m.x).toBeCloseTo(0.15);
    expect(m.y).toBeCloseTo(0.6);
    expect([m.w, m.h]).toEqual([0.8, 0.2]);
  });
  it('đổi cỡ không nhỏ hơn 0.05 và không vượt mép', () => {
    expect(resizeCover(c, -1, -1)).toMatchObject({ w: 0.05, h: 0.05 });
    expect(resizeCover(c, 1, 1).w).toBeCloseTo(0.9);
    expect(resizeCover(c, 1, 1).h).toBeCloseTo(0.3);
  });
  it('mặc định tắt, nằm ở dưới', () => {
    expect(DEFAULT_COVER).toEqual({ enabled: false, x: 0, y: 0.8, w: 1, h: 0.18 });
  });
});
