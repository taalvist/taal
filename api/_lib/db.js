// TiDB (MySQL-compatible) connection pool — cached across warm invocations.
import mysql from 'mysql2/promise';

export function pool() {
  if (!globalThis.__tvhPool) {
    globalThis.__tvhPool = mysql.createPool({
      host: process.env.TIDB_HOST,
      port: Number(process.env.TIDB_PORT || 4000),
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE || 'taal_vista',
      waitForConnections: true,
      connectionLimit: 4,
      ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    });
  }
  return globalThis.__tvhPool;
}
