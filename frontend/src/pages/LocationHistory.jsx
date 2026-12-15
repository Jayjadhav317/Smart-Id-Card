import { useCallback, useEffect, useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Alert from '../components/common/Alert';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import { BatteryBadge, SourceBadge } from '../components/common/StatusBadges';
import { getLocationHistory } from '../services/locationService';
import { getStudents } from '../services/studentService';
import { getDevices } from '../services/deviceService';
import { getErrorMessage } from '../services/api';
import { dayBoundaryISO, formatCoord, formatDateTime } from '../utils/format';

const EMPTY_FILTERS = { studentId: '', deviceId: '', from: '', to: '', source: '' };

export default function LocationHistory() {
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [students, setStudents] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getStudents({ limit: 200 }).then((r) => setStudents(r.data)).catch(() => {});
    getDevices({ limit: 200 }).then((r) => setDevices(r.data)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    if (filters.from && filters.to && filters.from > filters.to) {
      setError('"From" date must be on or before "To" date');
      return;
    }
    setLoading(true);
    try {
      const res = await getLocationHistory({
        studentId: filters.studentId || undefined,
        deviceId: filters.deviceId || undefined,
        source: filters.source || undefined,
        from: dayBoundaryISO(filters.from),
        to: dayBoundaryISO(filters.to, true),
        page,
        limit,
      });
      setRecords(res.data);
      setPagination(res.pagination);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Location History" subtitle="Every GPS fix stored in MongoDB, newest first" />
      <Alert type="error" className="mb-4" onClose={() => setError('')}>
        {error}
      </Alert>

      <div className="card">
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="label text-xs">Student</label>
            <select className="input" value={filters.studentId} onChange={setFilter('studentId')}>
              <option value="">All students</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.studentId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs">Device</label>
            <select className="input" value={filters.deviceId} onChange={setFilter('deviceId')}>
              <option value="">All devices</option>
              {devices.map((d) => (
                <option key={d._id} value={d.deviceId}>
                  {d.deviceId}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs">From</label>
            <input type="date" className="input" value={filters.from} onChange={setFilter('from')} />
          </div>
          <div>
            <label className="label text-xs">To</label>
            <input type="date" className="input" value={filters.to} onChange={setFilter('to')} />
          </div>
          <div>
            <label className="label text-xs">Source</label>
            <select className="input" value={filters.source} onChange={setFilter('source')}>
              <option value="">All</option>
              <option value="simulated">Simulated</option>
              <option value="real">Real GPS</option>
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2 text-sm">
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setPage(1);
            }}
          >
            <RotateCcw size={14} /> Reset filters
          </button>
          <label className="flex items-center gap-2 text-slate-600">
            Rows
            <select
              className="input w-20 py-1"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>

        {loading && records.length === 0 ? (
          <Spinner />
        ) : records.length === 0 ? (
          <EmptyState icon={History} title="No location records" message="Start a simulation from Live Tracking, or change the filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-th">Student name</th>
                  <th className="table-th">Student ID</th>
                  <th className="table-th">Device ID</th>
                  <th className="table-th">Latitude</th>
                  <th className="table-th">Longitude</th>
                  <th className="table-th">Speed</th>
                  <th className="table-th">Timestamp</th>
                  <th className="table-th">Battery</th>
                  <th className="table-th">Source</th>
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 ${loading ? 'opacity-60' : ''}`}>
                {records.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50">
                    <td className="table-td font-medium">{r.studentId?.name || <span className="text-slate-400">—</span>}</td>
                    <td className="table-td font-mono text-xs">{r.studentId?.studentId || '—'}</td>
                    <td className="table-td font-mono text-xs">{r.deviceId}</td>
                    <td className="table-td font-mono text-xs">{formatCoord(r.latitude)}</td>
                    <td className="table-td font-mono text-xs">{formatCoord(r.longitude)}</td>
                    <td className="table-td">{r.speed} km/h</td>
                    <td className="table-td">{formatDateTime(r.timestamp)}</td>
                    <td className="table-td">
                      <BatteryBadge level={r.batteryLevel} />
                    </td>
                    <td className="table-td">
                      <SourceBadge simulated={r.isSimulated} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </>
  );
}
