import { forwardRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { MapPin } from 'lucide-react';
import { initials } from '../../utils/format';

/**
 * Digital student ID card, laid out at CR80 proportions (85.6 × 54 mm).
 * Fixed pixel sizes keep printing and PDF export consistent.
 * The QR code encodes the student's ID.
 */
const IDCard = forwardRef(function IDCard({ student }, ref) {
  return (
    <div
      ref={ref}
      className="print-area relative overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200"
      style={{ width: 512, height: 323 }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 bg-navy-900 px-5 text-white" style={{ height: 72 }}>
        <div className="rounded-lg bg-blue-600 p-2">
          <MapPin size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] leading-tight font-bold uppercase">{student.collegeName}</p>
          <p className="text-[11px] tracking-[0.2em] text-blue-200 uppercase">Student Identity Card</p>
        </div>
      </div>
      <div className="h-1.5 bg-blue-600" />

      {/* Body */}
      <div className="flex gap-5 px-5 pt-4">
        <div className="shrink-0">
          {student.photo ? (
            <img src={student.photo} alt={student.name} className="rounded-lg object-cover ring-2 ring-blue-600" style={{ width: 104, height: 128 }} />
          ) : (
            <div className="flex items-center justify-center rounded-lg bg-blue-50 text-3xl font-bold text-blue-600 ring-2 ring-blue-600" style={{ width: 104, height: 128 }}>
              {initials(student.name)}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[20px] leading-tight font-bold text-navy-900">{student.name}</p>
          <dl className="mt-2 grid grid-cols-[92px_1fr] gap-y-1 text-[12.5px]">
            <dt className="text-slate-500">Student ID</dt>
            <dd className="truncate font-mono font-semibold text-slate-900">{student.studentId}</dd>
            <dt className="text-slate-500">Class / Dept.</dt>
            <dd className="truncate font-medium text-slate-900">{student.department}</dd>
            <dt className="text-slate-500">Roll No.</dt>
            <dd className="truncate font-medium text-slate-900">{student.rollNumber}</dd>
            <dt className="text-slate-500">Guardian</dt>
            <dd className="truncate font-medium text-slate-900">{student.guardianMobile}</dd>
          </dl>
        </div>

        <div className="flex shrink-0 flex-col items-center">
          <div className="rounded-md bg-white p-1 ring-1 ring-slate-200">
            <QRCodeSVG value={student.studentId} size={88} level="M" marginSize={0} />
          </div>
          <p className="mt-1 text-[9px] text-slate-400">Scan for ID</p>
        </div>
      </div>

      {/* Footer */}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-slate-50 px-5 py-2 text-[10px] text-slate-500">
        <span>GPS Smart ID {student.assignedDevice?.deviceId ? `· Device ${student.assignedDevice.deviceId}` : '· No device linked'}</span>
        <span>If found, please call {student.guardianMobile}</span>
      </div>
    </div>
  );
});

export default IDCard;
