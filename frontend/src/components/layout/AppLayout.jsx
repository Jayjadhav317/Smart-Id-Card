import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, MapPin } from 'lucide-react';
import Sidebar from './Sidebar';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-full">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-[800] flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button type="button" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <MapPin size={18} className="text-blue-600" />
          <span className="font-semibold text-slate-900">Smart GPS ID</span>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
