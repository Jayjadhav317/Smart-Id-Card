import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadGoogleMaps, onGoogleMapsAuthFailure } from '../../utils/googleMaps';
import { markerSvg, LocationPopup } from './mapShared';

/**
 * Live-tracking map on Google Maps (roadmap / satellite / hybrid via the map-type control).
 * Calls onError(message) if the API cannot load or the key is rejected, so the parent can fall back.
 */
export default function GoogleTrackingMap({ apiKey, mapId, items, selectedId, onSelect, testArea, center, onError }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const libsRef = useRef(null);
  const markersRef = useRef(new Map()); // deviceId -> { marker, el }
  const circleRef = useRef(null);
  const infoRef = useRef(null);
  const fittedRef = useRef(false);
  const handlersRef = useRef({ onSelect, onError });
  const [infoEl] = useState(() => document.createElement('div'));
  const [ready, setReady] = useState(false);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    handlersRef.current = { onSelect, onError };
  });

  const located = items.filter((i) => i.location);
  const openItem = located.find((i) => i.device.deviceId === openId);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    const markers = markersRef.current;
    const offAuth = onGoogleMapsAuthFailure(() =>
      handlersRef.current.onError(
        'Google rejected the API key (check the key, that "Maps JavaScript API" is enabled, billing, and allowed referrers).'
      )
    );

    loadGoogleMaps(apiKey)
      .then(async (gm) => {
        const [core, maps, marker] = await Promise.all([
          gm.importLibrary('core'),
          gm.importLibrary('maps'),
          gm.importLibrary('marker'),
        ]);
        if (cancelled || !containerRef.current) return;
        libsRef.current = { AdvancedMarkerElement: marker.AdvancedMarkerElement, Circle: maps.Circle, LatLngBounds: core.LatLngBounds };
        mapRef.current = new maps.Map(containerRef.current, {
          center: { lat: center[0], lng: center[1] },
          zoom: 15,
          mapId,
          mapTypeControl: true,
          mapTypeControlOptions: {
            style: maps.MapTypeControlStyle.HORIZONTAL_BAR,
            position: core.ControlPosition.TOP_RIGHT,
          },
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false,
          gestureHandling: 'greedy',
        });
        infoRef.current = new maps.InfoWindow({ content: infoEl, minWidth: 230 });
        infoRef.current.addListener('closeclick', () => setOpenId(null));
        setReady(true);
      })
      .catch((err) => {
        if (!cancelled) handlersRef.current.onError(err.message);
      });

    return () => {
      cancelled = true;
      offAuth();
      markers.forEach(({ marker }) => {
        marker.map = null;
      });
      markers.clear();
      circleRef.current?.setMap(null);
      infoRef.current?.close();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep markers in sync with the polled data.
  useEffect(() => {
    if (!ready) return;
    const { AdvancedMarkerElement, LatLngBounds } = libsRef.current;
    const map = mapRef.current;
    const seen = new Set();

    for (const { device, student, location } of located) {
      const id = device.deviceId;
      seen.add(id);
      const position = { lat: location.latitude, lng: location.longitude };
      const selected = id === selectedId;
      let entry = markersRef.current.get(id);
      if (!entry) {
        const el = document.createElement('div');
        el.style.cursor = 'pointer';
        const marker = new AdvancedMarkerElement({ map, position, content: el });
        marker.addListener('click', () => {
          handlersRef.current.onSelect(id);
          setOpenId(id);
        });
        entry = { marker, el };
        markersRef.current.set(id, entry);
      }
      entry.marker.position = position;
      entry.marker.title = `${student?.name || 'Unassigned'} (${id})`;
      entry.marker.zIndex = selected ? 1000 : null;
      entry.el.innerHTML = markerSvg({ online: device.isOnline, simulated: location.isSimulated, selected }).html;
    }

    for (const [id, { marker }] of markersRef.current) {
      if (!seen.has(id)) {
        marker.map = null;
        markersRef.current.delete(id);
      }
    }

    // Frame the devices the first time data arrives.
    if (!fittedRef.current && located.length) {
      fittedRef.current = true;
      if (located.length === 1) {
        map.setCenter({ lat: located[0].location.latitude, lng: located[0].location.longitude });
        map.setZoom(16);
      } else {
        const bounds = new LatLngBounds();
        located.forEach(({ location }) => bounds.extend({ lat: location.latitude, lng: location.longitude }));
        map.fitBounds(bounds, 60);
      }
    }
  }, [ready, items, selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fly to the device picked in the side list.
  useEffect(() => {
    if (!ready || !selectedId) return;
    const item = located.find((i) => i.device.deviceId === selectedId);
    if (!item) return;
    const map = mapRef.current;
    map.panTo({ lat: item.location.latitude, lng: item.location.longitude });
    if ((map.getZoom() ?? 0) < 16) map.setZoom(16);
    setOpenId(selectedId);
  }, [ready, selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Open / close the info window.
  useEffect(() => {
    if (!ready) return;
    const entry = openId && markersRef.current.get(openId);
    if (entry) infoRef.current.open({ map: mapRef.current, anchor: entry.marker, shouldFocus: false });
    else infoRef.current.close();
  }, [ready, openId, Boolean(openItem)]); // eslint-disable-line react-hooks/exhaustive-deps

  // Simulation test-area circle.
  useEffect(() => {
    if (!ready) return;
    circleRef.current?.setMap(null);
    circleRef.current = null;
    if (testArea) {
      circleRef.current = new libsRef.current.Circle({
        map: mapRef.current,
        center: { lat: testArea.latitude, lng: testArea.longitude },
        radius: testArea.radiusMeters,
        strokeColor: '#f59e0b',
        strokeWeight: 1.5,
        fillColor: '#f59e0b',
        fillOpacity: 0.04,
        clickable: false,
      });
    }
  }, [ready, testArea]);

  return (
    <div className="relative min-h-[380px] w-full flex-1">
      <div ref={containerRef} className="absolute inset-0" />
      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-slate-100 text-sm text-slate-500">Loading Google Maps…</div>
      )}
      {openItem && createPortal(<LocationPopup {...openItem} />, infoEl)}
    </div>
  );
}
