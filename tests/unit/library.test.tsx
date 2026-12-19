import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { IDBFactory } from 'fake-indexeddb';
import { LibraryPage } from '../../src/ui/kid/LibraryPage';
import { closeAppDb, replaceSentences, saveLesson, saveVideo } from '../../src/db/db';
import type { Lesson } from '../../src/db/schema';
import { DEFAULT_COVER } from '../../src/lesson/cover';

const lesson = (id: string, status: Lesson['status']): Lesson => ({ id, title: 'Bài ' + id, status, createdAt: 1, updatedAt: 1,
  videoId: 'v' + id, videoFileName: '', rangeStartSec: 0, rangeEndSec: 1, coverImage: null,
  speakerNames: { A: 'Tom', B: 'Lily' }, locale: 'en-US', subtitleCover: DEFAULT_COVER });

function RolePlayProbe() {
  const { speaker } = useParams();
  return <p>Nhập vai {speaker}</p>;
}

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  URL.createObjectURL = () => 'blob:x';
  for (const [id, st] of [['R', 'ready'], ['D', 'draft']] as const) {
    await saveLesson(lesson(id, st));
    await saveVideo({ id: 'v' + id, blob: new Blob(['v']), fileName: '', mimeType: 'video/mp4' });
    await replaceSentences(id, [{ id: id + 's', lessonId: id, order: 0, speaker: 'A', startSec: 0, endSec: 1, text: 'Hi', words: null }]);
  }
});

describe('thư viện của bé', () => {
  it('chỉ hiện bài đã lưu; nhập vai mặc định vai B với tên đã đặt', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LibraryPage />} />
          <Route path="/hoc/:lessonId/nhap-vai/:speaker" element={<RolePlayProbe />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Bài R')).toBeInTheDocument();
    expect(screen.queryByText('Bài D')).not.toBeInTheDocument();
    await user.click(screen.getByText('Bài R'));
    await user.click(screen.getByRole('button', { name: /Nhập vai/ }));
    expect(screen.getByRole('radio', { name: /Lily/ })).toBeChecked();
    await user.click(screen.getByRole('button', { name: /Bắt đầu nhập vai/ }));
    expect(await screen.findByText('Nhập vai B')).toBeInTheDocument();
  });

  it('chưa có bài nào → hướng dẫn nhờ mẹ thêm bài', async () => {
    await closeAppDb();
    globalThis.indexedDB = new IDBFactory();
    render(<MemoryRouter><LibraryPage /></MemoryRouter>);
    expect(await screen.findByText(/Chưa có bài nào/)).toBeInTheDocument();
  });
});
