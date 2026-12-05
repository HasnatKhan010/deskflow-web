import { label, type Priority, type Status } from '@/lib/types';

const COLORS: Record<Status | Priority, string> = {
  open: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
  in_progress: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  resolved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  closed: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  medium: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
};

export function Badge({ value }: { value: Status | Priority }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORS[value]}`}>{label(value)}</span>;
}
