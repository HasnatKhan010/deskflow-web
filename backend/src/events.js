import { EventEmitter } from 'node:events';

const bus = new EventEmitter();
bus.setMaxListeners(0);

/** Events are published per tenant, so one company can never hear another. */
export function publish(tenantId, event) {
  bus.emit(`tenant:${tenantId}`, event);
}

export const canSee = (user, event) => user.role !== 'customer' || event.ownerId === user.id;

/** Server-Sent Events endpoint. */
export function stream(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 2000\n\n');
  res.write('event: ready\ndata: {}\n\n');
  const channel = `tenant:${req.user.tenantId}`;
  const send = (event) => {
    if (canSee(req.user, event)) res.write(`event: ticket\ndata: ${JSON.stringify(event)}\n\n`);
  };
  bus.on(channel, send);
  const heartbeat = setInterval(() => res.write(': ping\n\n'), 15_000);
  req.on('close', () => {
    clearInterval(heartbeat);
    bus.off(channel, send);
  });
}
