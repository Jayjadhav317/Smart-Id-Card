import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const styles = {
  error: ['border-red-200 bg-red-50 text-red-700', AlertCircle],
  success: ['border-emerald-200 bg-emerald-50 text-emerald-700', CheckCircle2],
  info: ['border-blue-200 bg-blue-50 text-blue-700', Info],
  warning: ['border-amber-200 bg-amber-50 text-amber-800', AlertCircle],
};

export default function Alert({ type = 'info', children, onClose, className = '' }) {
  if (!children) return null;
  const [cls, Icon] = styles[type];
  return (
    <div className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${cls} ${className}`} role="alert">
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="flex-1">{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} className="opacity-60 hover:opacity-100" aria-label="Dismiss">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
