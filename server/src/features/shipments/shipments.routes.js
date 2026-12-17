import { Router } from 'express';
import { WRITE_RATE_LIMIT } from '../../config/constants.js';
import { requireApiKey } from '../../shared/middleware/auth.js';
import { createRateLimiter } from '../../shared/middleware/rateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './shipments.controller.js';
import {
  createShipmentSchema,
  ingestEventSchema,
  listShipmentsQuerySchema,
  shipmentIdParamSchema,
} from './shipments.schema.js';

const router = Router();
const writeLimiter = createRateLimiter(WRITE_RATE_LIMIT);

router.get('/', validate(listShipmentsQuerySchema, 'query'), controller.list);
router.post('/', writeLimiter, validate(createShipmentSchema, 'body'), controller.create);
router.post(
  '/events',
  writeLimiter,
  requireApiKey,
  validate(ingestEventSchema, 'body'),
  controller.ingestEvent
);
router.get('/:id', validate(shipmentIdParamSchema, 'params'), controller.getById);

export const shipmentsRouter = router;
