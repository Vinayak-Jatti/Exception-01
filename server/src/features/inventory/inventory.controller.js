import { sendSuccess } from '../../shared/utils/response.js';
import * as inventoryService from './inventory.service.js';

export async function list(req, res, next) {
  try {
    const result = await inventoryService.listInventory(req.query);
    return sendSuccess(res, result.items, 200, { summary: result.summary });
  } catch (err) {
    return next(err);
  }
}
