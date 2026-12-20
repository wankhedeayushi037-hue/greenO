import {
  FREE_DELIVERY_THRESHOLD,
  GROCERY_PRODUCTS,
  STANDARD_DELIVERY_FEE,
} from '../data/products';
import { SavedAddress } from '../types/address';
import { CartItem, GroceryProduct, OrderSummary, ProductCategory } from '../types/grocery';
import { formatFullAddress, getAddressDisplayLabel } from './addressStorage';

export type BasketType = 'Fruit' | 'Vegetable' | 'Cut Veg' | 'Flower' | 'Mixed';
export type BudgetMode = 'preset' | 'custom' | 'unlimited';
export type BuildMode = 'smart' | 'custom';

export interface BasketItemEntry {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface ResolvedBasketItem extends BasketItemEntry {
  product: GroceryProduct;
  variantLabel: string;
  unitPrice: number;
  lineTotal: number;
}

export interface BasketBuilderState {
  basketType: BasketType;
  budgetMode: BudgetMode;
  budgetAmount: number;
  buildMode: BuildMode;
  items: BasketItemEntry[];
  generationSeed: number;
}

export const PRESET_BUDGETS = [100, 200, 300, 500, 1000] as const;

export const BASKET_TYPE_TO_CATEGORY: Record<
  BasketType,
  ProductCategory
> = {
  Fruit: 'Fruits',
  Vegetable: 'Vegetables',
  'Cut Veg': 'Cut Veg',
  Flower: 'Flowers',
  Mixed: 'All',
};

export const BASKET_STORAGE_KEY = 'greeno_basket_builder_v1';

export function getDefaultBasketState(): BasketBuilderState {
  return {
    basketType: 'Mixed',
    budgetMode: 'preset',
    budgetAmount: 300,
    buildMode: 'custom',
    items: [],
    generationSeed: 0,
  };
}

export function getEligibleProductsForBasketType(
  basketType: BasketType
): GroceryProduct[] {
  const cat = BASKET_TYPE_TO_CATEGORY[basketType];
  return GROCERY_PRODUCTS.filter((p) => {
    if (p.inStock === false) return false;
    if (cat === 'All') return true;
    return p.category === cat;
  }).sort((a, b) => a.featuredRank - b.featuredRank);
}

export function getDefaultVariant(product: GroceryProduct) {
  const inStockVariants = product.variants.filter((v) => v.inStock !== false);
  const first = inStockVariants[0] ?? product.variants[0];
  if (first) return first;
  return {
    id: 'default',
    label: product.unit,
    price: product.price,
    originalPrice: product.originalPrice,
    inStock: product.inStock,
  };
}

/**
 * Resolve basket entries against the live shared catalogue so prices, names, and
 * pack sizes are always accurate and unavailable products are safely filtered out.
 */
export function resolveBasketItems(
  entries: BasketItemEntry[]
): ResolvedBasketItem[] {
  const seen = new Set<string>();
  const resolved: ResolvedBasketItem[] = [];

  for (const entry of entries) {
    if (entry.quantity <= 0) continue;
    const dedupeKey = `${entry.productId}::${entry.variantId}`;
    if (seen.has(dedupeKey)) continue;
    const product = GROCERY_PRODUCTS.find((p) => p.id === entry.productId);
    if (!product || product.inStock === false) continue;
    const variant =
      product.variants.find((v) => v.id === entry.variantId && v.inStock !== false) ??
      getDefaultVariant(product);
    seen.add(dedupeKey);
    resolved.push({
      productId: product.id,
      variantId: variant.id,
      quantity: Math.max(1, Math.floor(entry.quantity)),
      product,
      variantLabel: variant.label,
      unitPrice: variant.price,
      lineTotal: variant.price * Math.max(1, Math.floor(entry.quantity)),
    });
  }

  return resolved;
}

export function computeBasketMetrics(
  entries: BasketItemEntry[],
  budgetMode: BudgetMode,
  budgetAmount: number
) {
  const resolved = resolveBasketItems(entries);
  const productCount = new Set(resolved.map((i) => i.productId)).size;
  const packCount = resolved.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = resolved.reduce((sum, i) => sum + i.lineTotal, 0);
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const totalPayable = subtotal + deliveryFee;

  const isUnlimited = budgetMode === 'unlimited' || budgetAmount <= 0;
  const effectiveBudget = isUnlimited ? 0 : budgetAmount;
  const remainingBudget = isUnlimited ? 0 : effectiveBudget - subtotal;
  const overBudgetBy = !isUnlimited && subtotal > effectiveBudget ? subtotal - effectiveBudget : 0;
  const progressPct = isUnlimited
    ? resolved.length > 0
      ? 100
      : 0
    : Math.min(100, Math.round((subtotal / effectiveBudget) * 100));

  return {
    resolved,
    productCount,
    packCount,
    subtotal,
    deliveryFee,
    totalPayable,
    isUnlimited,
    effectiveBudget,
    remainingBudget,
    overBudgetBy,
    progressPct,
  };
}

/**
 * Deterministic-yet-varied Smart Basket recommender.
 * Respects basket type, stock availability, budget ceiling (unless No Limit),
 * and rotates selection when regenerated with a new seed.
 */
export function generateSmartBasket(
  basketType: BasketType,
  budgetMode: BudgetMode,
  budgetAmount: number,
  seed: number,
  previousProductIds: string[] = []
): BasketItemEntry[] {
  const eligible = getEligibleProductsForBasketType(basketType);
  if (eligible.length === 0) return [];

  const isUnlimited = budgetMode === 'unlimited' || budgetAmount <= 0;
  const budgetCap = isUnlimited ? 650 : Math.max(20, budgetAmount);

  // Pick lowest in-stock variant when budget is tight so we maximize useful variety
  const candidates = eligible.map((product) => {
    const inStockVars = product.variants.filter((v) => v.inStock !== false);
    const sortedVars = [...(inStockVars.length ? inStockVars : [getDefaultVariant(product)])].sort(
      (a, b) => a.price - b.price
    );
    const defaultVar = getDefaultVariant(product);
    const chosenVar =
      budgetCap <= 200 ? sortedVars[0] : defaultVar.price <= budgetCap * 0.6 ? defaultVar : sortedVars[0];
    return {
      product,
      variant: chosenVar,
      price: chosenVar.price,
    };
  });

  // Deterministic pseudo-random rotation based on seed + slight diversity bias against previous selection
  const rotateScore = (item: (typeof candidates)[number], idx: number) => {
    const hash = Math.sin((seed + 1) * 97.31 + idx * 19.17 + item.product.featuredRank * 7.13) * 10000;
    const frac = hash - Math.floor(hash);
    const wasPrev = previousProductIds.includes(item.product.id) ? 0.42 : 0;
    return frac + wasPrev;
  };

  let ordered = [...candidates]
    .map((item, idx) => ({ item, score: rotateScore(item, idx) }))
    .sort((a, b) => a.score - b.score)
    .map((x) => x.item);

  // For Mixed baskets, interleave categories so every regenerated basket feels balanced
  if (basketType === 'Mixed') {
    const byCat: Record<string, typeof ordered> = {
      Fruits: [],
      Vegetables: [],
      'Cut Veg': [],
      Flowers: [],
    };
    for (const c of ordered) {
      byCat[c.product.category]?.push(c);
    }
    const interleaved: typeof ordered = [];
    const catOrder: Array<Exclude<ProductCategory, 'All'>> =
      seed % 2 === 0
        ? ['Vegetables', 'Fruits', 'Cut Veg', 'Flowers']
        : ['Fruits', 'Vegetables', 'Cut Veg', 'Flowers'];
    let added = true;
    while (added) {
      added = false;
      for (const cat of catOrder) {
        const next = byCat[cat]?.shift();
        if (next) {
          interleaved.push(next);
          added = true;
        }
      }
    }
    ordered = interleaved;
  }

  const picked: BasketItemEntry[] = [];
  let runningTotal = 0;

  // First pass: add distinct items within budget cap
  const maxItems = isUnlimited ? 6 : budgetCap >= 750 ? 7 : budgetCap >= 400 ? 6 : 5;
  for (const cand of ordered) {
    if (picked.length >= maxItems) break;
    if (runningTotal + cand.price <= budgetCap) {
      picked.push({
        productId: cand.product.id,
        variantId: cand.variant.id,
        quantity: 1,
      });
      runningTotal += cand.price;
    }
  }

  // Fallback: if budget is very tight (e.g. ₹100 for Flowers), pick the single most affordable item
  if (picked.length === 0) {
    const cheapest = [...candidates].sort((a, b) => a.price - b.price)[0];
    if (cheapest) {
      picked.push({
        productId: cheapest.product.id,
        variantId: cheapest.variant.id,
        quantity: 1,
      });
      runningTotal = cheapest.price;
    }
  }

  // Second pass: top up quantities sensibly when ample budget remains (e.g. ₹500–₹1,000)
  if (!isUnlimited && runningTotal < budgetCap * 0.85 && picked.length > 0) {
    let guard = 0;
    while (guard < 6) {
      guard += 1;
      const topUp = picked.find((entry) => {
        if (entry.quantity >= 3) return false;
        const match = candidates.find((c) => c.product.id === entry.productId);
        return match && runningTotal + match.price <= budgetCap;
      });
      if (!topUp) break;
      const match = candidates.find((c) => c.product.id === topUp.productId)!;
      topUp.quantity += 1;
      runningTotal += match.price;
    }
  }

  return picked;
}

/**
 * Safely merge basket entries into existing shared cart items without duplicates.
 */
export function mergeBasketIntoCart(
  existingCart: CartItem[],
  basketEntries: BasketItemEntry[]
): CartItem[] {
  const next = existingCart.map((c) => ({ ...c }));
  for (const entry of resolveBasketItems(basketEntries)) {
    const idx = next.findIndex(
      (item) =>
        item.productId === entry.productId && item.variantId === entry.variantId
    );
    if (idx >= 0) {
      next[idx] = {
        ...next[idx],
        quantity: next[idx].quantity + entry.quantity,
      };
    } else {
      next.push({
        productId: entry.productId,
        variantId: entry.variantId,
        quantity: entry.quantity,
      });
    }
  }
  return next;
}

export function createSampleDevOrder(
  demoLocation: string,
  selectedAddress?: SavedAddress | null
): OrderSummary {
  const sampleItems = resolveBasketItems([
    { productId: 'fruit-apple-indian', variantId: '1kg', quantity: 1 },
    { productId: 'deal-tomato', variantId: '1kg', quantity: 2 },
    { productId: 'deal-potato', variantId: '1kg', quantity: 1 },
    { productId: 'rtc-chopped-onion', variantId: '500g', quantity: 1 },
  ]);
  const subtotal = sampleItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const formattedTomorrow = tomorrow.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
  });
  const suffix = String(100000 + ((now.getMinutes() * 131 + now.getSeconds() * 97) % 899999));

  const hasSavedAddress = Boolean(selectedAddress);
  const addressLabel = selectedAddress
    ? getAddressDisplayLabel(selectedAddress)
    : 'No Address Selected';
  const deliveryAddress = selectedAddress
    ? formatFullAddress(selectedAddress)
    : `Demo city: ${demoLocation} — save a delivery address at checkout.`;

  return {
    orderNumber: `GRN${suffix}`,
    customerName: selectedAddress?.receiverName ?? 'Not provided yet',
    receiverPhone: selectedAddress
      ? `${selectedAddress.countryCode} ${selectedAddress.receiverPhone}`
      : undefined,
    addressLabel: hasSavedAddress ? addressLabel : 'Address Pending',
    deliveryAddress,
    deliveryWindow: `Tomorrow, ${formattedTomorrow} · 9:00 AM – 11:00 AM`,
    paymentMethod: 'Cash on Delivery',
    items: sampleItems.map((i) => ({
      name: i.product.categoryDisplayName ?? i.product.name,
      variantLabel: i.variantLabel,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    placedAt: formattedDate,
  };
}
