import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  ChevronDown,
  Clock,
  Flame,
  Flower2,
  Heart,
  Home,
  LayoutGrid,
  Leaf,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Sprout,
  Star,
  User,
  X,
} from 'lucide-react';
import {
  calcDiscountPercent,
  CATEGORIES,
  formatInr,
  GREENO_HEADER_LOGO,
  GROCERY_PRODUCTS,
} from '../data/products';
import { AppRoute, replaceRoute } from '../navigation/router';
import {
  CartItem,
  GroceryProduct,
  ProductCategory,
} from '../types/grocery';
import {
  clearRecentSearches,
  executeProductSearch,
  getDisplayAliasHint,
  QUICK_CATALOG_TERMS,
  readRecentSearches,
  recordRecentSearch,
  SearchSortOption,
  sortSearchMatches,
} from '../utils/productSearchEngine';
import { CartDrawer } from './CartDrawer';
import { MobileBottomBar, ScrollableScreen } from './layout/MobileLayout';

type PriceRangeFilter = 'all' | 'under-50' | '50-to-150' | 'above-150';
type WeightGroupFilter = 'all' | '500g' | '1kg' | 'dozen' | 'stems' | 'pieces';

export interface SearchActiveFilters {
  subcategory: string;
  priceRange: PriceRangeFilter;
  weightGroup: WeightGroupFilter;
  discountedOnly: boolean;
  inStockOnly: boolean;
}

export interface SearchViewSnapshot {
  query: string;
  category: ProductCategory;
  sortOption: SearchSortOption;
  appliedFilters: SearchActiveFilters;
  scrollTop: number;
}

