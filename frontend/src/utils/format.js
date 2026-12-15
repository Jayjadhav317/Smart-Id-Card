export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function timeAgo(value) {
  if (!value) return 'never';
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export const formatCoord = (n) => (typeof n === 'number' ? n.toFixed(6) : '—');

export const formatInterval = (ms) => (ms >= 60000 ? `${ms / 60000} min` : `${ms / 1000} s`);

/** Convert a yyyy-mm-dd date input to an ISO string at the start/end of that local day. */
export function dayBoundaryISO(dateStr, end = false) {
  if (!dateStr) return undefined;
  return new Date(`${dateStr}T${end ? '23:59:59.999' : '00:00:00'}`).toISOString();
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
