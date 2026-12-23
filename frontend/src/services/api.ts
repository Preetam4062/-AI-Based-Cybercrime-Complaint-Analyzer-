import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.PROD
      ? '/api'
      : 'http://localhost:5000/api'),

  headers: {
    'Content-Type': 'application/json',
  },
});

/*
 * Attach the JWT token to every authenticated request.
 *
 * Remember Me ON  → localStorage
 * Remember Me OFF → sessionStorage
 */
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/*
 * ML prediction API
 */
export const predictWithML = async (
  features: Record<string, number>
) => {
  const response = await api.post(
    '/ml/predict',
    features
  );

  return response.data;
};

export default api;