import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadingModal } from '../components/ReadingModal';
import { getTodayDateString } from '../utils/dateUtils';

describe('ReadingModal', () => {
  const today = getTodayDateString();

  it('renders add reading form fields and submits valid input', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(<ReadingModal open onClose={onClose} onSave={onSave} />);

    expect(screen.getByRole('heading', { name: 'Add Reading' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toBeInTheDocument();
    expect(screen.getByLabelText('Time slot')).toBeInTheDocument();
    expect(screen.getByLabelText('Glucose value')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Time slot'), 'after_breakfast');
    await user.type(screen.getByLabelText('Glucose value'), '135');
    await user.click(screen.getByRole('button', { name: 'Save Reading' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        readingDate: today,
        timeSlot: 'after_breakfast',
        glucoseValue: 135,
      });
    });
  });

  it('validates required glucose value, min/max bounds, and decimals', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(<ReadingModal open onClose={vi.fn()} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Save Reading' }));
    expect(screen.getByText('Glucose value is required.')).toBeInTheDocument();

    const input = screen.getByLabelText('Glucose value');

    await user.type(input, '35');
    await user.click(screen.getByRole('button', { name: 'Save Reading' }));
    expect(screen.getByText('Glucose value must be at least 40 mg/dL.')).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, '650');
    await user.click(screen.getByRole('button', { name: 'Save Reading' }));
    expect(screen.getByText('Glucose value cannot exceed 600 mg/dL.')).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, '120.5');
    await user.click(screen.getByRole('button', { name: 'Save Reading' }));
    expect(screen.getByText('Glucose value must be a whole number (no decimals).')).toBeInTheDocument();

    expect(onSave).not.toHaveBeenCalled();
  });

  it('rejects future dates', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(<ReadingModal open onClose={vi.fn()} onSave={onSave} />);

    const dateInput = screen.getByLabelText('Date');
    await user.clear(dateInput);
    await user.type(dateInput, '2099-01-01');
    await user.type(screen.getByLabelText('Glucose value'), '110');
    await user.click(screen.getByRole('button', { name: 'Save Reading' }));

    expect(screen.getByText('Future dates are not allowed.')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('displays server duplicate reading error message', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValue({
      response: {
        data: { message: 'You already have a reading for Morning (fasting) on this date.' },
      },
    });

    render(<ReadingModal open onClose={vi.fn()} onSave={onSave} />);

    await user.type(screen.getByLabelText('Glucose value'), '105');
    await user.click(screen.getByRole('button', { name: 'Save Reading' }));

    await waitFor(() => {
      expect(
        screen.getByText('You already have a reading for Morning (fasting) on this date.')
      ).toBeInTheDocument();
    });
  });

  it('pre-fills fields when editing an existing reading', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(
      <ReadingModal
        open
        initialReading={{
          id: 7,
          readingDate: '2026-10-15',
          timeSlot: 'after_lunch',
          glucoseValue: 142,
        }}
        onClose={vi.fn()}
        onSave={onSave}
      />
    );

    expect(screen.getByRole('heading', { name: 'Edit Reading' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveValue('2026-10-15');
    expect(screen.getByLabelText('Time slot')).toHaveValue('after_lunch');
    expect(screen.getByLabelText('Glucose value')).toHaveValue('142');

    const input = screen.getByLabelText('Glucose value');
    await user.clear(input);
    await user.type(input, '148');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        readingDate: '2026-10-15',
        timeSlot: 'after_lunch',
        glucoseValue: 148,
      });
    });
  });
});
