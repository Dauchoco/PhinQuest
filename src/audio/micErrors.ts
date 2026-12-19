/** Câu tiếng Việt cho người lớn khi micro không dùng được. */
export function micErrorMessage(e: unknown): string {
  const name = (e as { name?: string })?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Trình duyệt đang chặn micro. Bấm vào biểu tượng ổ khoá (hoặc micro) bên trái thanh địa chỉ → chọn "Cho phép" (Allow) cho Micro → tải lại trang.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'Không tìm thấy micro. Hãy cắm micro hoặc tai nghe có micro rồi thử lại.';
  }
  if (name === 'NotReadableError' || name === 'AbortError') {
    return 'Micro đang bị chương trình khác dùng (ví dụ Zoom, Zalo). Hãy tắt chương trình đó rồi thử lại.';
  }
  return 'Không bật được micro. Hãy kiểm tra micro rồi tải lại trang.';
}
