import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, IdCard, Users } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Alert from '../components/common/Alert';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import Pagination from '../components/common/Pagination';
import Avatar from '../components/common/Avatar';
import { OnlineBadge } from '../components/common/StatusBadges';
import StudentForm from '../components/students/StudentForm';
import * as studentService from '../services/studentService';
import { getErrorMessage } from '../services/api';
import useDebounce from '../hooks/useDebounce';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filterOptions, setFilterOptions] = useState({ colleges: [], departments: [] });
  const [query, setQuery] = useState({ search: '', collegeName: '', department: '', device: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, student = edit
  const [deleting, setDeleting] = useState(null);
  const search = useDebounce(query.search);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentService.getStudents({
        search: search || undefined,
        collegeName: query.collegeName || undefined,
        department: query.department || undefined,
        device: query.device || undefined,
        page: query.page,
        limit: 10,
      });
      setStudents(res.data);
      setPagination(res.pagination);
      setFilterOptions(res.filters);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, query.collegeName, query.department, query.device, query.page]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (key) => (e) => setQuery((q) => ({ ...q, [key]: e.target.value, page: 1 }));

  const handleSave = async (payload) => {
    if (editing?._id) {
      await studentService.updateStudent(editing._id, payload);
      setNotice(`Updated ${payload.name}`);
    } else {
      await studentService.createStudent(payload);
      setNotice(`Added ${payload.name}`);
    }
    setEditing(null);
    load();
  };

  const handleDelete = async () => {
    try {
      await studentService.deleteStudent(deleting._id);
      setNotice(`Deleted ${deleting.name}`);
      setDeleting(null);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Students"
        subtitle="Register and manage student records"
        actions={
          <button type="button" className="btn-primary" onClick={() => setEditing({})}>
            <Plus size={16} /> Add student
          </button>
        }
      />
      <Alert type="success" className="mb-4" onClose={() => setNotice('')}>
        {notice}
      </Alert>
      <Alert type="error" className="mb-4" onClose={() => setError('')}>
        {error}
      </Alert>

      <div className="card">
        <div className="grid grid-cols-1 gap-3 border-b border-slate-200 p-4 md:grid-cols-4">
          <div className="relative md:col-span-1">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search name, ID, roll, mobile…" value={query.search} onChange={setFilter('search')} />
          </div>
          <select className="input" value={query.collegeName} onChange={setFilter('collegeName')}>
            <option value="">All schools / colleges</option>
            {filterOptions.colleges.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select className="input" value={query.department} onChange={setFilter('department')}>
            <option value="">All classes / departments</option>
            {filterOptions.departments.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select className="input" value={query.device} onChange={setFilter('device')}>
            <option value="">Any device status</option>
            <option value="assigned">Has GPS device</option>
            <option value="unassigned">No GPS device</option>
          </select>
        </div>

        {loading && students.length === 0 ? (
          <Spinner />
        ) : students.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students found"
            message={query.search || query.collegeName || query.department || query.device ? 'Try changing the search or filters.' : 'Add your first student to get started.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="table-th">Student</th>
                  <th className="table-th">Student ID</th>
                  <th className="table-th">School / College</th>
                  <th className="table-th">Class / Dept.</th>
                  <th className="table-th">Roll</th>
                  <th className="table-th">Guardian</th>
                  <th className="table-th">Device</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 ${loading ? 'opacity-60' : ''}`}>
                {students.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <Avatar src={s.photo} name={s.name} size={36} />
                        <div>
                          <p className="font-medium text-slate-900">{s.name}</p>
                          <p className="text-xs text-slate-500">{s.mobile || 'No mobile'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td font-mono text-xs">{s.studentId}</td>
                    <td className="table-td max-w-[200px] truncate">{s.collegeName}</td>
                    <td className="table-td">{s.department}</td>
                    <td className="table-td">{s.rollNumber}</td>
                    <td className="table-td">{s.guardianMobile}</td>
                    <td className="table-td">
                      {s.assignedDevice ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold">{s.assignedDevice.deviceId}</span>
                          <OnlineBadge online={s.assignedDevice.isOnline} />
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="table-td text-right">
                      <div className="flex justify-end gap-1">
                        <Link to={`/id-cards/${s._id}`} className="rounded-md p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600" title="View ID card">
                          <IdCard size={16} />
                        </Link>
                        <button type="button" className="rounded-md p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600" title="Edit" onClick={() => setEditing(s)}>
                          <Pencil size={16} />
                        </button>
                        <button type="button" className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete" onClick={() => setDeleting(s)}>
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

      <Modal open={editing !== null} title={editing?._id ? 'Edit student' : 'Add student'} onClose={() => setEditing(null)} size="lg">
        {editing !== null && <StudentForm key={editing._id || 'new'} student={editing._id ? editing : null} onSubmit={handleSave} onCancel={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete student"
        message={`Delete ${deleting?.name} (${deleting?.studentId})? Their GPS device will be unassigned. Location history is kept.`}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
