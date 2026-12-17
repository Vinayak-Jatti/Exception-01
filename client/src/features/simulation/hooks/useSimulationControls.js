import { useCallback, useState } from 'react';
import * as simulationApi from '../api.js';

/**
 * Control actions. Each action applies the authoritative state returned by
 * the server, so the UI never guesses engine state.
 */
export function useSimulationControls(applyState) {
  const [pendingAction, setPendingAction] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [lastInjection, setLastInjection] = useState(null);

  const run = useCallback(async (actionName, request) => {
    setPendingAction(actionName);
    setActionError(null);
    try {
      const result = await request();
      if (result?.data) applyState(result.data);
      return result;
    } catch (err) {
      setActionError(err.message || 'Action failed');
      return null;
    } finally {
      setPendingAction(null);
    }
  }, [applyState]);

  const start = useCallback(
    (randomProblems) => run('start', () => simulationApi.startSimulation(randomProblems)),
    [run]
  );
  const pause = useCallback(() => run('pause', simulationApi.pauseSimulation), [run]);
  const setSpeed = useCallback(
    (multiplier) => run('speed', () => simulationApi.setSimulationSpeed(multiplier)),
    [run]
  );
  const inject = useCallback(async (type, shipmentId) => {
    const result = await run('inject', () => simulationApi.injectProblem(type, shipmentId));
    if (result?.meta?.injected) setLastInjection({ type, truck: result.meta.injected });
  }, [run]);

  return { start, pause, setSpeed, inject, pendingAction, actionError, lastInjection };
}
