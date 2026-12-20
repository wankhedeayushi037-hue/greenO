import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Box,
  ChefHat,
  ChevronDown,
  Clock,
  Headphones,
  Home,
  LayoutGrid,
  Leaf,
  MapPin,
  Menu,
  MessageCircle,
  Mic,
  Minus,
  Package,
  Percent,
  Phone,
  Plus,
  Search,
  ShoppingCart,
  Tag,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  calcDiscountPercent,
  formatInr,
  GREAT_DEALS_PRODUCTS,
  GREENO_HEADER_LOGO,
  GROCERY_PRODUCTS,
  HOMEPAGE_MEDIA,
  READY_TO_COOK_PRODUCTS,
} from '../data/products';
import {
  buildWhatsAppSupportUrl,
  getCustomerSupportConfig,
} from '../config/supportConfig';
import { useOptionalNotifications } from '../context/NotificationsContext';
import { AppRoute } from '../navigation/router';
import { CartItem, GroceryProduct, ProductCategory } from '../types/grocery';
import { CartDrawer } from './CartDrawer';
import { CustomerSupportSheet } from './CustomerSupportSheet';
import { MobileBottomBar, ScrollableScreen } from './layout/MobileLayout';
import { ProductDetailModal } from './ProductDetailModal';
import {
  executeProductSearch,
  getDisplayAliasHint,
  QUICK_CATALOG_TERMS,
  readRecentSearches,
  recordRecentSearch,
} from '../utils/productSearchEngine';

interface StorefrontProps {
  cartItems: CartItem[];
  favoriteIds: string[];
  demoLocation: string;
  initialScrollTop?: number;
  initialSectionId?: 'great-deals-section' | null;
  onSectionScrolled?: () => void;
  onOpenProduct?: (productId: string, scrollTop: number) => void;
  onOpenSearch?: (query: string, scrollTop: number) => void;
  recentScope?: 'guest' | 'auth';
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

const SHOP_CATEGORIES: Array<{
  id: ProductCategory;
  label: string;
  image?: string;
}> = [
  { id: 'Fruits', label: 'Fruits', image: HOMEPAGE_MEDIA.categoryFruits },
  {
    id: 'Vegetables',
    label: 'Vegetables',
    image: HOMEPAGE_MEDIA.categoryVegetables,
  },
  { id: 'Flowers', label: 'Flowers', image: HOMEPAGE_MEDIA.categoryFlowers },
  { id: 'Cut Veg', label: 'Cut Veg', image: HOMEPAGE_MEDIA.categoryCutVeg },
  { id: 'All', label: 'All' },
];

export function Storefront({
  cartItems,
  favoriteIds,
  demoLocation,
  initialScrollTop = 0,
  initialSectionId = null,
  onSectionScrolled,
  onOpenProduct,
  onOpenSearch,
  recentScope = 'guest',
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onToggleFavorite,
  onNavigate,
}: StorefrontProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchSuggestionsOpen, setIsSearchSuggestionsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readRecentSearches(recentScope)
  );
  const [activeProduct, setActiveProduct] = useState<GroceryProduct | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState(false);
  const [supportNotice, setSupportNotice] = useState<string | null>(null);
  const [isSupportSheetOpen, setIsSupportSheetOpen] = useState(false);
  const unreadNotifCount = useOptionalNotifications()?.unreadCount ?? 0;

  const supportConfig = getCustomerSupportConfig();
  const whatsAppSupportUrl = buildWhatsAppSupportUrl(supportConfig);

  const scrollContainerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const restoredScrollRef = useRef(false);

  useEffect(() => {
    setRecentSearches(readRecentSearches(recentScope));
  }, [recentScope]);

