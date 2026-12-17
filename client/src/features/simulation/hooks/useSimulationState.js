import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../../../shared/lib/socketClient.js';
import { fetchSimulationState } from '../api.js';
import { DELIVERED_LINGER_MS, STATE_REFETCH_DEBOUNCE_MS } from '../constants.js';

function mergeTrucks(previous, serverTrucks) {
  const next = {};
  for (const truck of serverTrucks) {
    const prev = previous[truck.shipmentId];
    const eventAdvanced =
      prev?.lastEventAt && truck.lastEventAt &&
      new Date(truck.lastEventAt).getTime() > new Date(prev.lastEventAt).getTime();
    next[truck.shipmentId] = {
      ...truck,
      isAtRisk: eventAdvanced ? false : (prev?.isAtRisk ?? false),
    };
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
 * Loads simulation state once, then stays in real-time sync via Socket.io
 * (`simulation:tick` + `shipment:event` + `shipment:updated`) with zero polling.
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

  useSimulationSocket({ applyState, setTrucks, scheduleRefetch, removalTimers });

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

function useSimulationSocket({ applyState, setTrucks, scheduleRefetch, removalTimers }) {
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

    const onSimTick = (snapshot) => applyState(snapshot);

    const onEvent = ({ shipmentId, event }) => {
      if (!event || event.lat == null || event.lng == null) return;
      setTrucks((prev) => patchTruck(prev, shipmentId, {
        position: { lat: event.lat, lng: event.lng },
        status: event.status,
        lastEventAt: event.occurredAt,
        lastLocation: event.location,
      }));
      if (event.status === 'DELIVERED') scheduleRemoval(shipmentId);
    };

    const onUpdated = (shipment) => {
      if (!shipment?._id) return;
      setTrucks((prev) => patchTruck(prev, shipment._id, {
        status: shipment.status,
        isAtRisk: Boolean(shipment.isAtRisk),
        lastEventAt: shipment.lastEventAt,
      }));
    };

    socket.on('simulation:tick', onSimTick);
    socket.on('shipment:event', onEvent);
    socket.on('shipment:updated', onUpdated);
    socket.on('connect', scheduleRefetch);

    return () => {
      socket.off('simulation:tick', onSimTick);
      socket.off('shipment:event', onEvent);
      socket.off('shipment:updated', onUpdated);
      socket.off('connect', scheduleRefetch);
    };
  }, [applyState, setTrucks, scheduleRefetch, removalTimers]);
}
