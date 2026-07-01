
import initSqlJs from 'sql.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync, writeFileSync, existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, '../../../fincontrol.db.bin');

let _db = null;

function persistDb(db) {
  const data = db.export();
  writeFileSync(DB_PATH, Buffer.from(data));
}

export async function getDatabase() {
  if (_db) return _db;

  const SQL = await initSqlJs();

  if (existsSync(DB_PATH)) {
    const fileBuffer = readFileSync(DB_PATH);
    _db = new SQL.Database(fileBuffer);
    console.log('[DB] Loaded existing database from disk');
  } else {
    _db = new SQL.Database();
    console.log('[DB] Created new in-memory database');
  }

  _db.run(`PRAGMA journal_mode = WAL;`);
  await applyMigrations(_db);
  persistDb(_db);

  return _db;
}

// Wrapper para persistir após cada write
export function dbRun(db, sql, params = []) {
  db.run(sql, params);
  persistDb(db);
}

export function dbExec(db, sql) {
  db.exec(sql);
  persistDb(db);
}

async function applyMigrations(db) {
  // Migration 001 - Schema inicial
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL,
      type        TEXT NOT NULL CHECK(type IN ('INCOME','EXPENSE')),
      category    TEXT NOT NULL,
      amount      REAL NOT NULL CHECK(amount > 0),
      description TEXT NOT NULL,
      date        TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
  `);

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS budgets (
      id             TEXT PRIMARY KEY,
      user_id        TEXT NOT NULL,
      category       TEXT NOT NULL,
      limit_amount   REAL NOT NULL CHECK(limit_amount > 0),
      current_amount REAL NOT NULL DEFAULT 0,
      month          INTEGER NOT NULL CHECK(month >= 1 AND month <= 12),
      year           INTEGER NOT NULL,
      created_at     TEXT NOT NULL,
      updated_at     TEXT NOT NULL,
      UNIQUE(user_id, category, month, year)
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS event_log (
      event_id    TEXT PRIMARY KEY,
      event_name  TEXT NOT NULL,
      payload     TEXT NOT NULL,
      occurred_at TEXT NOT NULL
    );
  `);

  console.log('[DB] Migrations applied');

  // Seed de dados de demonstração
  const existing = db.exec("SELECT COUNT(*) as cnt FROM transactions");
  const count = existing[0]?.values[0][0] ?? 0;
  if (count === 0) {
    await seedDemoData(db);
  }
}

async function seedDemoData(db) {
  const { v4: uuidv4 } = await import('uuid');
  const userId = 'user-demo-001';
  const now = new Date().toISOString();
  const thisMonth = new Date();
  const m = thisMonth.getMonth() + 1;
  const y = thisMonth.getFullYear();

  const transactions = [
    { type: 'INCOME',  category: 'SALARY',        amount: 5000, desc: 'Salário mensal',           daysAgo: 5 },
    { type: 'EXPENSE', category: 'HOUSING',        amount: 1200, desc: 'Aluguel',                  daysAgo: 4 },
    { type: 'EXPENSE', category: 'FOOD',           amount: 450,  desc: 'Supermercado',             daysAgo: 3 },
    { type: 'EXPENSE', category: 'TRANSPORT',      amount: 180,  desc: 'Combustível + Uber',        daysAgo: 3 },
    { type: 'EXPENSE', category: 'HEALTH',         amount: 200,  desc: 'Plano de saúde',            daysAgo: 2 },
    { type: 'INCOME',  category: 'INVESTMENT',     amount: 320,  desc: 'Rendimento de investimentos', daysAgo: 1 },
    { type: 'EXPENSE', category: 'ENTERTAINMENT',  amount: 90,   desc: 'Streaming + cinema',       daysAgo: 1 },
    { type: 'EXPENSE', category: 'EDUCATION',      amount: 350,  desc: 'Curso de programação',     daysAgo: 0 },
  ];

  for (const t of transactions) {
    const date = new Date();
    date.setDate(date.getDate() - t.daysAgo);
    db.run(
      `INSERT INTO transactions (id, user_id, type, category, amount, description, date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuidv4(), userId, t.type, t.category, t.amount, t.desc, date.toISOString(), now, now]
    );
  }

  db.run(
    `INSERT INTO budgets (id, user_id, category, limit_amount, current_amount, month, year, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [uuidv4(), userId, 'FOOD', 600, 450, m, y, now, now]
  );
  db.run(
    `INSERT INTO budgets (id, user_id, category, limit_amount, current_amount, month, year, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [uuidv4(), userId, 'TRANSPORT', 250, 180, m, y, now, now]
  );
  db.run(
    `INSERT INTO budgets (id, user_id, category, limit_amount, current_amount, month, year, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [uuidv4(), userId, 'ENTERTAINMENT', 100, 90, m, y, now, now]
  );

  persistDb(db);
  console.log(`[DB] Demo data seeded for userId: ${userId}`);
}
