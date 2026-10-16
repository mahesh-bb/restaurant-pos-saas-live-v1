import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    const isLoginCall = err.config?.url?.includes('/auth/login');
    const status = err.response?.status;

    if (status === 401 && !isLoginCall) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }

    if (status === 403 && !isLoginCall) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      alert(err.response?.data?.error || 'Subscription સમાપ્ત થયું છે');
      window.location.href = '/';
    }

    return Promise.reject(err);
  }
);

export default api;