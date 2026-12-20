import { Dispatch, SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BULK_PRODUCTS,
  getAllBulkPackSizes,
  getBulkProductImage,
} from '../data/bulkProducts';
import {
  formatInr,
  GREENO_HEADER_LOGO,
  HOMEPAGE_MEDIA,
} from '../data/products';
import { AppRoute } from '../navigation/router';
import {
  BulkDraftEntry,
  BulkFilterState,
  BulkProductConfig,
  BulkSortOption,
  BulkTabKey,
  BulkUnitKey,
} from '../types/bulkOrder';
import { CartItem, ProductCategory } from '../types/grocery';
import {
  clampBulkQuantity,
  computeBulkDraftTotals,
  formatBulkQty,
  resolveActiveBulkTier,
} from '../utils/bulkPricingEngine';
import {
  BulkFilterSheet,
  BulkSortSheet,
  DEFAULT_BULK_FILTERS,
} from './bulk/BulkFilterSortSheets';
import { BulkPricingSheet } from './bulk/BulkPricingSheet';
import { BulkReviewDrawer } from './bulk/BulkReviewDrawer';
import { CartDrawer } from './CartDrawer';

interface BulkOrderPageProps {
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

const BULK_CATEGORIES: Array<{
  id: ProductCategory;
  label: string;
  image?: string;
}> = [
  { id: 'Fruits', label: 'Fruits', image: HOMEPAGE_MEDIA.categoryFruits },
  { id: 'Vegetables', label: 'Vegetables', image: HOMEPAGE_MEDIA.categoryVegetables },
  { id: 'Flowers', label: 'Flowers', image: HOMEPAGE_MEDIA.categoryFlowers },
  { id: 'Cut Veg', label: 'Cut Veg', image: HOMEPAGE_MEDIA.categoryCutVeg },
  { id: 'All', label: 'All' },
];

const UNIT_SORT_ORDER: Record<BulkUnitKey, number> = {
  kg: 1,
  pack: 2,
  dozen: 3,
  bunch: 4,
  bouquet: 5,
  pc: 6,
};

export function BulkOrderPage({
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
}: BulkOrderPageProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [activeTab, setActiveTab] = useState<BulkTabKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<BulkFilterState>(DEFAULT_BULK_FILTERS);
  const [sortBy, setSortBy] = useState<BulkSortOption>('recommended');

  const [pricingTarget, setPricingTarget] = useState<BulkProductConfig | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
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

  const draftQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of bulkDraft) {
      map.set(entry.bulkId, entry.quantity);
    }
    return map;
  }, [bulkDraft]);

  const totals = useMemo(() => computeBulkDraftTotals(bulkDraft), [bulkDraft]);

  const cartBadgeCount = cartItems.length;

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

    const list = BULK_PRODUCTS.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (activeTab === 'selected' && !(draftQtyMap.get(item.id) ?? 0)) return false;
      if (activeTab === 'in-stock' && !item.inStock) return false;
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
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'name-asc') return a.displayName.localeCompare(b.displayName);
      if (sortBy === 'price-asc' || sortBy === 'price-desc' || sortBy === 'min-qty-asc') {
        const unitDiff = UNIT_SORT_ORDER[a.unit] - UNIT_SORT_ORDER[b.unit];
        if (unitDiff !== 0) return unitDiff;
        if (sortBy === 'price-asc') return a.bulkPrice - b.bulkPrice;
        if (sortBy === 'price-desc') return b.bulkPrice - a.bulkPrice;
        return a.minOrderQty - b.minOrderQty;
      }
      return a.featuredRank - b.featuredRank;
    });

    return sorted;
  }, [activeCategory, activeTab, draftQtyMap, filters, searchQuery, sortBy]);

  const hasMixedUnits = useMemo(() => {
    const units = new Set(filteredProducts.map((p) => p.unit));
    return units.size > 1;
  }, [filteredProducts]);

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

  return (
    <div
      className="relative w-full h-full flex flex-col bg-[#FBFDF9] overflow-hidden"
      aria-label="greenO Bulk Order"
    >
      {/* Top Sticky Brand & Navigation Header */}
      <header className="shrink-0 bg-white border-b border-[#EEF3E7] px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2">
        {/* Row 1: Original greenO logo */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            aria-label="greenO Home"
            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2F7514] rounded-md"
          >
            <img
              src={GREENO_HEADER_LOGO}
              alt="greenO"
              className="h-[26px] w-auto object-contain select-none"
            />
          </button>
        </div>

        {/* Row 2: Back arrow + Bulk Order heading | Deliver to | Cart */}
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              id="bulk-order-back-btn"
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#141F0A] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="text-[clamp(17px,4.8cqw,20px)] font-extrabold text-[#141F0A] tracking-[-0.02em] truncate">
              Bulk Order
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="bulk-location-btn"
              type="button"
              onClick={() => onNavigate('location')}
              aria-label={`Deliver to ${demoLocation}`}
              className="min-h-[38px] py-1 px-2.5 rounded-full bg-[#F1F7E9] border border-[#DCE8CC] flex items-center gap-1 text-left cursor-pointer hover:bg-[#E7F2D9] transition-colors"
            >
              <MapPin
                className="w-3.5 h-3.5 text-[#2F7514] shrink-0"
                aria-hidden="true"
              />
              <span className="flex flex-col leading-[1.2]">
                <span className="text-[8.5px] font-medium text-[#526242]">
                  Deliver to
                </span>
                <span className="text-[11px] font-bold text-[#141F0A] max-w-[74px] truncate pb-[1px]">
                  {demoLocation}
                </span>
              </span>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#435432] shrink-0"
                aria-hidden="true"
              />
            </button>

            <button
              id="bulk-cart-btn"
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
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main
        className="flex-1 overflow-y-auto overscroll-contain scrollbar-none"
        style={{ scrollbarWidth: 'none' }}
      >
        <div className="px-3 pt-2.5 pb-[106px] space-y-2.5">
          {/* Confirmation Toast after Adding Bulk Order to Cart */}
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

          {/* Search + Filter + Sort Row */}
          <div className="flex items-center gap-1.5">
            <label className="relative flex-1 min-w-0 flex items-center">
              <Search
                className="w-4 h-4 text-[#2F7514] absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="bulk-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                aria-label="Search bulk products"
                className="w-full h-9 pl-8 pr-7 rounded-full bg-white border border-[#DAE4CE] text-[12.5px] text-[#141F0A] placeholder:text-[#7B876C] focus:outline-none focus:border-[#2F7514]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 w-5 h-5 rounded-full flex items-center justify-center text-[#6A785A] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </label>

            <button
              id="bulk-filter-btn"
              type="button"
              onClick={() => setIsFilterOpen(true)}
              aria-label="Filter bulk products"
              className={`h-9 px-2 min-[360px]:px-2.5 rounded-full border text-[11px] min-[360px]:text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                activeFilterCount > 0
                  ? 'bg-[#EEF7E2] border-[#6FA844] text-[#184B09]'
                  : 'bg-white border-[#DAE4CE] text-[#1E2B12]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-[#2F7514] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              id="bulk-sort-btn"
              type="button"
              onClick={() => setIsSortOpen(true)}
              aria-label="Sort bulk products"
              className={`h-9 px-2 min-[360px]:px-2.5 rounded-full border text-[11px] min-[360px]:text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                sortBy !== 'recommended'
                  ? 'bg-[#EEF7E2] border-[#6FA844] text-[#184B09]'
                  : 'bg-white border-[#DAE4CE] text-[#1E2B12]'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sort</span>
            </button>
          </div>

          {/* 5 Category Selection Tiles */}
          <div
            role="tablist"
            aria-label="Bulk product categories"
            className="grid grid-cols-5 gap-1 min-[360px]:gap-1.5"
          >
            {BULK_CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`bulk-cat-${cat.id.toLowerCase().replace(/\s+/g, '-')}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`min-w-0 rounded-[12px] border px-0.5 min-[360px]:px-1 pt-1.5 pb-1.5 flex flex-col items-center justify-between gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#E9F5DA] border-[#84BE58] shadow-[0_2px_6px_rgba(47,117,20,0.08)]'
                      : 'bg-white border-[#E4ECDA] hover:border-[#C5D8B0]'
                  }`}
                >
                  <div className="w-full aspect-[4/3] max-h-[42px] flex items-center justify-center overflow-hidden">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.label}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <LayoutGrid
                        className={`w-5 h-5 min-[360px]:w-6 min-[360px]:h-6 ${
                          isSelected ? 'text-[#2F7514]' : 'text-[#4B6B2E]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <span
                    className={`w-full text-center text-[8.5px] min-[360px]:text-[10.5px] tracking-[-0.03em] min-[360px]:tracking-[-0.01em] leading-tight whitespace-nowrap ${
                      isSelected
                        ? 'font-bold text-[#1A4D09]'
                        : 'font-semibold text-[#1F2A14]'
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 3 Filter Tabs: All Products, Selected (N), In Stock */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {(
              [
                { id: 'all', label: 'All Products' },
                { id: 'selected', label: `Selected (${totals.distinctProductCount})` },
                { id: 'in-stock', label: 'In Stock' },
              ] as Array<{ id: BulkTabKey; label: string }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`bulk-tab-${tab.id}`}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-8 px-3 rounded-full text-[11.5px] font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                    active
                      ? 'bg-[#357C16] border-[#357C16] text-white'
                      : 'bg-white border-[#DAE4CE] text-[#1D2B12] hover:bg-[#F3F8EB]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Horizontal Bulk Product Cards */}
          <div className="space-y-2.5" aria-live="polite">
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E2EBD7] p-7 text-center">
                <p className="text-[14px] font-bold text-[#141F0A]">
                  {activeTab === 'selected'
                    ? 'No bulk products selected yet'
                    : 'No matching bulk products'}
                </p>
                <p className="mt-1 text-[12px] text-[#5B684B]">
                  {activeTab === 'selected'
                    ? 'Tap ADD on any item to start building your bulk order.'
                    : 'Try adjusting your search, category, or filter selections.'}
                </p>
                {activeTab === 'selected' ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('all')}
                    className="mt-3.5 h-9 px-4 rounded-full bg-[#2F7514] text-white text-[12px] font-bold cursor-pointer"
                  >
                    Browse All Products
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilters(DEFAULT_BULK_FILTERS);
                      setActiveCategory('All');
                      setActiveTab('all');
                    }}
                    className="mt-3.5 h-9 px-4 rounded-full bg-[#2F7514] text-white text-[12px] font-bold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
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
                const isEager = idx < 4;

                return (
                  <article
                    key={config.id}
                    id={`bulk-card-${config.id}`}
                    className={`rounded-[14px] bg-white border px-2 py-2.5 min-[390px]:px-2.5 flex items-center gap-2 transition-colors ${
                      selectedQty > 0
                        ? 'border-[#9CC975] shadow-[0_2px_10px_rgba(47,117,20,0.08)]'
                        : 'border-[#E2EAD8]'
                    }`}
                  >
                    {/* Product Image */}
                    <div className="w-[72px] min-[390px]:w-[78px] aspect-[4/3] rounded-lg bg-white shrink-0 flex items-center justify-center overflow-hidden">
                      {imgSrc && (
                        <img
                          src={imgSrc}
                          alt={
                            config.category === 'Cut Veg'
                              ? `${config.displayName} in greenO transparent pack`
                              : config.displayName
                          }
                          loading={isEager ? 'eager' : 'lazy'}
                          decoding="async"
                          fetchPriority={isEager ? 'high' : 'auto'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>

                    {/* Details + Pricing + Qty Controls (adaptive cleanly 320–480px) */}
                    <div className="flex-1 min-w-0 flex flex-col min-[360px]:flex-row min-[360px]:items-center gap-2">
                      {/* Middle: Name, Grade, Stock/Min, Bulk prices link */}
                      <div className="flex-1 min-w-0">
                        <h2 className="text-[13.5px] min-[390px]:text-[14px] font-extrabold text-[#141F0A] leading-[1.2] line-clamp-2">
                          {config.displayName}
                        </h2>
                        <p className="text-[10.5px] text-[#556347] leading-[1.2] line-clamp-2 mt-0.5">
                          {config.shortDescription}
                        </p>
                        <div className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[#2E3C20] leading-tight">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              config.inStock ? 'bg-[#2F7514]' : 'bg-[#B42318]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {config.inStock
                              ? `In stock • Min. ${formatBulkQty(config.minOrderQty, config)}`
                              : 'Out of stock'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPricingTarget(config)}
                          className="mt-1 inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#2F7514] hover:underline cursor-pointer"
                        >
                          <span>Bulk prices</span>
                          <ChevronRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Vertical divider on >=360px */}
                      <div className="hidden min-[360px]:block w-px h-14 bg-[#E6EDE0] shrink-0" />

                      {/* Right: Price & Qty / Subtotal */}
                      <div className="flex flex-wrap min-[360px]:flex-nowrap min-[360px]:flex-col items-center min-[360px]:items-end justify-between min-[360px]:justify-center gap-1.5 min-w-0 min-[360px]:shrink-0 min-[360px]:w-[92px] min-[390px]:w-[100px]">
                        <div className="flex flex-wrap min-[360px]:flex-col items-baseline min-[360px]:items-end gap-x-1.5 gap-y-0">
                          <span className="text-[13.5px] min-[390px]:text-[14.5px] font-extrabold text-[#141F0A] tabular-nums leading-tight whitespace-nowrap">
                            {formatInr(unitPrice)}
                            <span className="text-[10.5px] font-semibold text-[#3C4B2C]">
                              /{config.unitShort}
                            </span>
                          </span>
                          {config.referencePrice &&
                            config.referencePrice > unitPrice && (
                              <span className="text-[10px] text-[#839074] line-through tabular-nums leading-tight whitespace-nowrap">
                                {formatInr(config.referencePrice)}/{config.unitShort}
                              </span>
                            )}
                        </div>

                        {!config.inStock ? (
                          <button
                            type="button"
                            disabled
                            className="h-[30px] px-2.5 rounded-full bg-[#F1F3EE] border border-[#DCE1D6] text-[10.5px] font-semibold text-[#7A8470] cursor-not-allowed whitespace-nowrap"
                          >
                            Unavailable
                          </button>
                        ) : selectedQty === 0 ? (
                          <button
                            id={`bulk-add-${config.id}`}
                            type="button"
                            onClick={() =>
                              setItemQuantity(config.id, config.minOrderQty)
                            }
                            aria-label={`Add ${config.displayName} minimum ${formatBulkQty(config.minOrderQty, config)}`}
                            className="h-[30px] px-3.5 rounded-full bg-[#357C16] hover:bg-[#296310] active:scale-95 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>ADD</span>
                          </button>
                        ) : (
                          <div className="flex flex-col items-end gap-0.5">
                            <div className="inline-flex items-center rounded-full bg-[#357C16] text-white h-[30px] overflow-hidden shadow-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    selectedQty - config.stepQty <
                                    config.minOrderQty
                                  ) {
                                    removeItemFromDraft(config.id);
                                  } else {
                                    setItemQuantity(
                                      config.id,
                                      selectedQty - config.stepQty
                                    );
                                  }
                                }}
                                aria-label={`Decrease quantity of ${config.displayName}`}
                                className="w-6 min-[390px]:w-7 h-full flex items-center justify-center hover:bg-black/15 cursor-pointer shrink-0"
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
                                    setEditingQtyValue(
                                      e.target.value.replace(/\D/g, '')
                                    )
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
                                  className="w-10 h-full bg-white text-[#141F0A] text-center text-[11px] font-bold tabular-nums focus:outline-none"
                                />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingQtyId(config.id);
                                    setEditingQtyValue(String(selectedQty));
                                  }}
                                  title="Tap to enter exact quantity"
                                  className="px-1 min-[390px]:px-1.5 h-full text-[10.5px] min-[390px]:text-[11px] font-bold tabular-nums whitespace-nowrap cursor-pointer"
                                >
                                  {formatBulkQty(selectedQty, config)}
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={isAtMax}
                                onClick={() =>
                                  setItemQuantity(
                                    config.id,
                                    selectedQty + config.stepQty
                                  )
                                }
                                aria-label={`Increase quantity of ${config.displayName}`}
                                className="w-6 min-[390px]:w-7 h-full flex items-center justify-center hover:bg-black/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>

                            <span className="text-[12px] font-extrabold text-[#141F0A] tabular-nums leading-tight">
                              {formatInr(lineSubtotal)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Fixed Estimated Total & Review Order Bottom Bar */}
      <footer
        id="bulk-summary-bar"
        className="shrink-0 bg-white border-t border-[#DCE6D0] px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_18px_rgba(20,38,10,0.08)] flex items-center justify-between gap-2"
      >
        <div className="min-w-0 flex-1 flex items-center gap-2">
          <div className="min-w-0">
            <p className="text-[11.5px] min-[390px]:text-[12.5px] font-extrabold text-[#1D540B] leading-tight truncate tabular-nums">
              {totals.distinctProductCount}{' '}
              {totals.distinctProductCount === 1 ? 'Item' : 'Items'}
              {totals.unitSummaryText ? ` • ${totals.unitSummaryText}` : ''}
            </p>
            <p className="mt-0.5 text-[9.5px] text-[#5B684B] leading-tight truncate">
              Excl. delivery &amp; taxes
            </p>
          </div>

          <div className="w-px h-8 bg-[#E1EBD5] shrink-0" aria-hidden="true" />

          <div className="shrink-0">
            <p className="text-[9.5px] font-medium text-[#526242] leading-tight whitespace-nowrap">
              Estimated Total
            </p>
            <p className="text-[15px] min-[390px]:text-[16.5px] font-extrabold text-[#141F0A] leading-tight tabular-nums whitespace-nowrap">
              {formatInr(totals.estimatedSubtotal)}
            </p>
          </div>
        </div>

        <button
          id="bulk-review-order-btn"
          type="button"
          disabled={totals.distinctProductCount === 0}
          onClick={() => setIsReviewOpen(true)}
          className="shrink-0 h-10 min-[390px]:h-11 px-3 min-[390px]:px-4 rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[12px] min-[390px]:text-[13px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer shadow-[0_4px_10px_rgba(38,101,14,0.2)] whitespace-nowrap"
        >
          <span>Review Order</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </footer>

      {/* Bottom Sheets & Review Drawer */}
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

      <BulkSortSheet
        isOpen={isSortOpen}
        sortBy={sortBy}
        hasMixedUnits={hasMixedUnits}
        onClose={() => setIsSortOpen(false)}
        onSelectSort={setSortBy}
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
