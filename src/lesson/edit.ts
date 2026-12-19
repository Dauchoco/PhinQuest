import type { Sentence, SpeakerId } from '../db/schema';

const renumber = (list: Sentence[]): Sentence[] => list.map((s, i) => (s.order === i ? s : { ...s, order: i }));
const update = (list: Sentence[], id: string, fn: (s: Sentence) => Sentence): Sentence[] =>
  list.map((s) => (s.id === id ? fn(s) : s));
const normalize = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();

/** Tách câu `id` thành hai, câu sau bắt đầu từ từ thứ `wordIndex`. */
export function splitSentence(list: Sentence[], id: string, wordIndex: number): Sentence[] {
  const i = list.findIndex((s) => s.id === id);
  if (i < 0) return list;
  const s = list[i];
  const tokens = s.text.trim().split(/\s+/);
  if (wordIndex <= 0 || wordIndex >= tokens.length) return list;
  const firstText = tokens.slice(0, wordIndex).join(' ');
  const secondText = tokens.slice(wordIndex).join(' ');
  let first: Sentence;
  let second: Sentence;
  if (s.words && s.words.length === tokens.length) {
    const w1 = s.words.slice(0, wordIndex);
    const w2 = s.words.slice(wordIndex);
    first = { ...s, text: firstText, words: w1, endSec: w1[w1.length - 1].endSec };
    second = { ...s, id: crypto.randomUUID(), text: secondText, words: w2, startSec: w2[0].startSec };
  } else {
    const ratio = firstText.length / (firstText.length + secondText.length);
    const cut = s.startSec + (s.endSec - s.startSec) * ratio;
    first = { ...s, text: firstText, words: null, endSec: cut };
    second = { ...s, id: crypto.randomUUID(), text: secondText, words: null, startSec: cut };
  }
  return renumber([...list.slice(0, i), first, second, ...list.slice(i + 1)]);
}

/** Gộp câu `id` vào câu ngay trên nó (giữ người nói của câu trên). */
export function mergeWithPrevious(list: Sentence[], id: string): Sentence[] {
  const i = list.findIndex((s) => s.id === id);
  if (i <= 0) return list;
  const prev = list[i - 1];
  const cur = list[i];
  const merged: Sentence = {
    ...prev,
    text: `${prev.text} ${cur.text}`,
    endSec: Math.max(prev.endSec, cur.endSec),
    words: prev.words && cur.words ? [...prev.words, ...cur.words] : null,
  };
  return renumber([...list.slice(0, i - 1), merged, ...list.slice(i + 1)]);
}

export function deleteSentence(list: Sentence[], id: string): Sentence[] {
  return renumber(list.filter((s) => s.id !== id));
}

export function setSpeaker(list: Sentence[], id: string, speaker: SpeakerId): Sentence[] {
  return update(list, id, (s) => ({ ...s, speaker }));
}

/** Đặt thời gian bắt đầu/kết thúc; luôn đảm bảo end > start. */
export function setTimes(list: Sentence[], id: string, startSec: number, endSec: number): Sentence[] {
  const start = Math.max(0, startSec);
  return update(list, id, (s) => ({ ...s, startSec: start, endSec: Math.max(endSec, start + 0.1) }));
}

/** Sửa chữ. Chữ khác thật (không chỉ hoa thường/khoảng trắng) → bỏ thời gian từng từ. */
export function setText(list: Sentence[], id: string, text: string): Sentence[] {
  return update(list, id, (s) => ({ ...s, text, words: normalize(text) === normalize(s.text) ? s.words : null }));
}
