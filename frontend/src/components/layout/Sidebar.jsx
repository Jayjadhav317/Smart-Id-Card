import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, IdCard, Cpu, MapPinned, History, Settings, LogOut, MapPin, X } from 'lucide-react';
import useAuth from '../../hooks/useAuth';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/id-cards', label: 'ID Cards', icon: IdCard },
  { to: '/devices', label: 'GPS Devices', icon: Cpu },
  { to: '/tracking', label: 'Live Tracking', icon: MapPinned },
  { to: '/history', label: 'Location History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { logout, admin } = useAuth();

  return (
    <>
      {open && <div className="fixed inset-0 z-[900] bg-slate-900/50 lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`fixed inset-y-0 left-0 z-[950] flex w-64 flex-col bg-navy-900 text-slate-300 transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <MapPin size={20} />
          </div>
          <div className="leading-tight">
            <p className="font-semibold text-white">Smart GPS ID</p>
            <p className="text-xs text-slate-400">Student Tracking Admin</p>
          </div>
          <button type="button" className="ml-auto rounded p-1 hover:bg-white/10 lg:hidden" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-blue-600 text-white shadow' : 'hover:bg-navy-800 hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition hover:bg-red-500/15 hover:text-red-300"
          >
            <LogOut size={18} />
            Logout
          </button>
        </nav>

        <div className="border-t border-white/10 px-5 py-4 text-xs">
          <p className="truncate font-medium text-slate-200">{admin?.name}</p>
          <p className="truncate text-slate-400">{admin?.email}</p>
        </div>
      </aside>
    </>
  );
}
