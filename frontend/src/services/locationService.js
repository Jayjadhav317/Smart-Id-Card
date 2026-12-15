import api from './api';

// Locations
export const getLatestLocations = () => api.get('/locations/latest').then((r) => r.data.data);
export const getDeviceLatest = (deviceId) => api.get(`/locations/${deviceId}`).then((r) => r.data.data);
export const getLocationHistory = (params) => api.get('/locations/history', { params }).then((r) => r.data);

// Backend GPS simulation
export const getSimulationStatus = () => api.get('/simulation/status').then((r) => r.data.data);
export const startSimulation = (deviceId, intervalMs) =>
  api.post(`/simulation/start/${deviceId}`, intervalMs ? { intervalMs } : {}).then((r) => r.data);
export const stopSimulation = (deviceId) => api.post(`/simulation/stop/${deviceId}`).then((r) => r.data);

// Dashboard
export const getDashboardStats = () => api.get('/dashboard/stats').then((r) => r.data.data);
