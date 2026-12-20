import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { listAttempts } from '../../db/db';
import { Banner } from '../common/Banner';
import { useSettings } from '../settingsContext';
import { backupDue } from '../../db/backupDue';

const LINKS = [
  { to: '/me', label: 'Thống kê', end: true },
  { to: '/me/them-bai', label: 'Thêm bài' },
  { to: '/me/cach-tinh-diem', label: 'Cách tính điểm' },
  { to: '/me/sao-luu', label: 'Sao lưu' },
  { to: '/me/khoa-azure', label: 'Azure (tuỳ chọn)' },
  { to: '/huong-dan', label: 'Hướng dẫn' },
];

export function ParentLayout() {
  const [pending, setPending] = useState(0);
  const { settings } = useSettings();
  const location = useLocation();
  useEffect(() => {
    void listAttempts({ status: 'pending' }).then((l) => setPending(l.length));
  }, [location.pathname]);

  return (
    <div className="parent">
      <nav className="parent-nav">
        <div className="inner">
          <span className="brand">Chỗ của mẹ</span>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>{l.label}</NavLink>
          ))}
          <span className="spacer" />
          <NavLink to="/">← Về chỗ học của bé</NavLink>
        </div>
      </nav>
      <div className="page stack">
        {pending > 0 && (
          <Banner kind="warn">Có {pending} lượt nói của bé chưa chấm được (do mạng hoặc bộ chấm gặp lỗi). Máy sẽ tự chấm lại khi mở trang hoặc khi có mạng lại.</Banner>
        )}
        {settings && backupDue(settings, Date.now()) && (
          <Banner kind="info">Đã hơn 7 ngày chưa sao lưu. <NavLink to="/me/sao-luu">Sao lưu ngay</NavLink></Banner>
        )}
        <Outlet />
      </div>
    </div>
  );
}