  useEffect(() => {
    if (!isSearchSuggestionsOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (searchBoxRef.current && target && !searchBoxRef.current.contains(target)) {
        setIsSearchSuggestionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isSearchSuggestionsOpen]);

  // Prevent background scrolling while Customer Support bottom sheet is open
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isSupportSheetOpen) return;
    const prevOverflow = el.style.overflowY;
    const prevTouchAction = el.style.touchAction;
    el.style.overflowY = 'hidden';
    el.style.touchAction = 'none';
    return () => {
      el.style.overflowY = prevOverflow;
      el.style.touchAction = prevTouchAction;
    };
  }, [isSupportSheetOpen]);

  // Restore scroll position cleanly when returning from Product Details Page
  useEffect(() => {
    if (restoredScrollRef.current || initialScrollTop <= 0) return;
    restoredScrollRef.current = true;
    const raf1 = window.requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = initialScrollTop;
      }
      window.requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = initialScrollTop;
        }
      });
    });
    return () => window.cancelAnimationFrame(raf1);
  }, [initialScrollTop]);

  // Scroll to Great Deals Today when opened from Notifications
  useEffect(() => {
    if (!initialSectionId) return;
    const raf = window.requestAnimationFrame(() => {
      const target = document.getElementById(initialSectionId);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      onSectionScrolled?.();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [initialSectionId, onSectionScrolled]);

  const handleProductClick = (product: GroceryProduct) => {
    if (onOpenProduct) {
      onOpenProduct(product.id, scrollContainerRef.current?.scrollTop ?? 0);
      return;
    }
    setActiveProduct(product);
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return executeProductSearch(q, GROCERY_PRODUCTS).matches.map((m) => m.product);
  }, [searchQuery]);

  const navigateToSearchPage = (queryText: string) => {
    const clean = queryText.trim();
    setIsSearchSuggestionsOpen(false);
    if (clean) {
      setRecentSearches(recordRecentSearch(recentScope, clean));
    }
    const scrollTop = scrollContainerRef.current?.scrollTop ?? 0;
    if (onOpenSearch) {
      onOpenSearch(clean, scrollTop);
    } else {
      onNavigate('search');
    }
  };

  const handleHomepageSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigateToSearchPage(searchQuery);
  };

  const getProductCartEntry = (product: GroceryProduct) => {
    const defaultVariantId = product.variants[0]?.id ?? 'default';
    const matching = cartItems.find(
      (item) => item.productId === product.id && item.variantId === defaultVariantId
    );
    const totalQty = cartItems
      .filter((item) => item.productId === product.id)
      .reduce((sum, item) => sum + item.quantity, 0);
    return {
      defaultVariantId,
      activeVariantId: matching?.variantId ?? defaultVariantId,
      qty: totalQty,
    };
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderProductCard = (
    product: GroceryProduct,
    options: { showDiscountBadge: boolean; eagerImage?: boolean }
  ) => {
    const { defaultVariantId, activeVariantId, qty } = getProductCartEntry(product);
    const discountPct = options.showDiscountBadge
      ? calcDiscountPercent(product.price, product.originalPrice)
      : null;

    return (
      <article
        key={product.id}
        data-product-id={product.id}
        className="w-[96px] shrink-0 snap-start min-[385px]:w-auto min-[385px]:min-w-0 bg-white rounded-[12px] border border-[#EAEFE4] shadow-[0_1px_2px_rgba(20,31,10,0.03)] p-1.5 flex flex-col justify-between"
      >
        <div>
          {options.showDiscountBadge && discountPct !== null && (
            <div className="mb-0.5 flex items-center">
              <span className="inline-block rounded-[4px] bg-[#E8F4DC] px-1.5 py-[1px] text-[9px] font-bold text-[#255D10] leading-tight tabular-nums whitespace-nowrap">
                {discountPct}% OFF
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => handleProductClick(product)}
            aria-label={`View ${product.name}`}
            className="block w-full aspect-[4/3] bg-white rounded-md overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2F7514]"
          >
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                loading={options.eagerImage ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={options.eagerImage ? 'high' : 'auto'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="w-full h-full bg-[#F5F9EE] flex items-center justify-center text-[#3D7E1C]">
                <Leaf className="w-5 h-5" aria-hidden="true" />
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
            <h3
              className={`font-sans font-bold text-[#111D07] leading-[1.15] ${
                product.section === 'ready-to-cook'
                  ? 'text-[10.5px] min-[405px]:text-[11px] line-clamp-2 min-h-[24px]'
                  : 'text-[11.5px] min-[405px]:text-[12px] truncate'
              }`}
            >
              {product.name}
            </h3>
          </button>
          <p className="text-[10px] text-[#66725B] leading-tight mt-[1px]">
            {product.unit}
          </p>

          <div className="mt-0.5 flex items-baseline gap-1">
            <span className="text-[13px] min-[405px]:text-[13.5px] font-extrabold text-[#111D07] tabular-nums">
              {formatInr(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[9.5px] text-[#8E9685] line-through tabular-nums">
                {formatInr(product.originalPrice)}
              </span>
            )}
          </div>

          {qty > 0 ? (
            <div
              className="mt-1 h-[27px] w-full rounded-[7px] bg-[#2F7514] text-white flex items-center justify-between px-1"
              aria-label={`${product.name} quantity controls`}
            >
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, activeVariantId, -1)}
                aria-label={`Remove one ${product.name}`}
                className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/15 active:scale-90 transition-transform cursor-pointer"
              >
                <Minus className="w-3 h-3" aria-hidden="true" />
              </button>
              <span className="text-[11px] font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, activeVariantId, 1)}
                aria-label={`Add one more ${product.name}`}
                className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/15 active:scale-90 transition-transform cursor-pointer"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddToCart(product.id, defaultVariantId, 1)}
              aria-label={`Add ${product.name} to cart`}
              className="mt-1 h-[27px] w-full rounded-[7px] bg-[#EDF6E2] hover:bg-[#DFEFCE] active:scale-[0.97] border border-[#D4E6BF] text-[#22580E] text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-all duration-100 cursor-pointer whitespace-nowrap"
            >
              <ShoppingCart className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>ADD</span>
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="relative h-full min-h-0 w-full bg-white text-[#141F0A]">
      <ScrollableScreen
        id="storefront-screen"
        ariaLabel="greenO Main Shopping Homepage"
        scrollRef={scrollContainerRef}
        className="bg-white text-[#141F0A]"
        header={
          /* 1 & 9. Compact Sticky Header + Search Bar */
          <header className="shrink-0 z-30 bg-white border-b border-[#EEF2E9] pt-[env(safe-area-inset-top)]">
            <div className="h-[48px] px-3 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  id="header-menu-btn"
                  type="button"
                  onClick={() => onNavigate('menu')}
                  aria-label="Open menu"
                  className="w-[38px] h-[38px] flex items-center justify-center rounded-full text-[#245A10] hover:bg-[#F3F8EC] active:scale-95 transition-transform cursor-pointer"
                >
                  <Menu className="w-5 h-5" aria-hidden="true" />
                </button>

                {/* Exact original greenO leaf + wordmark logo (transparent PNG, zero box) */}
                <button
                  id="header-logo-btn"
                  type="button"
                  onClick={scrollToTop}
                  aria-label="greenO Home"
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

              {/* Delivery Location Trigger (Demo State: Nagpur) */}
              <button
                id="header-location-btn"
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

              {/* Notification Bell + Live Cart Badge */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  id="header-notifications-btn"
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
                      id="header-notifications-badge"
                      className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E53935] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
                    >
                      {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                    </span>
                  )}
                </button>

                <button
                  id="header-cart-btn"
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  aria-label={`Open cart with ${totalCartCount} items`}
                  className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] hover:bg-[#EFF6E6] active:scale-95 transition-transform cursor-pointer"
                >
                  <ShoppingCart className="w-[17px] h-[17px]" aria-hidden="true" />
                  {totalCartCount > 0 && (
                    <span
                      id="header-cart-badge"
                      className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#2F7514] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
                    >
                      {totalCartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* 2. Compact Product Search Bar connected to /search */}
            <div ref={searchBoxRef} className="relative px-3 pb-2 pt-0.5 bg-white">
              <form
                onSubmit={handleHomepageSearchSubmit}
                role="search"
                aria-label="Search greenO products"
                className="h-[38px] rounded-full bg-[#F9FBF7] border border-[#E2E9DA] px-3 flex items-center gap-2 focus-within:border-[#4B8B20] focus-within:bg-white transition-colors"
              >
                <button
                  id="homepage-search-submit-btn"
                  type="submit"
                  aria-label="Open Search Results"
                  className="text-[#3F7C1C] shrink-0 cursor-pointer flex items-center justify-center"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  ref={searchInputRef}
                  id="homepage-search-input"
                  type="search"
                  value={searchQuery}
                  onFocus={() => setIsSearchSuggestionsOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchSuggestionsOpen(true);
                    if (voiceNotice) setVoiceNotice(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsSearchSuggestionsOpen(false);
                      searchInputRef.current?.blur();
                    }
                  }}
                  placeholder="Search fruits, veggies & more"
                  aria-label="Search fruits, veggies and more"
                  className="w-full min-w-0 bg-transparent text-[13px] text-[#141F0A] placeholder:text-[#75806B] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="w-7 h-7 flex items-center justify-center rounded-full text-[#5A674C] hover:bg-[#EAF3DF] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  id="homepage-voice-search-btn"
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

              {isSearchSuggestionsOpen && (
                <div
                  id="homepage-search-suggestions"
                  role="listbox"
                  aria-label="Search suggestions"
                  className="absolute left-3 right-3 top-[43px] z-40 rounded-2xl bg-white border border-[#DCE6D0] shadow-[0_12px_28px_rgba(20,31,10,0.14)] max-h-[290px] overflow-y-auto divide-y divide-[#EEF3E7]"
                >
                  {searchQuery.trim().length === 0 ? (
                    <div className="p-3 space-y-2.5">
                      {recentSearches.length > 0 && (
                        <div>
                          <p className="text-[11px] font-bold text-[#455139] mb-1.5">
                            Recent Searches
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {recentSearches.map((term) => (
                              <button
                                key={`home-recent-${term}`}
                                type="button"
                                onClick={() => navigateToSearchPage(term)}
                                className="h-[28px] px-2.5 rounded-full bg-[#FAFDF8] hover:bg-[#EEF6E4] border border-[#DDE7D2] text-[11px] font-medium text-[#1A290E] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Clock className="w-3 h-3 text-[#5B6B49]" aria-hidden="true" />
                                <span>{term}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <div>
                        <p className="text-[11px] font-bold text-[#455139] mb-1.5">
                          Quick Searches
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_CATALOG_TERMS.map((term) => (
                            <button
                              key={`home-quick-${term}`}
                              type="button"
                              onClick={() => navigateToSearchPage(term)}
                              className="h-[28px] px-2.5 rounded-full bg-[#F3F8EB] hover:bg-[#E7F1D8] border border-[#DCE8CC] text-[11px] font-semibold text-[#1D520A] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Search className="w-3 h-3" aria-hidden="true" />
                              <span>{term}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-1">
                      {searchResults.slice(0, 5).map((product) => {
                        const titleText = product.categoryDisplayName ?? product.name;
                        const aliasHint = getDisplayAliasHint(product, searchQuery);
                        return (
                          <button
                            key={`home-sugg-${product.id}`}
                            type="button"
                            onClick={() => navigateToSearchPage(searchQuery)}
                            className="w-full px-3 py-2 flex items-center gap-2.5 text-left hover:bg-[#F5FAEE] cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-md bg-[#FAFDF8] border border-[#EDF2E7] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                              {product.image ? (
                                <img
                                  src={product.image}
                                  alt={titleText}
                                  className="w-full h-full object-contain"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <Leaf className="w-3.5 h-3.5 text-[#3D7E1C]" aria-hidden="true" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[12px] font-bold text-[#141F0A] truncate">
                                {titleText}
                                {aliasHint && (
                                  <span className="ml-1 text-[10px] font-medium text-[#52693E]">
                                    ({aliasHint})
                                  </span>
                                )}
                              </p>
                              <p className="text-[10px] text-[#5B674F] truncate">
                                {product.category} &bull; {product.unit}
                              </p>
                            </div>
                            <span className="text-[11.5px] font-extrabold text-[#1E4F0B] tabular-nums shrink-0">
                              {formatInr(product.price)}
                            </span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => navigateToSearchPage(searchQuery)}
                        className="w-full px-3 py-2 bg-[#F8FBF3] hover:bg-[#EEF6E4] text-left text-[11.5px] font-bold text-[#2F7514] flex items-center justify-between cursor-pointer"
                      >
                        <span className="truncate">
                          View full results for &ldquo;{searchQuery.trim()}&rdquo;
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {voiceNotice && (
                <div
                  role="status"
                  className="mt-1.5 px-3 py-1.5 rounded-lg bg-[#F2F8EA] border border-[#DCE8CD] flex items-center justify-between gap-2 text-[11px] text-[#285A12]"
                >
                  <span>
                    Type any fruit, vegetable, or cut-veg item above and press Enter to search.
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
          </header>
        }
        footer={
          /* 10. Fixed Bottom Navigation anchored cleanly inside mobile viewport */
          <MobileBottomBar
            ariaLabel="Primary Shop Navigation"
            className="bg-white border-t border-[#E9EFE2]"
          >
            <button
              id="nav-home-btn"
              type="button"
              onClick={() => {
                setSearchQuery('');
                scrollToTop();
              }}
              aria-current="page"
              className="min-h-[44px] flex flex-col items-center justify-center cursor-pointer"
            >
              <span className="px-4 py-1 rounded-full bg-[#EAF5DE] text-[#245D0E] flex flex-col items-center justify-center">
                <Home
                  className="w-[18px] h-[18px] fill-[#3E861D] text-[#245D0E]"
                  aria-hidden="true"
                />
                <span className="text-[10px] font-bold leading-tight mt-0.5">
                  Home
                </span>
              </span>
            </button>

            <button
              id="nav-categories-btn"
              type="button"
              onClick={() => onNavigate('categories', 'All')}
              className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
            >
              <LayoutGrid className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium mt-0.5">Categories</span>
            </button>

            <button
              id="nav-orders-btn"
              type="button"
              onClick={() => onNavigate('orders')}
              className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
            >
              <Package className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium mt-0.5">Orders</span>
            </button>

            <button
              id="nav-account-btn"
              type="button"
              onClick={() => onNavigate('account')}
              className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
            >
              <User className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium mt-0.5">Account</span>
            </button>
          </MobileBottomBar>
        }
      >
        {/* Live Search Filter Results Panel */}
        {searchQuery.trim().length > 0 ? (
          <section
            id="search-results-section"
            aria-label="Search Results"
            className="px-3 py-3 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-sans text-[14px] font-bold text-[#141F0A] truncate">
                Results for &ldquo;{searchQuery.trim()}&rdquo; (
                {searchResults.length})
              </h2>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  id="homepage-open-full-search-btn"
                  type="button"
                  onClick={() => navigateToSearchPage(searchQuery)}
                  className="text-xs font-bold text-[#2F7514] hover:underline cursor-pointer"
                >
                  Full Search &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-[#5A674C] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {searchResults.length === 0 ? (
              <div className="rounded-2xl bg-[#FAFDF8] border border-[#EAEFE4] p-6 text-center">
                <p className="text-sm font-semibold text-[#141F0A]">
                  No produce found for &ldquo;{searchQuery.trim()}&rdquo;
                </p>
                <p className="mt-1 text-xs text-[#66725B]">
                  Try Tomato, Potato, Onion, Banana, Chopped Onion, or open Full Search.
                </p>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigateToSearchPage(searchQuery)}
                    className="px-4 py-1.5 rounded-full bg-[#2F7514] text-white text-xs font-semibold cursor-pointer"
                  >
                    Search Catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-4 py-1.5 rounded-full bg-white border border-[#DCE5D2] text-[#22580E] text-xs font-semibold cursor-pointer"
                  >
                    Clear Search
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 min-[385px]:grid-cols-4 gap-2">
                {searchResults.map((product) =>
                  renderProductCard(product, {
                    showDiscountBadge: true,
                    eagerImage: true,
                  })
                )}
              </div>
            )}
          </section>
        ) : (
          <div className="pb-3.5">
            {/* 3. Catering Solutions Banner (expanded full width) */}
            <section
              aria-label="Catering Solutions"
              className="px-3 pt-2.5"
            >
              <div className="relative rounded-[14px] bg-gradient-to-br from-[#F4FAED] to-[#EAF3DD] border border-[#E2ECD5] p-3 overflow-hidden flex items-center justify-between gap-2.5 min-h-[104px]">
                <div className="relative z-10 flex-1 min-w-0 pr-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <ChefHat
                      className="w-3.5 h-3.5 text-[#3D7E1C] shrink-0"
                      aria-hidden="true"
                    />
                    <h2 className="font-sans text-[15px] min-[390px]:text-[16px] font-bold text-[#111D07] leading-tight">
                      Catering Solutions
                    </h2>
                  </div>
                  <p className="text-[11px] min-[390px]:text-[11.5px] font-semibold text-[#2F7514] leading-tight">
                    Fresh ingredients. Seamless catering.
                  </p>
                  <p className="mt-1 text-[9.5px] min-[390px]:text-[10px] text-[#455139] leading-tight">
                    Bulk orders &middot; Custom quotes &middot; Regular supply
                  </p>
                  <div className="mt-2.5">
                    <button
                      id="catering-explore-btn"
                      type="button"
                      onClick={() => onNavigate('catering')}
                      className="h-[26px] px-3 rounded-full bg-gradient-to-r from-[#589C23] to-[#2F7514] hover:brightness-105 active:scale-95 text-white text-[10.5px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shadow-sm"
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="relative z-10 w-[114px] min-[360px]:w-[128px] min-[390px]:w-[142px] shrink-0 flex items-center justify-end">
                  <img
                    src={HOMEPAGE_MEDIA.bulkWoodenCrate}
                    alt="Fresh produce crate for catering solutions"
                    loading="eager"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[86px] min-[390px]:max-h-[92px] object-contain select-none drop-shadow-sm"
                  />
                </div>
              </div>
            </section>

            {/* 4. Great Deals Today */}
            <section
              id="great-deals-section"
              aria-label="Great Deals Today"
              className="px-3 pt-3"
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <Tag
                  className="w-4 h-4 text-[#3D7E1C] -rotate-90"
                  aria-hidden="true"
                />
                <h2 className="font-sans text-[16px] font-bold text-[#111D07] tracking-tight">
                  Great Deals Today
                </h2>
              </div>

              <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x min-[385px]:grid min-[385px]:grid-cols-4 min-[385px]:gap-1.5 min-[420px]:gap-2 min-[385px]:overflow-visible">
                {GREAT_DEALS_PRODUCTS.map((product) =>
                  renderProductCard(product, {
                    showDiscountBadge: true,
                    eagerImage: true,
                  })
                )}
              </div>
            </section>

            {/* 5. Shop by Category */}
            <section
              id="shop-by-category-section"
              aria-label="Shop by Category"
              className="px-3 pt-3"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className="w-[3px] h-[15px] rounded-full bg-[#4B8B20]"
                  aria-hidden="true"
                />
                <h2 className="font-sans text-[16px] font-bold text-[#111D07] tracking-tight">
                  Shop by Category
                </h2>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {SHOP_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onNavigate('categories', cat.id)}
                    className="rounded-[12px] bg-[#FAFDF8] hover:bg-[#EFF7E4] active:scale-[0.97] border border-[#EDF2E7] py-1.5 px-1 flex flex-col items-center justify-between transition-all cursor-pointer min-h-[68px]"
                  >
                    <div className="w-full aspect-[4/3] max-h-[44px] flex items-center justify-center overflow-hidden">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.label}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <LayoutGrid
                          className="w-6 h-6 text-[#498B1E]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="mt-1 text-[9.5px] min-[380px]:text-[10.5px] font-bold text-[#162409] leading-tight whitespace-nowrap">
                      {cat.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* 6. Build Your Basket Banner */}
            <section
              id="build-your-basket-section"
              aria-label="Build Your Basket"
              className="px-3 pt-3"
            >
              <div className="rounded-[14px] bg-gradient-to-r from-[#F2F8EA] via-[#F5FAF0] to-[#EDF5E3] border border-[#E2ECD5] px-3 py-2 flex items-center justify-between gap-2 overflow-hidden">
                <div className="min-w-0 flex-1 py-0.5">
                  <div className="flex items-center gap-1.5">
                    <Leaf
                      className="w-4 h-4 text-[#4B8B20] fill-[#4B8B20]/20 shrink-0"
                      aria-hidden="true"
                    />
                    <h2 className="font-sans text-[15.5px] min-[400px]:text-[16.5px] font-bold text-[#111D07] leading-tight truncate">
                      Build Your Basket
                    </h2>
                  </div>
                  <p className="mt-0.5 text-[11px] min-[400px]:text-[11.5px] text-[#455139] leading-snug">
                    Your favorites. Your budget.
                  </p>
                  <button
                    id="build-my-basket-btn"
                    type="button"
                    onClick={() => onNavigate('basket-builder')}
                    className="mt-2 h-[28px] px-3 rounded-full bg-gradient-to-r from-[#589C23] to-[#2F7514] hover:brightness-105 active:scale-95 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Build My Basket</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="w-[104px] min-[390px]:w-[116px] aspect-[4/3] shrink-0 flex items-center justify-center">
                  <img
                    src={HOMEPAGE_MEDIA.buildBasketHarvest}
                    alt="Woven wicker basket overflowing with fresh fruits and vegetables"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </section>

            {/* 7. Ready to Cook */}
            <section
              id="ready-to-cook-section"
              aria-label="Ready to Cook"
              className="px-3 pt-3"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-[3px] h-[15px] rounded-full bg-[#4B8B20]"
                    aria-hidden="true"
                  />
                  <h2 className="font-sans text-[16px] font-bold text-[#111D07] tracking-tight">
                    Ready to Cook
                  </h2>
                </div>

                <button
                  id="ready-to-cook-view-all-btn"
                  type="button"
                  onClick={() => onNavigate('categories', 'Cut Veg')}
                  className="h-[24px] px-2.5 rounded-full bg-white border border-[#DCE6D0] text-[#286812] text-[10.5px] font-semibold inline-flex items-center gap-1 hover:bg-[#EFF7E4] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x min-[385px]:grid min-[385px]:grid-cols-4 min-[385px]:gap-1.5 min-[420px]:gap-2 min-[385px]:overflow-visible">
                {READY_TO_COOK_PRODUCTS.map((product) =>
                  renderProductCard(product, { showDiscountBadge: false })
                )}
              </div>
            </section>

            {/* 8. Bulk Order (realistic wooden crate photo, ~25-30% compact height) */}
            <section
              id="bulk-order-section"
              aria-label="Bulk Order"
              className="px-3 pt-3"
            >
              <div className="rounded-[14px] bg-gradient-to-r from-[#F1F7E7] to-[#E8F2DA] border border-[#DEE9CE] px-2.5 py-2 flex items-center gap-2 overflow-hidden">
                <div className="w-[82px] min-[390px]:w-[92px] aspect-[4/3] shrink-0 flex items-center justify-center">
                  <img
                    src={HOMEPAGE_MEDIA.bulkWoodenCrate}
                    alt="Wooden produce crate filled with fresh lettuce, bell peppers, tomatoes, and carrots"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-sans text-[14.5px] min-[400px]:text-[15.5px] font-bold text-[#111D07] leading-tight">
                    Bulk Order
                  </h2>
                  <p className="mt-0.5 text-[10px] text-[#455139] leading-tight">
                    Buy in larger quantities &amp; save more
                  </p>

                  <div className="mt-1.5 flex items-center gap-2 text-[9px] min-[390px]:text-[9.5px] font-semibold text-[#1E320E] flex-wrap">
                    <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                      <Percent
                        className="w-3 h-3 text-[#3F7E1C] shrink-0"
                        aria-hidden="true"
                      />
                      <span>Better Prices</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                      <Box
                        className="w-3 h-3 text-[#3F7E1C] shrink-0"
                        aria-hidden="true"
                      />
                      <span>Bulk Packs</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                      <Truck
                        className="w-3 h-3 text-[#3F7E1C] shrink-0"
                        aria-hidden="true"
                      />
                      <span>Reliable Supply</span>
                    </span>
                  </div>

                  <button
                    id="explore-bulk-offers-btn"
                    type="button"
                    onClick={() => onNavigate('bulk-order')}
                    className="mt-1.5 h-[26px] px-3 rounded-full bg-gradient-to-r from-[#4B8E1F] to-[#26650F] hover:brightness-105 active:scale-95 text-white text-[10px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Explore Bulk Offers</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* 9. Customer Support Strip (compact horizontal strip) */}
            <section
              id="help-support-section"
              aria-label="We're Here to Help"
              className="px-3 pt-2.5"
            >
              <div className="rounded-[12px] bg-[#FAFDF8] border border-[#EAEFE4] px-2.5 py-2 space-y-1.5">
                <div className="flex flex-col min-[375px]:flex-row min-[375px]:items-center min-[375px]:justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Headphones
                      className="w-5 h-5 text-[#498B1E] shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h2 className="font-sans text-[12.5px] font-bold text-[#111D07] leading-tight">
                        We&apos;re Here to Help
                      </h2>
                      <p className="text-[9.5px] text-[#556149] leading-tight">
                        Have a question? Connect with our team.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pl-7 min-[375px]:pl-0">
                    {whatsAppSupportUrl ? (
                      <a
                        id="whatsapp-us-btn"
                        href={whatsAppSupportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-[28px] px-2 rounded-full bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#D4E2C4] text-[#22580E] text-[10px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <MessageCircle
                          className="w-3 h-3 text-[#3F7E1C]"
                          aria-hidden="true"
                        />
                        <span>WhatsApp Us</span>
                      </a>
                    ) : (
                      <button
                        id="whatsapp-us-btn"
                        type="button"
                        onClick={() =>
                          setSupportNotice('Customer support is currently unavailable')
                        }
                        className="h-[28px] px-2 rounded-full bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#D4E2C4] text-[#22580E] text-[10px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <MessageCircle
                          className="w-3 h-3 text-[#3F7E1C]"
                          aria-hidden="true"
                        />
                        <span>WhatsApp Us</span>
                      </button>
                    )}

                    <button
                      id="call-us-btn"
                      type="button"
                      onClick={() => {
                        setSupportNotice(null);
                        setIsSupportSheetOpen(true);
                      }}
                      className="h-[28px] px-2 rounded-full bg-white hover:bg-[#EFF7E4] active:scale-95 border border-[#D4E2C4] text-[#22580E] text-[10px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Phone
                        className="w-3 h-3 text-[#3F7E1C]"
                        aria-hidden="true"
                      />
                      <span>Call Us</span>
                    </button>
                  </div>
                </div>

                {supportNotice && (
                  <div
                    role="status"
                    className="rounded-lg bg-[#EFF7E4] border border-[#CFE2B8] px-2.5 py-1 flex items-center justify-between gap-2 text-[10px] text-[#22580E]"
                  >
                    <span>{supportNotice}</span>
                    <button
                      type="button"
                      onClick={() => setSupportNotice(null)}
                      className="font-semibold underline shrink-0 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </ScrollableScreen>

      {/* Product Detail Sheet & Cart Drawer scoped cleanly inside mobile app shell */}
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

      <CustomerSupportSheet
        isOpen={isSupportSheetOpen}
        onClose={() => setIsSupportSheetOpen(false)}
      />
    </div>
  );
}
