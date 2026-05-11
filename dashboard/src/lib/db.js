import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.resolve(process.cwd(), '../data/biopulse.db');

let _db;

export function getDb() {
  if (!_db) {
    _db = new Database(DB_PATH, { readonly: true });
    // Add better-sqlite3 performance optimizations
    _db.pragma('journal_mode = WAL');
    _db.pragma('synchronous = OFF');
  }
  return _db;
}

/**
 * A simple query helper that mimics the structure used in the existing stats route
 * but adapts it to better-sqlite3's synchronous API.
 * Returns { rows: Array }
 */
export function query(sql, params = []) {
  try {
    const db = getDb();
    const stmt = db.prepare(sql);
    
    // Determine if it should be an 'all' or 'run' action based on SQL prefix
    // (In our case it's mostly SELECT for the dashboard)
    if (sql.trim().toUpperCase().startsWith('SELECT')) {
      const rows = stmt.all(...params);
      return { rows };
    } else {
      const info = stmt.run(...params);
      return { info };
    }
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}
