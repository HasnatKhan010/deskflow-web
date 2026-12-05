import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, issueTokens, publicUser, revokeRefreshToken, rotateRefreshToken } from '../auth.js';
import { db, transaction } from '../db.js';
import { ApiError, parse } from '../errors.js';

const email = z.string().trim().toLowerCase().email();
const registerSchema = z.object({
  company: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(60),
  email,
  password: z.string().min(8).max(72),
});
const loginSchema = z.object({ email, password: z.string().min(1) });
const refreshSchema = z.object({ refreshToken: z.string().min(10) });
const DUMMY_HASH = bcrypt.hashSync('timing-attack-protection', 10);

export const authRouter = Router();

authRouter.post('/register', (req, res) => {
  const input = parse(registerSchema, req.body);
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(input.email)) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this e-mail already exists');
  }
  if (db.prepare('SELECT 1 FROM tenants WHERE name = ?').get(input.company)) {
    throw new ApiError(409, 'COMPANY_TAKEN', 'This company name is already registered');
  }
  const userId = transaction(() => {
    const tenantId = db.prepare('INSERT INTO tenants (name) VALUES (?)').run(input.company).lastInsertRowid;
    return Number(db.prepare(
      "INSERT INTO users (tenant_id, name, email, password_hash, role) VALUES (?,?,?,?,'admin')",
    ).run(tenantId, input.name, input.email, bcrypt.hashSync(input.password, 10)).lastInsertRowid);
  });
  const user = publicUser(userId);
  res.status(201).json({ data: { user, ...issueTokens(user) } });
});

authRouter.post('/login', (req, res) => {
  const input = parse(loginSchema, req.body);
  const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(input.email);
  const ok = bcrypt.compareSync(input.password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect e-mail or password');
  const user = publicUser(row.id);
  res.json({ data: { user, ...issueTokens(user) } });
});

authRouter.post('/refresh', (req, res) => {
  res.json({ data: rotateRefreshToken(parse(refreshSchema, req.body).refreshToken) });
});

authRouter.post('/logout', (req, res) => {
  revokeRefreshToken(parse(refreshSchema, req.body).refreshToken);
  res.status(204).end();
});

authRouter.get('/me', authenticate, (req, res) => res.json({ data: req.user }));
