import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import readingRoutes from './routes/readingRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { AppError } from './utils/errors.js';

const app = express();

app.disable('x-powered-by');
app.set('etag', false);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientUrls.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError('Origin not allowed by CORS policy.', 403));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// Prevent browsers and proxies from caching private health data across sessions.
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/doctor', doctorRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
