import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../../../shared/lib/socketClient.js';
import { fetchSimulationState } from '../api.js';
import { DELIVERED_LINGER_MS, STATE_REFETCH_DEBOUNCE_MS } from '../constants.js';

/** Merge server trucks, keeping the client-only isAtRisk flag from socket updates. */
function mergeTrucks(previous, serverTrucks) {
  const next = {};
  for (const truck of serverTrucks) {
    next[truck.shipmentId] = { ...truck, isAtRisk: previous[truck.shipmentId]?.isAtRisk ?? false };
  }
  return next;
}

function computeProgress(origin, destination, position) {
  if (!origin || !destination || !position) return 0;
  const totalLat = destination.lat - origin.lat;
  const totalLng = destination.lng - origin.lng;
  const denom = totalLat * totalLat + totalLng * totalLng;
  if (denom === 0) return 1;
  const dot = (position.lat - origin.lat) * totalLat + (position.lng - origin.lng) * totalLng;
  return Math.min(1, Math.max(0, dot / denom));
}

function patchTruck(trucks, id, patch) {
  const current = trucks[id];
  if (!current) return trucks;
  const nextPosition = patch.position ?? current.position;
  const progress = patch.position
    ? computeProgress(current.origin, current.destination, nextPosition)
    : current.progress;
  return { ...trucks, [id]: { ...current, ...patch, progress } };
}

/**
 * Loads simulation state once, then stays in sync through the existing
 * shipment:* Socket.io events. Refetches only when a new simulated shipment
 * appears or the socket reconnects (event-driven, no polling).
 */
export function useSimulationState() {
  const [engine, setEngine] = useState(null);
  const [trucks, setTrucks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const refetchTimer = useRef(null);
  const removalTimers = useRef(new Map());

  const applyState = useCallback((nextState) => {
    if (!nextState || typeof nextState !== 'object') return;
    const { trucks: serverTrucks = [], ...engineFields } = nextState;
    setEngine(engineFields);
    setTrucks((prev) => mergeTrucks(prev, Array.isArray(serverTrucks) ? serverTrucks : []));
  }, []);

  const load = useCallback(async (signal) => {
    try {
      const result = await fetchSimulationState(signal);
      applyState(result?.data);
      setError(null);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message || 'Failed to load simulation');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [applyState]);

  const scheduleRefetch = useCallback(() => {
    clearTimeout(refetchTimer.current);
    refetchTimer.current = setTimeout(() => load(), STATE_REFETCH_DEBOUNCE_MS);
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useSimulationSocket({ engine, setTrucks, scheduleRefetch, removalTimers });

  useEffect(() => {
    const timers = removalTimers.current;
    return () => {
      clearTimeout(refetchTimer.current);
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  return { engine, trucks, loading, error, applyState, reload: load };
}

function useSimulationSocket({ engine, setTrucks, scheduleRefetch, removalTimers }) {
  const prefix = engine?.trackingPrefix;

  useEffect(() => {
    const socket = getSocket();

    const scheduleRemoval = (id) => {
      if (removalTimers.current.has(id)) return;
      const timer = setTimeout(() => {
        setTrucks((prev) => {
          const { [id]: _removed, ...rest } = prev;
          return rest;
        });
        removalTimers.current.delete(id);
      }, DELIVERED_LINGER_MS);
      removalTimers.current.set(id, timer);
    };

    const onEvent = ({ shipmentId, event }) => {
      if (!event || event.lat == null || event.lng == null) return;
      setTrucks((prev) => patchTruck(prev, shipmentId, {
        position: { lat: event.lat, lng: event.lng },
        status: event.status,
      }));
      if (event.status === 'DELIVERED') scheduleRemoval(shipmentId);
    };

    const onUpdated = (shipment) => {
      setTrucks((prev) => patchTruck(prev, shipment._id, {
        status: shipment.status,
        isAtRisk: Boolean(shipment.isAtRisk),
      }));
    };

    const onCreated = (shipment) => {
      if (prefix && shipment.trackingNumber?.startsWith(prefix)) scheduleRefetch();
    };

    socket.on('shipment:event', onEvent);
    socket.on('shipment:updated', onUpdated);
    socket.on('shipment:created', onCreated);
    socket.on('connect', scheduleRefetch);

    return () => {
      socket.off('shipment:event', onEvent);
      socket.off('shipment:updated', onUpdated);
      socket.off('shipment:created', onCreated);
      socket.off('connect', scheduleRefetch);
    };
  }, [prefix, setTrucks, scheduleRefetch, removalTimers]);
}
