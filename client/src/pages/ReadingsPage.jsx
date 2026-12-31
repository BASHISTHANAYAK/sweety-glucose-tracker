import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, FilterX, AlertCircle, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import { readingsApi, isRequestCanceled } from '../services/api';
import { TIME_SLOTS, PAGE_LIMIT } from '../utils/constants';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils';
import { getApiErrorMessage } from '../utils/validation';
import { ReadingModal } from '../components/ReadingModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Pagination } from '../components/Pagination';
import { EmptyState } from '../components/EmptyState';
import { SkeletonRows } from '../components/SkeletonCard';

export function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [dateFilter, setDateFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deletingReading, setDeletingReading] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReadings = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const params = { page, limit: PAGE_LIMIT };
        if (dateFilter) params.date = dateFilter;
        if (slotFilter) params.timeSlot = slotFilter;

        const res = await readingsApi.list(params, { signal });
        setReadings(res.data.readings);
        setPagination(res.data.pagination);
      } catch (err) {
        if (isRequestCanceled(err)) return;
        setError(getApiErrorMessage(err, 'Failed to load readings.'));
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [page, dateFilter, slotFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadReadings(controller.signal);
    return () => controller.abort();
  }, [loadReadings]);

  const handleSave = async (payload) => {
    if (editingReading) {
      await readingsApi.update(editingReading.id, payload);
      toast.success('Reading updated.');
    } else {
      await readingsApi.create(payload);
      toast.success('Reading added.');
    }
    setModalOpen(false);
    setEditingReading(null);
    await loadReadings();
  };

  const handleDeleteConfirm = async () => {
    if (!deletingReading || deleting) return;
    setDeleting(true);
    try {
      await readingsApi.remove(deletingReading.id);
      toast.success('Reading deleted.');
      setDeletingReading(null);
      if (readings.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await loadReadings();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete reading.'));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(dateFilter || slotFilter);

  const clearFilters = () => {
    setDateFilter('');
    setSlotFilter('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Readings</h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse, filter, add, edit, or delete your blood glucose history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingReading(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Reading
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="filter-date"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Filter by date
            </label>
            <input
              id="filter-date"
              type="date"
              max={getTodayDateString()}
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="flex-1 min-w-0">
            <label
              htmlFor="filter-slot"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Filter by time slot
            </label>
            <select
              id="filter-slot"
              value={slotFilter}
              onChange={(e) => {
                setSlotFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">All time slots</option>
              {TIME_SLOTS.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <FilterX className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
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

      {/* Readings list */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
        {loading ? (
          <SkeletonRows rows={6} />
        ) : readings.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={hasFilters ? 'No matching readings' : 'No readings recorded yet'}
            description={
              hasFilters
                ? 'Try clearing your date or time slot filters to view more readings.'
                : 'Add your first blood glucose reading to build your history.'
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingReading(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" />
                  Add Reading
                </button>
              )
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Time Slot</th>
                    <th className="px-5 py-3 text-right">Glucose Value</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {readings.map((reading) => (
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
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReading(reading);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit reading on ${reading.readingDate}`}
                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50 transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingReading(reading)}
                            aria-label={`Delete reading on ${reading.readingDate}`}
                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <div className="md:hidden divide-y divide-slate-100">
              {readings.map((reading) => (
                <div key={reading.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatDisplayDate(reading.readingDate)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{reading.timeSlotLabel}</p>
                    <p className="text-sm font-bold text-teal-700 mt-1 tabular-nums">
                      {reading.glucoseValue}{' '}
                      <span className="text-xs font-medium text-slate-500">mg/dL</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingReading(reading);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit reading on ${reading.readingDate}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-teal-500 hover:text-teal-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingReading(reading)}
                      aria-label={`Delete reading on ${reading.readingDate}`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-red-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <ReadingModal
        open={modalOpen}
        initialReading={editingReading}
        onClose={() => {
          setModalOpen(false);
          setEditingReading(null);
        }}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deletingReading)}
        loading={deleting}
        title="Delete reading?"
        description={
          deletingReading
            ? `Remove your ${deletingReading.timeSlotLabel} reading (${deletingReading.glucoseValue} mg/dL) from ${formatDisplayDate(deletingReading.readingDate)}?`
            : ''
        }
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          if (!deleting) setDeletingReading(null);
        }}
      />
    </div>
  );
}
