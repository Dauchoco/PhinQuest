import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { IDBFactory } from 'fake-indexeddb';
import { ScoringSettingsPage } from '../../src/ui/parent/ScoringSettingsPage';
import { SettingsProvider } from '../../src/ui/settingsContext';
import { closeAppDb, getSettings, saveSettings } from '../../src/db/db';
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
});
