import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, RefreshCw, Crosshair, MapPinOff } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Alert from '../components/common/Alert';
import Spinner from '../components/common/Spinner';
import Avatar from '../components/common/Avatar';
import { OnlineBadge, BatteryBadge, SourceBadge } from '../components/common/StatusBadges';
import TrackingMap from '../components/tracking/TrackingMap';
import SimulationPanel from '../components/tracking/SimulationPanel';
import { getLatestLocations, getSimulationStatus } from '../services/locationService';
import { getErrorMessage } from '../services/api';
import useInterval from '../hooks/useInterval';
import { formatCoord, timeAgo } from '../utils/format';

const REFRESH_MS = 5000;

export default function LiveTracking() {
  const [items, setItems] = useState(null);
  const [simStatus, setSimStatus] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('');
  const [lastRefresh, setLastRefresh] = useState(null);

  // All coordinates come from the backend (simulation or hardware). Browser geolocation is never used.
  const load = useCallback(async () => {
    try {
      const [latest, status] = await Promise.all([getLatestLocations(), getSimulationStatus()]);
      setItems(latest);
      setSimStatus(status);
      setLastRefresh(new Date());
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useInterval(load, REFRESH_MS);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = search.trim().toLowerCase();
    return items.filter(({ device, student }) => {
      if (statusFilter === 'online' && !device.isOnline) return false;
      if (statusFilter === 'offline' && device.isOnline) return false;
      if (statusFilter === 'simulating' && !device.isSimulation) return false;
      if (!q) return true;
      return [device.deviceId, student?.name, student?.studentId].some((v) => v?.toLowerCase().includes(q));
    });
  }, [items, search, statusFilter]);

  if (!items && !error) return <Spinner label="Loading live locations…" />;

  return (
    <>
      <PageHeader
        title="Live Tracking"
        subtitle={`Auto-refreshes every ${REFRESH_MS / 1000}s${lastRefresh ? ` · last refresh ${lastRefresh.toLocaleTimeString()}` : ''}`}
        actions={
          <button type="button" className="btn-secondary" onClick={load}>
            <RefreshCw size={16} /> Refresh
          </button>
        }
      />
      <Alert type="error" className="mb-4" onClose={() => setError('')}>
        {error}
      </Alert>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
        <div className="card h-[460px] p-1.5 xl:h-[calc(100vh-180px)] xl:min-h-[560px]">
          <TrackingMap items={filtered} selectedId={selectedId} onSelect={setSelectedId} testArea={simStatus?.testArea} />
        </div>

        <div className="space-y-4">
          <div className="card flex max-h-[520px] flex-col overflow-hidden">
            <div className="space-y-2 border-b border-slate-200 p-3">
              <div className="relative">
                <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                <input className="input pl-9" placeholder="Search student or device…" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
                {['all', 'online', 'offline', 'simulating'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    className={`rounded-md px-1 py-1.5 capitalize ${statusFilter === f ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}
                  >
                    {f === 'simulating' ? 'Sim' : f}
                  </button>
                ))}
              </div>
            </div>
            <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {filtered.length === 0 && <li className="p-6 text-center text-sm text-slate-500">No devices match.</li>}
              {filtered.map(({ device, student, location }) => (
                <li key={device.deviceId}>
                  <button
                    type="button"
                    disabled={!location}
                    onClick={() => setSelectedId(device.deviceId)}
                    className={`flex w-full items-start gap-3 px-3 py-3 text-left transition hover:bg-slate-50 disabled:cursor-default ${
                      selectedId === device.deviceId ? 'bg-blue-50' : ''
                    }`}
                  >
                    <Avatar src={student?.photo} name={student?.name || device.deviceId} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-slate-800">{student?.name || 'Unassigned'}</p>
                        <OnlineBadge online={device.isOnline} />
                      </div>
                      <p className="font-mono text-xs text-slate-500">
                        {device.deviceId}
                        {student ? ` · ${student.studentId}` : ''}
                      </p>
                      {location ? (
                        <>
                          <p className="mt-1 font-mono text-xs text-slate-600">
                            {formatCoord(location.latitude)}, {formatCoord(location.longitude)}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <SourceBadge simulated={location.isSimulated} />
                            <BatteryBadge level={device.batteryLevel} />
                            <span>{timeAgo(location.timestamp)}</span>
                          </div>
                        </>
                      ) : (
                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                          <MapPinOff size={12} /> No location yet
                        </p>
                      )}
                    </div>
                    {location && <Crosshair size={16} className="mt-1 shrink-0 text-slate-400" />}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <SimulationPanel items={items || []} status={simStatus} onChange={load} />
        </div>
      </div>
    </>
  );
}
