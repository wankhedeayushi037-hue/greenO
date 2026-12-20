import { BULK_PRODUCTS, getBulkProductImage } from '../data/bulkProducts';
import {
  BulkDraftEntry,
  BulkDraftTotals,
  BulkPriceTier,
  BulkProductConfig,
  BulkUnitBreakdownItem,
  BulkUnitKey,
  ResolvedBulkLine,
} from '../types/bulkOrder';
import { CartItem } from '../types/grocery';

export const BULK_DRAFT_STORAGE_KEY = 'greeno_bulk_draft_v1';

export function getBulkCartVariantId(bulkConfigId: string): string {
  return `bulk:${bulkConfigId}`;
}

export function resolveActiveBulkTier(
  config: BulkProductConfig,
  quantity: number
): BulkPriceTier {
  const sorted = [...config.tiers].sort((a, b) => a.minQty - b.minQty);
  if (sorted.length === 0) {
    return {
      minQty: config.minOrderQty,
      maxQty: null,
      unitPrice: config.bulkPrice,
      label: `${config.minOrderQty}+ ${config.unitShort}`,
    };
  }
  const effectiveQty = Math.max(config.minOrderQty, quantity);
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const tier = sorted[i];
    if (
      effectiveQty >= tier.minQty &&
      (tier.maxQty === null || effectiveQty <= tier.maxQty)
    ) {
      return tier;
    }
  }
  return sorted[0];
}

export function getPricingReviewNote(
  config: BulkProductConfig,
  unitPrice: number
): string | null {
  if (
    typeof config.comparableRetailPrice === 'number' &&
    unitPrice > config.comparableRetailPrice
  ) {
    return `Sample bulk rate (₹${unitPrice}/${config.unitShort}) is higher than current ${
      config.comparableRetailLabel ?? `retail ₹${config.comparableRetailPrice}`
    } — flagged for commercial review.`;
  }
  if (
    typeof config.comparableRetailPrice === 'number' &&
    unitPrice === config.comparableRetailPrice
  ) {
    return `Matches current ${
      config.comparableRetailLabel ?? `retail ₹${config.comparableRetailPrice}`
    } — flagged for commercial review.`;
  }
  return null;
}

export function formatBulkQty(quantity: number, config: BulkProductConfig): string {
  const label = quantity === 1 ? config.unitShort : config.unitPlural;
  return `${quantity} ${label}`;
}

export function formatUnitQuantity(quantity: number, unit: BulkUnitKey): string {
  switch (unit) {
    case 'kg':
      return `${quantity} kg`;
    case 'dozen':
      return `${quantity} ${quantity === 1 ? 'dozen' : 'dozen'}`;
    case 'pack':
      return `${quantity} ${quantity === 1 ? 'pack' : 'packs'}`;
    case 'pc':
      return `${quantity} ${quantity === 1 ? 'pc' : 'pcs'}`;
    case 'bunch':
      return `${quantity} ${quantity === 1 ? 'bunch' : 'bunches'}`;
    case 'bouquet':
      return `${quantity} ${quantity === 1 ? 'bouquet' : 'bouquets'}`;
  }
}

export function clampBulkQuantity(
  config: BulkProductConfig,
  rawQty: number
): number {
  if (!config.inStock || config.maxAvailableQty < config.minOrderQty) {
    return 0;
  }
  const rounded = Math.round(rawQty);
  if (!Number.isFinite(rounded) || rounded <= 0) return 0;
  if (rounded < config.minOrderQty) return config.minOrderQty;
  if (rounded > config.maxAvailableQty) return config.maxAvailableQty;
  return rounded;
}

