import { OnlineBadge, BatteryBadge, SourceBadge } from '../common/StatusBadges';
import { formatCoord, formatDateTime, timeAgo } from '../../utils/format';

export const FALLBACK_CENTER = [19.9975, 73.7898];

/** Pin SVG shared by the Google and Leaflet maps: green = online, grey = offline; amber ring = simulated. */
export function markerSvg({ online, simulated, selected }) {
  const color = online ? '#10b981' : '#94a3b8';
  const ring = simulated ? '#f59e0b' : '#1d4ed8';
  const size = selected ? 38 : 30;
  return {
    size,
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style="display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))">
      <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z" fill="${color}" stroke="${ring}" stroke-width="${selected ? 2.4 : 1.6}"/>
      <circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>`,
  };
}

/** Popup / info-window body for one tracked device. */
export function LocationPopup({ device, student, location }) {
  return (
    <div className="space-y-1.5 text-[13px]">
      <SourceBadge simulated={location.isSimulated} />
      <p className="pt-1 text-sm font-semibold text-slate-900">{student?.name || 'Unassigned device'}</p>
      {student && (
        <p className="text-slate-600">
          Student ID: <b className="font-mono">{student.studentId}</b>
        </p>
      )}
      <p className="text-slate-600">
        Device: <b className="font-mono">{device.deviceId}</b>
      </p>
      <p className="font-mono text-slate-600">
        {formatCoord(location.latitude)}, {formatCoord(location.longitude)}
      </p>
      <p className="text-slate-600">
        Updated: {formatDateTime(location.timestamp)} <span className="text-slate-400">({timeAgo(location.timestamp)})</span>
      </p>
      <p className="text-slate-600">Speed: {location.speed} km/h</p>
      <div className="flex items-center gap-3 pt-1">
        <BatteryBadge level={device.batteryLevel ?? location.batteryLevel} />
        <OnlineBadge online={device.isOnline} />
      </div>
    </div>
  );
}
