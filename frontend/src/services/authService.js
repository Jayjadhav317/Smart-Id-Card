import api from './api';

export const login = (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data.data);
export const getMe = () => api.get('/auth/me').then((r) => r.data.data);
export const changePassword = (currentPassword, newPassword) =>
  api.put('/auth/password', { currentPassword, newPassword }).then((r) => r.data);
