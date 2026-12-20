import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useHistory, useUndoKeys } from '../../src/ui/common/useHistory';
import { UndoButtons } from '../../src/ui/common/UndoButtons';

function Demo() {
  const h = useHistory(0);
  useUndoKeys(h.undo, h.redo, true);
  return (
    <div>
      <UndoButtons canUndo={h.canUndo} canRedo={h.canRedo} onUndo={h.undo} onRedo={h.redo} />
      <output>{h.value}</output>
      <button onClick={() => h.set((v) => v + 1)}>Cộng</button>
      <input aria-label="ô chữ" />
      <select aria-label="chọn"><option>a</option><option>b</option></select>
    </div>
  );
}

const value = () => screen.getByRole('status').textContent;

describe('useHistory + phím + nút', () => {
  it('Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z và nút', async () => {
    const u = userEvent.setup();
    render(<Demo />);
    expect(screen.getByRole('button', { name: /Hoàn tác/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Làm lại/ })).toBeDisabled();
    await u.click(screen.getByText('Cộng'));
    await u.click(screen.getByText('Cộng'));
    expect(value()).toBe('2');
    await u.keyboard('{Control>}z{/Control}');
    expect(value()).toBe('1');
    await u.keyboard('{Control>}y{/Control}');
    expect(value()).toBe('2');
    await u.keyboard('{Control>}z{/Control}');
    await u.keyboard('{Control>}{Shift>}Z{/Shift}{/Control}');
    expect(value()).toBe('2');
    await u.click(screen.getByRole('button', { name: /Hoàn tác/ }));
    expect(value()).toBe('1');
    await u.click(screen.getByRole('button', { name: /Làm lại/ }));
    expect(value()).toBe('2');
    expect(screen.getByRole('button', { name: /Làm lại/ })).toBeDisabled();
  });

  it('đang gõ trong ô chữ thì Ctrl+Z để trình duyệt lo', async () => {
    const u = userEvent.setup();
    render(<Demo />);
    await u.click(screen.getByText('Cộng'));
    await u.click(screen.getByLabelText('ô chữ'));
    await u.keyboard('{Control>}z{/Control}');
    expect(value()).toBe('1');
  });

  it('ô chọn (select) đang giữ focus thì Ctrl+Z vẫn hoàn tác', async () => {
    const u = userEvent.setup();
    render(<Demo />);
    await u.click(screen.getByText('Cộng'));
    await u.selectOptions(screen.getByLabelText('chọn'), 'b');
    await u.keyboard('{Control>}z{/Control}');
    expect(value()).toBe('0');
  });
});
