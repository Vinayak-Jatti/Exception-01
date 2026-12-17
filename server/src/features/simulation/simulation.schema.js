import { z } from 'zod';
import { PROBLEM_TYPES, SPEED_MAX, SPEED_MIN } from './simulation.constants.js';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const startSimulationSchema = z
  .object({ randomProblems: z.boolean().optional() })
  .strict()
  .default({});

export const speedSchema = z
  .object({ multiplier: z.coerce.number().min(SPEED_MIN).max(SPEED_MAX) })
  .strict();

export const injectSchema = z
  .object({
    type: z.enum(PROBLEM_TYPES),
    shipmentId: z.string().regex(objectIdRegex, 'Invalid shipmentId').optional(),
  })
  .strict();