interface SearchResultsPageProps {
  initialQuery: string;
  initialCategory?: ProductCategory;
  recentScope: 'guest' | 'auth';
  cartItems: CartItem[];
  favoriteIds: string[];
  initialViewSnapshot?: SearchViewSnapshot | null;
  onBack: () => void;
  onOpenProduct: (productId: string, snapshot: SearchViewSnapshot) => void;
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

const DEFAULT_SEARCH_FILTERS: SearchActiveFilters = {
  subcategory: 'All',
  priceRange: 'all',
  weightGroup: 'all',
  discountedOnly: false,
  inStockOnly: false,
};

const SEARCH_CATEGORIES: ProductCategory[] = [
  'All',
  ...CATEGORIES.filter((cat) => cat !== 'All'),
];

const SEARCH_SORT_LABELS: Record<SearchSortOption, string> = {
  relevance: 'Relevance',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  'discount-desc': 'Highest Discount',
  'name-asc': 'Product Name (A–Z)',
};

function matchesWeightGroup(
  product: GroceryProduct,
  group: WeightGroupFilter
): boolean {
  if (group === 'all') return true;
  const labels = product.variants.map((v) => v.label.toLowerCase());
  switch (group) {
    case '500g':
      return labels.some(
        (l) => l.includes('500 g') || l.includes('250 g') || l.includes('100 g')
      );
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

function getCategoryChipIcon(cat: ProductCategory, isActive: boolean) {
  const cls = `w-3.5 h-3.5 shrink-0 ${
    isActive ? 'text-white' : 'text-[#3F7E1C]'
  }`;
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

export function SearchResultsPage({
  initialQuery,
  initialCategory = 'All',
  recentScope,
  cartItems,
  favoriteIds,
  initialViewSnapshot = null,
  onBack,
  onOpenProduct,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onToggleFavorite,
  onNavigate,
}: SearchResultsPageProps) {
  const [inputQuery, setInputQuery] = useState(
    () => initialViewSnapshot?.query ?? initialQuery
  );
  const [debouncedQuery, setDebouncedQuery] = useState(
    () => initialViewSnapshot?.query ?? initialQuery
  );
  const [activeCategory, setActiveCategory] = useState<ProductCategory>(
    () => initialViewSnapshot?.category ?? initialCategory
  );
  const [sortOption, setSortOption] = useState<SearchSortOption>(
    () => initialViewSnapshot?.sortOption ?? 'relevance'
  );
  const [appliedFilters, setAppliedFilters] = useState<SearchActiveFilters>(
    () => initialViewSnapshot?.appliedFilters ?? DEFAULT_SEARCH_FILTERS
  );
  const [draftFilters, setDraftFilters] = useState<SearchActiveFilters>(
    () => initialViewSnapshot?.appliedFilters ?? DEFAULT_SEARCH_FILTERS
  );

  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<
    Record<string, string>
  >({});
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readRecentSearches(recentScope)
  );
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  const scrollContainerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxWrapperRef = useRef<HTMLDivElement>(null);
  const restoredScrollRef = useRef(false);

  // Sync external initialQuery/initialCategory when navigating to /search cleanly
  useEffect(() => {
    if (initialViewSnapshot) return;
    setInputQuery(initialQuery);
    setDebouncedQuery(initialQuery);
    setActiveCategory(initialCategory);
    if (initialQuery.trim()) {
      setRecentSearches(recordRecentSearch(recentScope, initialQuery));
    }
  }, [initialQuery, initialCategory, initialViewSnapshot, recentScope]);

  // Restore scrollTop when returning via Back from Product Details Page
  useEffect(() => {
    if (
      restoredScrollRef.current ||
      !initialViewSnapshot ||
      initialViewSnapshot.scrollTop <= 0
    ) {
      return;
    }
    restoredScrollRef.current = true;
    const targetTop = initialViewSnapshot.scrollTop;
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
  }, [initialViewSnapshot]);

  // Lightweight debounce for filtering + preserving query in URL cleanly without history spam
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(inputQuery);
      replaceRoute('search', undefined, undefined, undefined, {
        query: inputQuery,
        category: activeCategory,
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [inputQuery, activeCategory]);

  // Close suggestions dropdown on outside pointer down
  useEffect(() => {
    if (!isSuggestionsOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (
        searchBoxWrapperRef.current &&
        target &&
        !searchBoxWrapperRef.current.contains(target)
      ) {
        setIsSuggestionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isSuggestionsOpen]);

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

  // Shared live cart metrics
  const { totalCartCount, cartSubtotal } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const item of cartItems) {
      const product = GROCERY_PRODUCTS.find((p) => p.id === item.productId);
      if (!product) continue;
      const variant =
        product.variants.find((v) => v.id === item.variantId) ??
        product.variants[0];
      const unitPrice = variant?.price ?? product.price;
      count += item.quantity;
      subtotal += unitPrice * item.quantity;
    }
    return { totalCartCount: count, cartSubtotal: subtotal };
  }, [cartItems]);

  // Intelligent search evaluation across the shared catalog
  const baseSearchExecution = useMemo(
    () => executeProductSearch(debouncedQuery, GROCERY_PRODUCTS),
    [debouncedQuery]
  );

  // Instant suggestions as the customer types (uses immediate inputQuery)
  const liveSuggestions = useMemo(() => {
    const q = inputQuery.trim();
    if (!q) return [];
    return executeProductSearch(q, GROCERY_PRODUCTS).matches.slice(0, 6);
  }, [inputQuery]);

  // Supported pack/weight filter options present in the current catalog
  const supportedWeightOptions = useMemo(() => {
    const candidates: Array<[WeightGroupFilter, string]> = [
      ['all', 'All Packs'],
      ['500g', '100g – 500g'],
      ['1kg', '1 kg – 2 kg'],
      ['dozen', 'Dozen / 6 pcs'],
      ['stems', 'Stems / Bouquet'],
      ['pieces', 'Whole Pieces'],
    ];
    return candidates.filter(([key]) => {
      if (key === 'all') return true;
      return GROCERY_PRODUCTS.some((p) => matchesWeightGroup(p, key));
    });
  }, []);

  // Supported subcategory chips scoped to active category & matched results
  const supportedSubcategories = useMemo(() => {
    const pool =
      activeCategory === 'All'
        ? baseSearchExecution.matches.map((m) => m.product)
        : baseSearchExecution.matches
            .map((m) => m.product)
            .filter((p) => p.category === activeCategory);
    const subs = Array.from(new Set(pool.map((p) => p.subcategory))).filter(
      Boolean
    );
    return ['All', ...subs];
  }, [activeCategory, baseSearchExecution.matches]);

  const applyFilterList = (
    filters: SearchActiveFilters,
    category: ProductCategory
  ) => {
    const filtered = baseSearchExecution.matches.filter(({ product }) => {
      if (category !== 'All' && product.category !== category) return false;
      if (
        filters.subcategory !== 'All' &&
        product.subcategory !== filters.subcategory
      ) {
        return false;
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

      if (filters.discountedOnly && (!origPrice || origPrice <= price)) {
        return false;
      }

      if (filters.inStockOnly && product.inStock === false) return false;

      return true;
    });

    return sortSearchMatches(
      filtered,
      sortOption,
      (p) => getActiveVariant(p)?.price ?? p.price,
      (p) => getActiveVariant(p)?.originalPrice ?? p.originalPrice
    );
  };

  const displayedMatches = useMemo(
    () => applyFilterList(appliedFilters, activeCategory),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      baseSearchExecution,
      appliedFilters,
      activeCategory,
      sortOption,
      selectedVariantByProduct,
    ]
  );

  const draftPreviewCount = useMemo(
    () => applyFilterList(draftFilters, activeCategory).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      baseSearchExecution,
      draftFilters,
      activeCategory,
      sortOption,
      selectedVariantByProduct,
    ]
  );

  const activeFilterCount =
    (appliedFilters.subcategory !== 'All' ? 1 : 0) +
    (appliedFilters.priceRange !== 'all' ? 1 : 0) +
    (appliedFilters.weightGroup !== 'all' ? 1 : 0) +
    (appliedFilters.discountedOnly ? 1 : 0) +
    (appliedFilters.inStockOnly ? 1 : 0);

  const commitQuerySearch = (queryToCommit: string) => {
    const clean = queryToCommit.trim();
    setInputQuery(clean);
    setDebouncedQuery(clean);
    setIsSuggestionsOpen(false);
    if (clean) {
      setRecentSearches(recordRecentSearch(recentScope, clean));
    }
    replaceRoute('search', undefined, undefined, undefined, {
      query: clean,
      category: activeCategory,
    });
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    commitQuerySearch(inputQuery);
    searchInputRef.current?.blur();
  };

  const handleProductClick = (product: GroceryProduct) => {
    setIsSuggestionsOpen(false);
    if (inputQuery.trim()) {
      setRecentSearches(recordRecentSearch(recentScope, inputQuery.trim()));
    }
    onOpenProduct(product.id, {
      query: inputQuery,
      category: activeCategory,
      sortOption,
      appliedFilters,
      scrollTop: scrollContainerRef.current?.scrollTop ?? 0,
    });
  };

  const handleSelectCategory = (cat: ProductCategory) => {
    setActiveCategory(cat);
    setAppliedFilters((prev) => ({ ...prev, subcategory: 'All' }));
    setDraftFilters((prev) => ({ ...prev, subcategory: 'All' }));
  };

  const handleResetFiltersOnly = () => {
    setSortOption('relevance');
    setAppliedFilters(DEFAULT_SEARCH_FILTERS);
    setDraftFilters(DEFAULT_SEARCH_FILTERS);
    setActiveCategory('All');
  };

  const handleClearSearch = () => {
    setInputQuery('');
    setDebouncedQuery('');
    setAppliedFilters(DEFAULT_SEARCH_FILTERS);
    setDraftFilters(DEFAULT_SEARCH_FILTERS);
    setActiveCategory('All');
    setIsSuggestionsOpen(true);
    replaceRoute('search', undefined, undefined, undefined, {
      query: '',
      category: 'All',
    });
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  };

  const trimmedDisplayQuery = debouncedQuery.trim();

  return (
    <div
      id="search-results-screen-wrapper"
      className="relative h-full min-h-0 w-full bg-white text-[#141F0A]"
    >
      <ScrollableScreen
        id="search-results-screen"
        ariaLabel="greenO Search Results"
        scrollRef={scrollContainerRef}
        className="bg-white text-[#141F0A]"
        header={
          <header className="shrink-0 z-30 bg-white border-b border-[#EEF2E9] pt-[env(safe-area-inset-top)]">
            {/* Top Bar: Back Arrow + greenO Logo + Live Cart Count */}
            <div className="h-[48px] px-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  id="search-back-btn"
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  className="w-[38px] h-[38px] -ml-1 rounded-full flex items-center justify-center text-[#1F3A0D] hover:bg-[#F3F8EC] active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  id="search-logo-btn"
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
                      className="h-[30px] w-auto object-contain select-none"
                    />
                  ) : (
                    <span className="font-display text-lg font-bold text-[#3D7E1C]">
                      greenO
                    </span>
                  )}
                </button>
              </div>

              <button
                id="search-header-cart-btn"
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label={`Open cart with ${totalCartCount} items`}
                className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] hover:bg-[#EFF6E6] active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <ShoppingCart className="w-[17px] h-[17px]" aria-hidden="true" />
                {totalCartCount > 0 && (
                  <span
                    id="search-header-cart-badge"
                    className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#2F7514] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
                  >
                    {totalCartCount}
                  </span>
                )}
              </button>
            </div>

            {/* Search Input Bar + Interactive Suggestions Panel */}
            <div ref={searchBoxWrapperRef} className="relative px-3 pb-2 pt-0.5 bg-white">
              <form
                onSubmit={handleFormSubmit}
                role="search"
                aria-label="Search greenO products"
                className="h-[38px] rounded-full bg-[#F9FBF7] border border-[#DCE5D2] px-3 flex items-center gap-2 focus-within:border-[#3D8216] focus-within:bg-white transition-colors"
              >
                <button
                  id="search-submit-icon-btn"
                  type="submit"
                  aria-label="Run search"
                  className="text-[#3F7C1C] shrink-0 cursor-pointer flex items-center justify-center"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>

                <input
                  ref={searchInputRef}
                  id="search-page-input"
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={inputQuery}
                  onFocus={(e) =>
                    setIsSuggestionsOpen(e.currentTarget.value.trim().length === 0)
                  }
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setInputQuery(nextVal);
                    setIsSuggestionsOpen(nextVal.trim().length === 0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsSuggestionsOpen(false);
                      searchInputRef.current?.blur();
                    }
                  }}
                  placeholder="Search fruits, veggies, aloo, kanda..."
                  aria-label="Search products by English, Hindi, or Marathi name"
                  className="w-full min-w-0 bg-transparent text-[13px] text-[#141F0A] placeholder:text-[#75806B] focus:outline-none"
                />

