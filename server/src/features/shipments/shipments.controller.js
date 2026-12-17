import { sendSuccess } from '../../shared/utils/response.js';
import * as shipmentsService from './shipments.service.js';

export async function list(req, res, next) {
  try {
    const result = await shipmentsService.listShipments(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (err) {
    return next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const result = await shipmentsService.getShipmentById(req.params.id);
    return sendSuccess(res, result, 200);
  } catch (err) {
    return next(err);
  }
}

export async function create(req, res, next) {
  try {
    const result = await shipmentsService.createShipment(req.body);
    return sendSuccess(res, result.shipment, 201);
  } catch (err) {
    return next(err);
  }
}

export async function ingestEvent(req, res, next) {
  try {
    const result = await shipmentsService.ingestEvent(req.body);
    const statusCode = result.duplicate ? 200 : 201;
    return sendSuccess(res, result.event, statusCode, {
      duplicate: result.duplicate,
      ignoredForState: result.ignoredForState,
      shipmentStatus: result.shipment?.status ?? null,
    });
  } catch (err) {
    return next(err);
  }
}
