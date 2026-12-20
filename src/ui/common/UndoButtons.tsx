export function UndoButtons({ canUndo, canRedo, onUndo, onRedo }: {
  canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void;
}) {
  return (
    <span className="row undo-buttons">
      <button type="button" className="btn btn-small" disabled={!canUndo} onClick={onUndo} title="Hoàn tác bước vừa làm (Ctrl+Z)">↶ Hoàn tác</button>
      <button type="button" className="btn btn-small" disabled={!canRedo} onClick={onRedo} title="Làm lại bước vừa hoàn tác (Ctrl+Y)">↷ Làm lại</button>
    </span>
  );
}
