import type { ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SettingsProvider, useSettings } from './ui/settingsContext';
import { BrowserGate } from './ui/setup/BrowserGate';
import { SetupPage } from './ui/setup/SetupPage';
import { ParentLayout } from './ui/parent/ParentLayout';
import { KeySettingsPage } from './ui/parent/KeySettingsPage';
import { AddVideoPage } from './ui/parent/AddVideoPage';
import { LessonEditorPage } from './ui/parent/LessonEditorPage';
import { DashboardPage } from './ui/parent/DashboardPage';
import { ScoringSettingsPage } from './ui/parent/ScoringSettingsPage';
import { BackupPage } from './ui/parent/BackupPage';
import { LibraryPage } from './ui/kid/LibraryPage';
import { PracticePage } from './ui/kid/PracticePage';
import { RolePlayPage } from './ui/kid/RolePlayPage';
import { GuidePage } from './ui/guide/GuidePage';

function SetupGuard({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const location = useLocation();
  if (!settings) return null;
  const free = location.pathname === '/thiet-lap' || location.pathname === '/huong-dan';
  if (!settings.setupDone && !free) return <Navigate to="/thiet-lap" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserGate>
      <SettingsProvider>
        <HashRouter>
          <SetupGuard>
            <Routes>
              <Route path="/" element={<LibraryPage />} />
              <Route path="/hoc/:lessonId/tung-cau" element={<PracticePage />} />
              <Route path="/hoc/:lessonId/nhap-vai/:speaker" element={<RolePlayPage />} />
              <Route path="/thiet-lap" element={<SetupPage />} />
              <Route path="/huong-dan" element={<GuidePage />} />
              <Route path="/me" element={<ParentLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="them-bai" element={<AddVideoPage />} />
                <Route path="bai/:lessonId" element={<LessonEditorPage />} />
                <Route path="cach-tinh-diem" element={<ScoringSettingsPage />} />
                <Route path="sao-luu" element={<BackupPage />} />
                <Route path="khoa-azure" element={<KeySettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SetupGuard>
        </HashRouter>
      </SettingsProvider>
    </BrowserGate>
  );
}
