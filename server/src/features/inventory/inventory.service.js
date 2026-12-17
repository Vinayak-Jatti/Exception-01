import {
  COVER_TARGET_DAYS,
  INVENTORY_SEVERITIES,
  SEVERITY_ORDER,
  WATCH_LEAD_MULTIPLIER,
} from './inventory.constants.js';
import { InventoryItem } from './inventory.model.js';
import { getIncomingQuantitiesByProduct } from '../shipments/index.js';

/**
 * Pure inventory risk and restock recommendation calculation.
 */
export function predictInventoryMetrics({
  onHand,
  safetyStock,
  dailyDemand,
  leadTimeDays,
  incoming = 0,
}) {
  const daysOfCover =
    dailyDemand > 0 ? Number((onHand / dailyDemand).toFixed(1)) : Number.POSITIVE_INFINITY;
  const reorderPoint = Math.ceil(dailyDemand * leadTimeDays + safetyStock);

  let severity = INVENTORY_SEVERITIES.OK;
  if (daysOfCover < leadTimeDays) {
    severity = INVENTORY_SEVERITIES.CRITICAL;
  } else if (daysOfCover < leadTimeDays * WATCH_LEAD_MULTIPLIER) {
    severity = INVENTORY_SEVERITIES.WATCH;
  }

  const recommendedQty = Math.max(0, Math.ceil(dailyDemand * COVER_TARGET_DAYS - onHand - incoming));

  return {
    daysOfCover: Number.isFinite(daysOfCover) ? daysOfCover : 999,
    reorderPoint,
    incoming,
    severity,
    recommendedQty,
  };
}

export async function listInventory({ severity, search } = {}) {
  const [rawItems, incomingByProduct] = await Promise.all([
    InventoryItem.find({ deletedAt: null })
      .populate({ path: 'product', match: { deletedAt: null }, select: 'sku name leadTimeDays' })
      .lean(),
    getIncomingQuantitiesByProduct(),
  ]);

  const queryTerm = search ? search.trim().toLowerCase() : '';

  let items = rawItems
    .filter((row) => row.product)
    .map((row) => {
      const incoming = incomingByProduct.get(row.product.name) ?? 0;
      const metrics = predictInventoryMetrics({
        onHand: row.onHand,
        safetyStock: row.safetyStock,
        dailyDemand: row.dailyDemand,
        leadTimeDays: row.product.leadTimeDays,
        incoming,
      });

      return {
        _id: row._id,
        productId: row.product._id,
        sku: row.product.sku,
        productName: row.product.name,
        leadTimeDays: row.product.leadTimeDays,
        onHand: row.onHand,
        safetyStock: row.safetyStock,
        dailyDemand: row.dailyDemand,
        ...metrics,
      };
    });

  if (queryTerm) {
    items = items.filter(
      (item) =>
        item.productName.toLowerCase().includes(queryTerm) ||
        item.sku.toLowerCase().includes(queryTerm)
    );
  }

  if (severity) {
    items = items.filter((item) => item.severity === severity);
  }

  items.sort((a, b) => {
    const rankDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (rankDiff !== 0) return rankDiff;
    return a.daysOfCover - b.daysOfCover;
  });

  const summary = {
    total: items.length,
    critical: items.filter((i) => i.severity === INVENTORY_SEVERITIES.CRITICAL).length,
    watch: items.filter((i) => i.severity === INVENTORY_SEVERITIES.WATCH).length,
    ok: items.filter((i) => i.severity === INVENTORY_SEVERITIES.OK).length,
  };

  return { items, summary };
}
