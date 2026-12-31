import dotenv from 'dotenv';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';
const defaultClientUrls = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:4174',
];
const clientUrls = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',')
      .map((url) => url.trim())
      .filter(Boolean)
  : defaultClientUrls;

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  databaseUrl: isTest
    ? process.env.TEST_DATABASE_URL || process.env.DATABASE_URL
    : process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || (isTest ? 'test-jwt-secret-key' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls,
  appTimezone:
    process.env.APP_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
};

if (!env.isTest && !env.jwtSecret) {
  throw new Error('JWT_SECRET environment variable is required.');
}
