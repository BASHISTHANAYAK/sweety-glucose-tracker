import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { LineChart as LineChartIcon } from 'lucide-react';
import { formatDisplayDate, formatShortDate, formatMonthLabel } from '../utils/dateUtils';
import { EmptyState } from './EmptyState';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg text-xs space-y-1">
      <p className="font-semibold text-slate-900">{formatDisplayDate(point.date)}</p>
      <p className="text-teal-700 font-medium tabular-nums">Average: {point.average} mg/dL</p>
      <p className="text-slate-600 tabular-nums">
        High: {point.highest} · Low: {point.lowest} mg/dL
      </p>
      <p className="text-slate-500">
        {point.count} {point.count === 1 ? 'reading' : 'readings'} logged
      </p>
    </div>
  );
}

export function GlucoseTrendChart({
  points = [],
  month,
  loading = false,
  title = 'Monthly Glucose Trend',
  headerAction,
}) {
  const chartData = points.map((point) => ({
    ...point,
    label: formatShortDate(point.date),
  }));

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daily average (mg/dL) for {formatMonthLabel(month)} · Only days with readings are plotted
          </p>
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <div className="p-5">
        {loading ? (
          <div className="h-[260px] flex items-center justify-center">
            <div className="h-full w-full rounded-lg bg-slate-100 animate-pulse" />
          </div>
        ) : chartData.length === 0 ? (
          <EmptyState
            icon={LineChartIcon}
            title="No readings for this month"
            description="Once readings are recorded for this month, your daily trend will appear here."
          />
        ) : (
          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  padding={{ left: 10, right: 10 }}
                  tickMargin={8}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  width={54}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  domain={['auto', 'auto']}
                  label={{
                    value: 'mg/dL',
                    angle: -90,
                    position: 'insideLeft',
                    offset: 4,
                    style: { fontSize: 11, fill: '#64748B', textAnchor: 'middle' },
                  }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Line
                  type="monotone"
                  dataKey="average"
                  name="Daily Average (mg/dL)"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#0D9488', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  activeDot={{ r: 5.5, fill: '#0F766E', stroke: '#FFFFFF', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
