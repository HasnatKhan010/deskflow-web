import { z } from 'zod';
import { PRIORITIES } from './types';

const email = z.string().trim().min(1, 'E-mail is required').email('Enter a valid e-mail address');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  company: z.string().trim().min(2, 'Company name needs at least 2 characters').max(60),
  name: z.string().trim().min(2, 'Your name needs at least 2 characters').max(60),
  email,
  password: z.string().min(8, 'Password needs at least 8 characters').max(72),
});

export const ticketSchema = z.object({
  title: z.string().trim().min(5, 'Title needs at least 5 characters').max(120),
  description: z.string().trim().min(10, 'Description needs at least 10 characters').max(2000),
  priority: z.enum(PRIORITIES),
});

export const commentSchema = z.object({ body: z.string().trim().min(1, 'Write a comment first').max(1000) });

export type FieldErrors = Record<string, string>;

/** First message per field, ready to be shown under the matching input. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const result: FieldErrors = {};
  for (const issue of error.issues) result[String(issue.path[0])] ??= issue.message;
  return result;
}
