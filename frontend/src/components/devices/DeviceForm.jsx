import { useEffect, useState } from 'react';
import Alert from '../common/Alert';
import { getStudents } from '../../services/studentService';
import { getErrorMessage, getFieldErrors } from '../../services/api';

/** Register a new device, or edit status/notes of an existing one. */
export default function DeviceForm({ device, onSubmit, onCancel }) {
  const isEdit = Boolean(device);
  const [values, setValues] = useState({
    deviceId: device?.deviceId || '',
    status: device?.status || 'active',
    notes: device?.notes || '',
    studentId: '',
  });
  const [students, setStudents] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isEdit) return;
    getStudents({ device: 'unassigned', limit: 200 })
      .then((res) => setStudents(res.data))
      .catch(() => setStudents([]));
  }, [isEdit]);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const id = values.deviceId.trim().toUpperCase();
    if (!isEdit && !/^[A-Z0-9_-]{3,32}$/.test(id)) {
      setErrors({ deviceId: '3–32 characters: letters, numbers, "-" or "_"' });
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      await onSubmit(
        isEdit
          ? { status: values.status, notes: values.notes.trim() }
          : { deviceId: id, status: values.status, notes: values.notes.trim(), studentId: values.studentId || undefined }
      );
    } catch (err) {
      setFormError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Alert type="error">{formError}</Alert>
      <div>
        <label className="label" htmlFor="deviceId">
          Device ID <span className="text-red-500">*</span>
        </label>
        <input
          id="deviceId"
          className={`input font-mono uppercase ${errors.deviceId ? 'border-red-400' : ''}`}
          placeholder="e.g. GPS001"
          value={values.deviceId}
          onChange={set('deviceId')}
          disabled={isEdit || busy}
        />
        {isEdit && <p className="mt-1 text-xs text-slate-500">Device ID is permanent (it links the location history).</p>}
        {errors.deviceId && <p className="mt-1 text-xs text-red-600">{errors.deviceId}</p>}
      </div>
      <div>
        <label className="label" htmlFor="status">
          Status
        </label>
        <select id="status" className="input" value={values.status} onChange={set('status')} disabled={busy}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="maintenance">Maintenance</option>
        </select>
        <p className="mt-1 text-xs text-slate-500">Only active devices may send locations or run simulations.</p>
      </div>
      {!isEdit && (
        <div>
          <label className="label" htmlFor="studentId">
            Assign to student (optional)
          </label>
          <select id="studentId" className="input" value={values.studentId} onChange={set('studentId')} disabled={busy}>
            <option value="">— Assign later —</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.studentId})
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea id="notes" rows={2} className="input" value={values.notes} onChange={set('notes')} disabled={busy} placeholder="SIM number, firmware version…" maxLength={300} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Register device'}
        </button>
      </div>
    </form>
  );
}
