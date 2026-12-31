import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const readingsApi = {
  list: (params) => api.get('/readings', { params }),
  getById: (id) => api.get(`/readings/${id}`),
  create: (data) => api.post('/readings', data),
  update: (id, data) => api.put(`/readings/${id}`, data),
  remove: (id) => api.delete(`/readings/${id}`),
};

export const reportsApi = {
  daily: (date) => api.get('/reports/daily', { params: { date } }),
  monthToDate: (date) => api.get('/reports/month-to-date', { params: { date } }),
  monthly: (date) => api.get('/reports/monthly', { params: { date } }),
  trends: (month) => api.get('/reports/trends', { params: { month } }),
};

export const doctorApi = {
  patients: (search) => api.get('/doctor/patients', { params: search ? { search } : undefined }),
  patientReadings: (patientId, params) =>
    api.get(`/doctor/patients/${patientId}/readings`, { params }),
  patientReports: (patientId, params) =>
    api.get(`/doctor/patients/${patientId}/reports`, { params }),
};

export default api;
