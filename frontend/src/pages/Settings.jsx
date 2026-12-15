import { useEffect, useState } from 'react';
import { User, KeyRound, Server, Cpu } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Alert from '../components/common/Alert';
import useAuth from '../hooks/useAuth';
import { changePassword } from '../services/authService';
import { getSimulationStatus } from '../services/locationService';
import api, { API_URL, getErrorMessage } from '../services/api';
import { formatDateTime, formatInterval } from '../utils/format';

const HARDWARE_SAMPLE = `POST ${API_URL}/locations/update
Content-Type: application/json
x-device-key: <device API key>

{
  "deviceId": "GPS001",
  "latitude": 19.9975,
  "longitude": 73.7898,
  "speed": 0,
  "batteryLevel": 85,
  "timestamp": "2026-12-09T10:00:00Z"
}`;

export default function Settings() {
  const { admin } = useAuth();
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState(null);
  const [sim, setSim] = useState(null);

  useEffect(() => {
    api.get('/health').then((r) => setHealth(r.data)).catch(() => setHealth({ status: 'unreachable' }));
    getSimulationStatus().then(setSim).catch(() => {});
  }, []);

  const submitPassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 8) return setPwMsg({ type: 'error', text: 'New password must be at least 8 characters' });
    if (pw.newPassword !== pw.confirm) return setPwMsg({ type: 'error', text: 'Passwords do not match' });
    setBusy(true);
    try {
      await changePassword(pw.currentPassword, pw.newPassword);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      setPwMsg({ type: 'success', text: 'Password updated' });
    } catch (err) {
      setPwMsg({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Admin account, system status and hardware integration" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
            <User size={18} className="text-blue-600" /> Admin profile
          </h2>
          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-sm">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium">{admin?.name}</dd>
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium">{admin?.email}</dd>
            <dt className="text-slate-500">Created</dt>
            <dd>{formatDateTime(admin?.createdAt)}</dd>
          </dl>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
            <KeyRound size={18} className="text-blue-600" /> Change password
          </h2>
          <form onSubmit={submitPassword} className="space-y-3" noValidate>
            {pwMsg.text && <Alert type={pwMsg.type}>{pwMsg.text}</Alert>}
            <input type="password" className="input" placeholder="Current password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            <input type="password" className="input" placeholder="New password (min 8 characters)" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            <input type="password" className="input" placeholder="Confirm new password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
            <button type="submit" className="btn-primary" disabled={busy || !pw.currentPassword || !pw.newPassword}>
              {busy ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
            <Server size={18} className="text-blue-600" /> System
          </h2>
          <dl className="grid grid-cols-[170px_1fr] gap-y-2 text-sm">
            <dt className="text-slate-500">API URL</dt>
            <dd className="font-mono text-xs break-all">{API_URL}</dd>
            <dt className="text-slate-500">API status</dt>
            <dd>{health?.status || '…'}</dd>
            <dt className="text-slate-500">Database</dt>
            <dd>{health?.database || '…'}</dd>
            <dt className="text-slate-500">Default sim. interval</dt>
            <dd>{sim ? formatInterval(sim.defaultIntervalMs) : '…'}</dd>
            <dt className="text-slate-500">Simulation test area</dt>
            <dd>{sim ? `${sim.testArea.name} (${sim.testArea.radiusMeters / 1000} km radius)` : '…'}</dd>
          </dl>
        </section>

        <section className="card p-5">
          <h2 className="mb-2 flex items-center gap-2 font-semibold text-slate-900">
            <Cpu size={18} className="text-blue-600" /> Hardware integration (future)
          </h2>
          <p className="mb-3 text-sm text-slate-600">
            The ESP32-C3 (NEO-6M + SIM800L) will post fixes here using its own device API key, shown when the device is registered.
            Real fixes are saved with <code className="rounded bg-slate-100 px-1">isSimulated: false</code>.
          </p>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-slate-100">{HARDWARE_SAMPLE}</pre>
        </section>
      </div>
    </>
  );
}
