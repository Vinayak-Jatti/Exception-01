import { apiRequest } from '../../shared/lib/apiClient.js';

/**
 * Simulation control calls go through the Vite dev proxy (/sim-api), which
 * attaches the API key server-side so it never reaches the browser bundle.
 */
const SIM_BASE_URL = '/sim-api';

const simRequest = (path, options = {}) => apiRequest(path, { ...options, baseUrl: SIM_BASE_URL });

export const fetchSimulationState = (signal) => simRequest('/state', { signal });

export const startSimulation = (randomProblems) =>
  simRequest('/start', { method: 'POST', body: JSON.stringify({ randomProblems }) });

export const pauseSimulation = () => simRequest('/pause', { method: 'POST', body: '{}' });

export const setSimulationSpeed = (multiplier) =>
  simRequest('/speed', { method: 'POST', body: JSON.stringify({ multiplier }) });

export const injectProblem = (type, shipmentId) =>
  simRequest('/inject', {
    method: 'POST',
    body: JSON.stringify(shipmentId ? { type, shipmentId } : { type }),
  });
