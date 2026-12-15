import api from './api';

export const getDevices = (params) => api.get('/devices', { params }).then((r) => r.data);
export const getDevice = (id) => api.get(`/devices/${id}`).then((r) => r.data.data);
export const createDevice = (data) => api.post('/devices', data).then((r) => r.data);
export const updateDevice = (id, data) => api.put(`/devices/${id}`, data).then((r) => r.data);
export const deleteDevice = (id) => api.delete(`/devices/${id}`).then((r) => r.data);
export const assignDevice = (id, studentId) => api.put(`/devices/${id}/assign`, { studentId }).then((r) => r.data);
export const regenerateDeviceKey = (id) => api.post(`/devices/${id}/regenerate-key`).then((r) => r.data);
