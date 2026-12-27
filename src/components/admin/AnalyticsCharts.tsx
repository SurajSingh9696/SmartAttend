'use client';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface DailyPoint {
  day: string;
  pct: number;
}

export default function AnalyticsCharts({ dailyData }: { dailyData: DailyPoint[] }) {
  const hasData = dailyData.some((d) => d.pct > 0);

  if (!hasData) {
    return (
      <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
        No attendance data recorded in the last 7 days.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: 230 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dailyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="%"
          />
          <Tooltip
            cursor={{ fill: 'rgba(148,163,184,0.08)' }}
            contentStyle={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
              borderRadius: '8px',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
            }}
            formatter={(val: unknown) => [`${val}%`, 'Attendance']}
          />
          <Bar dataKey="pct" fill="#3b82f6" radius={[5, 5, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
