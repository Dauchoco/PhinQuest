import type { AppSettings } from './schema';

const WEEK = 7 * 24 * 3600 * 1000;

/** Có dữ liệu mới chưa sao lưu và đã quá 7 ngày kể từ lần sao lưu trước. */
export function backupDue(s: AppSettings, now: number): boolean {
  if (s.lastDataChangeAt === null) return false;
  const last = s.lastBackupAt ?? 0;
  return s.lastDataChangeAt > last && now - last > WEEK;
}
