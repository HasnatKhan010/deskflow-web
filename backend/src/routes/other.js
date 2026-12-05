import { Router } from 'express';
import { z } from 'zod';
import { authenticate, publicUser, requireRole } from '../auth.js';
import { db } from '../db.js';
import { ApiError, notFound, parse } from '../errors.js';
import { PLANS } from '../plans.js';
import { STATUSES } from '../workflow.js';
import { scope } from './tickets.js';

const roleSchema = z.object({ role: z.enum(['admin', 'agent', 'customer']) });

export const plansRouter = Router().get('/', (_req, res) => res.json({ data: PLANS }));

export const statsRouter = Router().get('/', authenticate, (req, res) => {
  const { sql, params } = scope(req.user);
  const rows = db.prepare(`SELECT t.status, COUNT(*) AS n FROM tickets t WHERE ${sql} GROUP BY t.status`).all(...params);
  const counts = Object.fromEntries(STATUSES.map((s) => [s, rows.find((r) => r.status === s)?.n ?? 0]));
  res.json({ data: { ...counts, total: rows.reduce((sum, r) => sum + r.n, 0) } });
});

export const usersRouter = Router();
usersRouter.use(authenticate, requireRole('admin'));

usersRouter.get('/', (req, res) => {
  const data = db.prepare('SELECT id, name, email, role FROM users WHERE tenant_id = ? ORDER BY id')
    .all(req.user.tenantId);
  res.json({ data });
});

usersRouter.patch('/:id/role', (req, res) => {
  const { role } = parse(roleSchema, req.body);
  const target = db.prepare('SELECT id FROM users WHERE id = ? AND tenant_id = ?')
    .get(Number(req.params.id) || 0, req.user.tenantId);
  if (!target) throw notFound('User');
  if (target.id === req.user.id) {
    throw new ApiError(409, 'OWN_ROLE', 'You cannot change your own role'); // keeps at least one admin
  }
  db.prepare('UPDATE users SET role = ? WHERE id = ? AND tenant_id = ?').run(role, target.id, req.user.tenantId);
  const { id, name, email } = publicUser(target.id);
  res.json({ data: { id, name, email, role } });
});
