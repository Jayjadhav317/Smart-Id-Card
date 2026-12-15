import { initials } from '../../utils/format';

export default function Avatar({ src, name, size = 40, className = '' }) {
  const style = { width: size, height: size };
  if (src) return <img src={src} alt={name} style={style} className={`shrink-0 rounded-full object-cover ring-2 ring-white ${className}`} />;
  return (
    <div style={style} className={`flex shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700 ${className}`}>
      {initials(name) || '?'}
    </div>
  );
}
