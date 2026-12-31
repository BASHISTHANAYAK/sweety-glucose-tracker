import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReportsPage } from '../pages/ReportsPage';
import { reportsApi } from '../services/api';
import { getReportMonth } from '../utils/dateUtils';

vi.mock('../services/api', () => ({
  isRequestCanceled: (err) => err?.code === 'ERR_CANCELED',
  reportsApi: {
    daily: vi.fn(),
    monthToDate: vi.fn(),
    monthly: vi.fn(),
    trends: vi.fn(),
  },
}));

describe('getReportMonth', () => {
  it('computes current month for daily/month-to-date and previous month for monthly', () => {
    expect(getReportMonth('daily', '2026-10-15')).toBe('2026-10');
    expect(getReportMonth('month-to-date', '2026-10-15')).toBe('2026-10');
    expect(getReportMonth('monthly', '2026-10-15')).toBe('2026-09');
    expect(getReportMonth('monthly', '2026-01-10')).toBe('2025-12');
    expect(getReportMonth('monthly', '2024-03-15')).toBe('2024-02');
  });
});

describe('ReportsPage regression tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches monthly report and trend data in parallel with an AbortSignal', async () => {
    const user = userEvent.setup();

    reportsApi.daily.mockResolvedValue({
      data: {
        type: 'daily',
        date: '2026-12-31',
        startDate: '2026-12-31',
        endDate: '2026-12-31',
        summary: { highest: null, lowest: null, average: null, totalReadings: 0 },
        readings: [],
      },
    });

    let resolveMonthly;
    const pendingMonthly = new Promise((resolve) => {
      resolveMonthly = resolve;
    });
    reportsApi.monthly.mockReturnValue(pendingMonthly);
    reportsApi.trends.mockResolvedValue({
      data: {
        month: '2026-11',
        points: [],
      },
    });

    render(<ReportsPage />);
    await waitFor(() => expect(reportsApi.daily).toHaveBeenCalledTimes(1));

    await user.click(screen.getByRole('tab', { name: 'Monthly' }));

    // Trends must already be dispatched before monthly resolves (no sequential waterfall).
    await waitFor(() => {
      expect(reportsApi.monthly).toHaveBeenCalledTimes(1);
      expect(reportsApi.trends).toHaveBeenCalledTimes(1);
    });

    const monthlyConfig = reportsApi.monthly.mock.calls[0][1];
    const trendsConfig = reportsApi.trends.mock.calls[0][1];
    expect(monthlyConfig.signal).toBeInstanceOf(AbortSignal);
    expect(trendsConfig.signal).toBeInstanceOf(AbortSignal);

    resolveMonthly({
      data: {
        type: 'monthly',
        date: '2026-12-31',
        startDate: '2026-11-01',
        endDate: '2026-11-30',
        summary: { highest: null, lowest: null, average: null, totalReadings: 0 },
      },
    });

    await waitFor(() => {
      expect(screen.getByText('No readings for this report period')).toBeInTheDocument();
    });
  });

  it('does not show an error banner when a request is canceled', async () => {
    reportsApi.daily.mockRejectedValue({ code: 'ERR_CANCELED' });

    render(<ReportsPage />);

    await waitFor(() => {
      expect(reportsApi.daily).toHaveBeenCalledTimes(1);
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