                {inputQuery.length > 0 && (
                  <button
                    id="search-clear-btn"
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Clear search"
                    className="w-7 h-7 flex items-center justify-center rounded-full text-[#5A674C] hover:bg-[#EAF3DF] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </form>

              {/* Suggestions Dropdown (Recent Searches + Catalog Matches) */}
              {isSuggestionsOpen && (
                <div
                  id="search-suggestions-panel"
                  role="listbox"
                  aria-label="Search suggestions"
                  className="absolute left-3 right-3 top-[43px] z-40 rounded-2xl bg-white border border-[#DCE6D0] shadow-[0_12px_28px_rgba(20,31,10,0.14)] max-h-[310px] overflow-y-auto divide-y divide-[#EEF3E7]"
                >
                  {inputQuery.trim().length === 0 ? (
                    <div className="p-3 space-y-3">
                      {recentSearches.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="text-[11px] font-bold text-[#455139]">
                              Recent Searches
                            </span>
                            <button
                              id="search-clear-recent-btn"
                              type="button"
                              onClick={() => {
                                clearRecentSearches(recentScope);
                                setRecentSearches([]);
                              }}
                              className="text-[11px] font-semibold text-[#2F7514] hover:underline cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {recentSearches.map((term) => (
                              <button
                                key={`recent-${term}`}
                                type="button"
                                onClick={() => commitQuerySearch(term)}
                                className="h-[30px] px-2.5 rounded-full bg-[#FAFDF8] hover:bg-[#EEF6E4] border border-[#DDE7D2] text-[11.5px] font-medium text-[#1A290E] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Clock
                                  className="w-3 h-3 text-[#5B6B49]"
                                  aria-hidden="true"
                                />
                                <span>{term}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="text-[11px] font-bold text-[#455139] mb-1.5">
                          Catalog Quick Searches
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_CATALOG_TERMS.map((term) => (
                            <button
                              key={`quick-${term}`}
                              type="button"
                              onClick={() => commitQuerySearch(term)}
                              className="h-[30px] px-2.5 rounded-full bg-[#F3F8EB] hover:bg-[#E7F1D8] border border-[#DCE8CC] text-[11.5px] font-semibold text-[#1D520A] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Search className="w-3 h-3" aria-hidden="true" />
                              <span>{term}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : liveSuggestions.length > 0 ? (
                    <div className="py-1">
                      {liveSuggestions.map(({ product }) => {
                        const titleText =
                          product.categoryDisplayName ?? product.name;
                        const aliasHint = getDisplayAliasHint(
                          product,
                          inputQuery
                        );
                        return (
                          <button
                            key={`sugg-${product.id}`}
                            type="button"
                            onClick={() => commitQuerySearch(product.name)}
                            className="w-full px-3 py-2 flex items-center gap-2.5 text-left hover:bg-[#F5FAEE] transition-colors cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#FAFDF8] border border-[#EDF2E7] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                              {product.image ? (
                                <img
                                  src={product.image}
                                  alt={titleText}
                                  className="w-full h-full object-contain"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <Leaf
                                  className="w-4 h-4 text-[#3D7E1C]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[12.5px] font-bold text-[#141F0A] truncate">
                                {titleText}
                                {aliasHint && (
                                  <span className="ml-1.5 text-[10.5px] font-medium text-[#52693E]">
                                    ({aliasHint})
                                  </span>
                                )}
                              </p>
                              <p className="text-[10.5px] text-[#5B674F] truncate">
                                {product.category} &bull; {product.unit}
                              </p>
                            </div>
                            <span className="text-[12px] font-extrabold text-[#1E4F0B] tabular-nums shrink-0">
                              {formatInr(product.price)}
                            </span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => commitQuerySearch(inputQuery)}
                        className="w-full px-3 py-2 bg-[#F8FBF3] hover:bg-[#EEF6E4] text-left text-[11.5px] font-bold text-[#2F7514] flex items-center justify-between cursor-pointer"
                      >
                        <span className="truncate">
                          Show all results for &ldquo;{inputQuery.trim()}&rdquo;
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="px-3 py-3 text-center">
                      <p className="text-[12px] font-semibold text-[#141F0A]">
                        No instant suggestions for &ldquo;{inputQuery.trim()}&rdquo;
                      </p>
                      <button
                        type="button"
                        onClick={() => commitQuerySearch(inputQuery)}
                        className="mt-1.5 text-[11.5px] font-bold text-[#2F7514] hover:underline cursor-pointer"
                      >
                        Search full catalog anyway
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 5 Category Filter Chips (All, Fruits, Vegetables, Cut Veg, Flowers) */}
            <nav
              aria-label="Filter results by category"
              className="px-3 pb-2 pt-0.5 flex items-center gap-1 min-[390px]:gap-1.5 overflow-x-auto no-scrollbar bg-white"
            >
              {SEARCH_CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={`search-cat-${cat}`}
                    id={`search-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    aria-pressed={isActive}
                    className={`h-[29px] px-2 min-[405px]:px-2.5 rounded-full text-[10.5px] min-[405px]:text-[11.5px] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#589C23] to-[#2F7514] text-white font-semibold shadow-[0_2px_6px_rgba(47,117,20,0.22)]'
                        : 'bg-[#FAFDF8] hover:bg-[#EFF7E4] border border-[#E2EBD8] text-[#1D2D0E] font-medium'
                    }`}
                  >
                    {getCategoryChipIcon(cat, isActive)}
                    <span>{cat}</span>
                  </button>
                );
              })}
            </nav>
          </header>
        }
        footer={
          <div className="shrink-0 sticky bottom-0 z-30 bg-transparent">
            {/* Floating View Cart Bar */}
            {totalCartCount > 0 && (
              <div className="px-3 pb-1.5 pt-1 bg-gradient-to-t from-white via-white/95 to-transparent">
                <div
                  id="search-floating-view-cart-bar"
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
                    id="search-floating-view-cart-btn"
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

            {/* Shared Fixed Bottom Navigation */}
            <MobileBottomBar
              ariaLabel="Primary Shop Navigation"
              className="bg-white border-t border-[#E9EFE2]"
            >
              <button
                id="search-nav-home-btn"
                type="button"
                onClick={() => onNavigate('shop')}
                className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
              >
                <Home className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] font-medium mt-0.5">Home</span>
              </button>

              <button
                id="search-nav-categories-btn"
                type="button"
                onClick={() => onNavigate('categories', activeCategory)}
                className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
              >
                <LayoutGrid className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] font-medium mt-0.5">Categories</span>
              </button>

              <button
                id="search-nav-orders-btn"
                type="button"
                onClick={() => onNavigate('orders')}
                className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
              >
                <Package className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="text-[10px] font-medium mt-0.5">Orders</span>
              </button>

              <button
                id="search-nav-account-btn"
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
        <div className="px-3 pt-2.5 pb-4">
          {/* Heading + Dynamic Product Count + Sort & Filter */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-[3.5px] h-[17px] rounded-full bg-[#4B8B20] shrink-0"
                aria-hidden="true"
              />
              <h1 className="font-sans text-[15px] min-[360px]:text-[16.5px] min-[390px]:text-[17.5px] font-extrabold text-[#111D07] tracking-tight truncate">
                {trimmedDisplayQuery
                  ? `Results for "${trimmedDisplayQuery}"`
                  : 'Search Results'}
              </h1>
              <span
                id="search-result-count"
                className="text-[10.5px] min-[360px]:text-[11.5px] font-medium text-[#5A674F] tabular-nums shrink-0 whitespace-nowrap"
              >
                ({displayedMatches.length}{' '}
                {displayedMatches.length === 1 ? 'item' : 'items'})
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 text-[12px] font-semibold text-[#18270B]">
              <button
                id="search-sort-btn"
                type="button"
                onClick={() => setIsSortOpen(true)}
                aria-label="Sort search results"
                className={`min-h-[34px] px-1.5 rounded-lg inline-flex items-center gap-1 hover:bg-[#F3F8EC] active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                  sortOption !== 'relevance' ? 'text-[#2F7514]' : ''
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sort</span>
              </button>

              <span className="text-[#CBD4C1]" aria-hidden="true">
                |
              </span>

              <button
                id="search-filter-btn"
                type="button"
                onClick={() => {
                  setDraftFilters(appliedFilters);
                  setIsFilterOpen(true);
                }}
                aria-label="Filter search results"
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

          {/* Fuzzy Spelling Match Notice (when tolerant match is shown) */}
          {baseSearchExecution.usedFuzzyMatch &&
            baseSearchExecution.spellingCorrection &&
            displayedMatches.length > 0 && (
              <div className="mt-2 rounded-lg bg-[#F4FAEC] border border-[#DCE8CD] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-[#2B5912]">
                <span className="truncate">
                  Showing closest results for{' '}
                  <strong>{baseSearchExecution.spellingCorrection}</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    commitQuerySearch(baseSearchExecution.spellingCorrection ?? '')
                  }
                  className="font-bold underline shrink-0 cursor-pointer"
                >
                  Use exact term
                </button>
              </div>
            )}

          {/* Active Sort / Filter Strip */}
          {(activeFilterCount > 0 ||
            sortOption !== 'relevance' ||
            activeCategory !== 'All') && (
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#455139] bg-[#F7FAF3] border border-[#E6EEE0] rounded-lg px-2.5 py-1.5">
              <span className="truncate">
                {activeCategory !== 'All' ? `${activeCategory}` : 'All Categories'}
                {sortOption !== 'relevance'
                  ? ` · ${SEARCH_SORT_LABELS[sortOption]}`
                  : ''}
                {activeFilterCount > 0
                  ? ` · ${activeFilterCount} filter${
                      activeFilterCount > 1 ? 's' : ''
                    }`
                  : ''}
              </span>
              <button
                type="button"
                onClick={handleResetFiltersOnly}
                className="font-bold text-[#2F7514] hover:underline shrink-0 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Two-Column Product Grid OR Clean Empty State */}
          {displayedMatches.length === 0 ? (
            <div
              id="search-empty-state"
              className="mt-4 rounded-2xl bg-[#FAFDF8] border border-[#EAEFE4] p-6 text-center"
            >
              <div className="w-12 h-12 rounded-full bg-[#EAF5DE] text-[#2F7514] mx-auto flex items-center justify-center mb-3">
                <Search className="w-5.5 h-5.5" aria-hidden="true" />
              </div>

              <h2 className="font-sans text-[15.5px] font-bold text-[#141F0A]">
                No products found
                {trimmedDisplayQuery ? ` for "${trimmedDisplayQuery}"` : ''}
              </h2>

              <p className="mt-1 text-xs text-[#66725B] max-w-[270px] mx-auto leading-relaxed">
                {activeCategory !== 'All' || activeFilterCount > 0
                  ? 'No items match this combination of search and filters.'
                  : 'We could not find an exact match in our current fresh produce catalogue.'}
              </p>

              {baseSearchExecution.spellingCorrection && (
                <div className="mt-3">
                  <button
                    id="search-spelling-suggestion-btn"
                    type="button"
                    onClick={() =>
                      commitQuerySearch(
                        baseSearchExecution.spellingCorrection ?? ''
                      )
                    }
                    className="h-[34px] px-3.5 rounded-full bg-[#EEF6E4] hover:bg-[#E2EFD2] border border-[#C9DEC0] text-[#1D520A] text-[12px] font-bold cursor-pointer"
                  >
                    Did you mean &ldquo;{baseSearchExecution.spellingCorrection}
                    &rdquo;?
                  </button>
                </div>
              )}

              <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
                <button
                  id="search-try-another-btn"
                  type="button"
                  onClick={handleClearSearch}
                  className="h-[36px] px-4 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-semibold cursor-pointer"
                >
                  Try another search
                </button>
                <button
                  id="search-browse-products-btn"
                  type="button"
                  onClick={() => onNavigate('categories', 'All')}
                  className="h-[36px] px-4 rounded-full bg-white border border-[#D4E2C4] hover:bg-[#F4FAED] text-[#22580E] text-xs font-semibold cursor-pointer"
                >
                  Browse Products
                </button>
              </div>
            </div>
          ) : (
            <div
              id="search-product-grid"
              className="mt-2.5 grid grid-cols-2 gap-2.5"
            >
              {displayedMatches.map(({ product }, index) => {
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
                const aliasHint = trimmedDisplayQuery
                  ? getDisplayAliasHint(product, trimmedDisplayQuery)
                  : null;

                return (
                  <article
                    key={product.id}
                    data-search-product-card={product.id}
                    className="bg-white rounded-[14px] border border-[#EAEFE4] shadow-[0_1px_3px_rgba(20,31,10,0.04)] p-2 flex flex-col justify-between min-w-0"
                  >
                    {/* Top Badge + Wishlist Heart */}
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

                      {/* Product Image */}
                      <button
                        type="button"
                        onClick={() => handleProductClick(product)}
                        aria-label={`View details for ${titleText}`}
                        className="mt-0.5 block w-full aspect-[4/3] bg-white rounded-lg overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2F7514]"
                      >
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={
                              isCutVegPack
                                ? `${titleText} in greenO transparent pack`
                                : titleText
                            }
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

                    {/* Title, Variant Pack Size Selector, Price & ADD */}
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
                        {aliasHint
                          ? `Also known as ${aliasHint}`
                          : product.shortTagline ?? product.harvestNote}
                      </p>

                      {/* Pack Size Selector */}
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

                      {/* Price + ADD / Stepper */}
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
                            onClick={() =>
                              onAddToCart(product.id, variantId, 1)
                            }
                            aria-label={`Add ${titleText} to cart`}
                            className="h-[30px] px-2.5 rounded-[8px] bg-[#EDF6E2] hover:bg-[#DFEFCE] border border-[#D4E6BF] text-[#22580E] text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            <ShoppingCart
                              className="w-3 h-3 shrink-0"
                              aria-hidden="true"
                            />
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
        </div>
      </ScrollableScreen>

      {/* Sort Bottom Sheet */}
      {isSortOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end justify-center bg-[#18210B]/50 animate-screen-enter"
          role="dialog"
          aria-modal="true"
          aria-label="Sort Search Results"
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
              {(Object.keys(SEARCH_SORT_LABELS) as SearchSortOption[]).map(
                (option) => {
                  const selected = sortOption === option;
                  return (
                    <button
                      key={option}
                      id={`search-sort-opt-${option}`}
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
                      <span>{SEARCH_SORT_LABELS[option]}</span>
                      {selected && (
                        <Check
                          className="w-4 h-4 text-[#2F7514]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                }
              )}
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
          aria-label="Filter Search Results"
          onClick={() => setIsFilterOpen(false)}
        >
          <div
            className="w-full max-h-[82%] bg-white rounded-t-3xl border-t border-[#DCE6D0] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-[#D6DFCA] rounded-full mx-auto mt-2.5 shrink-0" />
            <div className="px-4 py-2.5 border-b border-[#EEF2E9] flex items-center justify-between shrink-0">
              <h2 className="font-sans text-[15px] font-bold text-[#141F0A]">
                Filter Search Results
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
              {/* Category */}
              <div>
                <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                  Category
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SEARCH_CATEGORIES.map((cat) => {
                    const selected = activeCategory === cat;
                    return (
                      <button
                        key={`search-sheet-cat-${cat}`}
                        type="button"
                        onClick={() => {
                          setActiveCategory(cat);
                          setDraftFilters((prev) => ({
                            ...prev,
                            subcategory: 'All',
                          }));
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

              {/* Subcategory (strictly dynamic from supported catalog items) */}
              {supportedSubcategories.length > 1 && (
                <div>
                  <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                    Subcategory
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {supportedSubcategories.map((sub) => {
                      const selected = draftFilters.subcategory === sub;
                      return (
                        <button
                          key={`search-sheet-sub-${sub}`}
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
              )}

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

              {/* Pack Size / Weight */}
              <div>
                <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                  Pack Size / Weight
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {supportedWeightOptions.map(([key, label]) => {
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

            <div className="px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] border-t border-[#EEF2E9] bg-white flex items-center gap-2.5 shrink-0">
              <button
                id="search-filter-clear-all-btn"
                type="button"
                onClick={() => setDraftFilters(DEFAULT_SEARCH_FILTERS)}
                className="min-h-[44px] px-4 rounded-xl border border-[#DCE6D0] bg-white hover:bg-[#FAFDF8] text-[#1D2D0E] text-[12.5px] font-bold cursor-pointer"
              >
                Clear All
              </button>
              <button
                id="search-filter-apply-btn"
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
