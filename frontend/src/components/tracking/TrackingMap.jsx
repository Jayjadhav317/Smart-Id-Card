import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { FlaskConical, TriangleAlert } from 'lucide-react';
import GoogleTrackingMap from './GoogleTrackingMap';
import { FALLBACK_CENTER, markerSvg, LocationPopup } from './mapShared';
import { GOOGLE_MAPS_API_KEY, GOOGLE_MAPS_MAP_ID } from '../../utils/googleMaps';

/** Coloured pin as a divIcon (avoids Leaflet's default image-path issues with bundlers). */
function markerIcon(state) {
  const { size, html } = markerSvg(state);
  return L.divIcon({ className: 'gps-marker', iconSize: [size, size], iconAnchor: [size / 2, size], popupAnchor: [0, -size], html });
}

/** Pans the map to the selected device and opens its popup. */
function FocusSelected({ item, markerRefs }) {
  const map = useMap();
  useEffect(() => {
    if (!item?.location) return;
    map.flyTo([item.location.latitude, item.location.longitude], Math.max(map.getZoom(), 16), { duration: 0.8 });
    const t = setTimeout(() => markerRefs.current[item.device.deviceId]?.openPopup(), 850);
    return () => clearTimeout(t);
  }, [item?.device.deviceId, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** OpenStreetMap fallback, used when no Google Maps key is configured or Google fails to load. */
function LeafletTrackingMap({ items, selectedId, onSelect, testArea, center }) {
  const markerRefs = useRef({});
  const located = items.filter((i) => i.location);
  const selected = located.find((i) => i.device.deviceId === selectedId);

  return (
    <MapContainer center={center} zoom={14} scrollWheelZoom className="min-h-[380px] w-full flex-1">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {testArea && (
        <Circle
          center={[testArea.latitude, testArea.longitude]}
          radius={testArea.radiusMeters}
          pathOptions={{ color: '#f59e0b', weight: 1.5, dashArray: '6 6', fillOpacity: 0.04 }}
        />
      )}
      {located.map((item) => {
        const { device, location } = item;
        return (
          <Marker
            key={device.deviceId}
            position={[location.latitude, location.longitude]}
            icon={markerIcon({ online: device.isOnline, simulated: location.isSimulated, selected: device.deviceId === selectedId })}
            ref={(ref) => {
              if (ref) markerRefs.current[device.deviceId] = ref;
            }}
            eventHandlers={{ click: () => onSelect(device.deviceId) }}
          >
            <Popup minWidth={230}>
              <LocationPopup {...item} />
            </Popup>
          </Marker>
        );
      })}
      <FocusSelected item={selected} markerRefs={markerRefs} />
    </MapContainer>
  );
}

export default function TrackingMap({ items, selectedId, onSelect, testArea }) {
  const [googleError, setGoogleError] = useState('');
  const useGoogle = Boolean(GOOGLE_MAPS_API_KEY) && !googleError;
  const anySimulated = items.some((i) => i.location?.isSimulated);
  const center = useMemo(
    () => (testArea ? [testArea.latitude, testArea.longitude] : FALLBACK_CENTER),
    [testArea]
  );
  const mapProps = { items, selectedId, onSelect, testArea, center };

  return (
    <div className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-xl">
      {anySimulated && (
        <div className="flex items-center justify-center gap-2 border-b-2 border-amber-400 bg-amber-50 px-3 py-2 text-center text-xs font-bold tracking-wide text-amber-800 sm:text-sm">
          <FlaskConical size={16} className="shrink-0" /> SIMULATED LOCATION – NOT REAL GPS DATA
        </div>
      )}
      {googleError && (
        <div className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <TriangleAlert size={14} className="shrink-0" /> Google Maps unavailable: {googleError} Showing OpenStreetMap instead.
        </div>
      )}
      {useGoogle ? (
        <GoogleTrackingMap {...mapProps} apiKey={GOOGLE_MAPS_API_KEY} mapId={GOOGLE_MAPS_MAP_ID} onError={setGoogleError} />
      ) : (
        <LeafletTrackingMap {...mapProps} />
      )}
    </div>
  );
}
