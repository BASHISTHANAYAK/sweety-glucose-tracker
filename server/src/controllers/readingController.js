import { TIME_SLOTS, DEFAULT_PAGE_LIMIT } from '../utils/constants.js';
import { isValidDateString } from '../utils/dateUtils.js';
import { AppError } from '../utils/errors.js';
import { validateReadingInput, parsePositiveInt } from '../utils/validators.js';
import {
  getReadings,
  getReadingById,
  createReading,
  updateReading,
  deleteReading,
} from '../services/readingService.js';

export async function list(req, res, next) {
  try {
    const { page, limit, date, startDate, endDate, timeSlot } = req.query;

    const parsedPage = page !== undefined ? parsePositiveInt(page) : 1;
    if (!parsedPage) {
      throw new AppError('Page must be a positive integer.', 400);
    }

    const parsedLimit = limit !== undefined ? parsePositiveInt(limit) : DEFAULT_PAGE_LIMIT;
    if (!parsedLimit) {
      throw new AppError('Limit must be a positive integer.', 400);
    }

    if (date && !isValidDateString(date)) {
      throw new AppError('Invalid date filter. Use YYYY-MM-DD format.', 400);
    }
    if (startDate && !isValidDateString(startDate)) {
      throw new AppError('Invalid startDate filter. Use YYYY-MM-DD format.', 400);
    }
    if (endDate && !isValidDateString(endDate)) {
      throw new AppError('Invalid endDate filter. Use YYYY-MM-DD format.', 400);
    }
    if (timeSlot && !TIME_SLOTS.includes(timeSlot)) {
      throw new AppError('Invalid time slot filter.', 400);
    }

    const result = await getReadings({
      userId: req.user.id,
      page: parsedPage,
      limit: parsedLimit,
      date,
      startDate,
      endDate,
      timeSlot,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    const readingId = parsePositiveInt(req.params.id);
    if (!readingId) {
      throw new AppError('Invalid reading ID.', 400);
    }

    const reading = await getReadingById({ readingId, userId: req.user.id });
    res.status(200).json({ reading });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const payload = {
      readingDate: req.body?.readingDate,
      timeSlot: req.body?.timeSlot,
      glucoseValue: req.body?.glucoseValue,
    };

    const errors = validateReadingInput(payload);
    if (Object.keys(errors).length > 0) {
      throw new AppError('Please fix the validation errors.', 400, errors);
    }

    const reading = await createReading({
      userId: req.user.id,
      ...payload,
    });

    res.status(201).json({ reading });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const readingId = parsePositiveInt(req.params.id);
    if (!readingId) {
      throw new AppError('Invalid reading ID.', 400);
    }

    const payload = {
      readingDate: req.body?.readingDate,
      timeSlot: req.body?.timeSlot,
      glucoseValue: req.body?.glucoseValue,
    };

    const errors = validateReadingInput(payload);
    if (Object.keys(errors).length > 0) {
      throw new AppError('Please fix the validation errors.', 400, errors);
    }

    const reading = await updateReading({
      readingId,
      userId: req.user.id,
      ...payload,
    });

    res.status(200).json({ reading });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const readingId = parsePositiveInt(req.params.id);
    if (!readingId) {
      throw new AppError('Invalid reading ID.', 400);
    }

    await deleteReading({ readingId, userId: req.user.id });
    res.status(200).json({ message: 'Reading deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
