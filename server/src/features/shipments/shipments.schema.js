import { z } from 'zod';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  SHIPMENT_STATUSES,
} from './shipments.constants.js';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const shipmentIdParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid shipment id'),
});

export const listShipmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  status: z.enum(SHIPMENT_STATUSES).optional(),
  atRisk: z.enum(['true', 'false']).optional(),
  search: z.string().trim().max(64).optional(),
});

export const createShipmentSchema = z.object({
  trackingNumber: z.string().trim().min(3).max(64),
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  carrier: z.string().trim().min(2).max(80),
  product: z.string().trim().min(1).max(120).optional().nullable(),
  quantity: z.coerce.number().int().min(1).optional().nullable(),
  eta: z.coerce.date().optional().nullable(),
  supplierId: z.string().regex(objectIdRegex, 'Invalid supplierId').optional().nullable(),
});

export const ingestEventSchema = z.object({
  trackingNumber: z.string().trim().min(3).max(64),
  status: z.enum(SHIPMENT_STATUSES),
  location: z.string().trim().min(2).max(120),
  notes: z.string().trim().max(500).optional().default(''),
  idempotencyKey: z.string().trim().min(4).max(128),
  occurredAt: z.coerce.date().optional(),
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
});
