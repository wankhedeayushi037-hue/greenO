import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Apple,
  ArrowRight,
  ArrowUpDown,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  Flower2,
  Heart,
  Home,
  LayoutGrid,
  Leaf,
  MapPin,
  Menu,
  Mic,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Star,
  User,
  X,
} from 'lucide-react';
import {
  calcDiscountPercent,
  CATEGORIES,
  formatInr,
  FRESH_PICKS_IDS_BY_CATEGORY,
  getProductsForCategory,
  GREENO_HEADER_LOGO,
  GROCERY_PRODUCTS,
  HOMEPAGE_MEDIA,
} from '../data/products';
import { useOptionalNotifications } from '../context/NotificationsContext';
import { AppRoute } from '../navigation/router';
import {
  CartItem,
  GroceryProduct,
  ProductCategory,
  SortOption,
} from '../types/grocery';
import { CartDrawer } from './CartDrawer';
import { MobileBottomBar, ScrollableScreen } from './layout/MobileLayout';
import { ProductDetailModal } from './ProductDetailModal';
import { executeProductSearch } from '../utils/productSearchEngine';

type PriceRangeFilter = 'all' | 'under-50' | '50-to-150' | 'above-150';
type WeightGroupFilter = 'all' | '500g' | '1kg' | 'dozen' | 'stems' | 'pieces';

export interface ActiveFilters {
  subcategory: string;
  priceRange: PriceRangeFilter;
  weightGroup: WeightGroupFilter;
  discountedOnly: boolean;
  inStockOnly: boolean;
}

export interface CategoryViewSnapshot {
  category: ProductCategory;
  searchQuery: string;
  sortOption: SortOption;
  appliedFilters: ActiveFilters;
  scrollTop: number;
}

interface CategoryPageProps {
  activeCategory: ProductCategory;
  cartItems: CartItem[];
  favoriteIds: string[];
  demoLocation: string;
  initialViewSnapshot?: CategoryViewSnapshot | null;
  onOpenProduct?: (productId: string, snapshot: CategoryViewSnapshot) => void;
  onOpenSearch?: (
    query: string,
    category: ProductCategory,
    snapshot: CategoryViewSnapshot
  ) => void;
  onSelectCategory: (category: ProductCategory) => void;
  onAddToCart: (productId: string, variantId: string, quantity: number) => void;
  onUpdateQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onToggleFavorite: (productId: string) => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
}

const DEFAULT_FILTERS: ActiveFilters = {
  subcategory: 'All',
  priceRange: 'all',
  weightGroup: 'all',
  discountedOnly: false,
  inStockOnly: false,
};

interface CategoryConfig {
  heading: string;
  searchPlaceholder: string;
  freshPicksSubtitle: string;
  subcategories: string[];
}

const CATEGORY_CONFIG: Record<ProductCategory, CategoryConfig> = {
  Fruits: {
    heading: 'Fruits',
    searchPlaceholder: 'Search fruits, veggies & more',
    freshPicksSubtitle: 'Handpicked fruits, fresh & seasonal',
    subcategories: ['All', 'Apples', 'Bananas', 'Mangoes', 'Grapes', 'Citrus'],
  },
  Vegetables: {
    heading: 'Vegetables',
    searchPlaceholder: 'Search fruits, veggies & more',
    freshPicksSubtitle: 'Farm fresh vegetables, handpicked for you',
    subcategories: ['All', 'Fruiting', 'Leafy', 'Root', 'Beans', 'Exotic'],
  },
  'Cut Veg': {
    heading: 'Cut Vegetables',
    searchPlaceholder: 'Search fresh produce, cut veg, flowers...',
    freshPicksSubtitle: 'Ready to cook, clean & hygienic',
    subcategories: ['All', 'Onion', 'Carrot', 'Capsicum', 'Cabbage', 'Mix Veg'],
  },
  Flowers: {
    heading: 'Flowers',
    searchPlaceholder: 'Search flowers, bouquets & more...',
    freshPicksSubtitle: 'Handpicked flowers, fresh & fragrant',
    subcategories: ['All', 'Roses', 'Marigold', 'Jasmine', 'Lily', 'Bouquets'],
  },
  All: {
    heading: 'All Products',
    searchPlaceholder: 'Search fresh produce, cut veg, flowers...',
    freshPicksSubtitle: 'Fruits, vegetables, cut veg, flowers & more',
    subcategories: ['All', 'Fruits', 'Vegetables', 'Cut Veg', 'Flowers'],
  },
};

const SORT_LABELS: Record<SortOption, string> = {
  recommended: 'Recommended',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  'discount-desc': 'Highest Discount',
  'name-asc': 'Name: A to Z',
};

function matchesWeightGroup(product: GroceryProduct, group: WeightGroupFilter): boolean {
  if (group === 'all') return true;
  const labels = product.variants.map((v) => v.label.toLowerCase());
  switch (group) {
    case '500g':
      return labels.some((l) => l.includes('500 g') || l.includes('250 g') || l.includes('100 g'));
    case '1kg':
      return labels.some((l) => l.includes('1 kg') || l.includes('2 kg'));
    case 'dozen':
      return labels.some((l) => l.includes('dozen') || l.includes('6 pcs'));
    case 'stems':
      return labels.some((l) => l.includes('stem') || l.includes('bouquet'));
    case 'pieces':
      return labels.some((l) => l.includes('pc') || l.includes('cut'));
    default:
      return true;
  }
}

function getCategoryTabIcon(cat: ProductCategory, isActive: boolean) {
  const cls = `w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#3F7E1C]'}`;
  switch (cat) {
    case 'Fruits':
      return <Apple className={cls} aria-hidden="true" />;
    case 'Vegetables':
      return <Sprout className={cls} aria-hidden="true" />;
    case 'Cut Veg':
      return <ShoppingBasket className={cls} aria-hidden="true" />;
    case 'Flowers':
      return <Flower2 className={cls} aria-hidden="true" />;
    case 'All':
      return <LayoutGrid className={cls} aria-hidden="true" />;
  }
}

function getSubcategoryChipIcon(label: string, isActive: boolean) {
  const cls = `w-3 h-3 shrink-0 ${isActive ? 'text-white' : 'text-[#4B8B20]'}`;
  if (label === 'All') return null;
  if (label === 'Fruits' || label === 'Apples' || label === 'Citrus') {
    return <Apple className={cls} aria-hidden="true" />;
  }
  if (label === 'Flowers' || label === 'Roses' || label === 'Jasmine' || label === 'Lily') {
    return <Flower2 className={cls} aria-hidden="true" />;
  }
  if (label === 'Cut Veg' || label === 'Mix Veg') {
    return <ShoppingBasket className={cls} aria-hidden="true" />;
  }
  if (label === 'Bouquets' || label === 'Marigold') {
    return <Sparkles className={cls} aria-hidden="true" />;
  }
  return <Sprout className={cls} aria-hidden="true" />;
}

