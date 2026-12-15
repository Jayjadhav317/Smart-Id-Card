import { useEffect, useState } from 'react';
import { Upload, Trash2 } from 'lucide-react';
import Alert from '../common/Alert';
import Avatar from '../common/Avatar';
import { getDevices } from '../../services/deviceService';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { resizeImageFile } from '../../utils/image';

const EMPTY = {
  studentId: '',
  name: '',
  photo: '',
  collegeName: '',
  department: '',
  rollNumber: '',
  mobile: '',
  guardianMobile: '',
  assignedDevice: '',
};
const PHONE = /^\+?[0-9]{10,15}$/;

function validate(v) {
  const e = {};
  if (!v.studentId.trim()) e.studentId = 'Student ID is required';
  else if (!/^[A-Za-z0-9_/-]+$/.test(v.studentId.trim())) e.studentId = 'Only letters, numbers, "-", "_" and "/"';
  if (!v.name.trim()) e.name = 'Full name is required';
  if (!v.collegeName.trim()) e.collegeName = 'School / College is required';
  if (!v.department.trim()) e.department = 'Class / Department is required';
  if (!v.rollNumber.trim()) e.rollNumber = 'Roll number is required';
  if (v.mobile.trim() && !PHONE.test(v.mobile.trim())) e.mobile = '10–15 digits, optional leading +';
  if (!v.guardianMobile.trim()) e.guardianMobile = 'Parent / Guardian mobile is required';
  else if (!PHONE.test(v.guardianMobile.trim())) e.guardianMobile = '10–15 digits, optional leading +';
  return e;
}

/** Add / edit student form. `onSubmit(payload)` should call the API and may throw. */
export default function StudentForm({ student, onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    student
      ? { ...EMPTY, ...student, mobile: student.mobile || '', photo: student.photo || '', assignedDevice: student.assignedDevice?._id || '' }
      : EMPTY
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [devices, setDevices] = useState([]);
  const [busy, setBusy] = useState(false);

  // Devices available for assignment: unassigned ones + the student's current device.
  useEffect(() => {
    getDevices({ assigned: 'false', limit: 200 })
      .then((res) => {
        const list = res.data;
        if (student?.assignedDevice && !list.some((d) => d._id === student.assignedDevice._id)) list.unshift(student.assignedDevice);
        setDevices(list);
      })
      .catch(() => setDevices(student?.assignedDevice ? [student.assignedDevice] : []));
  }, [student]);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file);
      setValues((v) => ({ ...v, photo: dataUrl }));
      setErrors((er) => ({ ...er, photo: undefined }));
    } catch (err) {
      setErrors((er) => ({ ...er, photo: err.message }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    setFormError('');
    try {
      const payload = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
      payload.assignedDevice = values.assignedDevice || null;
      await onSubmit({
        studentId: payload.studentId,
        name: payload.name,
        photo: payload.photo,
        collegeName: payload.collegeName,
        department: payload.department,
        rollNumber: payload.rollNumber,
        mobile: payload.mobile,
        guardianMobile: payload.guardianMobile,
        assignedDevice: payload.assignedDevice,
      });
    } catch (err) {
      setFormError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (name, label, props = {}) => (
    <div>
      <label className="label" htmlFor={name}>
        {label}
        {props.required && <span className="text-red-500"> *</span>}
      </label>
      <input id={name} className={`input ${errors[name] ? 'border-red-400' : ''}`} value={values[name]} onChange={set(name)} {...props} required={false} />
      {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Alert type="error" className="mb-4">
        {formError}
      </Alert>

      <div className="mb-5 flex items-center gap-4">
        <Avatar src={values.photo} name={values.name} size={72} />
        <div className="space-y-2">
          <label className="btn-secondary btn-sm cursor-pointer">
            <Upload size={14} /> {values.photo ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhoto} />
          </label>
          {values.photo && (
            <button type="button" className="btn-secondary btn-sm ml-2" onClick={() => setValues((v) => ({ ...v, photo: '' }))}>
              <Trash2 size={14} /> Remove
            </button>
          )}
          <p className="text-xs text-slate-500">PNG, JPEG or WebP. Resized automatically.</p>
          {errors.photo && <p className="text-xs text-red-600">{errors.photo}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {field('studentId', 'Student ID', { required: true, placeholder: 'e.g. STU-2026-001', disabled: busy })}
        {field('name', 'Full name', { required: true, placeholder: 'Student full name', disabled: busy })}
        <div className="sm:col-span-2">{field('collegeName', 'School / College name', { required: true, disabled: busy })}</div>
        {field('department', 'Class / Department', { required: true, placeholder: 'e.g. BSc Computer Science', disabled: busy })}
        {field('rollNumber', 'Roll number', { required: true, disabled: busy })}
        {field('mobile', 'Student mobile', { type: 'tel', placeholder: 'Optional', disabled: busy })}
        {field('guardianMobile', 'Parent / Guardian mobile', { type: 'tel', required: true, disabled: busy })}
        <div className="sm:col-span-2">
          <label className="label" htmlFor="assignedDevice">
            Assigned GPS device
          </label>
          <select id="assignedDevice" className="input" value={values.assignedDevice} onChange={set('assignedDevice')} disabled={busy}>
            <option value="">— No device —</option>
            {devices.map((d) => (
              <option key={d._id} value={d._id}>
                {d.deviceId} {d.status && d.status !== 'active' ? `(${d.status})` : ''}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">Only devices not assigned to another student are listed.</p>
          {errors.assignedDevice && <p className="mt-1 text-xs text-red-600">{errors.assignedDevice}</p>}
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving…' : student ? 'Save changes' : 'Add student'}
        </button>
      </div>
    </form>
  );
}
