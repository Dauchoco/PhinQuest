/* Bảng màu mặc định đã kiểm (dataviz palette.md): ô 1 xanh dương, ô 2 cam. Chỉ giao diện sáng. */
export const SERIES = { practice: '#257de0', roleplay: '#f47230' } as const;

export const shortDay = (day: string) => { const [, m, d] = day.split('-'); return `${Number(d)}/${Number(m)}`; };
