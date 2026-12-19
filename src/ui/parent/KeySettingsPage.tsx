import { KeyForm } from '../setup/KeyForm';

export function KeySettingsPage() {
  return (
    <div className="card stack">
      <h1>Khoá Azure</h1>
      <p>Đổi khoá khi tạo khoá mới hoặc khi Azure báo khoá không đúng.</p>
      <KeyForm onSaved={() => {}} />
    </div>
  );
}
