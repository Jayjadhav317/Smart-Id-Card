/**
 * Loads the Google Maps JavaScript API once (no npm package needed).
 * Key and Map ID come from VITE_GOOGLE_MAPS_API_KEY / VITE_GOOGLE_MAPS_MAP_ID.
 */
export const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
// Advanced markers need a Map ID. Google's DEMO_MAP_ID works for development; create your own for production.
export const GOOGLE_MAPS_MAP_ID = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || '').trim() || 'DEMO_MAP_ID';

let loaderPromise = null;

export function loadGoogleMaps(apiKey) {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  if (loaderPromise) return loaderPromise;

  loaderPromise = new Promise((resolve, reject) => {
    const callbackName = '__smartGpsGoogleMapsReady';
    window[callbackName] = () => {
      delete window[callbackName];
      resolve(window.google.maps);
    };
    const params = new URLSearchParams({ key: apiKey, v: 'weekly', loading: 'async', callback: callbackName });
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = () => {
      loaderPromise = null;
      script.remove();
      reject(new Error('Could not load Google Maps (offline or blocked).'));
    };
    document.head.appendChild(script);
  });
  return loaderPromise;
}

// Google calls window.gm_authFailure when the key is rejected (invalid key, API not enabled,
// billing disabled or HTTP referrer not allowed).
const authListeners = new Set();
let authFailed = false;
window.gm_authFailure = () => {
  authFailed = true;
  authListeners.forEach((fn) => fn());
};

export function onGoogleMapsAuthFailure(fn) {
  if (authFailed) fn();
  authListeners.add(fn);
  return () => authListeners.delete(fn);
}
