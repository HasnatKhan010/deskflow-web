import crypto from 'node:crypto';

const isProduction = process.env.NODE_ENV === 'production';
let jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  if (isProduction) throw new Error('JWT_SECRET (min. 32 characters) is required in production');
  jwtSecret = crypto.randomBytes(48).toString('hex'); // dev only: sessions reset on restart
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret,
  accessTtl: Number(process.env.ACCESS_TOKEN_TTL_SECONDS ?? 900),
  refreshTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 7),
  databaseFile: process.env.DATABASE_FILE ?? './data/deskflow.db',
  seedDemo: (process.env.SEED_DEMO ?? 'true') === 'true',
};
