import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppSettings } from '../db/schema';
import { getSettings, saveSettings } from '../db/db';
import { setActiveEngine } from '../azure/speechService';

interface Ctx { settings: AppSettings | null; update: (patch: Partial<AppSettings>) => Promise<void>; reload: () => Promise<void> }
const SettingsContext = createContext<Ctx>({ settings: null, update: async () => {}, reload: async () => {} });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const reload = useCallback(async () => setSettings(await getSettings()), []);
  const update = useCallback(async (patch: Partial<AppSettings>) => setSettings(await saveSettings(patch)), []);
  useEffect(() => { void reload(); }, [reload]);
  // Bộ chấm đang dùng đi theo cài đặt (Azure chỉ khi đã bật và có khoá).
  useEffect(() => {
    if (settings) setActiveEngine(settings.engine === 'azure' && settings.azureKey ? 'azure' : 'local');
  }, [settings]);
  return <SettingsContext.Provider value={{ settings, update, reload }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
