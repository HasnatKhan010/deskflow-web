import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { config } from './config.js';

if (config.databaseFile !== ':memory:') {
  fs.mkdirSync(path.dirname(config.databaseFile), { recursive: true });
}

export const db = new DatabaseSync(config.databaseFile);

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS tenants (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE
  );
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin','agent','customer'))
  );
  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id),
    created_by INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_tickets_tenant ON tickets(tenant_id, status, priority);
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id),
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES users(id),
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at INTEGER NOT NULL,
    rotated_at INTEGER,
    revoked INTEGER NOT NULL DEFAULT 0
  );
`);

export const now = () => new Date().toISOString();

/** Runs fn inside a transaction so multi-row writes succeed or fail together. */
export function transaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function seedDemoData() {
  if (db.prepare('SELECT COUNT(*) AS n FROM tenants').get().n > 0) return;
  const hash = bcrypt.hashSync('Password123!', 10); // public demo password
  const addTenant = db.prepare('INSERT INTO tenants (name) VALUES (?)');
  const addUser = db.prepare(
    'INSERT INTO users (tenant_id, name, email, password_hash, role) VALUES (?,?,?,?,?)',
  );
  const addTicket = db.prepare(
    `INSERT INTO tickets (tenant_id, created_by, title, description, status, priority, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?)`,
  );
  const people = [['admin', 'Ayesha Admin'], ['agent', 'Ali Agent'], ['customer', 'Sara Customer']];
  const samples = [
    ['Cannot reset my password', 'The reset e-mail never arrives.', 'open', 'high'],
    ['Invoice shows wrong amount', 'The March invoice is doubled.', 'in_progress', 'urgent'],
    ['Add export to CSV', 'We need to export reports.', 'open', 'low'],
    ['Mobile layout broken', 'Buttons overlap on small phones.', 'resolved', 'medium'],
    ['Update company address', 'We moved to a new office.', 'closed', 'low'],
    ['Slow dashboard loading', 'It takes ten seconds to load.', 'open', 'medium'],
  ];
  transaction(() => {
    for (const company of ['Acme', 'Globex']) {
      const tenant = Number(addTenant.run(company).lastInsertRowid);
      const ids = {};
      for (const [role, name] of people) {
        const email = `${role}@${company.toLowerCase()}.test`;
        ids[role] = Number(addUser.run(tenant, name, email, hash, role).lastInsertRowid);
      }
      samples.forEach(([title, description, status, priority], index) => {
        const at = new Date(Date.now() - (samples.length - index) * 3_600_000).toISOString();
        addTicket.run(tenant, ids.customer, `${company}: ${title}`, description, status, priority, at, at);
      });
    }
  });
}
