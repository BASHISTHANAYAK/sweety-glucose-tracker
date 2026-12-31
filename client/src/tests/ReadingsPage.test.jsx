import { render, screen, waitFor } from '@testing-library/react';
import { ReadingsPage } from '../pages/ReadingsPage';
import { readingsApi } from '../services/api';
import { getApiErrorMessage } from '../utils/validation';

vi.mock('../services/api', () => ({
  isRequestCanceled: (err) => err?.code === 'ERR_CANCELED',
  readingsApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

describe('ReadingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows empty state when no readings exist', async () => {
    readingsApi.list.mockResolvedValue({
      data: {
        readings: [],
        pagination: { totalRecords: 0, totalPages: 0, currentPage: 1, limit: 20 },
      },
    });

    render(<ReadingsPage />);

    await waitFor(() => {
      expect(screen.getByText('No readings recorded yet')).toBeInTheDocument();
    });
  });

  it('shows error banner when loading fails', async () => {
    readingsApi.list.mockRejectedValue({
      response: { data: { message: 'Database unavailable.' } },
    });

    render(<ReadingsPage />);

    await waitFor(() => {
      expect(screen.getByText('Database unavailable.')).toBeInTheDocument();
    });
  });
});

describe('getApiErrorMessage', () => {
  it('distinguishes network failures, server errors, and API error messages', () => {
    expect(getApiErrorMessage(new Error('Network Error'), 'Invalid email or password.')).toBe(
      'Unable to connect to the server. Please make sure the backend is running.'
    );
    expect(getApiErrorMessage({ response: { status: 500, data: {} } }, 'Fallback')).toBe(
      'A server error occurred. Please try again later.'
    );
    expect(
      getApiErrorMessage(
        { response: { status: 401, data: { message: 'Invalid email or password.' } } },
        'Fallback'
      )
    ).toBe('Invalid email or password.');
  });
});
