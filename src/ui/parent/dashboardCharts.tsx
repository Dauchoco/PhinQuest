import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/* Bảng màu mặc định đã kiểm (dataviz palette.md): ô 1 xanh dương, ô 2 cam. Chỉ giao diện sáng. */
export const SERIES = { practice: '#257de0', roleplay: '#f47230' } as const;
const AXIS = { stroke: '#6f6a63', fontSize: 12 };
const GRID = '#eadfce';

export const shortDay = (day: string) => { const [, m, d] = day.split('-'); return `${Number(d)}/${Number(m)}`; };

const tooltipStyle = { borderRadius: 10, border: '1px solid #eadfce', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', fontSize: 13 };
const fmt = (v: unknown) => (v === null || v === undefined ? '—' : `${v}%`);

export function DailyChart({ data, threshold }: { data: { day: string; practice: number | null; roleplay: number | null }[]; threshold: number }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 12, right: 24, bottom: 0, left: -12 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={16} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={AXIS} axisLine={false} tickLine={false} />
        <ReferenceLine y={threshold} stroke="#6f6a63" strokeDasharray="4 4"
          label={{ value: `Mốc đạt ${threshold}`, position: 'insideTopRight', fill: '#6f6a63', fontSize: 12 }} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => `Ngày ${shortDay(String(d))}`} formatter={fmt}
          cursor={{ stroke: '#c9c3ba', strokeWidth: 1 }} />
        <Legend verticalAlign="top" align="left" height={28} iconType="plainline" wrapperStyle={{ fontSize: 13, color: '#2d2a26' }} />
        <Line name="Phần 1: luyện từng câu" dataKey="practice" stroke={SERIES.practice} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: SERIES.practice }} activeDot={{ r: 6 }} connectNulls isAnimationActive={false} />
        <Line name="Phần 2: nhập vai" dataKey="roleplay" stroke={SERIES.roleplay} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: SERIES.roleplay }} activeDot={{ r: 6 }} connectNulls isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ComponentMini({ title, data, dataKey, off }: { title: string; data: Record<string, unknown>[]; dataKey: string; off: boolean }) {
  const values = data.map((d) => d[dataKey]).filter((v): v is number => typeof v === 'number');
  const latest = values.length ? values[values.length - 1] : null;
  return (
    <div className="mini-chart">
      <div className="row">
        <b>{title}</b>
        <span className="spacer" />
        <span className="num">{latest === null ? '—' : latest}</span>
      </div>
      {off && <div className="small muted">đang tắt trong cách tính</div>}
      <ResponsiveContainer width="100%" height={90}>
        <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 6 }}>
          <YAxis domain={[0, 100]} hide />
          <XAxis dataKey="day" hide />
          <CartesianGrid stroke={GRID} vertical={false} horizontalCoordinatesGenerator={({ height }) => [height / 2]} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => `Ngày ${shortDay(String(d))}`} formatter={(v) => [fmt(v), title]} />
          <Line dataKey={dataKey} stroke={SERIES.practice} strokeWidth={2} dot={{ r: 3, fill: SERIES.practice, stroke: '#fff', strokeWidth: 1 }} connectNulls isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