export function computeBulkDraftTotals(draft: BulkDraftEntry[]): BulkDraftTotals {
  const lines: ResolvedBulkLine[] = [];
  const unitMap = new Map<BulkUnitKey, number>();
  let estimatedSubtotal = 0;

  for (const entry of draft) {
    const config = BULK_PRODUCTS.find((b) => b.id === entry.bulkId);
    if (!config || !config.inStock || entry.quantity < config.minOrderQty) {
      continue;
    }
    const safeQty = Math.min(entry.quantity, config.maxAvailableQty);
    const activeTier = resolveActiveBulkTier(config, safeQty);
    const lineSubtotal = Math.round(activeTier.unitPrice * safeQty * 100) / 100;
    estimatedSubtotal += lineSubtotal;
    unitMap.set(config.unit, (unitMap.get(config.unit) ?? 0) + safeQty);

    lines.push({
      config,
      image: getBulkProductImage(config),
      quantity: safeQty,
      activeTier,
      unitPrice: activeTier.unitPrice,
      lineSubtotal,
      pricingReviewNote: getPricingReviewNote(config, activeTier.unitPrice),
    });
  }

  const unitOrder: BulkUnitKey[] = ['kg', 'pack', 'dozen', 'bunch', 'bouquet', 'pc'];
  const unitBreakdown: BulkUnitBreakdownItem[] = [];
  for (const unit of unitOrder) {
    const totalQty = unitMap.get(unit);
    if (totalQty && totalQty > 0) {
      unitBreakdown.push({
        unit,
        totalQty,
        formatted: formatUnitQuantity(totalQty, unit),
      });
    }
  }

  const unitSummaryText = unitBreakdown.map((u) => u.formatted).join(', ');

  return {
    distinctProductCount: lines.length,
    estimatedSubtotal: Math.round(estimatedSubtotal * 100) / 100,
    unitBreakdown,
    unitSummaryText,
    lines,
  };
}

/**
 * Merges confirmed bulk draft lines into the shared cart WITHOUT silently merging
 * with retail lines (uses purchaseType='bulk' & variantId='bulk:<configId>').
 * Revalidates minQty, maxAvailableQty, stock, and active tier pricing.
 */
export function mergeBulkDraftIntoCart(
  currentCart: CartItem[],
  draft: BulkDraftEntry[]
): { nextCart: CartItem[]; addedCount: number; skippedNames: string[] } {
  const nextCart = [...currentCart];
  let addedCount = 0;
  const skippedNames: string[] = [];

  for (const entry of draft) {
    const config = BULK_PRODUCTS.find((b) => b.id === entry.bulkId);
    if (!config) continue;
    if (!config.inStock || config.maxAvailableQty < config.minOrderQty) {
      skippedNames.push(config.displayName);
      continue;
    }

    const variantId = getBulkCartVariantId(config.id);
    const existingIdx = nextCart.findIndex(
      (item) =>
        item.purchaseType === 'bulk' &&
        item.bulkConfigId === config.id &&
        item.variantId === variantId
    );

    const existingQty = existingIdx >= 0 ? nextCart[existingIdx].quantity : 0;
    const combinedQty = Math.min(
      config.maxAvailableQty,
      Math.max(config.minOrderQty, existingQty + entry.quantity)
    );
    const activeTier = resolveActiveBulkTier(config, combinedQty);

    const bulkItem: CartItem = {
      productId: config.productId,
      variantId,
      quantity: combinedQty,
      purchaseType: 'bulk',
      bulkConfigId: config.id,
      bulkUnitPrice: activeTier.unitPrice,
      bulkUnitLabel: config.unitShort,
      bulkProductName: config.displayName,
      bulkTierLabel: activeTier.label,
      bulkMinQty: config.minOrderQty,
      bulkStepQty: config.stepQty,
      bulkMaxQty: config.maxAvailableQty,
      isSampleBulkPrice: config.isDevSamplePrice,
    };

    if (existingIdx >= 0) {
      nextCart[existingIdx] = bulkItem;
    } else {
      nextCart.push(bulkItem);
    }
    addedCount += 1;
  }

  return { nextCart, addedCount, skippedNames };
}
