import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve paths relative to this file (works no matter where `npm` is run from).
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The SQLite file lives in backend/data/. It is created automatically on first
// run and is git-ignored so the repo never carries a binary database.
const DB_PATH =
  process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'analytics.db');

// Make sure the containing directory exists before better-sqlite3 opens the file.
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// WAL gives us faster, non-blocking reads while the "Simulate Traffic" button
// is writing events. foreign_keys must be turned on per-connection in SQLite.
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Apply the schema on startup. Every statement uses IF NOT EXISTS, so this is
// a no-op once the tables already exist.
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
db.exec(schema);

export default db;
