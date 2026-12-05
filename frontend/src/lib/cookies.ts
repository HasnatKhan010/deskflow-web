export const ACCESS_COOKIE = 'df_access';
export const REFRESH_COOKIE = 'df_refresh';

export interface Tokens { accessToken: string; refreshToken: string; expiresIn: number }

const base = {
  httpOnly: true, // JavaScript in the browser can never read the tokens
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
  path: '/',
};

export function authCookies(tokens: Tokens) {
  return [
    { name: ACCESS_COOKIE, value: tokens.accessToken, ...base, maxAge: tokens.expiresIn },
    { name: REFRESH_COOKIE, value: tokens.refreshToken, ...base, maxAge: 7 * 24 * 60 * 60 },
  ];
}
