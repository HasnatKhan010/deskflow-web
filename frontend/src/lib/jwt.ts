/**
 * Reads the payload WITHOUT verifying the signature. Used only by middleware for routing
 * decisions; the API verifies every token, and server components ask the API who the user is.
 */
export function readToken(token: string | undefined): { role?: string; exp?: number } | null {
  if (!token) return null;
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
  } catch {
    return null;
  }
}

export const isFresh = (token: string | undefined, marginSeconds = 30) => {
  const exp = readToken(token)?.exp;
  return typeof exp === 'number' && exp - marginSeconds > Date.now() / 1000;
};
