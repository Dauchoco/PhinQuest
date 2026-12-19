import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { IDBFactory } from 'fake-indexeddb';
import { KeyForm } from '../../src/ui/setup/KeyForm';
import { isSupportedBrowser } from '../../src/ui/setup/BrowserGate';
import { closeAppDb, getSettings } from '../../src/db/db';
import { createMockSpeech } from '../../src/azure/mockSpeech';
import { SpeechError, speechErrorMessage } from '../../src/azure/speechService';

beforeEach(async () => {
  await closeAppDb();
  globalThis.indexedDB = new IDBFactory();
  delete window.__speechServiceOverride;
});

async function fillAndCheck() {
  const user = userEvent.setup();
  render(<MemoryRouter><KeyForm onSaved={() => {}} /></MemoryRouter>);
  await user.type(screen.getByLabelText(/Khoá Azure/), 'abc123');
  await user.selectOptions(screen.getByLabelText(/Vùng/), 'eastus');
  await user.click(screen.getByRole('button', { name: /Kiểm tra khoá/ }));
}

describe('KeyForm', () => {
  it('khoá sai → hiện câu lỗi, không lưu', async () => {
    window.__speechServiceOverride = createMockSpeech({ checkKeyError: 'bad-key' });
    await fillAndCheck();
    expect(await screen.findByText(speechErrorMessage(new SpeechError('bad-key')))).toBeInTheDocument();
    expect((await getSettings()).azureKey).toBe('');
  });
  it('khoá đúng → lưu khoá và vùng', async () => {
    window.__speechServiceOverride = createMockSpeech();
    await fillAndCheck();
    expect(await screen.findByText(/Khoá dùng được/)).toBeInTheDocument();
    const s = await getSettings();
    expect(s.azureKey).toBe('abc123');
    expect(s.azureRegion).toBe('eastus');
  });
});

describe('isSupportedBrowser', () => {
  const chromeWin = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const edgeWin = chromeWin + ' Edg/131.0.0.0';
  const firefox = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
  const safari = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
  const chromeAndroid = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const opera = chromeWin + ' OPR/115.0.0.0';
  it('Chrome và Edge trên Windows được', () => {
    expect(isSupportedBrowser(chromeWin)).toBe(true);
    expect(isSupportedBrowser(edgeWin)).toBe(true);
  });
  it('Firefox, Safari, Opera, điện thoại không được', () => {
    expect(isSupportedBrowser(firefox)).toBe(false);
    expect(isSupportedBrowser(safari)).toBe(false);
    expect(isSupportedBrowser(opera)).toBe(false);
    expect(isSupportedBrowser(chromeAndroid)).toBe(false);
  });
});
