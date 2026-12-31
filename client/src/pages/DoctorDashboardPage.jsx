import { useState, useEffect } from 'react';
import {
  Search,
  Users,
  Activity,
  TrendingUp,
  TrendingDown,
  ClipboardCheck,
  CalendarDays,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { doctorApi, isRequestCanceled } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { PAGE_LIMIT } from '../utils/constants';
import {
  getTodayDateString,
  formatDisplayDate,
  formatDateRange,
  getReportMonth,
} from '../utils/dateUtils';
import { getApiErrorMessage } from '../utils/validation';
import { SummaryCard } from '../components/SummaryCard';
import { SkeletonCard, SkeletonRows } from '../components/SkeletonCard';
import { EmptyState } from '../components/EmptyState';
import { GlucoseTrendChart } from '../components/GlucoseTrendChart';
import { Pagination } from '../components/Pagination';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month-to-Date' },
  { id: 'monthly', label: 'Monthly' },
];

export function DoctorDashboardPage() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);

  const [patients, setPatients] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [patientsError, setPatientsError] = useState('');

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [viewMode, setViewMode] = useState('reports');
  const [reportType, setReportType] = useState('month-to-date');
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());

  const [report, setReport] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadPatients() {
      setPatientsLoading(true);
      setPatientsError('');
      try {
        const res = await doctorApi.patients(debouncedSearch, { signal });
        const list = res.data.patients;
        setPatients(list);
        setSelectedPatient((prev) => {
          if (prev && list.some((p) => p.id === prev.id)) return prev;
          return list.length > 0 ? list[0] : null;
        });
      } catch (err) {
        if (isRequestCanceled(err)) return;
        setPatientsError(getApiErrorMessage(err, 'Failed to load assigned patients.'));
      } finally {
        if (!signal.aborted) {
          setPatientsLoading(false);
        }
      }
    }

    loadPatients();
    return () => controller.abort();
  }, [debouncedSearch]);

  useEffect(() => {
    if (!selectedPatient) return;

    const controller = new AbortController();
    const { signal } = controller;

    async function loadPatientDetails() {
      setDetailLoading(true);
      setDetailError('');
      try {
        if (viewMode === 'reports') {
          if (reportType === 'daily') {
            const reportRes = await doctorApi.patientReports(
              selectedPatient.id,
              { type: reportType, date: selectedDate },
              { signal }
            );
            setReport(reportRes.data);
            setTrendData(null);
          } else {
            const monthStr = getReportMonth(reportType, selectedDate);
            const [reportRes, trendRes] = await Promise.all([
              doctorApi.patientReports(
                selectedPatient.id,
                { type: reportType, date: selectedDate },
                { signal }
              ),
              doctorApi.patientReports(
                selectedPatient.id,
                { type: 'trends', month: monthStr },
                { signal }
              ),
            ]);
            setReport(reportRes.data);
            setTrendData(trendRes.data);
          }
        } else {
          const res = await doctorApi.patientReadings(
            selectedPatient.id,
            { page, limit: PAGE_LIMIT },
            { signal }
          );
          setReadings(res.data.readings);
          setPagination(res.data.pagination);
        }
      } catch (err) {
        if (isRequestCanceled(err)) return;
        setDetailError(
          getApiErrorMessage(
            err,
            viewMode === 'reports'
              ? 'Failed to load patient report.'
              : 'Failed to load patient readings.'
          )
        );
        if (viewMode === 'reports') {
          setReport(null);
          setTrendData(null);
        } else {
          setReadings([]);
          setPagination(null);
        }
      } finally {
        if (!signal.aborted) {
          setDetailLoading(false);
        }
      }
    }

    loadPatientDetails();
    return () => controller.abort();
  }, [selectedPatient, viewMode, reportType, selectedDate, page]);

  const summary = report?.summary;
  const hasReadings = Boolean(summary && summary.totalReadings > 0);
  const rangeLabel = report ? formatDateRange(report.startDate, report.endDate) : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Doctor Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            View glucose readings and reports for your assigned patients.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 self-start">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Read-only access
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Patients sidebar list */}
        <section
          aria-label="Assigned patients"
          className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden"
        >
          <div className="p-4 border-b border-slate-100 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Assigned Patients ({patients.length})
            </h2>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or email..."
                aria-label="Search assigned patients"
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          {patientsError && (
            <div className="p-4 text-sm text-red-700 bg-red-50 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{patientsError}</span>
            </div>
          )}

          {patientsLoading ? (
            <SkeletonRows rows={3} />
          ) : patients.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No patients found"
              description={
                debouncedSearch
                  ? 'No assigned patients match your search.'
                  : 'No patients are currently assigned to your account.'
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {patients.map((patient) => {
                const isSelected = selectedPatient?.id === patient.id;
                return (
                  <li key={patient.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedPatient?.id === patient.id) return;
                        setSelectedPatient(patient);
                        setReport(null);
                        setTrendData(null);
                        setReadings([]);
                        setPagination(null);
                        setPage(1);
                      }}
                      className={`w-full text-left px-4 py-3.5 transition-colors ${
                        isSelected ? 'bg-teal-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              isSelected ? 'text-teal-800' : 'text-slate-900'
                            }`}
                          >
                            {patient.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">{patient.email}</p>
                        </div>
                        {patient.latestGlucoseValue !== null && (
                          <span className="shrink-0 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                            {patient.latestGlucoseValue} mg/dL
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                        {patient.totalReadings} readings
                        {patient.lastReadingDate &&
                          ` · Last: ${formatDisplayDate(patient.lastReadingDate)}`}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Patient details */}
        <section className="lg:col-span-8 space-y-5 min-w-0">
          {!selectedPatient ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-card">
              <EmptyState
                icon={Users}
                title="Select a patient"
                description="Choose an assigned patient from the list to view their readings and reports."
              />
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl border border-slate-200 shadow-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-900 truncate">
                    {selectedPatient.name}
                  </h2>
                  <p className="text-sm text-slate-500 truncate">{selectedPatient.email}</p>
                </div>

                <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start">
                  <button
                    type="button"
                    onClick={() => setViewMode('reports')}
                    className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      viewMode === 'reports'
                        ? 'bg-white text-teal-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Reports &amp; Trends
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('readings')}
                    className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      viewMode === 'readings'
                        ? 'bg-white text-teal-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Readings
                  </button>
                </div>
              </div>

              {detailError && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{detailError}</span>
                </div>
              )}

              {viewMode === 'reports' ? (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start">
                      {REPORT_TYPES.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setReportType(tab.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                            reportType === tab.id
                              ? 'bg-white text-teal-700 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {rangeLabel && (
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                          <CalendarDays className="h-3.5 w-3.5 text-teal-600" />
                          {rangeLabel}
                        </span>
                      )}
                      <input
                        type="date"
                        aria-label="Report reference date"
                        value={selectedDate}
                        onChange={(e) => {
                          if (e.target.value) setSelectedDate(e.target.value);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {detailLoading ? (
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
                          icon={Activity}
                          accent="teal"
                        />
                        <SummaryCard
                          label="Highest"
                          value={hasReadings ? summary.highest : null}
                          unit="mg/dL"
                          icon={TrendingUp}
                          accent="amber"
                        />
                        <SummaryCard
                          label="Lowest"
                          value={hasReadings ? summary.lowest : null}
                          unit="mg/dL"
                          icon={TrendingDown}
                          accent="sky"
                        />
                        <SummaryCard
                          label="Readings"
                          value={summary?.totalReadings ?? 0}
                          icon={ClipboardCheck}
                          accent="slate"
                        />
                      </>
                    )}
                  </div>

                  {!detailLoading && reportType === 'daily' && (
                    <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-slate-100">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Daily Readings ({rangeLabel})
                        </h3>
                      </div>
                      {!hasReadings ? (
                        <EmptyState
                          title="No readings on this date"
                          description="This patient has no readings recorded for the selected day."
                        />
                      ) : (
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
                            <tr>
                              <th className="px-5 py-3">Time Slot</th>
                              <th className="px-5 py-3 text-right">Value</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(report?.readings || []).map((reading) => (
                              <tr key={reading.id}>
                                <td className="px-5 py-3 font-medium text-slate-900">
                                  {reading.timeSlotLabel}
                                </td>
                                <td className="px-5 py-3 text-right tabular-nums">
                                  <span className="font-semibold text-slate-900">
                                    {reading.glucoseValue}
                                  </span>{' '}
                                  <span className="text-xs text-slate-500">mg/dL</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {!detailLoading && reportType !== 'daily' && report?.startDate && (
                    <GlucoseTrendChart
                      points={trendData?.points || []}
                      month={report.startDate.slice(0, 7)}
                      loading={false}
                      title={`${selectedPatient.name}'s Monthly Trend`}
                    />
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
                  {detailLoading ? (
                    <SkeletonRows rows={6} />
                  ) : readings.length === 0 ? (
                    <EmptyState
                      title="No readings recorded"
                      description="This patient has not logged any blood glucose readings yet."
                    />
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500 border-b border-slate-200">
                            <tr>
                              <th className="px-5 py-3">Date</th>
                              <th className="px-5 py-3">Time Slot</th>
                              <th className="px-5 py-3 text-right">Glucose Value</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {readings.map((reading) => (
                              <tr key={reading.id}>
                                <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                                  {formatDisplayDate(reading.readingDate)}
                                </td>
                                <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                                  {reading.timeSlotLabel}
                                </td>
                                <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums">
                                  <span className="font-semibold text-slate-900">
                                    {reading.glucoseValue}
                                  </span>{' '}
                                  <span className="text-xs text-slate-500">mg/dL</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <Pagination pagination={pagination} onPageChange={setPage} />
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
