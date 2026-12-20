import { ProductCategory } from './grocery';

export type BulkUnitKey = 'kg' | 'dozen' | 'pack' | 'pc' | 'bunch' | 'bouquet';

export type BulkTabKey = 'all' | 'selected' | 'in-stock';

export type BulkSortOption =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'name-asc'
  | 'min-qty-asc';

export type BulkPriceRangeFilter = 'all' | 'under-40' | '40-to-100' | 'above-100';

export type BulkMinQtyFilter = 'all' | 'low' | 'medium' | 'high';

export interface BulkPriceTier {
  minQty: number;
  maxQty: number | null;
  unitPrice: number;
  label: string;
}

export interface BulkProductConfig {
  id: string;
  productId: string;
  displayName: string;
  category: Exclude<ProductCategory, 'All'>;
  shortDescription: string;
  bulkPrice: number;
  referencePrice?: number;
  unit: BulkUnitKey;
  unitShort: string;
  unitPlural: string;
  packSizeLabel: string;
  minOrderQty: number;
  stepQty: number;
  maxAvailableQty: number;
  inStock: boolean;
  tiers: BulkPriceTier[];
  featuredRank: number;
  /** True for demonstration catalogue pricing not yet commercially finalized */
  isDevSamplePrice: true;
  /** Retail price comparison note when unit maps directly to retail catalogue */
  comparableRetailPrice?: number;
  comparableRetailLabel?: string;
}

export interface BulkDraftEntry {
  bulkId: string;
  quantity: number;
}

export interface BulkFilterState {
  priceRange: BulkPriceRangeFilter;
  minQty: BulkMinQtyFilter;
  inStockOnly: boolean;
  packSize: string;
}

export interface ResolvedBulkLine {
  config: BulkProductConfig;
  image?: string;
  quantity: number;
  activeTier: BulkPriceTier;
  unitPrice: number;
  lineSubtotal: number;
  pricingReviewNote: string | null;
}

export interface BulkUnitBreakdownItem {
  unit: BulkUnitKey;
  totalQty: number;
  formatted: string;
}

export interface BulkDraftTotals {
  distinctProductCount: number;
  estimatedSubtotal: number;
  unitBreakdown: BulkUnitBreakdownItem[];
  unitSummaryText: string;
  lines: ResolvedBulkLine[];
}
