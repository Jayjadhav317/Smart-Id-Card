import { Link } from 'react-router-dom';

const tones = {
  blue: 'bg-blue-50 text-blue-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  violet: 'bg-violet-50 text-violet-600',
  green: 'bg-emerald-50 text-emerald-600',
  slate: 'bg-slate-100 text-slate-500',
};

export default function StatCard({ label, value, icon: Icon, tone = 'blue', to }) {
  const body = (
    <div className="card flex h-full items-center gap-3 p-4 transition hover:shadow-md sm:gap-4 sm:p-5">
      <div className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${tones[tone]}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-xs text-slate-500 sm:text-sm">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value ?? '—'}</p>
      </div>
    </div>
  );
  return to ? (
    <Link to={to} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
