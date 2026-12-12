import axios from 'axios';

const api = axios.create({
  baseURL: 'https://minor-project-zhyc.onrender.com/api',
  timeout: 180000,
});

// Add a request interceptor to add the JWT token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
