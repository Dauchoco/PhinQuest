import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { IDBFactory } from 'fake-indexeddb';
import { ScoringSettingsPage } from '../../src/ui/parent/ScoringSettingsPage';
import { SettingsProvider } from '../../src/ui/settingsContext';
import { addAttempt, closeAppDb, getSettings, saveSettings } from '../../src/db/db';
import type { Attempt } from '../../src/db/schema';
import { PRESETS } from '../../src/scoring/formula';

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
});

function renderPage() {
  render(<SettingsProvider><MemoryRouter><ScoringSettingsPage /></MemoryRouter></SettingsProvider>);
}

describe('màn hình cách tính điểm', () => {
  it('tắt "Nói đủ từ" rồi lưu', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('checkbox', { name: /Nói đủ từ/ }));
    await user.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(async () => expect((await getSettings()).formula.enabled.completeness).toBe(false));
  });

  it('"Về mặc định" đưa về mức Mới bắt đầu', async () => {
    await saveSettings({ formula: PRESETS.advanced });
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('checkbox', { name: /Trôi chảy/, checked: true });
    await user.click(screen.getByRole('button', { name: 'Về mặc định' }));
    await user.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(async () => expect((await getSettings()).formula).toEqual(PRESETS.beginner));
  });

  it('mốc đạt nhập 65 → lưu 65', async () => {
    const user = userEvent.setup();
    renderPage();
    const box = await screen.findByLabelText(/Mốc đạt/);
    await user.clear(box);
    await user.type(box, '65');
    await user.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(async () => expect((await getSettings()).formula.passThreshold).toBe(65));
  });

  it('chọn mức "Dễ (bé mới tập)" → mốc đạt 55 và lưu đúng mức Dễ', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.selectOptions(await screen.findByRole('combobox'), 'easy');
    expect(screen.getByLabelText(/Mốc đạt/)).toHaveValue(55);
    await user.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(async () => expect((await getSettings()).formula).toEqual(PRESETS.easy));
  });

  it('chưa có lượt nào được chấm → nói rõ', async () => {
    renderPage();
    expect(await screen.findByText(/Con chưa có lượt nào được chấm/)).toBeInTheDocument();
  });

  it('điểm 10 lượt gần nhất: đổi mốc thì số lượt đạt đổi theo', async () => {
    for (let i = 0; i < 12; i++) {
      const a: Attempt = {
        id: `z${11 - i}`, lessonId: 'L', sentenceId: 's', sentenceText: 'Hi', locale: 'en-US', mode: 'practice',
        createdAt: 1000 + i, durationSec: 1, recordingId: null, status: 'scored',
        components: { accuracy: 40 + 5 * i, completeness: 100, fluency: 100, prosody: 100 }, words: [], raw: null,
      };
      await addAttempt(a, null, null);
    }
    await addAttempt({ id: 'p', lessonId: 'L', sentenceId: 's', sentenceText: 'Hi', locale: 'en-US', mode: 'practice', createdAt: 5000,
      durationSec: 1, recordingId: null, status: 'pending', components: null, words: [], raw: null }, null, null);
    const user = userEvent.setup();
    renderPage();
    const line = (n: number) => (_: string, el: Element | null) => el?.tagName === 'P' && el.textContent === `Với mốc này, con đạt ${n}/10 lượt.`;
    expect(await screen.findByText(line(8))).toBeInTheDocument();
    const box = screen.getByLabelText(/Mốc đạt/);
    await user.clear(box);
    await user.type(box, '80');
    expect(await screen.findByText(line(5))).toBeInTheDocument();
  });
});

