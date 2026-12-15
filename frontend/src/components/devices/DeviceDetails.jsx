import { useEffect, useState } from 'react';
import { RefreshCcw } from 'lucide-react';
import Spinner from '../common/Spinner';
import Alert from '../common/Alert';
import { OnlineBadge, DeviceStatusBadge, BatteryBadge, SourceBadge } from '../common/StatusBadges';
import DeviceKeyNotice from './DeviceKeyNotice';
import { getDevice, regenerateDeviceKey } from '../../services/deviceService';
import { getErrorMessage } from '../../services/api';
import { formatCoord, formatDateTime, timeAgo } from '../../utils/format';

export default function DeviceDetails({ deviceId }) {
  const [device, setDevice] = useState(null);
  const [error, setError] = useState('');
  const [newKey, setNewKey] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDevice(deviceId)
      .then(setDevice)
      .catch((err) => setError(getErrorMessage(err)));
  }, [deviceId]);

  const regenerate = async () => {
    if (!window.confirm('Generate a new API key? The current key on the hardware will stop working.')) return;
    setBusy(true);
    try {
      const res = await regenerateDeviceKey(deviceId);
      setNewKey(res.apiKey);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <Alert type="error">{error}</Alert>;
  if (!device) return <Spinner />;
  const loc = device.latestLocation;

  const rows = [
    ['Device ID', <span className="font-mono font-semibold">{device.deviceId}</span>],
    ['Assigned student', device.studentId ? `${device.studentId.name} (${device.studentId.studentId})` : 'Unassigned'],
    ['Status', <DeviceStatusBadge status={device.status} />],
    ['Connectivity', <OnlineBadge online={device.isOnline} />],
    ['Battery', <BatteryBadge level={device.batteryLevel} />],
    ['Last seen', device.lastSeen ? `${formatDateTime(device.lastSeen)} (${timeAgo(device.lastSeen)})` : 'Never'],
    ['Simulation', device.isSimulation ? 'Running' : 'Not running'],
    ['Created', formatDateTime(device.createdAt)],
    ['Notes', device.notes || '—'],
  ];

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-2.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="rounded-lg border border-slate-200 p-4">
        <h3 className="mb-2 text-sm font-semibold text-slate-800">Latest location</h3>
        {loc ? (
          <div className="space-y-1 text-sm text-slate-700">
            <p className="font-mono">
              {formatCoord(loc.latitude)}, {formatCoord(loc.longitude)}
            </p>
            <p>
              {formatDateTime(loc.timestamp)} · {loc.speed} km/h · <SourceBadge simulated={loc.isSimulated} />
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No location received yet.</p>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 p-4">
        <h3 className="mb-2 text-sm font-semibold text-slate-800">Hardware API key</h3>
        {newKey ? (
          <DeviceKeyNotice deviceId={device.deviceId} apiKey={newKey} />
        ) : (
          <>
            <p className="mb-3 text-sm text-slate-500">Keys are stored hashed and can't be displayed. Generate a new one if it was lost.</p>
            <button type="button" className="btn-secondary btn-sm" onClick={regenerate} disabled={busy}>
              <RefreshCcw size={14} /> Regenerate key
            </button>
          </>
        )}
      </div>
    </div>
  );
}
