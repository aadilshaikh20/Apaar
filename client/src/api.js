import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';

export const API_URL = import.meta.env.VITE_API_URL || '';
const api = axios.create({ baseURL: `${API_URL}/api` });
api.interceptors.request.use((c) => {
  const t = localStorage.getItem('accessToken');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
let refreshing = null;
api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const orig = err.config;
    const rt = localStorage.getItem('refreshToken');
    if (err.response?.status === 401 && rt && !orig._retry && !orig.url.includes('/auth/')) {
      orig._retry = true;
      refreshing = refreshing || axios.post(`${API_URL}/api/auth/refresh`, { refreshToken: rt }).finally(() => (refreshing = null));
      try {
        const { data } = await refreshing;
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        return api(orig);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);
export const errMsg = (e) => e.response?.data?.message || e.message;

/** GET helper with loading/error state and manual reload. */
export function useApi(url, params, enabled = true) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const key = JSON.stringify(params || {});
  const load = useCallback(async () => {
    if (!enabled) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { data } = await api.get(url, { params: JSON.parse(key) });
      setState({ data, loading: false, error: null });
    } catch (e) {
      setState({ data: null, loading: false, error: errMsg(e) });
    }
  }, [url, key, enabled]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
export async function download(url, params, filename) {
  const { data } = await api.get(url, { params, responseType: 'blob' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
export default api;
