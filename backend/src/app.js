import express from 'express';
import helmet from 'helmet';
import { authenticate } from './auth.js';
import { ApiError, errorHandler } from './errors.js';
import { stream } from './events.js';
import { authRouter } from './routes/auth.js';
import { plansRouter, statsRouter, usersRouter } from './routes/other.js';
import { ticketsRouter } from './routes/tickets.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '20kb' }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/plans', plansRouter);
app.use('/api/v1/tickets', authenticate, ticketsRouter);
app.use('/api/v1/stats', statsRouter);
app.use('/api/v1/users', usersRouter);
app.get('/api/v1/events', authenticate, stream);

app.use((_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'Route not found')));
app.use(errorHandler);
