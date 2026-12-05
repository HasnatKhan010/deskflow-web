import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { db } from './db.js';
import { ApiError } from './errors.js';

const REUSE_GRACE_MS = 30_000; // parallel requests may present the same refresh token
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

export function publicUser(userId) {
  return db.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.tenant_id AS tenantId, t.name AS company
     FROM users u JOIN tenants t ON t.id = u.tenant_id WHERE u.id = ?`,
  ).get(userId);
}

export function issueTokens(user) {
  const accessToken = jwt.sign({ tid: user.tenantId, role: user.role }, config.jwtSecret, {
    subject: String(user.id), expiresIn: config.accessTtl, algorithm: 'HS256',
  });
  const refreshToken = crypto.randomBytes(48).toString('base64url');
  db.prepare('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?,?,?)')
    .run(user.id, sha256(refreshToken), Date.now() + config.refreshTtlDays * 86_400_000);
  return { accessToken, refreshToken, expiresIn: config.accessTtl };
}

/** Refresh-token rotation with reuse detection. Only SHA-256 hashes are stored. */
export function rotateRefreshToken(token) {
  const row = db.prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?').get(sha256(token));
  const invalid = new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired');
  if (!row || row.revoked || row.expires_at < Date.now()) throw invalid;
  if (row.rotated_at && Date.now() - row.rotated_at > REUSE_GRACE_MS) {
    db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?').run(row.user_id);
    throw invalid; // an old token was replayed: end every session of this user
  }
  if (!row.rotated_at) {
    db.prepare('UPDATE refresh_tokens SET rotated_at = ? WHERE id = ?').run(Date.now(), row.id);
  }
  const user = publicUser(row.user_id);
  return { user, ...issueTokens(user) };
}

export function revokeRefreshToken(token) {
  db.prepare('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?').run(sha256(token));
}

export function authenticate(req, _res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Access token is invalid or expired');
  }
  // Re-read the user so that a role change applies immediately.
  const user = publicUser(Number(payload.sub));
  if (!user || user.tenantId !== payload.tid) throw new ApiError(401, 'UNAUTHENTICATED', 'Unknown user');
  req.user = user;
  next();
}

export const requireRole = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action');
  }
  next();
};
