import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Activity,
  TrendingUp,
  TrendingDown,
  ClipboardCheck,
  CheckCircle2,
  Circle,
  Pencil,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { readingsApi, reportsApi, isRequestCanceled } from '../services/api';
import { TIME_SLOTS } from '../utils/constants';
import {
  getTodayDateString,
  getCurrentMonthString,
  formatDisplayDate,
  formatDateRange,
  getGreeting,
} from '../utils/dateUtils';
import { getApiErrorMessage } from '../utils/validation';
import { SummaryCard } from '../components/SummaryCard';
import { SkeletonCard, SkeletonRows } from '../components/SkeletonCard';
import { GlucoseTrendChart } from '../components/GlucoseTrendChart';
import { ReadingModal } from '../components/ReadingModal';
import { EmptyState } from '../components/EmptyState';

export function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString());

  const [mtdReport, setMtdReport] = useState(null);
  const [todayReport, setTodayReport] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [trendData, setTrendData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [trendLoading, setTrendLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [defaultModalValues, setDefaultModalValues] = useState(null);

  const loadDashboard = useCallback(
    async (signal) => {
      setError('');
      setLoading(true);
      try {
        const [mtdRes, dailyRes, recentRes] = await Promise.all([
          reportsApi.monthToDate(today, { signal }),
          reportsApi.daily(today, { signal }),
          readingsApi.list({ page: 1, limit: 6 }, { signal }),
        ]);
        setMtdReport(mtdRes.data);
        setTodayReport(dailyRes.data);
        setRecentReadings(recentRes.data.readings);
      } catch (err) {
        if (isRequestCanceled(err)) return;
        setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [today]
  );

  const loadTrends = useCallback(async (month, signal) => {
    setTrendLoading(true);
    try {
      const res = await reportsApi.trends(month, { signal });
      setTrendData(res.data);
    } catch (err) {
      if (isRequestCanceled(err)) return;
      setTrendData(null);
    } finally {
      if (!signal?.aborted) {
        setTrendLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  useEffect(() => {
    const controller = new AbortController();
    loadTrends(selectedMonth, controller.signal);
    return () => controller.abort();
  }, [loadTrends, selectedMonth]);

  const openAddModal = (defaults = null) => {
    setEditingReading(null);
    setDefaultModalValues(defaults);
    setModalOpen(true);
  };

  const openEditModal = (reading) => {
    setEditingReading(reading);
    setDefaultModalValues(null);
    setModalOpen(true);
  };

  const handleSaveReading = async (payload) => {
    if (editingReading) {
      await readingsApi.update(editingReading.id, payload);
      toast.success('Reading updated.');
    } else {
      await readingsApi.create(payload);
      toast.success('Reading added.');
    }
    setModalOpen(false);
    await Promise.all([loadDashboard(), loadTrends(selectedMonth)]);
  };

  const summary = mtdReport?.summary;
  const todayReadingsMap = (todayReport?.readings || []).reduce((acc, item) => {
    acc[item.timeSlot] = item;
    return acc;
  }, {});
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {formatDisplayDate(today)}
            {mtdReport && ` · Summary covers ${formatDateRange(mtdReport.startDate, mtdReport.endDate)}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddModal()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Reading
        </button>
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
      <section aria-label="Month-to-date summary">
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
                value={summary?.average}
                unit="mg/dL"
                subtitle={summary?.totalReadings ? 'Month-to-date average' : 'No readings yet'}
                icon={Activity}
                accent="teal"
              />
              <SummaryCard
                label="Highest"
                value={summary?.highest}
                unit="mg/dL"
                subtitle={summary?.totalReadings ? 'Month-to-date peak' : 'No readings yet'}
                icon={TrendingUp}
                accent="amber"
              />
              <SummaryCard
                label="Lowest"
                value={summary?.lowest}
                unit="mg/dL"
                subtitle={summary?.totalReadings ? 'Month-to-date low' : 'No readings yet'}
                icon={TrendingDown}
                accent="sky"
              />
              <SummaryCard
                label="Total Readings"
                value={summary?.totalReadings ?? 0}
                subtitle={summary?.totalReadings ? 'Logged this month' : 'Start logging today'}
                icon={ClipboardCheck}
                accent="slate"
              />
            </>
          )}
        </div>
      </section>

      {/* Chart + Today's slots */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 min-w-0">
          <GlucoseTrendChart
            points={trendData?.points || []}
            month={selectedMonth}
            loading={trendLoading}
            headerAction={
              <input
                type="month"
                aria-label="Select chart month"
                value={selectedMonth}
                max={getCurrentMonthString()}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
              />
            }
          />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-card flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Today&apos;s Reading Slots</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {todayReport?.summary?.totalReadings || 0} of 4 completed
            </p>
          </div>

          <div className="p-4 space-y-2.5 flex-1">
            {TIME_SLOTS.map((slot) => {
              const reading = todayReadingsMap[slot.value];
              return (
                <div
                  key={slot.value}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 transition-colors ${
                    reading
                      ? 'border-teal-200 bg-teal-50/50'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {reading ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{slot.label}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {reading ? `${reading.glucoseValue} mg/dL` : 'Not logged'}
                      </p>
                    </div>
                  </div>

                  {reading ? (
                    <button
                      type="button"
                      onClick={() => openEditModal(reading)}
                      aria-label={`Edit ${slot.label} reading`}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-teal-700 hover:bg-teal-100/80 transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openAddModal({ readingDate: today, timeSlot: slot.value })}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-500 hover:text-teal-700 transition-colors"
                    >
                      Log
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent readings */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Readings</h2>
            <p className="text-xs text-slate-500 mt-0.5">Your latest logged entries</p>
          </div>
          <Link
            to="/readings"
            className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800"
          >
            View all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <SkeletonRows rows={4} />
        ) : recentReadings.length === 0 ? (
          <EmptyState
            title="No readings logged yet"
            description="Add your first blood glucose reading to start tracking your daily pattern."
            action={
              <button
                type="button"
                onClick={() => openAddModal()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                Add Reading
              </button>
            }
          />
        ) : (
          <>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Time Slot</th>
                    <th className="px-5 py-3 text-right">Value</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentReadings.map((reading) => (
                    <tr key={reading.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {formatDisplayDate(reading.readingDate)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {reading.timeSlotLabel}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-slate-900">{reading.glucoseValue}</span>{' '}
                        <span className="text-xs text-slate-500">mg/dL</span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(reading)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sm:hidden divide-y divide-slate-100">
              {recentReadings.map((reading) => (
                <div key={reading.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatDisplayDate(reading.readingDate)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{reading.timeSlotLabel}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      {reading.glucoseValue}{' '}
                      <span className="text-xs font-medium text-slate-500">mg/dL</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(reading)}
                      aria-label={`Edit reading on ${reading.readingDate}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-teal-700 hover:border-teal-500 hover:bg-teal-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <ReadingModal
        open={modalOpen}
        initialReading={editingReading}
        defaultValues={defaultModalValues}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveReading}
      />
    </div>
  );
}
