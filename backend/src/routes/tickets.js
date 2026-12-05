import { Router } from 'express';
import { z } from 'zod';
import { requireRole } from '../auth.js';
import { db, now } from '../db.js';
import { ApiError, notFound, parse } from '../errors.js';
import { publish } from '../events.js';
import { canTransition, PRIORITIES, STATUSES } from '../workflow.js';

const SELECT = `SELECT t.id, t.title, t.description, t.status, t.priority,
  t.created_by AS createdBy, u.name AS createdByName, t.created_at AS createdAt, t.updated_at AS updatedAt
  FROM tickets t JOIN users u ON u.id = t.created_by`;

const listSchema = z.object({
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
const createSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(2000),
  priority: z.enum(PRIORITIES).default('medium'),
});
const updateSchema = z
  .object({ status: z.enum(STATUSES).optional(), priority: z.enum(PRIORITIES).optional() })
  .refine((v) => v.status || v.priority, { message: 'Provide status or priority' });
const commentSchema = z.object({ body: z.string().trim().min(1).max(1000) });
const idSchema = z.coerce.number().int().positive();

/** The single place that builds the tenant + ownership condition. */
export function scope(user) {
  return user.role === 'customer'
    ? { sql: 't.tenant_id = ? AND t.created_by = ?', params: [user.tenantId, user.id] }
    : { sql: 't.tenant_id = ?', params: [user.tenantId] };
}

function findTicket(user, rawId) {
  const id = idSchema.safeParse(rawId);
  const { sql, params } = scope(user);
  const ticket = id.success && db.prepare(`${SELECT} WHERE t.id = ? AND ${sql}`).get(id.data, ...params);
  if (!ticket) throw notFound('Ticket'); // 404 (not 403) so other tenants' ids are not revealed
  return ticket;
}

const commentsOf = (user, ticketId) => db.prepare(
  `SELECT c.id, c.body, c.created_at AS createdAt, u.name AS authorName, u.role AS authorRole
   FROM comments c JOIN users u ON u.id = c.author_id
   WHERE c.ticket_id = ? AND c.tenant_id = ? ORDER BY c.id`,
).all(ticketId, user.tenantId);

const announce = (user, type, ticket) =>
  publish(user.tenantId, { type, ticketId: ticket.id, ownerId: ticket.createdBy, actorId: user.id });

export const ticketsRouter = Router();

ticketsRouter.get('/', (req, res) => {
  const q = parse(listSchema, req.query);
  const { sql, params } = scope(req.user);
  const where = [sql];
  if (q.status) { where.push('t.status = ?'); params.push(q.status); }
  if (q.priority) { where.push('t.priority = ?'); params.push(q.priority); }
  if (q.search) {
    const like = `%${q.search.replace(/[\\%_]/g, '\\$&')}%`;
    where.push("(t.title LIKE ? ESCAPE '\\' OR t.description LIKE ? ESCAPE '\\')");
    params.push(like, like);
  }
  const clause = where.join(' AND ');
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM tickets t WHERE ${clause}`).get(...params);
  const data = db.prepare(`${SELECT} WHERE ${clause} ORDER BY t.created_at DESC, t.id DESC LIMIT ? OFFSET ?`)
    .all(...params, q.limit, (q.page - 1) * q.limit);
  const totalPages = Math.max(1, Math.ceil(total / q.limit));
  res.json({ data, meta: { page: q.page, limit: q.limit, total, totalPages } });
});

ticketsRouter.post('/', (req, res) => {
  const input = parse(createSchema, req.body);
  const at = now();
  const { lastInsertRowid } = db.prepare(
    `INSERT INTO tickets (tenant_id, created_by, title, description, priority, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?)`,
  ).run(req.user.tenantId, req.user.id, input.title, input.description, input.priority, at, at);
  const ticket = findTicket(req.user, Number(lastInsertRowid));
  announce(req.user, 'ticket.created', ticket);
  res.status(201).json({ data: ticket });
});

ticketsRouter.get('/:id', (req, res) => {
  const ticket = findTicket(req.user, req.params.id);
  res.json({ data: { ...ticket, comments: commentsOf(req.user, ticket.id) } });
});

ticketsRouter.patch('/:id', requireRole('admin', 'agent'), (req, res) => {
  const ticket = findTicket(req.user, req.params.id);
  const input = parse(updateSchema, req.body);
  if (input.status && !canTransition(ticket.status, input.status)) {
    throw new ApiError(409, 'INVALID_TRANSITION', `Cannot change status from ${ticket.status} to ${input.status}`);
  }
  db.prepare('UPDATE tickets SET status = ?, priority = ?, updated_at = ? WHERE id = ? AND tenant_id = ?')
    .run(input.status ?? ticket.status, input.priority ?? ticket.priority, now(), ticket.id, req.user.tenantId);
  announce(req.user, 'ticket.updated', ticket);
  res.json({ data: findTicket(req.user, ticket.id) });
});

ticketsRouter.post('/:id/comments', (req, res) => {
  const ticket = findTicket(req.user, req.params.id);
  const { body } = parse(commentSchema, req.body);
  db.prepare('INSERT INTO comments (tenant_id, ticket_id, author_id, body, created_at) VALUES (?,?,?,?,?)')
    .run(req.user.tenantId, ticket.id, req.user.id, body, now());
  announce(req.user, 'ticket.commented', ticket);
  res.status(201).json({ data: commentsOf(req.user, ticket.id).at(-1) });
});