export function CategoryPage({
  activeCategory,
  cartItems,
  favoriteIds,
  demoLocation,
  initialViewSnapshot = null,
  onOpenProduct,
  onOpenSearch,
  onSelectCategory,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onToggleFavorite,
  onNavigate,
}: CategoryPageProps) {
  const matchingSnapshot =
    initialViewSnapshot && initialViewSnapshot.category === activeCategory
      ? initialViewSnapshot
      : null;

  const [searchQuery, setSearchQuery] = useState(
    () => matchingSnapshot?.searchQuery ?? ''
  );
  const [voiceNotice, setVoiceNotice] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  const [sortOption, setSortOption] = useState<SortOption>(
    () => matchingSnapshot?.sortOption ?? 'recommended'
  );
  const [appliedFilters, setAppliedFilters] = useState<ActiveFilters>(
    () => matchingSnapshot?.appliedFilters ?? DEFAULT_FILTERS
  );
  const [draftFilters, setDraftFilters] = useState<ActiveFilters>(
    () => matchingSnapshot?.appliedFilters ?? DEFAULT_FILTERS
  );

  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Per-product selected pack/weight variant ID on grid cards
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});

  const [activeProduct, setActiveProduct] = useState<GroceryProduct | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLElement>(null);
  const freshPicksTrackRef = useRef<HTMLDivElement>(null);
  const catalogGridRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prevCategoryRef = useRef<ProductCategory>(activeCategory);
  const restoredSnapshotScrollRef = useRef(false);

  // Restore scrollTop cleanly when returning via Back from Product Details Page
  useEffect(() => {
    if (
      restoredSnapshotScrollRef.current ||
      !matchingSnapshot ||
      matchingSnapshot.scrollTop <= 0
    ) {
      return;
    }
    restoredSnapshotScrollRef.current = true;
    const targetTop = matchingSnapshot.scrollTop;
    const raf1 = window.requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = targetTop;
      }
      window.requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = targetTop;
        }
      });
    });
    return () => window.cancelAnimationFrame(raf1);
  }, [matchingSnapshot]);

  // Reset per-category search & filters cleanly only when actually switching categories
  useEffect(() => {
    if (prevCategoryRef.current === activeCategory) {
      return;
    }
    prevCategoryRef.current = activeCategory;
    setSearchQuery('');
    setVoiceNotice(false);
    setAppliedFilters(DEFAULT_FILTERS);
    setDraftFilters(DEFAULT_FILTERS);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    freshPicksTrackRef.current?.scrollTo({ left: 0, behavior: 'auto' });
  }, [activeCategory]);

  const handleProductClick = (product: GroceryProduct) => {
    if (onOpenProduct) {
      onOpenProduct(product.id, {
        category: activeCategory,
        searchQuery,
        sortOption,
        appliedFilters,
        scrollTop: scrollContainerRef.current?.scrollTop ?? 0,
      });
      return;
    }
    setActiveProduct(product);
  };

  const handleCategorySearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!onOpenSearch) return;
    onOpenSearch(searchQuery.trim(), activeCategory, {
      category: activeCategory,
      searchQuery,
      sortOption,
      appliedFilters,
      scrollTop: scrollContainerRef.current?.scrollTop ?? 0,
    });
  };

  const config = CATEGORY_CONFIG[activeCategory];

  const baseCategoryProducts = useMemo(
    () => getProductsForCategory(activeCategory),
    [activeCategory]
  );

  const freshPicksProducts = useMemo(() => {
    if (activeCategory === 'All') return [];
    const ids = FRESH_PICKS_IDS_BY_CATEGORY[activeCategory];
    return ids
      .map((id) => GROCERY_PRODUCTS.find((p) => p.id === id))
      .filter((p): p is GroceryProduct => Boolean(p));
  }, [activeCategory]);

  const unreadNotifCount = useOptionalNotifications()?.unreadCount ?? 0;

  // Shared live cart metrics (never hardcoded)
  const { totalCartCount, cartSubtotal } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const item of cartItems) {
      const product = GROCERY_PRODUCTS.find((p) => p.id === item.productId);
      if (!product) continue;
      const variant =
        product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
      const unitPrice = variant?.price ?? product.price;
      count += item.quantity;
      subtotal += unitPrice * item.quantity;
    }
    return { totalCartCount: count, cartSubtotal: subtotal };
  }, [cartItems]);

  const getActiveVariant = (product: GroceryProduct) => {
    const selectedId = selectedVariantByProduct[product.id];
    return (
      product.variants.find((v) => v.id === selectedId) ?? product.variants[0]
    );
  };

  const getVariantQty = (productId: string, variantId: string): number => {
    return (
      cartItems.find(
        (item) => item.productId === productId && item.variantId === variantId
      )?.quantity ?? 0
    );
  };

  const filterAndSortList = (
    list: GroceryProduct[],
    filters: ActiveFilters,
    query: string,
    sort: SortOption
  ): GroceryProduct[] => {
    const q = query.trim();
    const matchedByQuery = q
      ? new Map(
          executeProductSearch(q, list).matches.map((m) => [m.product.id, m.score])
        )
      : null;

    const filtered = list.filter((product) => {
      if (matchedByQuery && !matchedByQuery.has(product.id)) {
        return false;
      }

      if (filters.subcategory !== 'All') {
        if (activeCategory === 'All') {
          if (product.category !== filters.subcategory) return false;
        } else if (product.subcategory !== filters.subcategory) {
          return false;
        }
      }

      const activeVar = getActiveVariant(product);
      const price = activeVar?.price ?? product.price;
      const origPrice = activeVar?.originalPrice ?? product.originalPrice;

      if (filters.priceRange === 'under-50' && price >= 50) return false;
      if (filters.priceRange === '50-to-150' && (price < 50 || price > 150)) {
        return false;
      }
      if (filters.priceRange === 'above-150' && price <= 150) return false;

      if (!matchesWeightGroup(product, filters.weightGroup)) return false;

      if (filters.discountedOnly) {
        if (!origPrice || origPrice <= price) return false;
      }

      if (filters.inStockOnly && product.inStock === false) return false;

      return true;
    });

    const sorted = [...filtered];
    switch (sort) {
      case 'price-asc':
        sorted.sort((a, b) => {
          const pa = getActiveVariant(a)?.price ?? a.price;
          const pb = getActiveVariant(b)?.price ?? b.price;
          return pa - pb;
        });
        break;
      case 'price-desc':
        sorted.sort((a, b) => {
          const pa = getActiveVariant(a)?.price ?? a.price;
          const pb = getActiveVariant(b)?.price ?? b.price;
          return pb - pa;
        });
        break;
      case 'discount-desc':
        sorted.sort((a, b) => {
          const va = getActiveVariant(a);
          const vb = getActiveVariant(b);
          const da = calcDiscountPercent(va?.price ?? a.price, va?.originalPrice ?? a.originalPrice) ?? 0;
          const db = calcDiscountPercent(vb?.price ?? b.price, vb?.originalPrice ?? b.originalPrice) ?? 0;
          return db - da;
        });
        break;
      case 'name-asc':
        sorted.sort((a, b) =>
          (a.categoryDisplayName ?? a.name).localeCompare(
            b.categoryDisplayName ?? b.name
          )
        );
        break;
      case 'recommended':
      default:
        sorted.sort((a, b) => a.featuredRank - b.featuredRank);
        break;
    }
    return sorted;
  };

  const displayedProducts = useMemo(
    () =>
      filterAndSortList(
        baseCategoryProducts,
        appliedFilters,
        searchQuery,
        sortOption
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      baseCategoryProducts,
      appliedFilters,
      searchQuery,
      sortOption,
      selectedVariantByProduct,
      activeCategory,
    ]
  );

  const draftPreviewCount = useMemo(
    () =>
      filterAndSortList(
        baseCategoryProducts,
        draftFilters,
        searchQuery,
        sortOption
      ).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      baseCategoryProducts,
      draftFilters,
      searchQuery,
      sortOption,
      selectedVariantByProduct,
      activeCategory,
    ]
  );

  const activeFilterCount =
    (appliedFilters.subcategory !== 'All' ? 1 : 0) +
    (appliedFilters.priceRange !== 'all' ? 1 : 0) +
    (appliedFilters.weightGroup !== 'all' ? 1 : 0) +
    (appliedFilters.discountedOnly ? 1 : 0) +
    (appliedFilters.inStockOnly ? 1 : 0);

  const hasMoreSubcategoryItems = useMemo(
    () => baseCategoryProducts.some((p) => p.subcategory === 'More'),
    [baseCategoryProducts]
  );

  const openFilterSheet = () => {
    setDraftFilters(appliedFilters);
    setIsFilterOpen(true);
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSortOption('recommended');
    setAppliedFilters(DEFAULT_FILTERS);
    setDraftFilters(DEFAULT_FILTERS);
  };

  const scrollFreshPicksRight = () => {
    freshPicksTrackRef.current?.scrollBy({ left: 160, behavior: 'smooth' });
  };

  return (
    <div className="relative h-full min-h-0 w-full bg-white text-[#141F0A]">
      <ScrollableScreen
        id={`category-screen-${activeCategory.toLowerCase().replace(/\s+/g, '-')}`}
        ariaLabel={`greenO ${config.heading} Category`}
        scrollRef={scrollContainerRef}
        className="bg-white text-[#141F0A]"
        header={
          <header className="shrink-0 z-30 bg-white border-b border-[#EEF2E9] pt-[env(safe-area-inset-top)]">
            {/* Compact Top App Header */}
            <div className="h-[48px] px-3 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  id="cat-header-menu-btn"
                  type="button"
                  onClick={() => onNavigate('menu')}
                  aria-label="Open menu"
                  className="w-[38px] h-[38px] flex items-center justify-center rounded-full text-[#245A10] hover:bg-[#F3F8EC] active:scale-95 transition-transform cursor-pointer"
                >
                  <Menu className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  id="cat-header-logo-btn"
                  type="button"
                  onClick={() => onNavigate('shop')}
                  aria-label="Return to greenO Home"
                  className="h-[34px] shrink-0 flex items-center cursor-pointer"
                >
                  {!logoImgFailed ? (
                    <img
                      src={GREENO_HEADER_LOGO}
                      alt="greenO"
                      loading="eager"
                      fetchPriority="high"
                      onError={() => setLogoImgFailed(true)}
                      className="h-[31px] w-auto object-contain select-none"
                    />
                  ) : (
                    <span className="font-display text-lg font-bold text-[#3D7E1C]">
                      greenO
                    </span>
                  )}
                </button>
              </div>

              {/* Delivery Location Trigger */}
              <button
                id="cat-header-location-btn"
                type="button"
                onClick={() => onNavigate('location')}
                aria-label={`Deliver to ${demoLocation}, change location`}
                className="h-[34px] max-w-[144px] px-2.5 rounded-full bg-[#F7FAF3] border border-[#E5ECE0] flex items-center gap-1.5 hover:border-[#B6D39A] active:scale-[0.98] transition-all cursor-pointer shrink min-w-0"
              >
                <MapPin
                  className="w-3.5 h-3.5 text-[#498B1E] shrink-0 fill-[#498B1E]/15"
                  aria-hidden="true"
                />
                <span className="flex flex-col items-start min-w-0 leading-none">
                  <span className="text-[8.5px] text-[#66725B] font-medium leading-tight">
                    Deliver to
                  </span>
                  <span className="text-[11px] font-bold text-[#141F0A] leading-tight truncate max-w-[82px]">
                    {demoLocation}
                  </span>
                </span>
                <ChevronDown
                  className="w-3 h-3 text-[#2B3A1D] shrink-0"
                  aria-hidden="true"
                />
              </button>

              {/* Notifications + Live Cart Count */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  id="cat-header-notifications-btn"
                  type="button"
                  onClick={() => onNavigate('notifications')}
                  aria-label={
                    unreadNotifCount > 0
                      ? `Notifications (${unreadNotifCount} unread)`
                      : 'Notifications'
                  }
                  className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] hover:bg-[#EFF6E6] active:scale-95 transition-transform cursor-pointer"
                >
                  <Bell className="w-[17px] h-[17px]" aria-hidden="true" />
                  {unreadNotifCount > 0 && (
                    <span
                      id="cat-header-notifications-badge"
                      className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E53935] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
                    >
                      {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                    </span>
                  )}
                </button>

                <button
                  id="cat-header-cart-btn"
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  aria-label={`Open cart with ${totalCartCount} items`}
                  className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] hover:bg-[#EFF6E6] active:scale-95 transition-transform cursor-pointer"
                >
                  <ShoppingCart className="w-[17px] h-[17px]" aria-hidden="true" />
                  {totalCartCount > 0 && (
                    <span
                      id="cat-header-cart-badge"
                      className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#2F7514] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
                    >
                      {totalCartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Category-Aware Instant Search Bar connected to /search */}
            <div className="px-3 pb-1.5 pt-0.5 bg-white">
              <form
                onSubmit={handleCategorySearchSubmit}
                role="search"
                aria-label={`Search within ${config.heading}`}
                className="h-[36px] rounded-full bg-[#F9FBF7] border border-[#E2E9DA] px-3 flex items-center gap-2 focus-within:border-[#4B8B20] focus-within:bg-white transition-colors"
              >
                <button
                  id="category-search-submit-btn"
                  type="submit"
                  aria-label="Open Search Results"
                  className="text-[#3F7C1C] shrink-0 cursor-pointer flex items-center justify-center"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  ref={searchInputRef}
                  id="category-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (voiceNotice) setVoiceNotice(false);
                  }}
                  placeholder={config.searchPlaceholder}
                  aria-label={config.searchPlaceholder}
                  className="w-full min-w-0 bg-transparent text-[12.5px] text-[#141F0A] placeholder:text-[#75806B] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear category search"
                    className="w-7 h-7 flex items-center justify-center rounded-full text-[#5A674C] hover:bg-[#EAF3DF] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  id="category-voice-search-btn"
                  type="button"
                  onClick={() => {
                    setVoiceNotice((prev) => !prev);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Voice search"
                  className="w-7 h-7 flex items-center justify-center rounded-full text-[#498B1E] hover:bg-[#EAF3DF] active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              {voiceNotice && (
                <div
                  role="status"
                  className="mt-1.5 px-3 py-1 rounded-lg bg-[#F2F8EA] border border-[#DCE8CD] flex items-center justify-between gap-2 text-[11px] text-[#285A12]"
                >
                  <span>
                    Type any item name or pack size above to filter {config.heading.toLowerCase()} instantly.
                  </span>
                  <button
                    type="button"
                    onClick={() => setVoiceNotice(false)}
                    className="font-semibold underline shrink-0 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>

            {/* 5 Category Tabs Strip (Fruits, Vegetables, Cut Veg, Flowers, All) */}
            <nav
              aria-label="Product Categories"
              className="px-3 pb-2 pt-0.5 flex items-center gap-1 min-[390px]:gap-1.5 overflow-x-auto no-scrollbar bg-white"
            >
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    id={`category-tab-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    aria-pressed={isActive}
                    className={`h-[29px] px-2 min-[405px]:px-2.5 rounded-full text-[10.5px] min-[405px]:text-[11.5px] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#589C23] to-[#2F7514] text-white font-semibold shadow-[0_2px_6px_rgba(47,117,20,0.22)]'
                        : 'bg-[#FAFDF8] hover:bg-[#EFF7E4] border border-[#E2EBD8] text-[#1D2D0E] font-medium'
                    }`}
                  >
                    {getCategoryTabIcon(cat, isActive)}
                    <span>{cat}</span>
                  </button>
                );
              })}
            </nav>
          </header>
        }
        footer={
          <div className="shrink-0 sticky bottom-0 z-30 bg-transparent">
            {/* Floating View Cart Bar — only visible when cart contains items */}
            {totalCartCount > 0 && (
              <div className="px-3 pb-1.5 pt-1 bg-gradient-to-t from-white via-white/95 to-transparent">
                <div
                  id="floating-view-cart-bar"
                  role="region"
                  aria-label="Shopping basket summary"
                  className="rounded-[14px] bg-gradient-to-r from-[#2D6E12] via-[#3B821A] to-[#27600E] px-3 py-2 flex items-center justify-between gap-2 text-white shadow-[0_4px_14px_rgba(39,96,14,0.28)]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4 text-white" aria-hidden="true" />
                    </div>
                    <p className="text-[12.5px] font-bold tracking-tight tabular-nums truncate">
                      {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} &bull;{' '}
                      {formatInr(cartSubtotal)}
                    </p>
                  </div>

                  <button
                    id="floating-view-cart-btn"
                    type="button"
                    onClick={() => setIsCartOpen(true)}
                    className="h-[30px] px-3 rounded-full bg-white hover:bg-[#F4FAED] active:scale-95 text-[#1B490A] text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-transform cursor-pointer shadow-sm"
                  >
                    <span>View Cart</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Fixed Mobile Bottom Navigation (Categories highlighted active) */}
            <MobileBottomBar
              ariaLabel="Primary Shop Navigation"
              className="bg-white border-t border-[#E9EFE2]"
            >
              <button
                id="cat-nav-home-btn"
                type="button"
                onClick={() => onNavigate('shop')}
                className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
              >
                <Home className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] font-medium mt-0.5">Home</span>
              </button>

              <button
                id="cat-nav-categories-btn"
                type="button"
                onClick={() => {
                  if (activeCategory !== 'All') {
                    onSelectCategory('All');
                  } else {
                    scrollContainerRef.current?.scrollTo({
                      top: 0,
                      behavior: 'smooth',
                    });
                  }
                }}
                aria-current="page"
                className="min-h-[44px] flex flex-col items-center justify-center cursor-pointer"
              >
                <span className="px-4 py-1 rounded-full bg-[#EAF5DE] text-[#245D0E] flex flex-col items-center justify-center">
                  <LayoutGrid
                    className="w-[18px] h-[18px] fill-[#3E861D]/20 text-[#245D0E]"
                    aria-hidden="true"
                  />
                  <span className="text-[10px] font-bold leading-tight mt-0.5">
                    Categories
                  </span>
                </span>
              </button>

              <button
                id="cat-nav-orders-btn"
                type="button"
                onClick={() => onNavigate('orders')}
                className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
              >
                <Package className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] font-medium mt-0.5">Orders</span>
              </button>

              <button
                id="cat-nav-account-btn"
                type="button"
                onClick={() => onNavigate('account')}
                className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
              >
                <User className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] font-medium mt-0.5">Account</span>
              </button>
            </MobileBottomBar>
          </div>
        }
      >
        <div className="pb-3.5">
          {/* 1. Promotional Banner: Today's Fresh Picks OR Explore All Products */}
          {!searchQuery.trim() && (
            <section
              aria-label={
                activeCategory === 'All'
                  ? 'Explore All Products'
                  : "Today's Fresh Picks"
              }
              className="px-3 pt-2.5"
            >
              {activeCategory === 'All' ? (
                /* Explore All Products Hero Banner */
                <div className="rounded-[16px] bg-gradient-to-r from-[#E6F3DB] via-[#F2F9EC] to-[#E5F2DA] border border-[#DCE8CE] px-3 py-2.5 flex items-center justify-between gap-2 overflow-hidden">
                  <div className="min-w-0 max-w-[44%] shrink-0">
                    <div className="flex items-start gap-1">
                      <h2 className="font-sans text-[16px] min-[390px]:text-[17.5px] font-extrabold text-[#122008] leading-[1.12] tracking-tight">
                        Explore All Products
                      </h2>
                      <Leaf
                        className="w-4 h-4 text-[#4B8B20] fill-[#4B8B20] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 text-[10px] min-[390px]:text-[11px] text-[#3E4C31] leading-[1.25]">
                      {config.freshPicksSubtitle}
                    </p>
                  </div>

                  <div className="flex-1 min-w-0 flex items-center justify-end gap-1">
                    <div className="w-[122px] min-[380px]:w-[144px] min-[410px]:w-[156px] aspect-[16/10] shrink-0 flex items-center justify-center">
                      <img
                        src={HOMEPAGE_MEDIA.exploreAllBannerBasket}
                        alt="Woven harvest basket overflowing with fruits, vegetables, cut produce, and flowers"
                        loading="eager"
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <button
                      id="explore-all-scroll-btn"
                      type="button"
                      onClick={() =>
                        catalogGridRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        })
                      }
                      aria-label="Jump to all products catalog"
                      className="w-7 h-7 rounded-full bg-white hover:bg-[#F3F8EC] active:scale-90 border border-[#DDE7D2] shadow-sm flex items-center justify-center text-[#1F3A0D] shrink-0 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Today's Fresh Picks Category Banner with Scrollable Featured Carousel */
                <div className="rounded-[16px] bg-gradient-to-r from-[#EBF6DF] via-[#F2F9EA] to-[#E6F3D9] border border-[#DCE8CE] p-2.5 flex items-center gap-2 overflow-hidden">
                  {/* Left Editorial Banner Intro */}
                  <div className="w-[96px] min-[375px]:w-[104px] min-[400px]:w-[112px] shrink-0">
                    <div className="flex items-start gap-1">
                      <h2 className="font-sans text-[14.5px] min-[390px]:text-[16px] font-extrabold text-[#122008] leading-[1.12] tracking-tight">
                        Today&apos;s Fresh Picks
                      </h2>
                      <Leaf
                        className="w-3.5 h-3.5 text-[#4B8B20] fill-[#4B8B20] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 text-[9.5px] min-[390px]:text-[10px] text-[#3E4C31] leading-[1.25]">
                      {config.freshPicksSubtitle}
                    </p>
                  </div>

                  {/* Right Scrollable Featured Mini-Cards */}
                  <div className="flex-1 min-w-0 relative flex items-center gap-1">
                    <div
                      ref={freshPicksTrackRef}
                      className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto no-scrollbar snap-x py-0.5"
                    >
                      {freshPicksProducts.map((product) => {
                        const defaultVariant = product.variants[0];
                        const unitPrice = defaultVariant?.price ?? product.price;
                        const origPrice =
                          defaultVariant?.originalPrice ?? product.originalPrice;
                        const discountPct = calcDiscountPercent(unitPrice, origPrice);
                        const qty = getVariantQty(
                          product.id,
                          defaultVariant?.id ?? 'default'
                        );

                        return (
                          <article
                            key={`pick-${product.id}`}
                            data-fresh-pick={product.id}
                            className="w-[82px] min-[390px]:w-[86px] shrink-0 snap-start bg-white rounded-[10px] border border-[#E6EEE0] shadow-[0_1px_2px_rgba(20,31,10,0.04)] p-1 flex flex-col justify-between"
                          >
                            <div>
                              <div className="h-[13px] mb-0.5 flex items-center">
                                {discountPct !== null ? (
                                  <span className="inline-block rounded-[4px] bg-[#FFEBE4] px-1 py-[0.5px] text-[7.5px] font-extrabold text-[#D8491C] leading-tight tabular-nums whitespace-nowrap">
                                    {discountPct}% OFF
                                  </span>
                                ) : null}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleProductClick(product)}
                                aria-label={`Inspect ${product.name}`}
                                className="block w-full aspect-[4/3] bg-white rounded overflow-hidden cursor-pointer"
                              >
                                {product.image ? (
                                  <img
                                    src={product.image}
                                    alt={product.name}
                                    loading="eager"
                                    fetchPriority="high"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-[#F5F9EE] flex items-center justify-center text-[#3D7E1C]">
                                    <Leaf className="w-4 h-4" aria-hidden="true" />
                                  </div>
                                )}
                              </button>
                            </div>

                            <div className="mt-1">
                              <button
                                type="button"
                                onClick={() => handleProductClick(product)}
                                className="block w-full text-left cursor-pointer"
                              >
                                <h3 className="text-[9.5px] font-bold text-[#141F0A] leading-tight truncate">
                                  {product.name}
                                </h3>
                              </button>
                              <p className="text-[8.5px] text-[#66725B] leading-tight truncate">
                                {defaultVariant?.label ?? product.unit}
                              </p>

                              <div className="mt-1 flex items-center justify-between gap-1">
                                <span className="text-[10.5px] font-extrabold text-[#111D07] tabular-nums leading-none">
                                  {formatInr(unitPrice)}
                                </span>

                                {qty > 0 ? (
                                  <div className="h-[19px] rounded-full bg-[#2F7514] text-white flex items-center px-1 gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateQuantity(
                                          product.id,
                                          defaultVariant?.id ?? 'default',
                                          -1
                                        )
                                      }
                                      aria-label={`Remove one ${product.name}`}
                                      className="w-3.5 h-3.5 flex items-center justify-center cursor-pointer"
                                    >
                                      <Minus className="w-2.5 h-2.5" aria-hidden="true" />
                                    </button>
                                    <span className="text-[8.5px] font-bold tabular-nums">
                                      {qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateQuantity(
                                          product.id,
                                          defaultVariant?.id ?? 'default',
                                          1
                                        )
                                      }
                                      aria-label={`Add one more ${product.name}`}
                                      className="w-3.5 h-3.5 flex items-center justify-center cursor-pointer"
                                    >
                                      <Plus className="w-2.5 h-2.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAddToCart(
                                        product.id,
                                        defaultVariant?.id ?? 'default',
                                        1
                                      )
                                    }
                                    aria-label={`Quick add ${product.name}`}
                                    className="h-[19px] px-1.5 rounded-full bg-[#3A8418] hover:bg-[#2B6810] active:scale-95 text-white text-[8px] font-bold tracking-wide cursor-pointer shrink-0 whitespace-nowrap"
                                  >
                                    ADD
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* Right Scroll Affordance Arrow */}
                    <button
                      id="fresh-picks-scroll-next-btn"
                      type="button"
                      onClick={scrollFreshPicksRight}
                      aria-label="Scroll featured picks right"
                      className="w-6 h-6 rounded-full bg-white hover:bg-[#F3F8EC] active:scale-90 border border-[#DDE7D2] shadow-sm flex items-center justify-center text-[#1F3A0D] shrink-0 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 2. Section Heading (Live Count) + Sort & Filter Bar + Subcategory Chips */}
          <section
            ref={catalogGridRef}
            aria-label={`${config.heading} Catalog`}
            className="px-3 pt-3"
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 min-w-0">
                <span
                  className="w-[3.5px] h-[17px] rounded-full bg-[#4B8B20] shrink-0"
                  aria-hidden="true"
                />
                <h1 className="font-sans text-[15px] min-[360px]:text-[17px] min-[390px]:text-[18px] font-extrabold text-[#111D07] tracking-tight truncate">
                  {config.heading}
                </h1>
                <span
                  id="category-item-count"
                  className="text-[10.5px] min-[360px]:text-[11.5px] font-medium text-[#5A674F] tabular-nums shrink-0 whitespace-nowrap"
                >
                  ({displayedProducts.length}{' '}
                  {displayedProducts.length === 1 ? 'item' : 'items'})
                </span>
              </div>

              {/* Sort & Filter Controls */}
              <div className="flex items-center gap-1.5 shrink-0 text-[12px] font-semibold text-[#18270B]">
                <button
                  id="category-sort-btn"
                  type="button"
                  onClick={() => setIsSortOpen(true)}
                  aria-label="Sort products"
                  className={`min-h-[34px] px-1.5 rounded-lg inline-flex items-center gap-1 hover:bg-[#F3F8EC] active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                    sortOption !== 'recommended' ? 'text-[#2F7514]' : ''
                  }`}
                >
                  <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sort</span>
                </button>

                <span className="text-[#CBD4C1]" aria-hidden="true">
                  |
                </span>

                <button
                  id="category-filter-btn"
                  type="button"
                  onClick={openFilterSheet}
                  aria-label="Filter products"
                  className={`min-h-[34px] px-1.5 rounded-lg inline-flex items-center gap-1 hover:bg-[#F3F8EC] active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                    activeFilterCount > 0 ? 'text-[#2F7514]' : ''
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Filter</span>
                  {activeFilterCount > 0 && (
                    <span className="ml-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#2F7514] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Horizontally Scrollable Subcategory Chips */}
            <div
              role="region"
              aria-label="Subcategory filters"
              className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            >
              {config.subcategories.map((sub) => {
                const isActive = appliedFilters.subcategory === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() =>
                      setAppliedFilters((prev) => ({
                        ...prev,
                        subcategory: sub,
                      }))
                    }
                    aria-pressed={isActive}
                    className={`h-[29px] px-2.5 rounded-full text-[11px] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                      isActive
                        ? 'bg-[#2F7514] text-white font-semibold shadow-xs'
                        : 'bg-white hover:bg-[#F4FAED] border border-[#E1EAD6] text-[#1D2D0E] font-medium'
                    }`}
                  >
                    {getSubcategoryChipIcon(sub, isActive)}
                    <span>{sub}</span>
                  </button>
                );
              })}

              {/* "More v" chip: filters to extra 'More' items when available or opens full Filter bottom sheet */}
              <button
                id="subcategory-more-btn"
                type="button"
                onClick={() => {
                  if (
                    hasMoreSubcategoryItems &&
                    appliedFilters.subcategory !== 'More'
                  ) {
                    setAppliedFilters((prev) => ({
                      ...prev,
                      subcategory: 'More',
                    }));
                  } else {
                    openFilterSheet();
                  }
                }}
                aria-pressed={appliedFilters.subcategory === 'More'}
                className={`h-[29px] px-2.5 rounded-full text-[11px] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  appliedFilters.subcategory === 'More'
                    ? 'bg-[#2F7514] text-white font-semibold'
                    : 'bg-white hover:bg-[#F4FAED] border border-[#E1EAD6] text-[#1D2D0E] font-medium'
                }`}
              >
                <span>More</span>
                <ChevronDown className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>

            {/* Active Sort / Filter Reset Strip when filters or search are narrowed */}
            {(activeFilterCount > 0 ||
              sortOption !== 'recommended' ||
              searchQuery.trim().length > 0) && (
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#455139] bg-[#F7FAF3] border border-[#E6EEE0] rounded-lg px-2.5 py-1.5">
                <span className="truncate">
                  {searchQuery.trim()
                    ? `Search: "${searchQuery.trim()}"`
                    : `Sorted by ${SORT_LABELS[sortOption]}`}
                  {activeFilterCount > 0
                    ? ` · ${activeFilterCount} filter${activeFilterCount > 1 ? 's' : ''} active`
                    : ''}
                </span>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-bold text-[#2F7514] hover:underline shrink-0 cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}

            {/* 3. Two-Column Product Card Grid or Empty State */}
            {displayedProducts.length === 0 ? (
              <div
                id="category-empty-state"
                className="mt-4 rounded-2xl bg-[#FAFDF8] border border-[#EAEFE4] p-6 text-center"
              >
                <div className="w-11 h-11 rounded-full bg-[#EAF5DE] text-[#2F7514] mx-auto flex items-center justify-center mb-2.5">
                  <Search className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-[15px] font-bold text-[#141F0A]">
                  No matching items in {config.heading}
                </h2>
                <p className="mt-1 text-xs text-[#66725B] max-w-[260px] mx-auto">
                  Try clearing active filters, changing your subcategory, or searching across All Products.
                </p>
                <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="h-[36px] px-4 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-semibold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                  {activeCategory !== 'All' && (
                    <button
                      type="button"
                      onClick={() => onSelectCategory('All')}
                      className="h-[36px] px-4 rounded-full bg-white border border-[#D4E2C4] text-[#22580E] text-xs font-semibold cursor-pointer"
                    >
                      Browse All Products
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                id="category-product-grid"
                className="mt-2.5 grid grid-cols-2 gap-2.5"
              >
                {displayedProducts.map((product, index) => {
                  const activeVariant = getActiveVariant(product);
                  const variantId = activeVariant?.id ?? 'default';
                  const unitPrice = activeVariant?.price ?? product.price;
                  const origPrice =
                    activeVariant?.originalPrice ?? product.originalPrice;
                  const discountPct = calcDiscountPercent(unitPrice, origPrice);
                  const qty = getVariantQty(product.id, variantId);
                  const isFav = favoriteIds.includes(product.id);
                  const isEager = index < 4;
                  const isCutVegPack = product.category === 'Cut Veg';
                  const titleText = product.categoryDisplayName ?? product.name;

                  return (
                    <article
                      key={product.id}
                      data-product-card={product.id}
                      className="bg-white rounded-[14px] border border-[#EAEFE4] shadow-[0_1px_3px_rgba(20,31,10,0.04)] p-2 flex flex-col justify-between min-w-0"
                    >
                      {/* Top Row: Optional Single Badge + Wishlist Heart */}
                      <div>
                        <div className="flex items-center justify-between gap-1 min-h-[24px]">
                          <div className="min-w-0">
                            {discountPct !== null ? (
                              <span className="inline-flex items-center gap-0.5 rounded-[5px] bg-[#FFF0EB] px-1.5 py-[2px] text-[9.5px] font-bold text-[#D8491C] leading-none tabular-nums whitespace-nowrap">
                                <Flame
                                  className="w-2.5 h-2.5 fill-[#F05A28] text-[#F05A28]"
                                  aria-hidden="true"
                                />
                                <span>{discountPct}% OFF</span>
                              </span>
                            ) : product.badgeType === 'bestseller' ? (
                              <span className="inline-flex items-center gap-0.5 rounded-[5px] bg-[#FFF6DA] px-1.5 py-[2px] text-[9.5px] font-bold text-[#9C6200] leading-none whitespace-nowrap">
                                <Star
                                  className="w-2.5 h-2.5 fill-[#F4B400] text-[#F4B400]"
                                  aria-hidden="true"
                                />
                                <span>Best Seller</span>
                              </span>
                            ) : null}
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleFavorite(product.id)}
                            aria-label={
                              isFav
                                ? `Remove ${titleText} from favorites`
                                : `Add ${titleText} to favorites`
                            }
                            aria-pressed={isFav}
                            className="w-7 h-7 -mr-1 -mt-0.5 rounded-full flex items-center justify-center text-[#5A674C] hover:bg-[#F3F8EC] active:scale-90 transition-all cursor-pointer shrink-0"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                isFav
                                  ? 'fill-[#E53935] text-[#E53935]'
                                  : 'text-[#4D5841]'
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {/* Product Image Area */}
                        <button
                          type="button"
                          onClick={() => handleProductClick(product)}
                          aria-label={`View details for ${titleText}`}
                          className="mt-0.5 block w-full aspect-[4/3] bg-white rounded-lg overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2F7514]"
                        >
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={isCutVegPack ? `${titleText} in greenO transparent pack` : titleText}
                              loading={isEager ? 'eager' : 'lazy'}
                              decoding="async"
                              fetchPriority={isEager ? 'high' : 'auto'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#F5F9EE] flex items-center justify-center text-[#3D7E1C]">
                              <Leaf className="w-6 h-6" aria-hidden="true" />
                            </div>
                          )}
                        </button>
                      </div>

                      {/* Title, Short Tagline, Variant Dropdown, Price & ADD */}
                      <div className="mt-1.5">
                        <button
                          type="button"
                          onClick={() => handleProductClick(product)}
                          className="block w-full text-left cursor-pointer"
                        >
                          <h2 className="font-sans text-[12.5px] min-[390px]:text-[13.5px] font-bold text-[#111D07] leading-[1.2] line-clamp-2">
                            {titleText}
                          </h2>
                        </button>

                        <p className="mt-0.5 text-[10px] min-[390px]:text-[10.5px] text-[#5B674F] leading-tight truncate">
                          {product.shortTagline ?? product.harvestNote}
                        </p>

                        {/* Interactive Weight / Pack Variant Selector */}
                        <div className="mt-1.5">
                          <div className="relative inline-flex items-center max-w-full">
                            <select
                              aria-label={`Select pack weight for ${titleText}`}
                              value={variantId}
                              onChange={(e) =>
                                setSelectedVariantByProduct((prev) => ({
                                  ...prev,
                                  [product.id]: e.target.value,
                                }))
                              }
                              className="appearance-none bg-[#F1F5E8] hover:bg-[#E7EED8] border border-[#DFE8CE] rounded-[6px] pl-2 pr-5 py-[2.5px] text-[10.5px] font-semibold text-[#18270B] focus:outline-none focus:border-[#4B8B20] cursor-pointer max-w-full truncate"
                            >
                              {product.variants.map((variant) => (
                                <option key={variant.id} value={variant.id}>
                                  {variant.label}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              className="pointer-events-none absolute right-1.5 w-3 h-3 text-[#2B3A1D]"
                              aria-hidden="true"
                            />
                          </div>
                        </div>

                        {/* Price + ADD / Stepper Controls */}
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <div className="min-w-0 flex items-baseline gap-1 flex-wrap leading-none">
                            <span className="text-[14px] min-[390px]:text-[14.5px] font-extrabold text-[#111D07] tabular-nums">
                              {formatInr(unitPrice)}
                            </span>
                            {origPrice && origPrice > unitPrice && (
                              <span className="text-[10px] text-[#8D9685] line-through tabular-nums">
                                {formatInr(origPrice)}
                              </span>
                            )}
                          </div>

                          {qty > 0 ? (
                            <div
                              className="h-[30px] min-w-[74px] rounded-[8px] bg-[#2F7514] text-white flex items-center justify-between px-1 shrink-0"
                              aria-label={`${titleText} quantity controls`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(product.id, variantId, -1)
                                }
                                aria-label={`Remove one ${titleText}`}
                                className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/15 active:scale-90 transition-transform cursor-pointer"
                              >
                                <Minus className="w-3 h-3" aria-hidden="true" />
                              </button>
                              <span className="text-[11px] font-bold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(product.id, variantId, 1)
                                }
                                aria-label={`Add one more ${titleText}`}
                                className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/15 active:scale-90 transition-transform cursor-pointer"
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddToCart(product.id, variantId, 1)}
                              aria-label={`Add ${titleText} to cart`}
                              className={`h-[30px] px-2.5 rounded-[8px] text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap ${
                                activeCategory === 'All'
                                  ? 'bg-[#388017] hover:bg-[#2B6810] text-white'
                                  : 'bg-[#EDF6E2] hover:bg-[#DFEFCE] border border-[#D4E6BF] text-[#22580E]'
                              }`}
                            >
                              {activeCategory !== 'All' && (
                                <ShoppingCart
                                  className="w-3 h-3 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>ADD +</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </ScrollableScreen>

      {/* Sort Bottom Sheet */}
      {isSortOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-[#18210B]/50 animate-screen-enter"
          role="dialog"
          aria-modal="true"
          aria-label="Sort Products"
          onClick={() => setIsSortOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl border-t border-[#DCE6D0] shadow-2xl pb-[max(16px,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-[#D6DFCA] rounded-full mx-auto mt-2.5 mb-2" />
            <div className="px-4 pb-2.5 border-b border-[#EEF2E9] flex items-center justify-between">
              <h2 className="font-sans text-[15px] font-bold text-[#141F0A]">
                Sort by
              </h2>
              <button
                type="button"
                onClick={() => setIsSortOpen(false)}
                aria-label="Close sort options"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5A674C] hover:bg-[#F3F8EC] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3 space-y-1">
              {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => {
                const selected = sortOption === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setSortOption(option);
                      setIsSortOpen(false);
                    }}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-[13px] transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EEF6E4] text-[#22580E] font-bold'
                        : 'text-[#1D2D0E] hover:bg-[#FAFDF8] font-medium'
                    }`}
                  >
                    <span>{SORT_LABELS[option]}</span>
                    {selected && (
                      <Check className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Filter Bottom Sheet */}
      {isFilterOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-[#18210B]/50 animate-screen-enter"
          role="dialog"
          aria-modal="true"
          aria-label="Filter Products"
          onClick={() => setIsFilterOpen(false)}
        >
          <div
            className="w-full max-h-[82%] bg-white rounded-t-3xl border-t border-[#DCE6D0] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-[#D6DFCA] rounded-full mx-auto mt-2.5 shrink-0" />
            <div className="px-4 py-2.5 border-b border-[#EEF2E9] flex items-center justify-between shrink-0">
              <h2 className="font-sans text-[15px] font-bold text-[#141F0A]">
                Filter {config.heading}
              </h2>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                aria-label="Close filter options"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5A674C] hover:bg-[#F3F8EC] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3 space-y-4">
              {/* Category Switch */}
              <div>
                <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                  Category
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => {
                    const selected = activeCategory === cat;
                    return (
                      <button
                        key={`sheet-cat-${cat}`}
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat);
                          setIsFilterOpen(false);
                        }}
                        className={`h-[32px] px-3 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                          selected
                            ? 'bg-[#2F7514] text-white'
                            : 'bg-[#FAFDF8] border border-[#DCE6D0] text-[#1D2D0E]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subcategory */}
              <div>
                <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                  Subcategory
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ...config.subcategories,
                    ...(hasMoreSubcategoryItems ? ['More'] : []),
                  ].map((sub) => {
                    const selected = draftFilters.subcategory === sub;
                    return (
                      <button
                        key={`sheet-sub-${sub}`}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            subcategory: sub,
                          }))
                        }
                        className={`h-[32px] px-3 rounded-full text-[11.5px] font-medium cursor-pointer ${
                          selected
                            ? 'bg-[#2F7514] text-white font-semibold'
                            : 'bg-white border border-[#DCE6D0] text-[#1D2D0E]'
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                  Price Range
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'All Prices'],
                      ['under-50', 'Under ₹50'],
                      ['50-to-150', '₹50 – ₹150'],
                      ['above-150', 'Above ₹150'],
                    ] as Array<[PriceRangeFilter, string]>
                  ).map(([key, label]) => {
                    const selected = draftFilters.priceRange === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            priceRange: key,
                          }))
                        }
                        className={`h-[32px] px-3 rounded-full text-[11.5px] font-medium cursor-pointer ${
                          selected
                            ? 'bg-[#2F7514] text-white font-semibold'
                            : 'bg-white border border-[#DCE6D0] text-[#1D2D0E]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weight / Quantity Group */}
              <div>
                <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                  Pack Size / Weight
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'All Packs'],
                      ['500g', '100g – 500g'],
                      ['1kg', '1 kg – 2 kg'],
                      ['dozen', 'Dozen / 6 pcs'],
                      ['stems', 'Stems / Bouquet'],
                      ['pieces', 'Whole Pieces'],
                    ] as Array<[WeightGroupFilter, string]>
                  ).map(([key, label]) => {
                    const selected = draftFilters.weightGroup === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setDraftFilters((prev) => ({
                            ...prev,
                            weightGroup: key,
                          }))
                        }
                        className={`h-[32px] px-3 rounded-full text-[11.5px] font-medium cursor-pointer ${
                          selected
                            ? 'bg-[#2F7514] text-white font-semibold'
                            : 'bg-white border border-[#DCE6D0] text-[#1D2D0E]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Discounts & Stock */}
              <div className="space-y-2 pt-1">
                <label className="flex items-center justify-between min-h-[40px] px-3 rounded-xl bg-[#FAFDF8] border border-[#E6EEE0] cursor-pointer">
                  <span className="text-[12.5px] font-semibold text-[#141F0A]">
                    Discounted Products Only
                  </span>
                  <input
                    type="checkbox"
                    checked={draftFilters.discountedOnly}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        discountedOnly: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#2F7514]"
                  />
                </label>

                <label className="flex items-center justify-between min-h-[40px] px-3 rounded-xl bg-[#FAFDF8] border border-[#E6EEE0] cursor-pointer">
                  <span className="text-[12.5px] font-semibold text-[#141F0A]">
                    In-Stock Products Only
                  </span>
                  <input
                    type="checkbox"
                    checked={draftFilters.inStockOnly}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        inStockOnly: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#2F7514]"
                  />
                </label>
              </div>
            </div>

            {/* Bottom Sheet Sticky Actions */}
            <div className="px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] border-t border-[#EEF2E9] bg-white flex items-center gap-2.5 shrink-0">
              <button
                id="filter-clear-all-btn"
                type="button"
                onClick={() => setDraftFilters(DEFAULT_FILTERS)}
                className="min-h-[44px] px-4 rounded-xl border border-[#DCE6D0] bg-white hover:bg-[#FAFDF8] text-[#1D2D0E] text-[12.5px] font-bold cursor-pointer"
              >
                Clear All
              </button>
              <button
                id="filter-apply-btn"
                type="button"
                onClick={() => {
                  setAppliedFilters(draftFilters);
                  setIsFilterOpen(false);
                }}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-[12.5px] font-bold cursor-pointer"
              >
                Apply Filters ({draftPreviewCount})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared Product Detail Modal & Cart Drawer */}
      <ProductDetailModal
        product={activeProduct}
        isFavorite={activeProduct ? favoriteIds.includes(activeProduct.id) : false}
        onToggleFavorite={onToggleFavorite}
        onClose={() => setActiveProduct(null)}
        onAddToCart={onAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={onUpdateQuantity}
        onRemoveItem={onRemoveItem}
        onClearCart={onClearCart}
      />
    </div>
  );
}
