import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '../../../shared/lib/socketClient.js';
import { fetchShipmentById } from '../api.js';

export function useShipmentDetail(id) {
  const [shipment, setShipment] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(
    async (signal) => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const result = await fetchShipmentById(id, signal);
        setShipment(result?.data?.shipment || null);
        setEvents(Array.isArray(result?.data?.events) ? result.data.events : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load shipment details');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!id) return undefined;
    const socket = getSocket();

    const handleEvent = (payload) => {
      if (payload.shipmentId !== id || !payload.event) return;
      setEvents((prev) => {
        if (prev.some((e) => e._id === payload.event._id)) return prev;
        return [payload.event, ...prev];
      });
    };

    const handleUpdated = (updated) => {
      if (updated._id !== id) return;
      setShipment((prev) => (prev ? { ...prev, ...updated } : updated));
    };

    socket.on('shipment:event', handleEvent);
    socket.on('shipment:updated', handleUpdated);

    return () => {
      socket.off('shipment:event', handleEvent);
      socket.off('shipment:updated', handleUpdated);
    };
  }, [id]);

  const refetch = useCallback(() => {
    const controller = new AbortController();
    load(controller.signal);
  }, [load]);

  return { shipment, events, loading, error, refetch };
}
