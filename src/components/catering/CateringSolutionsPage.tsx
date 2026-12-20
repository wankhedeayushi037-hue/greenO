import { Dispatch, SetStateAction, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  FileText,
  MapPin,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import flowerMarigoldImg from '../../assets/images/optimized/flower_marigold.webp';
import { BULK_PRODUCTS, getAllBulkPackSizes, getBulkProductImage } from '../../data/bulkProducts';
import { formatInr, HOMEPAGE_MEDIA } from '../../data/products';
import { AppRoute } from '../../navigation/router';
import { BulkDraftEntry, BulkFilterState } from '../../types/bulkOrder';
import { CateringUploadedFile } from '../../types/catering';
import { CartItem, ProductCategory } from '../../types/grocery';
import {
  clampBulkQuantity,
  computeBulkDraftTotals,
  formatBulkQty,
  resolveActiveBulkTier,
} from '../../utils/bulkPricingEngine';
import { readQuoteDraft, saveQuoteDraft } from '../../utils/cateringStorage';
import { BulkFilterSheet, DEFAULT_BULK_FILTERS } from '../bulk/BulkFilterSortSheets';
import { CartDrawer } from '../CartDrawer';
import { CateringRequirementUploadModal } from './CateringRequirementUploadModal';
import { CateringSupportStrip } from './CateringSupportStrip';

interface CateringSolutionsPageProps {
  bulkDraft: BulkDraftEntry[];
  onBulkDraftChange: Dispatch<SetStateAction<BulkDraftEntry[]>>;
  cartItems: CartItem[];
  demoLocation: string;
  onUpdateCartQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveCartItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onBack: () => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
}

const CATERING_CATEGORIES: Array<{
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

export function CateringSolutionsPage({
  bulkDraft,
  onBulkDraftChange,
  cartItems,
  demoLocation,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onClearCart,
  onBack,
  onNavigate,
}: CateringSolutionsPageProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<BulkFilterState>(DEFAULT_BULK_FILTERS);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [attachedFile, setAttachedFile] = useState<CateringUploadedFile | null>(
    () => readQuoteDraft().uploadedFile
  );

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
          `${item.displayName} ${item.category} ${item.shortDescription}`.toLowerCase();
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

  const handleSelectUploadedFile = (nextFile: CateringUploadedFile | null) => {
    setAttachedFile(nextFile);
    const quoteDraft = readQuoteDraft();
    saveQuoteDraft({ ...quoteDraft, uploadedFile: nextFile });
  };

  const cartBadgeCount = cartItems.length;

  return (
    <div
      id="catering-solutions-screen"
      className="relative w-full h-full flex flex-col bg-[#FBFDF9] overflow-hidden"
      aria-label="Catering Solutions"
    >
      {/* Top Header */}
      <header className="shrink-0 bg-white border-b border-[#EEF3E7] px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            id="catering-main-back-btn"
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#141F0A] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-sans text-[clamp(18px,5cqw,21px)] font-extrabold text-[#141F0A] tracking-[-0.02em] truncate">
            Catering Solutions
          </h1>
        </div>

        <button
          id="catering-main-cart-btn"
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

      {/* Main Scrollable Content */}
      <main
        className="flex-1 overflow-y-auto overscroll-contain scrollbar-none"
        style={{ scrollbarWidth: 'none' }}
      >
        <div className="px-3 pt-2.5 pb-4 space-y-3">
          {/* Hero Banner */}
          <section
            aria-label="Fresh Ingredients Seamless Catering"
            className="rounded-[16px] bg-gradient-to-br from-[#F2F8EB] to-[#E5F2D6] border border-[#D9E9C6] px-3.5 py-3 flex items-center justify-between gap-2 overflow-hidden"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="font-sans text-[clamp(17px,4.8cqw,21px)] font-extrabold text-[#141F0A] leading-[1.15] tracking-tight">
                Fresh Ingredients.
                <br />
                Seamless Catering.
              </h2>
              <p className="text-[11.5px] min-[390px]:text-[12.5px] font-medium text-[#445236] leading-snug">
                Bulk essentials for every kitchen.
              </p>
            </div>

            <div className="w-[126px] min-[360px]:w-[144px] min-[390px]:w-[158px] shrink-0 flex items-center justify-end">
              <img
                src={HOMEPAGE_MEDIA.bulkWoodenCrate}
                alt="Wooden crate of fresh catering produce"
                loading="eager"
                fetchPriority="high"
                className="w-full h-auto max-h-[106px] object-contain select-none"
              />
            </div>
          </section>

          {/* 3 Service Buttons */}
          <section
            aria-label="Catering Services"
            className="grid grid-cols-3 gap-1.5 min-[390px]:gap-2"
          >
            <button
              id="catering-service-bulk-btn"
              type="button"
              onClick={() => onNavigate('catering-bulk-order')}
              className="min-h-[42px] px-1.5 py-1.5 rounded-[11px] bg-[#EBF5DD] hover:bg-[#E1F0CE] border border-[#CBE0B2] flex items-center justify-center gap-1 min-[390px]:gap-1.5 text-[#141F0A] cursor-pointer active:scale-[0.98] transition-all"
            >
              <Package className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
              <span className="text-[10.5px] min-[390px]:text-[11.5px] font-bold leading-tight text-center">
                Bulk Order
              </span>
            </button>

            <button
              id="catering-service-quote-btn"
              type="button"
              onClick={() => onNavigate('catering-request-quote')}
              className="min-h-[42px] px-1.5 py-1.5 rounded-[11px] bg-white hover:bg-[#F5FAEE] border border-[#DAE4CE] flex items-center justify-center gap-1 min-[390px]:gap-1.5 text-[#141F0A] cursor-pointer active:scale-[0.98] transition-all"
            >
              <FileText className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
              <span className="text-[10.5px] min-[390px]:text-[11.5px] font-bold leading-tight text-center">
                Request a Quote
              </span>
            </button>

            <button
              id="catering-service-supply-btn"
              type="button"
              onClick={() => onNavigate('catering-regular-supply')}
              className="min-h-[42px] px-1.5 py-1.5 rounded-[11px] bg-white hover:bg-[#F5FAEE] border border-[#DAE4CE] flex items-center justify-center gap-1 min-[390px]:gap-1.5 text-[#141F0A] cursor-pointer active:scale-[0.98] transition-all"
            >
              <Calendar className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
              <span className="text-[10.5px] min-[390px]:text-[11.5px] font-bold leading-tight text-center">
                Regular Supply
              </span>
            </button>
          </section>

          {/* Delivery Location + Upload Requirement List Bar */}
          <section className="rounded-[12px] bg-[#FAFDF8] border border-[#E5ECD9] px-2.5 py-2 flex items-center justify-between gap-2">
            <button
              id="catering-main-location-btn"
              type="button"
              onClick={() => onNavigate('location')}
              className="flex items-center gap-1 min-w-0 text-left cursor-pointer hover:opacity-80"
            >
              <MapPin className="w-4 h-4 text-[#3D8B18] shrink-0" aria-hidden="true" />
              <span className="text-[11.5px] min-[390px]:text-[12px] text-[#4C5B3E] whitespace-nowrap">
                Deliver to
              </span>
              <span className="text-[11.5px] min-[390px]:text-[12px] font-extrabold text-[#141F0A] truncate">
                {demoLocation}
              </span>
            </button>

            <span className="h-4 w-px bg-[#DCE5D2] shrink-0" aria-hidden="true" />

            <button
              id="catering-main-upload-btn"
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] min-[390px]:text-[12px] font-bold text-[#2F7514] hover:underline shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{attachedFile ? 'List Attached' : 'Upload Requirement List'}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </section>

          {/* Shop in Bulk Header */}
          <section aria-label="Shop in Bulk" className="space-y-2.5 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-sans text-[17px] min-[390px]:text-[18px] font-extrabold text-[#141F0A]">
                Shop in Bulk
              </h2>
              <button
                id="catering-view-all-btn"
                type="button"
                onClick={() => onNavigate('catering-bulk-order')}
                className="text-[12.5px] font-bold text-[#2F7514] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>

            {/* 5 Category Tiles */}
            <div
              role="tablist"
              aria-label="Catering product categories"
              className="grid grid-cols-5 gap-1.5"
            >
              {CATERING_CATEGORIES.map((cat) => {
                const selected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    id={`catering-cat-${cat.id.toLowerCase().replace(/\s+/g, '-')}`}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => setActiveCategory(cat.id)}
                    className="flex flex-col items-center gap-1 cursor-pointer group min-w-0"
                  >
                    <div
                      className={`w-full aspect-square rounded-[11px] border p-1 flex items-center justify-center overflow-hidden transition-colors ${
                        selected
                          ? 'bg-[#EEF7E2] border-[#84BE58]'
                          : 'bg-[#F5F8F0] border-[#E4ECDA] group-hover:border-[#C5D8B0]'
                      }`}
                    >
                      <img
                        src={cat.image}
                        alt={cat.label}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span
                      className={`text-[10px] min-[390px]:text-[11px] leading-tight text-center truncate w-full ${
                        selected
                          ? 'font-extrabold text-[#1A4D09]'
                          : 'font-semibold text-[#1F2A14]'
                      }`}
                    >
                      {cat.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-[2.5px] w-7 rounded-full transition-colors ${
                        selected ? 'bg-[#2F7514]' : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Search + Filter Row */}
            <div className="flex items-center gap-2">
              <label className="relative flex-1 min-w-0 flex items-center">
                <Search
                  className="w-4 h-4 text-[#6B7A5B] absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="catering-search-input"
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
                id="catering-filter-btn"
                type="button"
                onClick={() => setIsFilterOpen(true)}
                aria-label="Filter bulk products"
                className={`relative w-9.5 h-9.5 rounded-[11px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  activeFilterCount > 0
                    ? 'bg-[#EEF7E2] border-[#6FA844] text-[#184B09]'
                    : 'bg-[#F3F8EB] border-[#DCE5D2] text-[#22580E]'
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

            {/* Active Bulk Selection Shortcut Banner (only when user has selected bulk items) */}
            {totals.distinctProductCount > 0 && (
              <div className="rounded-xl bg-[#EAF5DD] border border-[#C6DFAB] px-3 py-2 flex items-center justify-between gap-2">
                <p className="text-[11.5px] font-bold text-[#194A08] truncate tabular-nums">
                  {totals.distinctProductCount}{' '}
                  {totals.distinctProductCount === 1 ? 'item' : 'items'} selected &bull;{' '}
                  {formatInr(totals.estimatedSubtotal)}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('catering-bulk-order')}
                  className="shrink-0 h-7 px-3 rounded-full bg-[#2F7514] text-white text-[11px] font-bold cursor-pointer"
                >
                  Review Bulk
                </button>
              </div>
            )}

            {/* Compact Horizontal Product Rows */}
            <div className="divide-y divide-[#EDF2E7] bg-white rounded-[14px] border border-[#E5ECD9] overflow-hidden">
              {filteredProducts.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-[13px] font-bold text-[#141F0A]">
                    No matching bulk products
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('All');
                      setSearchQuery('');
                      setFilters(DEFAULT_BULK_FILTERS);
                    }}
                    className="h-8 px-3.5 rounded-full bg-[#2F7514] text-white text-[11.5px] font-bold cursor-pointer"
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
                  const isAtMax = selectedQty + config.stepQty > config.maxAvailableQty;

                  return (
                    <article
                      key={config.id}
                      id={`catering-row-${config.id}`}
                      className="px-2.5 py-2.5 flex items-center gap-2.5"
                    >
                      <div className="w-[62px] min-[390px]:w-[68px] aspect-[4/3] rounded-lg bg-white shrink-0 flex items-center justify-center overflow-hidden">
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

                      <div className="flex-1 min-w-0">
                        <h3 className="font-sans text-[13.5px] min-[390px]:text-[14px] font-extrabold text-[#141F0A] leading-tight truncate">
                          {config.displayName}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[#556347] leading-tight">
                          Min. {formatBulkQty(config.minOrderQty, config)}
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        <span className="text-[13px] min-[390px]:text-[13.5px] font-extrabold text-[#2F7514] tabular-nums whitespace-nowrap">
                          {formatInr(activeTier.unitPrice)}/{config.unitShort}
                        </span>

                        {!config.inStock ? (
                          <span className="h-[30px] px-2.5 rounded-lg bg-[#F1F3EE] text-[10.5px] font-semibold text-[#7A8470] inline-flex items-center">
                            Out
                          </span>
                        ) : selectedQty === 0 ? (
                          <button
                            id={`catering-add-${config.id}`}
                            type="button"
                            onClick={() => setItemQuantity(config.id, config.minOrderQty)}
                            className="h-[30px] px-3.5 rounded-[8px] bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#458B1C] text-[#1D540B] text-[11.5px] font-extrabold tracking-wide cursor-pointer transition-all"
                          >
                            ADD
                          </button>
                        ) : (
                          <div className="inline-flex items-center rounded-[8px] bg-[#357C16] text-white h-[30px] overflow-hidden">
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedQty - config.stepQty < config.minOrderQty) {
                                  setItemQuantity(config.id, 0);
                                } else {
                                  setItemQuantity(config.id, selectedQty - config.stepQty);
                                }
                              }}
                              aria-label={`Decrease quantity of ${config.displayName}`}
                              className="w-6.5 h-full flex items-center justify-center hover:bg-black/15 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <span className="px-1.5 text-[10.5px] font-bold tabular-nums whitespace-nowrap">
                              {formatBulkQty(selectedQty, config)}
                            </span>
                            <button
                              type="button"
                              disabled={isAtMax}
                              onClick={() =>
                                setItemQuantity(config.id, selectedQty + config.stepQty)
                              }
                              aria-label={`Increase quantity of ${config.displayName}`}
                              className="w-6.5 h-full flex items-center justify-center hover:bg-black/15 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Need Help Bar */}
      <CateringSupportStrip variant="main" />

      {/* Modals & Drawers */}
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

      <CateringRequirementUploadModal
        isOpen={isUploadOpen}
        currentFile={attachedFile}
        onSelectFile={handleSelectUploadedFile}
        onContinueToQuote={() => {
          setIsUploadOpen(false);
          onNavigate('catering-request-quote');
        }}
        onContinueToSupply={() => {
          setIsUploadOpen(false);
          onNavigate('catering-regular-supply');
        }}
        onClose={() => setIsUploadOpen(false)}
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
