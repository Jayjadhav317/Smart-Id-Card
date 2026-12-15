import { FlaskConical, Satellite } from 'lucide-react';

/** Online / offline indicator with a coloured dot. */
export function OnlineBadge({ online }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
        online ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${online ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'}`} />
      {online ? 'Online' : 'Offline'}
    </span>
  );
}

const statusStyles = {
  active: 'bg-blue-50 text-blue-700 ring-blue-200',
  inactive: 'bg-slate-100 text-slate-600 ring-slate-200',
  maintenance: 'bg-amber-50 text-amber-700 ring-amber-200',
};

/** Administrative device status (active / inactive / maintenance). */
export function DeviceStatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ${statusStyles[status] || statusStyles.inactive}`}>
      {status}
    </span>
  );
}

/** Marks a record as simulated or real GPS data. */
export function SourceBadge({ simulated }) {
  return simulated ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-300">
      <FlaskConical size={12} /> SIMULATED
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-300">
      <Satellite size={12} /> REAL GPS
    </span>
  );
}

export function BatteryBadge({ level }) {
  if (level === null || level === undefined) return <span className="text-slate-400">—</span>;
  const color = level > 50 ? 'bg-emerald-500' : level > 20 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className="relative h-2.5 w-8 overflow-hidden rounded-sm bg-slate-200">
        <span className={`absolute inset-y-0 left-0 ${color}`} style={{ width: `${Math.max(4, level)}%` }} />
      </span>
      {Math.round(level)}%
    </span>
  );
}
