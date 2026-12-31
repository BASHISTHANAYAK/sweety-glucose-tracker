import pg from 'pg';
import { env } from './env.js';

// Keep PostgreSQL DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
// so JSON serialization never shifts calendar dates across timezones.
pg.types.setTypeParser(1082, (value) => value);

const pool = new pg.Pool({
  connectionString: env.databaseUrl,
});

export default pool;
