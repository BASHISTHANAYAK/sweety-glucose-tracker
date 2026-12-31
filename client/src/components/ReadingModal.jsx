import { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle } from 'lucide-react';
import { TIME_SLOTS, MIN_GLUCOSE, MAX_GLUCOSE } from '../utils/constants';
import { getTodayDateString } from '../utils/dateUtils';
import { validateReadingForm, getApiErrorMessage } from '../utils/validation';

export function ReadingModal({ open, initialReading, defaultValues, onClose, onSave }) {
  const isEditing = Boolean(initialReading?.id);

  const [readingDate, setReadingDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState('morning_fasting');
  const [glucoseValue, setGlucoseValue] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (initialReading) {
      setReadingDate(initialReading.readingDate || getTodayDateString());
      setTimeSlot(initialReading.timeSlot || 'morning_fasting');
      setGlucoseValue(
        initialReading.glucoseValue !== undefined ? String(initialReading.glucoseValue) : ''
      );
    } else {
      setReadingDate(defaultValues?.readingDate || getTodayDateString());
      setTimeSlot(defaultValues?.timeSlot || 'morning_fasting');
      setGlucoseValue('');
    }
    setErrors({});
    setSubmitError('');
    setSaving(false);
  }, [open, initialReading, defaultValues]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    setSubmitError('');
    const validationErrors = validateReadingForm({ readingDate, timeSlot, glucoseValue });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSave({
        readingDate,
        timeSlot,
        glucoseValue: Number(glucoseValue.trim()),
      });
    } catch (err) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        setErrors(serverErrors);
      }
      setSubmitError(getApiErrorMessage(err, 'Unable to save reading. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="reading-modal-title" className="text-lg font-semibold text-slate-900">
              {isEditing ? 'Edit Reading' : 'Add Reading'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter a whole number between {MIN_GLUCOSE} and {MAX_GLUCOSE} mg/dL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="reading-date"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Date
            </label>
            <input
              id="reading-date"
              name="readingDate"
              type="date"
              max={getTodayDateString()}
              value={readingDate}
              onChange={(e) => {
                setReadingDate(e.target.value);
                setErrors((prev) => ({ ...prev, readingDate: undefined }));
              }}
              className={`w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 bg-white transition-colors ${
                errors.readingDate
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-slate-300 focus:border-teal-600'
              }`}
              disabled={saving}
            />
            {errors.readingDate && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.readingDate}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="time-slot" className="block text-sm font-medium text-slate-700 mb-1.5">
              Time slot
            </label>
            <select
              id="time-slot"
              name="timeSlot"
              value={timeSlot}
              onChange={(e) => {
                setTimeSlot(e.target.value);
                setErrors((prev) => ({ ...prev, timeSlot: undefined }));
              }}
              className={`w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 bg-white transition-colors ${
                errors.timeSlot
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-slate-300 focus:border-teal-600'
              }`}
              disabled={saving}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
            {errors.timeSlot && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.timeSlot}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="glucose-value"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Glucose value
            </label>
            <div className="relative">
              <input
                id="glucose-value"
                name="glucoseValue"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 110"
                value={glucoseValue}
                onChange={(e) => {
                  setGlucoseValue(e.target.value);
                  setErrors((prev) => ({ ...prev, glucoseValue: undefined }));
                }}
                className={`w-full rounded-lg border pl-3.5 pr-16 py-2 text-sm text-slate-900 bg-white tabular-nums transition-colors ${
                  errors.glucoseValue
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-teal-600'
                }`}
                disabled={saving}
              />
              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-xs font-medium text-slate-500">
                mg/dL
              </span>
            </div>
            {errors.glucoseValue && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.glucoseValue}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
