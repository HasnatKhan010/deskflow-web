export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const NEXT = { open: 'in_progress', in_progress: 'resolved', resolved: 'closed', closed: null };

/** Only one step forward is allowed: open -> in_progress -> resolved -> closed. */
export const canTransition = (from, to) => NEXT[from] === to;
