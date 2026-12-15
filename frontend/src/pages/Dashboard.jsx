import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, IdCard, Cpu, Wifi, WifiOff, MapPinned, History, UserPlus, RefreshCw, Clock, FlaskConical } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/dashboard/StatCard';
import Spinner from '../components/common/Spinner';
import Alert from '../components/common/Alert';
import Avatar from '../components/common/Avatar';
import { OnlineBadge, BatteryBadge, SourceBadge, DeviceStatusBadge } from '../components/common/StatusBadges';
import { getDashboardStats } from '../services/locationService';
import { getErrorMessage } from '../services/api';
import useInterval from '../hooks/useInterval';
import { formatDate, formatDateTime, formatCoord, timeAgo } from '../utils/format';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await getDashboardStats());
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useInterval(load, 15000);

  if (!data && !error) return <Spinner label="Loading dashboard…" />;
  const c = data?.counts || {};

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of students, smart ID cards and GPS devices"
        actions={
          <button type="button" className="btn-secondary" onClick={load}>
            <RefreshCw size={16} /> Refresh
          </button>
        }
      />
      <Alert type="error" className="mb-4">
        {error}
      </Alert>

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
            <StatCard label="Total Students" value={c.totalStudents} icon={Users} tone="blue" to="/students" />
            <StatCard label="Registered ID Cards" value={c.totalIdCards} icon={IdCard} tone="indigo" to="/id-cards" />
            <StatCard label="Total Devices" value={c.totalDevices} icon={Cpu} tone="violet" to="/devices" />
            <StatCard label="Online Devices" value={c.onlineDevices} icon={Wifi} tone="green" to="/tracking" />
            <StatCard label="Offline Devices" value={c.offlineDevices} icon={WifiOff} tone="slate" to="/devices" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm text-slate-600">
            <span className="flex items-center gap-2">
              <Clock size={16} className="text-blue-600" />
              Last location update:{' '}
              <b className="text-slate-800">
                {data.lastLocationUpdate ? `${formatDateTime(data.lastLocationUpdate.timestamp)} (${data.lastLocationUpdate.deviceId})` : 'No locations yet'}
              </b>
              {data.lastLocationUpdate && <SourceBadge simulated={data.lastLocationUpdate.isSimulated} />}
            </span>
            <span className="flex items-center gap-2">
              <FlaskConical size={16} className="text-amber-600" />
              Simulations running: <b className="text-slate-800">{c.runningSimulations}</b>
            </span>
            <span>
              Total location records: <b className="text-slate-800">{c.totalLocations}</b>
            </span>
          </div>

          {/* Quick navigation */}
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { to: '/students', label: 'Add Student', icon: UserPlus },
              { to: '/devices', label: 'Register Device', icon: Cpu },
              { to: '/tracking', label: 'Live Tracking', icon: MapPinned },
              { to: '/history', label: 'Location History', icon: History },
            ].map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="card flex items-center gap-3 p-4 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700">
                <Icon size={18} className="text-blue-600" /> {label}
              </Link>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Recent locations */}
            <section className="card overflow-hidden xl:col-span-2">
              <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h2 className="font-semibold text-slate-900">Recently updated locations</h2>
                <Link to="/history" className="text-sm font-medium text-blue-600 hover:underline">
                  View all
                </Link>
              </header>
              {data.recentLocations.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">No location records yet. Start a simulation from Live Tracking.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="table-th">Student</th>
                        <th className="table-th">Device</th>
                        <th className="table-th">Coordinates</th>
                        <th className="table-th">Time</th>
                        <th className="table-th">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.recentLocations.map((l) => (
                        <tr key={l._id}>
                          <td className="table-td">{l.studentId?.name || <span className="text-slate-400">Unassigned</span>}</td>
                          <td className="table-td font-mono text-xs">{l.deviceId}</td>
                          <td className="table-td font-mono text-xs">
                            {formatCoord(l.latitude)}, {formatCoord(l.longitude)}
                          </td>
                          <td className="table-td" title={formatDateTime(l.timestamp)}>
                            {timeAgo(l.timestamp)}
                          </td>
                          <td className="table-td">
                            <SourceBadge simulated={l.isSimulated} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Recent registrations */}
            <section className="card overflow-hidden">
              <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h2 className="font-semibold text-slate-900">Recent registrations</h2>
                <Link to="/students" className="text-sm font-medium text-blue-600 hover:underline">
                  View all
                </Link>
              </header>
              {data.recentStudents.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">No students registered yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.recentStudents.map((s) => (
                    <li key={s._id} className="flex items-center gap-3 px-5 py-3">
                      <Avatar src={s.photo} name={s.name} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{s.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {s.studentId} · {s.department}
                        </p>
                      </div>
                      <span className="text-xs text-slate-400">{formatDate(s.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Device status */}
          <section className="card mt-6 overflow-hidden">
            <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Device status</h2>
              <Link to="/devices" className="text-sm font-medium text-blue-600 hover:underline">
                Manage devices
              </Link>
            </header>
            {data.devices.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No GPS devices registered yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="table-th">Device</th>
                      <th className="table-th">Student</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Connectivity</th>
                      <th className="table-th">Battery</th>
                      <th className="table-th">Last seen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.devices.map((d) => (
                      <tr key={d._id}>
                        <td className="table-td font-mono text-xs font-semibold">
                          {d.deviceId}
                          {d.isSimulation && (
                            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-800">SIM</span>
                          )}
                        </td>
                        <td className="table-td">{d.studentId?.name || <span className="text-slate-400">Unassigned</span>}</td>
                        <td className="table-td">
                          <DeviceStatusBadge status={d.status} />
                        </td>
                        <td className="table-td">
                          <OnlineBadge online={d.isOnline} />
                        </td>
                        <td className="table-td">
                          <BatteryBadge level={d.batteryLevel} />
                        </td>
                        <td className="table-td" title={formatDateTime(d.lastSeen)}>
                          {timeAgo(d.lastSeen)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
