import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '../../../shared/lib/socketClient.js';
import { fetchInventory } from '../api.js';

export function useInventory(filters) {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ total: 0, critical: 0, watch: 0, ok: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchInventory(filters, signal);
        setItems(Array.isArray(res?.data) ? res.data : []);
        if (res?.meta?.summary) {
          setSummary(res.meta.summary);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load inventory predictions');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [filters]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    const refreshOnChange = () => load();
    socket.on('shipment:updated', refreshOnChange);
    socket.on('shipment:created', refreshOnChange);
    return () => {
      socket.off('shipment:updated', refreshOnChange);
      socket.off('shipment:created', refreshOnChange);
    };
  }, [load]);

  const refetch = useCallback(() => {
    const controller = new AbortController();
    load(controller.signal);
  }, [load]);

  return { items, summary, loading, error, refetch };
}
