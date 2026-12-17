import { z } from 'zod';
import { INVENTORY_SEVERITIES } from './inventory.constants.js';

export const listInventoryQuerySchema = z.object({
  severity: z.enum(Object.values(INVENTORY_SEVERITIES)).optional(),
  search: z.string().trim().max(80).optional(),
});
