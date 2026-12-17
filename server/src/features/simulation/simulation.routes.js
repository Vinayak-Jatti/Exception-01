import { Router } from 'express';
import { WRITE_RATE_LIMIT } from '../../config/constants.js';
import { requireApiKey } from '../../shared/middleware/auth.js';
import { createRateLimiter } from '../../shared/middleware/rateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './simulation.controller.js';
import { injectSchema, speedSchema, startSimulationSchema } from './simulation.schema.js';

const router = Router();
const writeLimiter = createRateLimiter(WRITE_RATE_LIMIT);

router.use(requireApiKey);

router.get('/state', controller.getState);
router.post('/start', writeLimiter, validate(startSimulationSchema, 'body'), controller.start);
router.post('/pause', writeLimiter, controller.pause);
router.post('/speed', writeLimiter, validate(speedSchema, 'body'), controller.speed);
router.post('/inject', writeLimiter, validate(injectSchema, 'body'), controller.inject);

export const simulationRouter = router;
