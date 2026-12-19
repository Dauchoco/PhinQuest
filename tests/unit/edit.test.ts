import { describe, expect, it } from 'vitest';
import { deleteSentence, mergeWithPrevious, setSpeaker, setText, setTimes, splitSentence } from '../../src/lesson/edit';
import type { Sentence } from '../../src/db/schema';

function sentence(id: string, order: number, text: string, start: number, speaker = 'A'): Sentence {
  const words = text.split(' ').map((t, i) => ({ text: t, startSec: start + i, endSec: start + i + 0.8 }));
  return { id, lessonId: 'L', order, speaker, startSec: start, endSec: start + words.length - 0.2, text, words };
}

const list = (): Sentence[] => [
  sentence('s0', 0, 'Hi.', 0),
  sentence('s1', 1, 'I have a dog and a cat.', 2, 'B'),
  sentence('s2', 2, 'Nice!', 10),
];

describe('splitSentence', () => {
  it('tách tại từ thứ 4, đánh lại order', () => {
    const r = splitSentence(list(), 's1', 4);
    expect(r.map((s) => s.text)).toEqual(['Hi.', 'I have a dog', 'and a cat.', 'Nice!']);
    expect(r.map((s) => s.order)).toEqual([0, 1, 2, 3]);
    expect(r[2].startSec).toBe(list()[1].words![4].startSec);
    expect(r[1].endSec).toBe(list()[1].words![3].endSec);
    expect(r[2].speaker).toBe('B');
    expect(r[1].id).toBe('s1');
    expect(r[2].id).not.toBe('s1');
  });
  it('câu không có thời gian từng từ → chia theo tỷ lệ số chữ', () => {
    const l = list();
    l[1] = { ...l[1], words: null, startSec: 0, endSec: 10, text: 'aaaa bbbbbb' };
    const r = splitSentence(l, 's1', 1);
    expect(r[1].text).toBe('aaaa');
    expect(r[2].text).toBe('bbbbbb');
    expect(r[2].startSec).toBeCloseTo(4, 0);
    expect(r[1].words).toBeNull();
  });
});

describe('mergeWithPrevious / deleteSentence / setSpeaker', () => {
  it('gộp giữ người nói câu trên và nối chữ', () => {
    const r = mergeWithPrevious(list(), 's1');
    expect(r).toHaveLength(2);
    expect(r[0].text).toBe('Hi. I have a dog and a cat.');
    expect(r[0].speaker).toBe('A');
    expect(r[0].endSec).toBe(list()[1].endSec);
    expect(r[0].words).toHaveLength(8);
    expect(r.map((s) => s.order)).toEqual([0, 1]);
  });
  it('gộp câu đầu tiên thì không đổi gì', () => {
    expect(mergeWithPrevious(list(), 's0')).toEqual(list());
  });
  it('xoá và đánh lại order', () => {
    expect(deleteSentence(list(), 's0').map((s) => [s.id, s.order])).toEqual([['s1', 0], ['s2', 1]]);
  });
  it('đổi người nói', () => {
    expect(setSpeaker(list(), 's0', 'B')[0].speaker).toBe('B');
  });
});

describe('setTimes / setText', () => {
  it('kẹp end > start', () => {
    const r = setTimes(list(), 's0', 5, 3);
    expect(r[0].startSec).toBe(5);
    expect(r[0].endSec).toBeGreaterThan(5);
  });
  it('đổi chữ → bỏ thời gian từng từ', () => {
    expect(setText(list(), 's1', 'I have a big dog.')[1].words).toBeNull();
  });
  it('chỉ đổi hoa thường / khoảng trắng → giữ thời gian từng từ', () => {
    const r = setText(list(), 's1', 'i have  a dog and a CAT.');
    expect(r[1].words).not.toBeNull();
    expect(r[1].text).toBe('i have  a dog and a CAT.');
  });
});
