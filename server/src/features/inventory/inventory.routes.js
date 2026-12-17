import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './inventory.controller.js';
import { listInventoryQuerySchema } from './inventory.schema.js';

const router = Router();

router.get('/', validate(listInventoryQuerySchema, 'query'), controller.list);

export const inventoryRouter = router;
