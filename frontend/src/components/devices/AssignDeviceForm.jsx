import { useEffect, useState } from 'react';
import Alert from '../common/Alert';
import { getStudents } from '../../services/studentService';
import { getErrorMessage } from '../../services/api';

/** Pick a student (without a device) to receive this device, or unassign it. */
export default function AssignDeviceForm({ device, onSubmit, onCancel }) {
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState(device.studentId?._id || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getStudents({ device: 'unassigned', limit: 200 })
      .then((res) => {
        const list = res.data;
        if (device.studentId && !list.some((s) => s._id === device.studentId._id)) list.unshift(device.studentId);
        setStudents(list);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [device]);

  const submit = async (value) => {
    setBusy(true);
    setError('');
    try {
      await onSubmit(value || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Alert type="error">{error}</Alert>
      <p className="text-sm text-slate-600">
        Device <b className="font-mono">{device.deviceId}</b>{' '}
        {device.studentId ? (
          <>
            is currently assigned to <b>{device.studentId.name}</b>.
          </>
        ) : (
          'is not assigned.'
        )}
      </p>
      <div>
        <label className="label" htmlFor="assign-student">
          Student
        </label>
        <select id="assign-student" className="input" value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={busy}>
          <option value="">— Select a student —</option>
          {students.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name} ({s.studentId})
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">Only students without a device are listed. A device can belong to one student at a time.</p>
      </div>
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        {device.studentId && (
          <button type="button" className="btn-secondary mr-auto text-red-600" onClick={() => submit(null)} disabled={busy}>
            Unassign
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => submit(studentId)}
          disabled={busy || !studentId || studentId === device.studentId?._id}
        >
          {busy ? 'Saving…' : 'Assign'}
        </button>
      </div>
    </div>
  );
}
