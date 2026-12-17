import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../../../shared/lib/socketClient.js';
import { fetchShipments } from '../api.js';

function matchesFilters(shipment, filters) {
  if (!shipment) return false;
  if (filters.status && shipment.status !== filters.status) return false;
  if (filters.atRisk === 'true' && !shipment.isAtRisk) return false;
  if (filters.atRisk === 'false' && shipment.isAtRisk) return false;
  if (filters.search) {
    const prefix = filters.search.trim().toUpperCase();
    if (!shipment.trackingNumber?.toUpperCase().startsWith(prefix)) return false;
  }
  return true;
}

function sortShipmentsLive(list) {
  return [...list].sort((a, b) => {
    if (Boolean(a.isAtRisk) !== Boolean(b.isAtRisk)) {
      return a.isAtRisk ? -1 : 1;
    }
    return new Date(b.lastEventAt).getTime() - new Date(a.lastEventAt).getTime();
  });
}

export function useShipments(filters) {
  const [shipments, setShipments] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [recentIds, setRecentIds] = useState(() => new Set());
  const [lastLiveTick, setLastLiveTick] = useState(null);
  const timersRef = useRef(new Map());

  const markRecent = useCallback((id, trackingNumber, status, lastEventAt) => {
    setLastLiveTick({ trackingNumber, status, at: lastEventAt || new Date().toISOString() });
    setRecentIds((prev) => new Set(prev).add(id));

    const existing = timersRef.current.get(id);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      setRecentIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      timersRef.current.delete(id);
    }, 1800);

    timersRef.current.set(id, timer);
  }, []);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchShipments(filters, signal);
      setShipments(Array.isArray(result?.data) ? result.data : []);
      if (result?.meta) setMeta(result.meta);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message || 'Failed to load shipments');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    setSocketConnected(socket.connected);
    const limit = filters.limit || 20;
    const isFirstPage = (filters.page || 1) === 1;

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleUpdated = (updated) => {
      if (!updated?._id) return;
      markRecent(updated._id, updated.trackingNumber, updated.status, updated.lastEventAt);
      setShipments((prev) => {
        const exists = prev.some((item) => item._id === updated._id);
        const matches = matchesFilters(updated, filters);
        if (!matches) {
          return exists ? prev.filter((item) => item._id !== updated._id) : prev;
        }
        if (exists) {
          const patched = prev.map((item) => (item._id === updated._id ? { ...item, ...updated } : item));
          return sortShipmentsLive(patched);
        }
        if (!isFirstPage) return prev;
        return sortShipmentsLive([updated, ...prev]).slice(0, limit);
      });
    };

    const handleCreated = (created) => {
      if (!created?._id) return;
      markRecent(created._id, created.trackingNumber, created.status, created.lastEventAt);
      if (!matchesFilters(created, filters)) return;
      setMeta((prev) => ({ ...prev, total: (prev.total || 0) + 1 }));
      if (!isFirstPage) return;
      setShipments((prev) => {
        if (prev.some((item) => item._id === created._id)) return prev;
        return sortShipmentsLive([created, ...prev]).slice(0, limit);
      });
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
      for (const timer of timersRef.current.values()) clearTimeout(timer);
      timersRef.current.clear();
    };
  }, [filters, markRecent]);

  const refetch = useCallback(() => {
    const controller = new AbortController();
    load(controller.signal);
  }, [load]);

  return { shipments, meta, loading, error, socketConnected, recentIds, lastLiveTick, refetch };
}
