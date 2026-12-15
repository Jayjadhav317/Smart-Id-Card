import { useEffect, useState } from 'react';
import { Play, Square, FlaskConical } from 'lucide-react';
import Alert from '../common/Alert';
import { startSimulation, stopSimulation } from '../../services/locationService';
import { getErrorMessage } from '../../services/api';
import { formatInterval, timeAgo } from '../../utils/format';

const INTERVAL_OPTIONS = [5000, 10000, 30000, 60000, 120000, 300000];

/** Start/stop the backend GPS simulator for a chosen device. */
export default function SimulationPanel({ items, status, onChange }) {
  const [deviceId, setDeviceId] = useState('');
  const [intervalMs, setIntervalMs] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  const running = status?.running || [];
  const runningIds = new Set(running.map((r) => r.deviceId));
  const activeDevices = items.filter((i) => i.device.status === 'active');

  useEffect(() => {
    if (status && !intervalMs) setIntervalMs(String(status.defaultIntervalMs));
  }, [status, intervalMs]);

  const options = Array.from(new Set([...(status ? [status.defaultIntervalMs] : []), ...INTERVAL_OPTIONS])).sort((a, b) => a - b);

  const run = async (fn, id) => {
    setBusy(id);
    setMessage({ type: '', text: '' });
    try {
      const res = await fn();
      setMessage({ type: 'success', text: res.message });
      onChange();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center gap-2">
        <FlaskConical size={18} className="text-amber-600" />
        <h2 className="font-semibold text-slate-900">GPS simulation</h2>
      </div>
      <p className="mb-3 text-xs text-slate-500">
        Runs on the backend and stores every fix in MongoDB as <b>simulated</b>, inside the {status?.testArea?.name || 'test area'}.
      </p>

      {message.text && (
        <Alert type={message.type} className="mb-3" onClose={() => setMessage({ type: '', text: '' })}>
          {message.text}
        </Alert>
      )}

      <div className="space-y-2">
        <select className="input" value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
          <option value="">Select student / device…</option>
          {activeDevices.map(({ device, student }) => (
            <option key={device.deviceId} value={device.deviceId} disabled={runningIds.has(device.deviceId)}>
              {device.deviceId} – {student?.name || 'Unassigned'} {runningIds.has(device.deviceId) ? '(running)' : ''}
            </option>
          ))}
        </select>
        <select className="input" value={intervalMs} onChange={(e) => setIntervalMs(e.target.value)}>
          {options.map((ms) => (
            <option key={ms} value={ms}>
              Every {formatInterval(ms)}
              {status && ms === status.defaultIntervalMs ? ' (default)' : ''}
              {ms < 60000 ? ' – testing' : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-success w-full"
          disabled={!deviceId || runningIds.has(deviceId) || busy === deviceId}
          onClick={() => run(() => startSimulation(deviceId, Number(intervalMs)), deviceId)}
        >
          <Play size={16} /> Start simulation
        </button>
      </div>

      <div className="mt-4">
        <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Running ({running.length})</h3>
        {running.length === 0 ? (
          <p className="text-sm text-slate-400">No simulations running.</p>
        ) : (
          <ul className="space-y-2">
            {running.map((r) => (
              <li key={r.deviceId} className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-mono font-semibold text-slate-800">{r.deviceId}</p>
                  <p className="text-slate-500">
                    every {formatInterval(r.intervalMs)} · {r.ticks} fixes · last {timeAgo(r.lastFix?.timestamp)}
                  </p>
                  {r.lastError && <p className="text-red-600">{r.lastError}</p>}
                </div>
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  disabled={busy === r.deviceId}
                  onClick={() => run(() => stopSimulation(r.deviceId), r.deviceId)}
                >
                  <Square size={12} /> Stop
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
