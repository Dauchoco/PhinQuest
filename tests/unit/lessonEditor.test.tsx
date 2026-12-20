import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { IDBFactory } from 'fake-indexeddb';
import { LessonEditorPage } from '../../src/ui/parent/LessonEditorPage';
import { addAttempt, closeAppDb, getLesson, listAttempts, listSentences, replaceSentences, saveLesson, saveVideo } from '../../src/db/db';
import type { Lesson, Sentence } from '../../src/db/schema';
import { DEFAULT_COVER } from '../../src/lesson/cover';

const lesson: Lesson = {
  id: 'L1', title: 'At the zoo', status: 'draft', createdAt: 1, updatedAt: 1, videoId: 'V1', videoFileName: 'zoo.mp4',
  rangeStartSec: 0, rangeEndSec: 20, coverImage: null, speakerNames: { A: 'A', B: 'B' }, locale: 'en-US', subtitleCover: DEFAULT_COVER,
};
const s = (id: string, order: number, speaker: string, text: string): Sentence => ({
  id, lessonId: 'L1', order, speaker, startSec: order * 2, endSec: order * 2 + 1.5, text,
  words: text.split(' ').map((t, i) => ({ text: t, startSec: order * 2 + i * 0.2, endSec: order * 2 + i * 0.2 + 0.15 })),
});

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  URL.createObjectURL = () => 'blob:fake';
  URL.revokeObjectURL = () => {};
  await saveLesson(lesson);
  await saveVideo({ id: 'V1', blob: new Blob(['v']), fileName: 'zoo.mp4', mimeType: 'video/mp4' });
  await replaceSentences('L1', [s('s0', 0, 'A', 'Do you have a pet?'), s('s1', 1, 'B', 'Yes I do.'), s('s2', 2, 'A', 'Cool.')]);
  await addAttempt({ id: 'a1', lessonId: 'L1', sentenceId: 's2', sentenceText: 'Cool.', locale: 'en-US', mode: 'practice',
    createdAt: 5, durationSec: 1, recordingId: null, status: 'scored',
    components: { accuracy: 90, completeness: 90, fluency: 90, prosody: 90 }, words: [], raw: null }, null, null);
});

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={['/me/bai/L1']}>
      <Routes>
        <Route path="/me/bai/:lessonId" element={<LessonEditorPage />} />
        <Route path="/me" element={<p>Trang thống kê</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('trang cài đặt bài', () => {
  it('đổi người nói câu 2, xoá câu 3, sửa chữ câu 1 rồi lưu', async () => {
    const user = userEvent.setup();
    renderEditor();
    const rows = await screen.findAllByTestId('sentence-row');
    expect(rows).toHaveLength(3);
    await user.click(within(rows[1]).getByRole('button', { name: /Người nói/ }));
    await user.click(within(rows[2]).getByRole('button', { name: /Xoá câu/ }));
    const text = within(rows[0]).getByLabelText(/Lời thoại câu 1/);
    await user.clear(text);
    await user.type(text, 'Do you have a cat?');
    await user.click(screen.getAllByRole('button', { name: 'Lưu bài' })[0]);
    expect(await screen.findByText('Trang thống kê')).toBeInTheDocument();

    expect((await getLesson('L1'))?.status).toBe('ready');
    const saved = await listSentences('L1');
    expect(saved.map((x) => x.speaker)).toEqual(['A', 'A']);
    expect(saved[0].text).toBe('Do you have a cat?');
    expect(saved[0].words).toBeNull();
    expect(saved[1].words).not.toBeNull();
    expect(await listAttempts({ lessonId: 'L1' })).toHaveLength(1);
  });

  it('Ctrl+Z / Ctrl+Y và nút ↶ ↷: xoá câu, gõ chữ (một bước), tên bài', async () => {
    const user = userEvent.setup();
    renderEditor();
    let rows = await screen.findAllByTestId('sentence-row');
    const undoBtn = screen.getByRole('button', { name: '↶ Hoàn tác' });
    const redoBtn = screen.getByRole('button', { name: '↷ Làm lại' });
    expect(undoBtn).toBeDisabled();
    await user.click(within(rows[2]).getByRole('button', { name: /Xoá câu/ }));
    expect(screen.getAllByTestId('sentence-row')).toHaveLength(2);
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard('{Control>}z{/Control}');
    expect(screen.getAllByTestId('sentence-row')).toHaveLength(3);
    await user.keyboard('{Control>}y{/Control}');
    expect(screen.getAllByTestId('sentence-row')).toHaveLength(2);
    await user.click(undoBtn);
    expect(screen.getAllByTestId('sentence-row')).toHaveLength(3);

    rows = screen.getAllByTestId('sentence-row');
    await user.type(within(rows[0]).getByLabelText(/Lời thoại câu 1/), ' Yes');
    await user.type(screen.getByLabelText('Tên bài'), '!');
    await user.type(within(rows[0]).getByLabelText(/Lời thoại câu 1/), '!');
    (document.activeElement as HTMLElement | null)?.blur();
    await user.click(undoBtn); // bỏ "!" ở câu 1
    expect(screen.getByLabelText(/Lời thoại câu 1/)).toHaveValue('Do you have a pet? Yes');
    await user.click(undoBtn); // bỏ "!" ở tên bài
    expect(screen.getByLabelText('Tên bài')).toHaveValue('At the zoo');
    await user.click(undoBtn); // bỏ " Yes" — gõ liền là một bước
    expect(screen.getByLabelText(/Lời thoại câu 1/)).toHaveValue('Do you have a pet?');
    expect(redoBtn).not.toBeDisabled();

    await user.click(screen.getAllByRole('button', { name: 'Lưu bài' })[0]);
    expect(await screen.findByText('Trang thống kê')).toBeInTheDocument();
    expect((await listSentences('L1')).map((x) => x.text)).toEqual(['Do you have a pet?', 'Yes I do.', 'Cool.']);
  });

  it('thay video rồi hoàn tác: bài vẫn giữ video mới', async () => {
    await saveLesson({ ...lesson, videoId: 'V9' }); // video chưa có → hiện ô chọn lại file
    const user = userEvent.setup();
    renderEditor();
    const title = await screen.findByLabelText('Tên bài');
    await user.type(title, '!');
    await user.upload(await screen.findByLabelText('Chọn lại file video'), new File(['v2'], 'new.mp4', { type: 'video/mp4' }));
    await waitFor(() => expect(screen.queryByLabelText('Chọn lại file video')).toBeNull());
    await user.click(screen.getByRole('button', { name: '↶ Hoàn tác' }));
    expect(screen.getByLabelText('Tên bài')).toHaveValue('At the zoo');
    await user.click(screen.getAllByRole('button', { name: 'Lưu bài' })[0]);
    expect(await screen.findByText('Trang thống kê')).toBeInTheDocument();
    const saved = await getLesson('L1');
    expect(saved?.videoFileName).toBe('new.mp4');
    expect(saved?.videoId).not.toBe('V9');
  });

  it('chấm trên máy: nhãn giọng chấm không hứa chấm ngữ điệu', async () => {
    renderEditor();
    const opt = await screen.findByRole('option', { name: /Giọng Mỹ/ });
    expect(opt.textContent).not.toMatch(/có chấm ngữ điệu/);
    expect(screen.getByText(/ngữ điệu chỉ chấm khi dùng Azure/)).toBeInTheDocument();
  });
  it('đổi tên vai và giọng chấm được lưu', async () => {
    const user = userEvent.setup();
    renderEditor();
    const nameB = await screen.findByLabelText('Tên vai B');
    await user.clear(nameB);
    await user.type(nameB, 'Lily');
    await user.selectOptions(screen.getByLabelText(/Giọng chấm điểm/), 'en-GB');
    await user.click(screen.getAllByRole('button', { name: 'Lưu bài' })[0]);
    await screen.findByText('Trang thống kê');
    const l = await getLesson('L1');
    expect(l?.speakerNames.B).toBe('Lily');
    expect(l?.locale).toBe('en-GB');
  });

  it('tách câu tại từ được chọn', async () => {
    const user = userEvent.setup();
    renderEditor();
    const rows = await screen.findAllByTestId('sentence-row');
    await user.click(within(rows[0]).getByRole('button', { name: /Tách câu/ }));
    await user.click(within(rows[0]).getByRole('button', { name: 'Tách trước "a"' }));
    expect(await screen.findAllByTestId('sentence-row')).toHaveLength(4);
    await user.click(screen.getAllByRole('button', { name: 'Lưu bài' })[0]);
    await screen.findByText('Trang thống kê');
    expect((await listSentences('L1')).map((x) => x.text)).toEqual(['Do you have', 'a pet?', 'Yes I do.', 'Cool.']);
  });
});
