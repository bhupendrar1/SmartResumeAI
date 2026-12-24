import { auth } from './firebase';
import axios from 'axios';

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000',
  withCredentials: true,
});

instance.interceptors.request.use(async (config) => {
  if (config.headers.Authorization) return config;
  const stored = localStorage.getItem('authToken');
  if (stored?.startsWith('demo-')) {
    config.headers.Authorization = 'Bearer ' + stored;
  } else if (stored) {
    await auth.authStateReady();
    if (auth.currentUser) config.headers.Authorization = 'Bearer ' + await auth.currentUser.getIdToken();
  }
  return config;
});

export default instance;
