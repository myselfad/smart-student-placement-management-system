export const APPLICATION_STATUSES = [
  { value: 'APPLIED', label: 'Applied' },
  { value: 'SHORTLISTED', label: 'Shortlisted' },
  { value: 'ASSESSMENT', label: 'Assessment' },
  { value: 'TECHNICAL_INTERVIEW', label: 'Technical Interview' },
  { value: 'HR_INTERVIEW', label: 'HR Interview' },
  { value: 'SELECTED', label: 'Selected' },
  { value: 'REJECTED', label: 'Rejected' },
] as const;

export const DRIVE_STATUSES = ['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'] as const;

export const BRANCHES = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'];

export const statusLabel = (status: string) =>
  APPLICATION_STATUSES.find((s) => s.value === status)?.label ?? status;

export function statusVariant(status: string): 'secondary' | 'success' | 'warning' | 'destructive' {
  if (status === 'SELECTED') return 'success';
  if (status === 'REJECTED') return 'destructive';
  return status === 'APPLIED' ? 'secondary' : 'warning';
}

export const initialsOf = (name?: string | null, fallback = 'ST') =>
  name ? name.split(' ').filter(Boolean).map((n) => n[0]).join('').toUpperCase().slice(0, 2) : fallback;

export const formatDate = (value: string | Date) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "Closed", "Closes today", "3 days left", or the date when it is far away. */
export function deadlineInfo(value: string, now = new Date()) {
  const deadline = new Date(value);
  if (deadline <= now) return { label: 'Closed', closed: true, urgent: false };
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(deadline) - midnight(now)) / 86_400_000);
  if (days === 0) return { label: 'Closes today', closed: false, urgent: true };
  if (days === 1) return { label: 'Closes tomorrow', closed: false, urgent: true };
  if (days <= 14) return { label: `${days} days left`, closed: false, urgent: days <= 3 };
  return { label: formatDate(deadline), closed: false, urgent: false };
}

export const errorMessage = (err: any, fallback: string): string =>
  err?.response?.data?.error?.message || fallback;
