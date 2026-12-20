import { describe, expect, it } from 'vitest';
import { breakGroup, createHistory, mapAll, push, redo, undo } from '../../src/lesson/history';

describe('lịch sử hoàn tác', () => {
  it('hoàn tác rồi làm lại', () => {
    let h = createHistory(1);
    h = push(h, 2);
    h = push(h, 3);
    expect(h.present).toBe(3);
    h = undo(h);
    expect(h.present).toBe(2);
    h = undo(h);
    expect(h.present).toBe(1);
    expect(undo(h)).toBe(h); // hết bước thì không đổi
    h = redo(redo(h));
    expect(h.present).toBe(3);
    expect(redo(h)).toBe(h);
  });

  it('làm thao tác mới sau khi hoàn tác thì mất bước làm lại', () => {
    let h = push(push(createHistory('a'), 'b'), 'c');
    h = push(undo(h), 'x');
    expect(h.future).toEqual([]);
    expect(undo(h).present).toBe('b');
  });

  it('cùng nhóm thì gộp thành một bước, breakGroup tách ra', () => {
    let h = createHistory(0);
    h = push(h, 1, { group: 'kéo' });
    h = push(h, 2, { group: 'kéo' });
    h = push(h, 3, { group: 'kéo' });
    expect(h.past).toEqual([0]);
    h = breakGroup(h);
    h = push(h, 4, { group: 'kéo' });
    expect(h.past).toEqual([0, 3]);
    h = push(h, 5, { group: 'khác' });
    expect(h.past).toEqual([0, 3, 4]);
  });

  it('sau hoàn tác thì nhóm cũ không gộp tiếp', () => {
    let h = push(push(createHistory(0), 1, { group: 'g' }), 2, { group: 'g' });
    h = push(undo(h), 9, { group: 'g' });
    expect(h.past).toEqual([0]);
    expect(h.present).toBe(9);
  });

  it('thao tác không đổi gì thì không thành bước', () => {
    const same = (a: { n: number }, b: { n: number }) => a.n === b.n;
    const h = createHistory({ n: 1 });
    expect(push(h, { n: 1 }, { same })).toBe(h);
    expect(push(h, 1 as never)).not.toBe(h);
  });

  it('nhớ tối đa 100 bước', () => {
    let h = createHistory(0);
    for (let i = 1; i <= 105; i++) h = push(h, i);
    expect(h.past.length).toBe(100);
    expect(h.past[0]).toBe(5);
  });

  it('mapAll đổi mọi bước', () => {
    let h = push(push(createHistory(1), 2), 3);
    h = undo(h);
    h = mapAll(h, (n) => n * 10);
    expect(h.past).toEqual([10]);
    expect(h.present).toBe(20);
    expect(h.future).toEqual([30]);
  });
});
