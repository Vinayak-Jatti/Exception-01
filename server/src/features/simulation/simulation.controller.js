import { sendSuccess } from '../../shared/utils/response.js';
import * as simulationService from './simulation.service.js';

export function getState(req, res) {
  return sendSuccess(res, simulationService.getSimulationState());
}

export function start(req, res) {
  return sendSuccess(res, simulationService.startSimulation(req.body ?? {}));
}

export function pause(req, res) {
  return sendSuccess(res, simulationService.pauseSimulation());
}

export function speed(req, res) {
  return sendSuccess(res, simulationService.setSimulationSpeed(req.body.multiplier));
}

export function inject(req, res, next) {
  try {
    const result = simulationService.injectProblem(req.body);
    return sendSuccess(res, result.state, 200, { injected: result.truck });
  } catch (err) {
    return next(err);
  }
}
