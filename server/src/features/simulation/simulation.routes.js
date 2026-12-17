import { Router } from 'express';
import { WRITE_RATE_LIMIT } from '../../config/constants.js';
import { createRateLimiter } from '../../shared/middleware/rateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import { requireAuth, requirePermission } from '../auth/index.js';
import * as controller from './simulation.controller.js';
import { injectSchema, speedSchema, startSimulationSchema } from './simulation.schema.js';

const router = Router();
const writeLimiter = createRateLimiter(WRITE_RATE_LIMIT);

router.use(requireAuth);

router.get('/state', requirePermission('shipment:read'), controller.getState);
router.post(
  '/start',
  requirePermission('simulation:control'),
  writeLimiter,
  validate(startSimulationSchema, 'body'),
  controller.start
);
router.post('/pause', requirePermission('simulation:control'), writeLimiter, controller.pause);
router.post(
  '/speed',
  requirePermission('simulation:control'),
  writeLimiter,
  validate(speedSchema, 'body'),
  controller.speed
);
router.post(
  '/inject',
  requirePermission('simulation:control'),
  writeLimiter,
  validate(injectSchema, 'body'),
  controller.inject
);

export const simulationRouter = router;
