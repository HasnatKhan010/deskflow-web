export const API_URL = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
export const apiUrl = (path: string) => `${API_URL}/api/v1${path}`;
