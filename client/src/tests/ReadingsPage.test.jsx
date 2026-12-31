import { render, screen, waitFor } from '@testing-library/react';
import { ReadingsPage } from '../pages/ReadingsPage';
import { readingsApi } from '../services/api';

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
