import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MapPin, Lock, Mail } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import Alert from '../components/common/Alert';
import { getErrorMessage } from '../services/api';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Please enter your email and password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="hidden flex-1 flex-col justify-between bg-navy-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-600 p-2">
            <MapPin size={22} />
          </div>
          <span className="text-lg font-semibold">Smart GPS Student ID</span>
        </div>
        <div>
          <h1 className="text-4xl leading-tight font-bold">
            Manage student ID cards
            <br />
            and track them in real time.
          </h1>
          <p className="mt-4 max-w-md text-slate-300">
            ESP32-C3 · NEO-6M GPS · SIM800L GSM. Register students, issue digital ID cards and follow every card on the map.
          </p>
        </div>
        <p className="text-xs text-slate-400">Authorized administrators only.</p>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={handleSubmit} className="card w-full max-w-sm p-8" noValidate>
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <MapPin className="text-blue-600" />
            <span className="font-semibold">Smart GPS Student ID</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Admin sign in</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">Use the admin account created during setup.</p>

          <Alert type="error" className="mb-4">
            {error}
          </Alert>

          <label className="label" htmlFor="email">
            Email
          </label>
          <div className="relative mb-4">
            <Mail size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              id="email"
              type="email"
              autoComplete="username"
              className="input pl-9"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@school.edu"
            />
          </div>

          <label className="label" htmlFor="password">
            Password
          </label>
          <div className="relative mb-6">
            <Lock size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="input pl-9"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
