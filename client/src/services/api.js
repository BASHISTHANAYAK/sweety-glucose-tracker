import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthEndpoint = url.startsWith('/auth/');

    if (status === 401 && !isAuthEndpoint && onUnauthorized) {
      onUnauthorized();
    }

    return Promise.reject(error);
  }
);

export function isRequestCanceled(err) {
  return axios.isCancel(err) || err?.code === 'ERR_CANCELED';
}

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: (config) => api.get('/auth/me', config),
};

export const readingsApi = {
  list: (params, config) => api.get('/readings', { params, ...config }),
  getById: (id, config) => api.get(`/readings/${id}`, config),
  create: (data) => api.post('/readings', data),
  update: (id, data) => api.put(`/readings/${id}`, data),
  remove: (id) => api.delete(`/readings/${id}`),
};

export const reportsApi = {
  daily: (date, config) => api.get('/reports/daily', { params: { date }, ...config }),
  monthToDate: (date, config) =>
    api.get('/reports/month-to-date', { params: { date }, ...config }),
  monthly: (date, config) => api.get('/reports/monthly', { params: { date }, ...config }),
  trends: (month, config) => api.get('/reports/trends', { params: { month }, ...config }),
};

export const doctorApi = {
  patients: (search, config) =>
    api.get('/doctor/patients', { params: search ? { search } : undefined, ...config }),
  patientReadings: (patientId, params, config) =>
    api.get(`/doctor/patients/${patientId}/readings`, { params, ...config }),
  patientReports: (patientId, params, config) =>
    api.get(`/doctor/patients/${patientId}/reports`, { params, ...config }),
};

export default api;
