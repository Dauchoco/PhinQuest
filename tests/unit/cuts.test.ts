import { describe, expect, it } from 'vitest';
import { addCut, initialCuts, moveCut, removeCut, segmentsOf, setSegMeta } from '../../src/lesson/cuts';

const D = 120;

describe('vạch cắt', () => {
  it('ban đầu: một đoạn cả video, tên = tên file', () => {
    const segs = segmentsOf(initialCuts(), D, 'Bài');
    expect(segs).toEqual([{ index: 0, start: 0, end: D, name: 'Bài', skipped: false, problem: null }]);
  });

  it('cắt tách đúng đoạn, vạch luôn tăng dần, tên mặc định theo phần', () => {
    let s = addCut(initialCuts(), 60, D);
    s = addCut(s, 20, D);
    expect(s.cuts).toEqual([20, 60]);
    expect(segmentsOf(s, D, 'Bài').map((g) => [g.start, g.end, g.name])).toEqual([
      [0, 20, 'Bài – phần 1'], [20, 60, 'Bài – phần 2'], [60, D, 'Bài – phần 3'],
    ]);
  });

  it('cắt sát vạch cũ hoặc sát đầu/cuối (< 0,5 giây) thì bỏ qua', () => {
    const s = addCut(initialCuts(), 60, D);
    expect(addCut(s, 60.3, D)).toEqual(s);
    expect(addCut(s, 0.2, D)).toEqual(s);
    expect(addCut(s, D - 0.2, D)).toEqual(s);
  });

  it('đoạn mới bên phải: tên mặc định, bỏ/giữ theo đoạn bị tách; tên tự đặt được giữ', () => {
    let s = addCut(initialCuts(), 60, D);
    s = setSegMeta(s, 1, { name: 'Pets', skipped: true });
    s = addCut(s, 90, D);
    expect(s.segs).toEqual([{ name: null, skipped: false }, { name: 'Pets', skipped: true }, { name: null, skipped: true }]);
  });

  it('kéo vạch bị kẹp giữa hai vạch bên cạnh và trong video', () => {
    const s = addCut(addCut(initialCuts(), 20, D), 60, D);
    expect(moveCut(s, 0, 70, D).cuts).toEqual([59.5, 60]);
    expect(moveCut(s, 0, -5, D).cuts).toEqual([0.5, 60]);
    // vạch không còn tồn tại (vừa bị hoàn tác giữa lúc kéo) thì không làm hỏng trạng thái
    expect(moveCut(initialCuts(), 0, 30, D)).toEqual(initialCuts());
    expect(moveCut(s, 5, 30, D)).toBe(s);
    expect(moveCut(s, 1, 500, D).cuts).toEqual([20, D - 0.5]);
    expect(moveCut(s, 1, 40, D).cuts).toEqual([20, 40]);
  });

  it('xoá vạch: gộp hai đoạn; tên lấy đoạn trái (trái chưa đặt thì lấy phải); chỉ bỏ khi cả hai đều bỏ', () => {
    let s = addCut(addCut(initialCuts(), 20, D), 60, D);
    s = setSegMeta(s, 0, { skipped: true });
    s = setSegMeta(s, 1, { name: 'Shopping' });
    let r = removeCut(s, 0);
    expect(r.cuts).toEqual([60]);
    expect(r.segs).toEqual([{ name: 'Shopping', skipped: false }, { name: null, skipped: false }]);
    s = setSegMeta(setSegMeta(s, 0, { name: 'Mở đầu' }), 1, { skipped: true });
    r = removeCut(s, 0);
    expect(r.segs[0]).toEqual({ name: 'Mở đầu', skipped: true });
  });

  it('đoạn quá ngắn hoặc quá 15 phút thì báo; đoạn bị bỏ thì không báo', () => {
    let s = addCut(addCut(initialCuts(), 2, 1800), 1000, 1800);
    let segs = segmentsOf(s, 1800, 'Bài');
    expect(segs[0].problem).toMatch(/3 giây/);
    expect(segs[1].problem).toMatch(/15 phút/);
    expect(segs[2].problem).toBeNull();
    s = setSegMeta(setSegMeta(s, 0, { skipped: true }), 1, { skipped: true });
    segs = segmentsOf(s, 1800, 'Bài');
    expect(segs.map((g) => g.problem)).toEqual([null, null, null]);
  });

  it('tên chỉ toàn khoảng trắng thì dùng tên mặc định', () => {
    const s = setSegMeta(addCut(initialCuts(), 60, D), 0, { name: '   ' });
    expect(segmentsOf(s, D, 'Bài')[0].name).toBe('Bài – phần 1');
  });
});
