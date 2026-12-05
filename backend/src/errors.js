import { ZodError } from 'zod';

/** Every failure leaves the API as { error: { code, message, details? } }. */
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

export const notFound = (what = 'Resource') => new ApiError(404, 'NOT_FOUND', `${what} not found`);

export const parse = (schema, input) => schema.parse(input ?? {});

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    const details = error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details } });
  }
  if (error instanceof ApiError) {
    const { status, code, message, details } = error;
    return res.status(status).json({ error: { code, message, details } });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON body' } });
  }
  console.error(error);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
}
