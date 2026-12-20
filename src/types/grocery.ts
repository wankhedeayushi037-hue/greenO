export type AppScreen = 'splash' | 'landing' | 'storefront';

export type ProductCategory =
  | 'All'
  | 'Fruits'
  | 'Vegetables'
  | 'Flowers'
  | 'Cut Veg';

export type HomepageSectionKey = 'great-deals' | 'ready-to-cook' | 'catalog';

export type SortOption =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'discount-desc'
  | 'name-asc';

export type BotanicalIllustrationId = 'herbs' | 'microgreens' | 'honey';

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  originalPrice?: number;
  inStock?: boolean;
}

export interface GroceryProduct {
  id: string;
  name: string;
  categoryDisplayName?: string;
  category: Exclude<ProductCategory, 'All'>;
  subcategory: string;
  section: HomepageSectionKey;
  origin: string;
  harvestNote: string;
  shortTagline?: string;
  unit: string;
  price: number;
  originalPrice?: number;
  image?: string;
  galleryImages?: string[];
  illustration?: BotanicalIllustrationId;
  badgeType?: 'discount' | 'bestseller';
  inStock?: boolean;
  description: string;
  nutritionHighlight: string;
  variants: ProductVariant[];
  featuredRank: number;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  purchaseType?: 'retail' | 'bulk';
  bulkConfigId?: string;
  bulkUnitPrice?: number;
  bulkUnitLabel?: string;
  bulkProductName?: string;
  bulkTierLabel?: string;
  bulkMinQty?: number;
  bulkStepQty?: number;
  bulkMaxQty?: number;
  isSampleBulkPrice?: boolean;
}

export interface OrderSummary {
  orderNumber: string;
  customerName: string;
  receiverPhone?: string;
  addressLabel?: string;
  deliveryAddress: string;
  deliveryWindow: string;
  paymentMethod: 'Card on Delivery' | 'Cash on Delivery';
  items: Array<{
    name: string;
    variantLabel: string;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  deliveryFee: number;
  total: number;
  placedAt: string;
}
