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
import { useThemePalette } from '@/lib/useThemePalette';

interface DailyPoint {
  day: string;
  pct: number;
}

export default function AnalyticsCharts({ dailyData }: { dailyData: DailyPoint[] }) {
  const palette = useThemePalette();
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
          <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: palette.tick, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: palette.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            unit="%"
          />
          <Tooltip
            cursor={{ fill: palette.cursor }}
            contentStyle={{
              background: palette.tooltipBg,
              border: `1px solid ${palette.tooltipBorder}`,
              borderRadius: '8px',
              color: palette.textPrimary,
              fontSize: '0.82rem',
            }}
            formatter={(val: unknown) => [`${val}%`, 'Attendance']}
          />
          <Bar dataKey="pct" fill={palette.bar} radius={[5, 5, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
