import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '../../../shared/lib/socketClient.js';
import { fetchShipments } from '../api.js';

export function useShipments(filters) {
  const [shipments, setShipments] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchShipments(filters, signal);
        setShipments(result.data || []);
        if (result.meta) {
          setMeta(result.meta);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load shipments');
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
    setSocketConnected(socket.connected);

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleUpdated = (updated) => {
      setShipments((prev) => {
        const exists = prev.some((item) => item._id === updated._id);
        if (!exists) return prev;
        return prev.map((item) => (item._id === updated._id ? { ...item, ...updated } : item));
      });
    };

    const handleCreated = (created) => {
      setShipments((prev) => {
        if (prev.some((item) => item._id === created._id)) return prev;
        return [created, ...prev].slice(0, filters.limit || 20);
      });
      setMeta((prev) => ({ ...prev, total: (prev.total || 0) + 1 }));
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('shipment:updated', handleUpdated);
    socket.on('shipment:created', handleCreated);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('shipment:updated', handleUpdated);
      socket.off('shipment:created', handleCreated);
    };
  }, [filters.limit]);

  const refetch = useCallback(() => {
    const controller = new AbortController();
    load(controller.signal);
  }, [load]);

  return { shipments, meta, loading, error, socketConnected, refetch };
}
