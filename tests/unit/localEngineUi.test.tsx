import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { IDBFactory } from 'fake-indexeddb';
import { ModelDownload } from '../../src/ui/setup/ModelDownload';
import { KeySettingsPage } from '../../src/ui/parent/KeySettingsPage';
import { ScoringSettingsPage } from '../../src/ui/parent/ScoringSettingsPage';
import { SettingsProvider } from '../../src/ui/settingsContext';
import { closeAppDb, getSettings, saveSettings } from '../../src/db/db';
import { createMockSpeech } from '../../src/azure/mockSpeech';

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  delete window.__speechServiceOverride;
});

const wrap = (ui: React.ReactNode) => render(<SettingsProvider><MemoryRouter>{ui}</MemoryRouter></SettingsProvider>);

describe('tải bộ nghe giọng nói', () => {
  it('hiện tiến độ rồi báo xong', async () => {
    window.__speechServiceOverride = createMockSpeech({ delayMs: 5 });
    let done = false;
    const user = userEvent.setup();
    render(<ModelDownload onReady={() => { done = true; }} />);
    expect(screen.getByText(/khoảng 80 MB/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tải bộ nghe giọng nói/ }));
    expect(await screen.findByText(/Đã tải xong/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    expect(done).toBe(true);
  });
  it('lỗi mạng → câu tiếng Việt và nút thử lại', async () => {
    window.__speechServiceOverride = createMockSpeech({ delayMs: 5, prepareError: 'model' });
    const user = userEvent.setup();
    render(<ModelDownload onReady={() => {}} />);
    await user.click(screen.getByRole('button', { name: /Tải bộ nghe giọng nói/ }));
    expect(await screen.findByText(/Chưa tải được bộ nghe giọng nói/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thử lại/ })).toBeInTheDocument();
  });
});

describe('Azure là tuỳ chọn', () => {
  it('chưa có khoá thì không bật được; có khoá thì bật chấm bằng Azure', async () => {
    window.__speechServiceOverride = createMockSpeech();
    const user = userEvent.setup();
    wrap(<KeySettingsPage />);
    const toggle = await screen.findByRole('checkbox', { name: /Chấm bằng Azure/ });
    expect(toggle).toBeDisabled();
    await user.type(screen.getByLabelText(/Khoá Azure/), 'abc');
    await user.click(screen.getByRole('button', { name: /Kiểm tra khoá/ }));
    await screen.findByText(/Khoá dùng được/);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /Chấm bằng Azure/ })).toBeEnabled());
    await user.click(screen.getByRole('checkbox', { name: /Chấm bằng Azure/ }));
    await waitFor(async () => expect((await getSettings()).engine).toBe('azure'));
  });
});

describe('cách tính điểm khi chấm trên máy', () => {
  it('ngữ điệu bị khoá và có ghi chú; trôi chảy ghi là ước tính', async () => {
    wrap(<ScoringSettingsPage />);
    expect(await screen.findByRole('checkbox', { name: /Ngữ điệu/ })).toBeDisabled();
    expect(screen.getByText(/Chấm trên máy chưa đo được ngữ điệu/)).toBeInTheDocument();
    expect(screen.getByText(/ước tính/)).toBeInTheDocument();
  });
  it('khi chấm bằng Azure thì bật được ngữ điệu', async () => {
    await saveSettings({ engine: 'azure', azureKey: 'k' });
    wrap(<ScoringSettingsPage />);
    expect(await screen.findByRole('checkbox', { name: /Ngữ điệu/ })).toBeEnabled();
  });
});
