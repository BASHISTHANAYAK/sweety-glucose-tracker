import { useState, useEffect } from 'react';
import {
  Activity,
  TrendingUp,
  TrendingDown,
  ClipboardCheck,
  CalendarDays,
  AlertCircle,
  BarChart3,
} from 'lucide-react';
import { reportsApi, isRequestCanceled } from '../services/api';
import { getTodayDateString, formatDateRange, getReportMonth } from '../utils/dateUtils';
import { getApiErrorMessage } from '../utils/validation';
import { SummaryCard } from '../components/SummaryCard';
import { SkeletonCard, SkeletonRows } from '../components/SkeletonCard';
import { EmptyState } from '../components/EmptyState';
import { GlucoseTrendChart } from '../components/GlucoseTrendChart';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month-to-Date' },
  { id: 'monthly', label: 'Monthly' },
];

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [report, setReport] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadReport() {
      setLoading(true);
      setError('');
      try {
        if (activeTab === 'daily') {
          const reportRes = await reportsApi.daily(selectedDate, { signal });
          setReport(reportRes.data);
          setTrendData(null);
        } else {
          const monthStr = getReportMonth(activeTab, selectedDate);
          const reportPromise =
            activeTab === 'month-to-date'
              ? reportsApi.monthToDate(selectedDate, { signal })
              : reportsApi.monthly(selectedDate, { signal });

          const [reportRes, trendRes] = await Promise.all([
            reportPromise,
            reportsApi.trends(monthStr, { signal }),
          ]);
          setReport(reportRes.data);
          setTrendData(trendRes.data);
        }
      } catch (err) {
        if (isRequestCanceled(err)) return;
        setError(getApiErrorMessage(err, 'Failed to load report.'));
        setReport(null);
        setTrendData(null);
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReport();
    return () => controller.abort();
  }, [activeTab, selectedDate]);

  const summary = report?.summary;
  const hasReadings = Boolean(summary && summary.totalReadings > 0);
  const rangeLabel = report ? formatDateRange(report.startDate, report.endDate) : '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reports</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review daily, month-to-date, and previous calendar month statistics.
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="report-date" className="block text-xs font-medium text-slate-600 mb-1">
            Reference date
          </label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
          />
        </div>
      </div>

      {/* Tabs and date range */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div
          className="inline-flex rounded-lg bg-slate-100 p-1 self-start"
          role="tablist"
          aria-label="Report type"
        >
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {rangeLabel && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 self-start">
            <CalendarDays className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <span className="font-medium">{rangeLabel}</span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <SummaryCard
              label="Average"
              value={hasReadings ? summary.average : null}
              unit="mg/dL"
              subtitle={hasReadings ? 'Rounded to 1 decimal' : 'No data in range'}
              icon={Activity}
              accent="teal"
            />
            <SummaryCard
              label="Highest"
              value={hasReadings ? summary.highest : null}
              unit="mg/dL"
              subtitle={hasReadings ? 'Maximum recorded' : 'No data in range'}
              icon={TrendingUp}
              accent="amber"
            />
            <SummaryCard
              label="Lowest"
              value={hasReadings ? summary.lowest : null}
              unit="mg/dL"
              subtitle={hasReadings ? 'Minimum recorded' : 'No data in range'}
              icon={TrendingDown}
              accent="sky"
            />
            <SummaryCard
              label="Total Readings"
              value={summary?.totalReadings ?? 0}
              subtitle={
                activeTab === 'monthly'
                  ? 'Previous calendar month'
                  : activeTab === 'month-to-date'
                    ? 'Month-to-date count'
                    : 'Selected date only'
              }
              icon={ClipboardCheck}
              accent="slate"
            />
          </>
        )}
      </div>

      {/* Report detail section */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-card">
          <SkeletonRows rows={4} />
        </div>
      ) : !hasReadings ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-card">
          <EmptyState
            icon={BarChart3}
            title="No readings for this report period"
            description={`There are no blood glucose readings recorded for ${rangeLabel || 'the selected period'}.`}
          />
        </div>
      ) : activeTab === 'daily' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Readings for {rangeLabel}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every reading logged on the selected date ordered by time slot
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Time Slot</th>
                  <th className="px-5 py-3 text-right">Glucose Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(report?.readings || []).map((reading) => (
                  <tr key={reading.id}>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {reading.timeSlotLabel}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      <span className="font-semibold text-slate-900">{reading.glucoseValue}</span>{' '}
                      <span className="text-xs text-slate-500">mg/dL</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <GlucoseTrendChart
          points={trendData?.points || []}
          month={report.startDate.slice(0, 7)}
          loading={false}
          title={
            activeTab === 'monthly' ? 'Previous Month Glucose Trend' : 'Current Month Glucose Trend'
          }
        />
      )}
    </div>
  );
}
