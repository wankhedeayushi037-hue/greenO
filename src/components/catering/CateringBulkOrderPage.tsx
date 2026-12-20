import { Dispatch, SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import flowerMarigoldImg from '../../assets/images/optimized/flower_marigold.webp';
import {
  BULK_PRODUCTS,
  getAllBulkPackSizes,
  getBulkProductImage,
} from '../../data/bulkProducts';
import { formatInr, HOMEPAGE_MEDIA } from '../../data/products';
import { AppRoute } from '../../navigation/router';
import { BulkDraftEntry, BulkFilterState, BulkProductConfig } from '../../types/bulkOrder';
import { CartItem, ProductCategory } from '../../types/grocery';
import {
  clampBulkQuantity,
  computeBulkDraftTotals,
  formatBulkQty,
  resolveActiveBulkTier,
} from '../../utils/bulkPricingEngine';
import { BulkFilterSheet, DEFAULT_BULK_FILTERS } from '../bulk/BulkFilterSortSheets';
import { BulkPricingSheet } from '../bulk/BulkPricingSheet';
import { BulkReviewDrawer } from '../bulk/BulkReviewDrawer';
import { CartDrawer } from '../CartDrawer';

interface CateringBulkOrderPageProps {
  bulkDraft: BulkDraftEntry[];
  onBulkDraftChange: Dispatch<SetStateAction<BulkDraftEntry[]>>;
  cartItems: CartItem[];
  demoLocation: string;
  onConfirmBulkToCart: (draft: BulkDraftEntry[]) => {
    ok: boolean;
    addedCount: number;
    skippedNames: string[];
  };
  onUpdateCartQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveCartItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onBack: () => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
}

const CATERING_BULK_CATEGORIES: Array<{
  id: ProductCategory;
  label: string;
  image: string;
}> = [
  { id: 'All', label: 'All', image: HOMEPAGE_MEDIA.bulkWoodenCrate },
  { id: 'Vegetables', label: 'Vegetables', image: HOMEPAGE_MEDIA.categoryVegetables },
  { id: 'Fruits', label: 'Fruits', image: HOMEPAGE_MEDIA.categoryFruits },
  { id: 'Cut Veg', label: 'Cut Veg', image: HOMEPAGE_MEDIA.categoryCutVeg },
  { id: 'Flowers', label: 'Flowers', image: flowerMarigoldImg },
];

export function CateringBulkOrderPage({
  bulkDraft,
  onBulkDraftChange,
  cartItems,
  demoLocation,
  onConfirmBulkToCart,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onClearCart,
  onBack,
  onNavigate,
}: CateringBulkOrderPageProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<BulkFilterState>(DEFAULT_BULK_FILTERS);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [pricingTarget, setPricingTarget] = useState<BulkProductConfig | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [editingQtyId, setEditingQtyId] = useState<string | null>(null);
  const [editingQtyValue, setEditingQtyValue] = useState('');
  const [addedBannerCount, setAddedBannerCount] = useState<number | null>(null);

  const bannerTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const packSizes = useMemo(() => getAllBulkPackSizes(), []);
  const totals = useMemo(() => computeBulkDraftTotals(bulkDraft), [bulkDraft]);

  const draftQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of bulkDraft) {
      map.set(entry.bulkId, entry.quantity);
    }
    return map;
  }, [bulkDraft]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.priceRange !== 'all') count += 1;
    if (filters.minQty !== 'all') count += 1;
    if (filters.inStockOnly) count += 1;
    if (filters.packSize !== 'all') count += 1;
    return count;
  }, [filters]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BULK_PRODUCTS.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (filters.inStockOnly && !item.inStock) return false;
      if (filters.packSize !== 'all' && item.packSizeLabel !== filters.packSize) {
        return false;
      }
      if (filters.priceRange === 'under-40' && item.bulkPrice >= 40) return false;
      if (
        filters.priceRange === '40-to-100' &&
        (item.bulkPrice < 40 || item.bulkPrice > 100)
      ) {
        return false;
      }
      if (filters.priceRange === 'above-100' && item.bulkPrice <= 100) return false;
      if (filters.minQty === 'low' && item.minOrderQty > 3) return false;
      if (
        filters.minQty === 'medium' &&
        (item.minOrderQty < 4 || item.minOrderQty > 5)
      ) {
        return false;
      }
      if (filters.minQty === 'high' && item.minOrderQty < 6) return false;
      if (q) {
        const hay =
          `${item.displayName} ${item.category} ${item.shortDescription} ${item.packSizeLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => a.featuredRank - b.featuredRank);
  }, [activeCategory, filters, searchQuery]);

  const setItemQuantity = (bulkId: string, rawQty: number) => {
    const config = BULK_PRODUCTS.find((p) => p.id === bulkId);
    if (!config) return;
    const clamped = clampBulkQuantity(config, rawQty);

    onBulkDraftChange((prev) => {
      if (clamped <= 0) {
        return prev.filter((e) => e.bulkId !== bulkId);
      }
      const exists = prev.some((e) => e.bulkId === bulkId);
      if (exists) {
        return prev.map((e) =>
          e.bulkId === bulkId ? { ...e, quantity: clamped } : e
        );
      }
      return [...prev, { bulkId, quantity: clamped }];
    });
  };

  const removeItemFromDraft = (bulkId: string) => {
    onBulkDraftChange((prev) => prev.filter((e) => e.bulkId !== bulkId));
  };

  const commitInlineQty = (config: BulkProductConfig) => {
    const parsed = parseInt(editingQtyValue.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      setItemQuantity(config.id, parsed);
    }
    setEditingQtyId(null);
    setEditingQtyValue('');
  };

  const handleConfirmAddToCart = (): boolean => {
    const result = onConfirmBulkToCart(bulkDraft);
    if (!result.ok || result.addedCount === 0) return false;

    setIsReviewOpen(false);
    setAddedBannerCount(result.addedCount);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setAddedBannerCount(null), 5000);
    return true;
  };

  const cartBadgeCount = cartItems.length;

  return (
    <div
      id="catering-bulk-order-screen"
      className="relative w-full h-full flex flex-col bg-[#FBFDF9] overflow-hidden"
      aria-label="Catering Bulk Order"
    >
      {/* Top Header */}
      <header className="shrink-0 bg-white px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            id="catering-bulk-back-btn"
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#141F0A] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-sans text-[clamp(18px,5cqw,21px)] font-extrabold text-[#141F0A] tracking-[-0.02em] truncate">
            Bulk Order
          </h1>
        </div>

        <button
          id="catering-bulk-cart-btn"
          type="button"
          onClick={() => setIsCartOpen(true)}
          aria-label={`Open cart with ${cartBadgeCount} items`}
          className="relative w-9 h-9 rounded-full bg-[#F2F7EB] border border-[#DCE8CC] flex items-center justify-center text-[#1B4F0A] hover:bg-[#E6F1D8] transition-colors cursor-pointer shrink-0"
        >
          <ShoppingCart className="w-4 h-4" aria-hidden="true" />
          {cartBadgeCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#2F7514] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-sm">
              {cartBadgeCount}
            </span>
          )}
        </button>
      </header>

      {/* Scrollable Content */}
      <main
        className="flex-1 overflow-y-auto overscroll-contain scrollbar-none"
        style={{ scrollbarWidth: 'none' }}
      >
        <div className="px-3 pt-1.5 pb-[96px] space-y-2.5">
          {/* Confirmation Toast */}
          {addedBannerCount !== null && (
            <div
              role="status"
              className="rounded-xl bg-[#EAF6DB] border border-[#B9DC93] px-3 py-2 flex items-center justify-between gap-2 text-[12px] text-[#174808]"
            >
              <span className="inline-flex items-center gap-1.5 font-semibold min-w-0">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2F7514]" />
                <span className="truncate">
                  Added {addedBannerCount} bulk{' '}
                  {addedBannerCount === 1 ? 'item' : 'items'} to cart
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setAddedBannerCount(null);
                  setIsCartOpen(true);
                }}
                className="shrink-0 h-7 px-2.5 rounded-full bg-[#2F7514] text-white text-[11px] font-bold cursor-pointer"
              >
                View Cart
              </button>
            </div>
          )}

          {/* Deliver to Strip */}
          <button
            id="catering-bulk-location-btn"
            type="button"
            onClick={() => onNavigate('location')}
            className="w-full h-[38px] rounded-[12px] bg-[#EEF6E4] hover:bg-[#E5F2D7] border border-[#DCE8CC] px-3 flex items-center justify-between gap-2 cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
              <span className="text-[12.5px] font-medium text-[#2F3F20] truncate">
                Deliver to <strong className="font-extrabold text-[#141F0A]">{demoLocation}</strong>
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#435432] shrink-0" aria-hidden="true" />
          </button>

          {/* 5 Photo Category Tiles */}
          <div
            role="tablist"
            aria-label="Catering bulk categories"
            className="grid grid-cols-5 gap-1.5"
          >
            {CATERING_BULK_CATEGORIES.map((cat) => {
              const selected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`catering-bulk-cat-${cat.id.toLowerCase().replace(/\s+/g, '-')}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`min-w-0 rounded-[12px] border overflow-hidden flex flex-col justify-between transition-all cursor-pointer ${
                    selected
                      ? 'border-[#2F7514] bg-white shadow-[0_2px_8px_rgba(47,117,20,0.14)]'
                      : 'border-[#E4ECDA] bg-white hover:border-[#C5D8B0]'
                  }`}
                >
                  <div className="w-full aspect-[4/3] p-1 bg-[#F9FCF6] flex items-center justify-center overflow-hidden">
                    <img
                      src={cat.image}
                      alt={cat.label}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <span
                    className={`w-full py-1 px-0.5 text-center text-[9px] min-[360px]:text-[10px] leading-tight whitespace-nowrap truncate ${
                      selected
                        ? 'bg-[#2F7514] text-white font-bold'
                        : 'bg-white text-[#141F0A] font-semibold'
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Filter Row */}
          <div className="flex items-center gap-2">
            <label className="relative flex-1 min-w-0 flex items-center">
              <Search
                className="w-4 h-4 text-[#5A6A4A] absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catering-bulk-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bulk products"
                aria-label="Search bulk products"
                className="w-full h-9.5 pl-9 pr-8 rounded-full bg-white border border-[#DCE5D2] text-[12.5px] text-[#141F0A] placeholder:text-[#788469] focus:outline-none focus:border-[#2F7514]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 w-5 h-5 rounded-full flex items-center justify-center text-[#6A785A] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </label>

            <button
              id="catering-bulk-filter-btn"
              type="button"
              onClick={() => setIsFilterOpen(true)}
              aria-label="Filter bulk products"
              className={`relative w-9.5 h-9.5 rounded-[11px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                activeFilterCount > 0
                  ? 'bg-[#EEF7E2] border-[#6FA844] text-[#184B09]'
                  : 'bg-[#EFF6E4] border-[#DCE5D2] text-[#22580E]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#2F7514] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Bulk Prices Info Pill */}
          <div className="rounded-full bg-[#ECF5DF] border border-[#DCEBC8] px-3 py-1.5 text-center">
            <p className="text-[11.5px] font-bold text-[#1D540B]">
              Bulk prices &bull; Minimum quantities apply
            </p>
          </div>

          {/* Horizontal Product Cards */}
          <div className="space-y-2" aria-live="polite">
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E2EBD7] p-7 text-center space-y-2">
                <p className="text-[14px] font-bold text-[#141F0A]">
                  No matching bulk products
                </p>
                <p className="text-[12px] text-[#5B684B]">
                  Try adjusting your search, category, or filter selections.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilters(DEFAULT_BULK_FILTERS);
                    setActiveCategory('All');
                  }}
                  className="mt-1 h-9 px-4 rounded-full bg-[#2F7514] text-white text-[12px] font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredProducts.map((config, idx) => {
                const imgSrc = getBulkProductImage(config);
                const selectedQty = draftQtyMap.get(config.id) ?? 0;
                const activeTier = resolveActiveBulkTier(
                  config,
                  selectedQty >= config.minOrderQty ? selectedQty : config.minOrderQty
                );
                const unitPrice = activeTier.unitPrice;
                const lineSubtotal =
                  selectedQty >= config.minOrderQty
                    ? Math.round(unitPrice * selectedQty * 100) / 100
                    : 0;
                const isAtMax = selectedQty + config.stepQty > config.maxAvailableQty;

                return (
                  <article
                    key={config.id}
                    id={`catering-bulk-card-${config.id}`}
                    className={`rounded-[14px] bg-white border p-2.5 flex items-center gap-2 transition-colors ${
                      selectedQty > 0
                        ? 'border-[#9CC975] shadow-[0_2px_8px_rgba(47,117,20,0.08)]'
                        : 'border-[#E2EAD8]'
                    }`}
                  >
                    {/* Product Photo */}
                    <div className="w-[62px] min-[390px]:w-[70px] aspect-[4/3] rounded-lg bg-white shrink-0 flex items-center justify-center overflow-hidden">
                      {imgSrc && (
                        <img
                          src={imgSrc}
                          alt={
                            config.category === 'Cut Veg'
                              ? `${config.displayName} in greenO transparent pack`
                              : config.displayName
                          }
                          loading={idx < 4 ? 'eager' : 'lazy'}
                          decoding="async"
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <h2 className="font-sans text-[13px] min-[390px]:text-[13.5px] font-extrabold text-[#141F0A] leading-tight line-clamp-1">
                        {config.displayName}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setPricingTarget(config)}
                        className="mt-0.5 text-[12.5px] min-[390px]:text-[13px] font-extrabold text-[#2F7514] tabular-nums hover:underline cursor-pointer block text-left"
                      >
                        {formatInr(unitPrice)}/{config.unitShort}
                      </button>
                      <p className="text-[10.5px] text-[#556347] leading-tight mt-0.5 truncate">
                        {config.inStock
                          ? `Min. ${formatBulkQty(config.minOrderQty, config)}`
                          : 'Out of stock'}
                      </p>
                    </div>

                    {/* Qty Control */}
                    <div className="shrink-0">
                      {!config.inStock ? (
                        <span className="h-[30px] px-2.5 rounded-full bg-[#F1F3EE] text-[10.5px] font-semibold text-[#7A8470] inline-flex items-center">
                          Out
                        </span>
                      ) : selectedQty === 0 ? (
                        <button
                          id={`catering-bulk-add-${config.id}`}
                          type="button"
                          onClick={() => setItemQuantity(config.id, config.minOrderQty)}
                          className="h-[32px] px-3.5 rounded-full bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#458B1C] text-[#1A4D09] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>ADD</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center rounded-full bg-white border border-[#458B1C] text-[#141F0A] h-[32px] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedQty - config.stepQty < config.minOrderQty) {
                                removeItemFromDraft(config.id);
                              } else {
                                setItemQuantity(config.id, selectedQty - config.stepQty);
                              }
                            }}
                            aria-label={`Decrease quantity of ${config.displayName}`}
                            className="w-6.5 min-[390px]:w-7 h-full flex items-center justify-center hover:bg-[#EFF7E4] text-[#1A4D09] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>

                          {editingQtyId === config.id ? (
                            <input
                              type="text"
                              inputMode="numeric"
                              autoFocus
                              value={editingQtyValue}
                              onChange={(e) =>
                                setEditingQtyValue(e.target.value.replace(/\D/g, ''))
                              }
                              onBlur={() => commitInlineQty(config)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitInlineQty(config);
                                if (e.key === 'Escape') {
                                  setEditingQtyId(null);
                                  setEditingQtyValue('');
                                }
                              }}
                              aria-label={`Enter quantity for ${config.displayName}`}
                              className="w-9 h-full bg-[#F7FBF1] text-[#141F0A] text-center text-[11px] font-bold tabular-nums focus:outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQtyId(config.id);
                                setEditingQtyValue(String(selectedQty));
                              }}
                              className="px-1 min-[390px]:px-1.5 h-full text-[11px] font-extrabold tabular-nums whitespace-nowrap cursor-pointer"
                            >
                              {formatBulkQty(selectedQty, config)}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isAtMax}
                            onClick={() =>
                              setItemQuantity(config.id, selectedQty + config.stepQty)
                            }
                            aria-label={`Increase quantity of ${config.displayName}`}
                            className="w-6.5 min-[390px]:w-7 h-full flex items-center justify-center hover:bg-[#EFF7E4] text-[#1A4D09] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Line Subtotal */}
                    {selectedQty > 0 && (
                      <>
                        <div className="w-px h-9 bg-[#E6EDE0] shrink-0" aria-hidden="true" />
                        <span className="min-w-[44px] text-right text-[13px] min-[390px]:text-[13.5px] font-extrabold text-[#141F0A] tabular-nums shrink-0">
                          {formatInr(lineSubtotal)}
                        </span>
                      </>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Fixed Bottom Estimated Total + Review Order Footer */}
      <footer
        id="catering-bulk-footer"
        className="shrink-0 bg-white border-t border-[#DCE6D0] px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_18px_rgba(20,38,10,0.08)] flex items-center justify-between gap-2"
      >
        <div className="min-w-0 flex-1 flex items-center gap-2">
          <p className="text-[11.5px] min-[390px]:text-[12.5px] font-extrabold text-[#141F0A] leading-tight truncate tabular-nums">
            {totals.distinctProductCount}{' '}
            {totals.distinctProductCount === 1 ? 'item' : 'items'}
            {totals.unitSummaryText ? ` • ${totals.unitSummaryText}` : ''}
          </p>

          <div className="w-px h-7 bg-[#E1EBD5] shrink-0" aria-hidden="true" />

          <div className="shrink-0">
            <p className="text-[9.5px] font-medium text-[#526242] leading-tight whitespace-nowrap">
              Estimated total
            </p>
            <p
              id="catering-bulk-estimated-total"
              className="text-[15px] min-[390px]:text-[16.5px] font-extrabold text-[#1B5309] leading-tight tabular-nums whitespace-nowrap"
            >
              {formatInr(totals.estimatedSubtotal)}
            </p>
          </div>
        </div>

        <button
          id="catering-bulk-review-btn"
          type="button"
          disabled={totals.distinctProductCount === 0}
          onClick={() => setIsReviewOpen(true)}
          className="shrink-0 h-10 min-[390px]:h-11 px-3.5 min-[390px]:px-4 rounded-[12px] bg-[#2F7514] hover:bg-[#255E0F] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[12.5px] min-[390px]:text-[13.5px] font-bold transition-all cursor-pointer whitespace-nowrap shadow-[0_4px_10px_rgba(38,101,14,0.2)]"
        >
          Review Order
        </button>
      </footer>

      {/* Sheets & Drawers */}
      <BulkPricingSheet
        config={pricingTarget}
        productImage={pricingTarget ? getBulkProductImage(pricingTarget) : undefined}
        currentQty={pricingTarget ? draftQtyMap.get(pricingTarget.id) ?? 0 : 0}
        onClose={() => setPricingTarget(null)}
        onApplyTierQty={(bulkId, qty) => setItemQuantity(bulkId, qty)}
      />

      <BulkFilterSheet
        isOpen={isFilterOpen}
        activeCategory={activeCategory}
        filters={filters}
        packSizes={packSizes}
        onClose={() => setIsFilterOpen(false)}
        onChangeCategory={setActiveCategory}
        onChangeFilters={setFilters}
        onReset={() => {
          setFilters(DEFAULT_BULK_FILTERS);
          setActiveCategory('All');
        }}
      />

      <BulkReviewDrawer
        isOpen={isReviewOpen}
        totals={totals}
        onClose={() => setIsReviewOpen(false)}
        onUpdateQty={setItemQuantity}
        onRemoveItem={removeItemFromDraft}
        onConfirmAddToCart={handleConfirmAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={onUpdateCartQuantity}
        onRemoveItem={onRemoveCartItem}
        onClearCart={onClearCart}
      />
    </div>
  );
}
