import { useCallback, useEffect, useState } from 'react';
import api from './axios';

// Data helpers for Grace's review queues (components live in components/Queue.jsx).

export function useQueue(url, params) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(params || {});
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(url, { params: JSON.parse(key) });
      setData(res.data);
    } catch (e) {
      console.error(e);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [url, key]);
  useEffect(() => { load(); }, [load]);
  return { data, loading, reload: load };
}

/** Runs an admin action, shows the server's error, then reloads. */
export async function act(fn, reload, failText) {
  try {
    const out = await fn();
    await reload?.();
    return out;
  } catch (e) {
    alert(e?.response?.data?.error || failText || 'Something went wrong');
    return null;
  }
}

export const gel = (n) => `${Number(n || 0).toFixed(2)} ₾`;
export const day = (s) => (s ? new Date(s).toLocaleDateString() : '—');

/** Opens a signed link returned by an endpoint like { url }. */
export async function openSigned(path, failText) {
  try {
    const res = await api.get(path);
    if (res.data?.url) window.open(res.data.url, '_blank', 'noopener');
  } catch (e) {
    alert(e?.response?.data?.error || failText || 'Could not open the file');
  }
}
