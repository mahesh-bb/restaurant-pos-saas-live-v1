import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// Session expire thay tyare restaurant na potana login page par moklo
const loginUrl = () => {
  const c = localStorage.getItem('restaurantCode');
  return c ? `/${c}/login` : '/';
};

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    const isLoginCall = err.config?.url?.includes('/login');
    const status = err.response?.status;

    if (status === 401 && !isLoginCall) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = loginUrl();
    }

    if (status === 403 && !isLoginCall) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      alert(err.response?.data?.error || 'Your subscription has expired.');
      window.location.href = loginUrl();
    }

    return Promise.reject(err);
  }
);

export default api;