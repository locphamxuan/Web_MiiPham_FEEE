'use client';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatNumber, formatVnd } from '@/lib/format';
import type { Range } from './date-range';

/** Fills missing days so the chart has a continuous x axis. */
export function fillSeries(series: { day: string; orders: number; revenue: number }[], range: Range) {
  const map = new Map(series.map((s) => [s.day, s]));
  const out: { day: string; label: string; orders: number; revenue: number }[] = [];
  const start = new Date(`${range.from}T00:00:00`);
  const end = new Date(`${range.to}T00:00:00`);
  for (let d = start; d <= end && out.length < 400; d = new Date(d.getTime() + 86_400_000)) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const s = map.get(key);
    out.push({ day: key, label: `${d.getDate()}/${d.getMonth() + 1}`, orders: s?.orders ?? 0, revenue: s?.revenue ?? 0 });
  }
  return out;
}

function compact(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} tỷ`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} tr`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
  return String(n);
}

export function RevenueChart({ data, height = 260 }: Readonly<{ data: { label: string; revenue: number; orders: number }[]; height?: number }>) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#933955" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#933955" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#ebe4e1" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6e6366' }} tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#6e6366' }} tickLine={false} axisLine={false} width={48} />
        <Tooltip
          formatter={(v, name) => (name === 'revenue' ? [formatVnd(Number(v)), 'Doanh thu'] : [formatNumber(Number(v)), 'Số đơn'])}
          contentStyle={{ borderRadius: 10, borderColor: '#ebe4e1', fontSize: 12 }}
        />
        <Area type="monotone" dataKey="revenue" stroke="#933955" strokeWidth={2} fill="url(#rev)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** One series of counts per period; `name` labels the value in the tooltip. */
export function CountBarChart({ data, name, height = 200 }: Readonly<{ data: { label: string; count: number }[]; name: string; height?: number }>) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#ebe4e1" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6e6366' }} tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis allowDecimals={false} tickFormatter={compact} tick={{ fontSize: 11, fill: '#6e6366' }} tickLine={false} axisLine={false} width={44} />
        <Tooltip formatter={(v) => [formatNumber(Number(v)), name]} contentStyle={{ borderRadius: 10, borderColor: '#ebe4e1', fontSize: 12 }} />
        <Bar dataKey="count" fill="#ad4f6d" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
