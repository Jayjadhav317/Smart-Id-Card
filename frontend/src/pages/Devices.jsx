import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Link2, Eye, Play, Square, Cpu, RefreshCw } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Alert from '../components/common/Alert';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import { OnlineBadge, DeviceStatusBadge, BatteryBadge } from '../components/common/StatusBadges';
import DeviceForm from '../components/devices/DeviceForm';
import AssignDeviceForm from '../components/devices/AssignDeviceForm';
import DeviceDetails from '../components/devices/DeviceDetails';
import DeviceKeyNotice from '../components/devices/DeviceKeyNotice';
import * as deviceService from '../services/deviceService';
import { startSimulation, stopSimulation } from '../services/locationService';
import { getErrorMessage } from '../services/api';
import useDebounce from '../hooks/useDebounce';
import useInterval from '../hooks/useInterval';
import { formatDate, formatDateTime, timeAgo } from '../utils/format';

export default function Devices() {
  const [devices, setDevices] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [query, setQuery] = useState({ search: '', status: '', connectivity: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null); // { type: 'create'|'edit'|'assign'|'details'|'key', device?, apiKey? }
  const [deleting, setDeleting] = useState(null);
  const [simBusy, setSimBusy] = useState('');
  const search = useDebounce(query.search);

  const load = useCallback(async () => {
    try {
      const res = await deviceService.getDevices({
        search: search || undefined,
        status: query.status || undefined,
        connectivity: query.connectivity || undefined,
        page: query.page,
        limit: 10,
      });
      setDevices(res.data);
      setPagination(res.pagination);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, query.status, query.connectivity, query.page]);

  useEffect(() => {
    load();
  }, [load]);
  useInterval(load, 15000); // keep online/offline + battery fresh

  const setFilter = (key) => (e) => setQuery((q) => ({ ...q, [key]: e.target.value, page: 1 }));
  const close = () => setModal(null);

  const handleCreate = async (payload) => {
    const res = await deviceService.createDevice(payload);
    setModal({ type: 'key', device: res.data, apiKey: res.apiKey });
    load();
  };
  const handleEdit = async (payload) => {
    await deviceService.updateDevice(modal.device._id, payload);
    setNotice(`Updated ${modal.device.deviceId}`);
    close();
    load();
  };
  const handleAssign = async (studentId) => {
    const res = await deviceService.assignDevice(modal.device._id, studentId);
    setNotice(res.message);
    close();
    load();
  };
  const handleDelete = async () => {
    try {
      await deviceService.deleteDevice(deleting._id);
      setNotice(`Deleted ${deleting.deviceId}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(null);
    }
  };

  const toggleSimulation = async (device) => {
    setSimBusy(device.deviceId);
    try {
      const res = device.isSimulation ? await stopSimulation(device.deviceId) : await startSimulation(device.deviceId);
      setNotice(res.message);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSimBusy('');
    }
  };

  return (
    <>
      <PageHeader
        title="GPS Devices"
        subtitle="Register smart-card GPS devices, assign them to students and monitor their status"
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={load}>
              <RefreshCw size={16} /> Refresh
            </button>
            <button type="button" className="btn-primary" onClick={() => setModal({ type: 'create' })}>
              <Plus size={16} /> Register device
            </button>
          </>
        }
      />
      <Alert type="success" className="mb-4" onClose={() => setNotice('')}>
        {notice}
      </Alert>
      <Alert type="error" className="mb-4" onClose={() => setError('')}>
        {error}
      </Alert>

      <div className="card">
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 md:grid-cols-3">
          <div className="relative">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search device ID…" value={query.search} onChange={setFilter('search')} />
          </div>
          <select className="input" value={query.status} onChange={setFilter('status')}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="maintenance">Maintenance</option>
          </select>
          <select className="input" value={query.connectivity} onChange={setFilter('connectivity')}>
            <option value="">Online & offline</option>
            <option value="online">Online only</option>
            <option value="offline">Offline only</option>
          </select>
        </div>

        {loading ? (
          <Spinner />
        ) : devices.length === 0 ? (
          <EmptyState icon={Cpu} title="No devices found" message="Register a GPS device (e.g. GPS001) to start tracking." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-th">Device ID</th>
                  <th className="table-th">Assigned student</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Connectivity</th>
                  <th className="table-th">Battery</th>
                  <th className="table-th">Last seen</th>
                  <th className="table-th">Created</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {devices.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50">
                    <td className="table-td font-mono text-xs font-semibold">
                      {d.deviceId}
                      {d.isSimulation && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-800">SIMULATING</span>
                      )}
                    </td>
                    <td className="table-td">
                      {d.studentId ? (
                        <>
                          <p className="font-medium text-slate-800">{d.studentId.name}</p>
                          <p className="font-mono text-xs text-slate-500">{d.studentId.studentId}</p>
                        </>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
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
                    <td className="table-td">{formatDate(d.createdAt)}</td>
                    <td className="table-td">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          title={d.isSimulation ? 'Stop simulation' : 'Start simulation (default interval)'}
                          disabled={simBusy === d.deviceId || (!d.isSimulation && d.status !== 'active')}
                          onClick={() => toggleSimulation(d)}
                          className={`rounded-md p-2 disabled:opacity-40 ${
                            d.isSimulation ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          {d.isSimulation ? <Square size={16} /> : <Play size={16} />}
                        </button>
                        <button type="button" title="Details" className="rounded-md p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600" onClick={() => setModal({ type: 'details', device: d })}>
                          <Eye size={16} />
                        </button>
                        <button type="button" title="Assign to student" className="rounded-md p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600" onClick={() => setModal({ type: 'assign', device: d })}>
                          <Link2 size={16} />
                        </button>
                        <button type="button" title="Edit" className="rounded-md p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600" onClick={() => setModal({ type: 'edit', device: d })}>
                          <Pencil size={16} />
                        </button>
                        <button type="button" title="Delete" className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" onClick={() => setDeleting(d)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onPageChange={(page) => setQuery((q) => ({ ...q, page }))} />
      </div>

      <Modal open={modal?.type === 'create'} title="Register GPS device" onClose={close}>
        {modal?.type === 'create' && <DeviceForm onSubmit={handleCreate} onCancel={close} />}
      </Modal>
      <Modal open={modal?.type === 'edit'} title={`Edit ${modal?.device?.deviceId}`} onClose={close}>
        {modal?.type === 'edit' && <DeviceForm device={modal.device} onSubmit={handleEdit} onCancel={close} />}
      </Modal>
      <Modal open={modal?.type === 'assign'} title="Assign device" onClose={close}>
        {modal?.type === 'assign' && <AssignDeviceForm device={modal.device} onSubmit={handleAssign} onCancel={close} />}
      </Modal>
      <Modal open={modal?.type === 'details'} title="Device details" onClose={close}>
        {modal?.type === 'details' && <DeviceDetails deviceId={modal.device._id} />}
      </Modal>
      <Modal
        open={modal?.type === 'key'}
        title="Device registered"
        onClose={close}
        footer={
          <button type="button" className="btn-primary" onClick={close}>
            I have saved the key
          </button>
        }
      >
        {modal?.type === 'key' && <DeviceKeyNotice deviceId={modal.device.deviceId} apiKey={modal.apiKey} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete device"
        message={`Delete ${deleting?.deviceId}? Any running simulation stops and the student is unassigned. Location history is kept.`}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
