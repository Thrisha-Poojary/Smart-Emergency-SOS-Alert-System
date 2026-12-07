import mysql from 'mysql2/promise';
import { env } from './env';

/**
 * Reusable MySQL connection pool.
 * Parameterized queries (?) will be used on this pool to prevent SQL injection.
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  ssl: env.db.ssl
    ? { rejectUnauthorized: env.db.sslRejectUnauthorized }
    : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

/**
 * Checks whether the MySQL database is reachable without exposing sensitive credentials.
 */
export async function checkDatabaseConnection(): Promise<{
  connected: boolean;
  message: string;
}> {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    return { connected: true, message: 'MySQL connection successful' };
  } catch (error) {
    const reason =
      env.nodeEnv === 'production'
        ? 'Database connection unavailable'
        : error instanceof Error
          ? error.message
          : 'Unknown database error';
    return { connected: false, message: reason };
  }
}
