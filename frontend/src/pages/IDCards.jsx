import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, Printer, Download, IdCard as IdCardIcon, Pencil } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Spinner from '../components/common/Spinner';
import Alert from '../components/common/Alert';
import Avatar from '../components/common/Avatar';
import EmptyState from '../components/common/EmptyState';
import IDCard from '../components/idCards/IDCard';
import * as studentService from '../services/studentService';
import { getErrorMessage } from '../services/api';
import useDebounce from '../hooks/useDebounce';

export default function IDCards() {
  const { studentId } = useParams(); // Mongo _id of the selected student
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const [selected, setSelected] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingCard, setLoadingCard] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoadingList(true);
    studentService
      .getStudents({ search: debounced || undefined, limit: 200 })
      .then((res) => {
        setStudents(res.data);
        // Auto-select the first student when none is chosen yet.
        if (!studentId && res.data.length) navigate(`/id-cards/${res.data[0]._id}`, { replace: true });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoadingList(false));
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  // Each card is loaded from its student record in MongoDB.
  useEffect(() => {
    if (!studentId) return;
    setLoadingCard(true);
    studentService
      .getStudent(studentId)
      .then((s) => {
        setSelected(s);
        setError('');
      })
      .catch((err) => {
        setSelected(null);
        setError(getErrorMessage(err));
      })
      .finally(() => setLoadingCard(false));
  }, [studentId]);

  const downloadPdf = useCallback(async () => {
    if (!cardRef.current || !selected) return;
    setExporting(true);
    try {
      // Loaded on demand to keep the main bundle small.
      const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
      const png = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true, backgroundColor: '#ffffff' });
      // CR80 ID-1 card size in millimetres.
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [85.6, 54] });
      pdf.addImage(png, 'PNG', 0, 0, 85.6, 54);
      pdf.save(`ID-Card-${selected.studentId}.pdf`);
    } catch (err) {
      setError(`Could not create PDF: ${err.message || err}`);
    } finally {
      setExporting(false);
    }
  }, [selected]);

  return (
    <>
      <PageHeader title="Digital ID Cards" subtitle="Preview, print or download each student's ID card" />
      <Alert type="error" className="mb-4" onClose={() => setError('')}>
        {error}
      </Alert>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
        {/* Student list */}
        <aside className="card flex max-h-[640px] flex-col overflow-hidden">
          <div className="border-b border-slate-200 p-3">
            <div className="relative">
              <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder="Search students…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingList && students.length === 0 ? (
              <Spinner />
            ) : students.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No students found.</p>
            ) : (
              students.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => navigate(`/id-cards/${s._id}`)}
                  className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
                    s._id === studentId ? 'border-l-4 border-l-blue-600 bg-blue-50' : ''
                  }`}
                >
                  <Avatar src={s.photo} name={s.name} size={34} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{s.name}</p>
                    <p className="truncate font-mono text-xs text-slate-500">{s.studentId}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Preview */}
        <section className="card p-6">
          {loadingCard ? (
            <Spinner label="Loading ID card…" />
          ) : !selected ? (
            <EmptyState
              icon={IdCardIcon}
              title="No ID card selected"
              message="Choose a student from the list. Add students first if the list is empty."
              action={
                <Link to="/students" className="btn-primary">
                  Go to Students
                </Link>
              }
            />
          ) : (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">{selected.name}</h2>
                  <p className="text-sm text-slate-500">
                    QR code contains Student ID <span className="font-mono font-semibold">{selected.studentId}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to="/students" className="btn-secondary">
                    <Pencil size={16} /> Edit details
                  </Link>
                  <button type="button" className="btn-secondary" onClick={() => window.print()}>
                    <Printer size={16} /> Print
                  </button>
                  <button type="button" className="btn-primary" onClick={downloadPdf} disabled={exporting}>
                    <Download size={16} /> {exporting ? 'Preparing…' : 'Download PDF'}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl bg-slate-100 p-6">
                <div className="mx-auto w-fit">
                  <IDCard ref={cardRef} student={selected} />
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
