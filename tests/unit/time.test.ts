import { describe, expect, it } from 'vitest';
import { formatTime, parseTime } from '../../src/lesson/time';

describe('parseTime / formatTime', () => {
  it('đọc phút:giây', () => {
    expect(parseTime('1:05')).toBe(65);
    expect(parseTime('0:02.5')).toBe(2.5);
    expect(parseTime('12')).toBe(12);
    expect(parseTime(' 2:00 ')).toBe(120);
    expect(parseTime('1:75')).toBeNull();
    expect(parseTime('abc')).toBeNull();
    expect(parseTime('')).toBeNull();
  });
  it('viết phút:giây', () => {
    expect(formatTime(65)).toBe('1:05');
    expect(formatTime(2.46, true)).toBe('0:02.5');
    expect(formatTime(0)).toBe('0:00');
  });
});
