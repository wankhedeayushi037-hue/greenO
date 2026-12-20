import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bell,
  Check,
  ChevronDown,
  Heart,
  Home,
  LayoutGrid,
  Leaf,
  MapPin,
  Menu,
  Minus,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  User,
  X,
} from 'lucide-react';
import {
  formatInr,
  FREE_DELIVERY_THRESHOLD,
  GREENO_HEADER_LOGO,
  GROCERY_PRODUCTS,
  HOMEPAGE_MEDIA,
} from '../data/products';
import { useOptionalNotifications } from '../context/NotificationsContext';
import { AppRoute } from '../navigation/router';
import { CartItem, GroceryProduct, ProductCategory, SortOption } from '../types/grocery';
import {
  BASKET_TYPE_TO_CATEGORY,
  BasketBuilderState,
  BasketType,
  computeBasketMetrics,
  generateSmartBasket,
  getDefaultVariant,
  PRESET_BUDGETS,
} from '../utils/basketEngine';
import { BasketAddedModal } from './basket/BasketAddedModal';
import { RegenerateBasketModal } from './basket/RegenerateBasketModal';
import { CartDrawer } from './CartDrawer';
import { MobileBottomBar, ScrollableScreen } from './layout/MobileLayout';

interface BuildYourBasketPageProps {
  basketState: BasketBuilderState;
  onBasketStateChange: (next: BasketBuilderState) => void;
  cartItems: CartItem[];
  favoriteIds: string[];
  demoLocation: string;
  onAddBasketToCart: (entries: BasketBuilderState['items']) => void;
  onUpdateCartQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveCartItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onToggleFavorite: (productId: string) => void;
  onOpenProduct?: (productId: string) => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
}

const BASKET_TYPES: Array<{
  id: BasketType;
  label: string;
  image?: string;
}> = [
  { id: 'Fruit', label: 'Fruit', image: HOMEPAGE_MEDIA.categoryFruits },
  { id: 'Vegetable', label: 'Vegetable', image: HOMEPAGE_MEDIA.categoryVegetables },
  { id: 'Cut Veg', label: 'Cut Veg', image: HOMEPAGE_MEDIA.categoryCutVeg },
  { id: 'Flower', label: 'Flower', image: HOMEPAGE_MEDIA.categoryFlowers },
  { id: 'Mixed', label: 'Mixed' },
];

const CATEGORY_CHIPS: ProductCategory[] = [
  'All',
  'Fruits',
  'Vegetables',
  'Cut Veg',
  'Flowers',
];

const SORT_LABELS: Record<SortOption, string> = {
  recommended: 'Recommended',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  'discount-desc': 'Highest Discount',
  'name-asc': 'Name: A to Z',
};

type PriceFilter = 'all' | 'under-50' | '50-to-150' | 'above-150';

interface BuilderFilters {
  price: PriceFilter;
  discountedOnly: boolean;
  favoritesOnly: boolean;
}

const DEFAULT_FILTERS: BuilderFilters = {
  price: 'all',
  discountedOnly: false,
  favoritesOnly: false,
};

export function BuildYourBasketPage({
  basketState,
  onBasketStateChange,
  cartItems,
  favoriteIds,
  demoLocation,
  onAddBasketToCart,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onClearCart,
  onToggleFavorite,
  onOpenProduct,
  onNavigate,
}: BuildYourBasketPageProps) {
  const [view, setView] = useState<'builder' | 'review'>('builder');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChip, setActiveChip] = useState<ProductCategory>(() =>
    basketState.basketType === 'Mixed'
      ? 'All'
      : BASKET_TYPE_TO_CATEGORY[basketState.basketType]
  );
  const [sortOption, setSortOption] = useState<SortOption>('recommended');
  const [filters, setFilters] = useState<BuilderFilters>(DEFAULT_FILTERS);
  const [showSortSheet, setShowSortSheet] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showCustomBudget, setShowCustomBudget] = useState(false);
  const [customBudgetInput, setCustomBudgetInput] = useState(
    basketState.budgetMode === 'custom' ? String(basketState.budgetAmount) : ''
  );
  const [customBudgetError, setCustomBudgetError] = useState('');

  const [showRegenerateModal, setShowRegenerateModal] = useState(false);
  const [pendingSmartType, setPendingSmartType] = useState<BasketType | null>(null);
  const [showOffersSheet, setShowOffersSheet] = useState(false);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [addedSnapshot, setAddedSnapshot] = useState<{
    productCount: number;
    packCount: number;
    subtotal: number;
  } | null>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const unreadNotifCount = useOptionalNotifications()?.unreadCount ?? 0;

  const scrollContainerRef = useRef<HTMLElement>(null);
  const lastAddBasketTapRef = useRef(0);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const metrics = useMemo(
    () =>
      computeBasketMetrics(
        basketState.items,
        basketState.budgetMode,
        basketState.budgetAmount
      ),
    [basketState.items, basketState.budgetMode, basketState.budgetAmount]
  );

  // Sync sub-filter chip when basket type changes
  useEffect(() => {
    const mapped = BASKET_TYPE_TO_CATEGORY[basketState.basketType];
    setActiveChip(mapped);
  }, [basketState.basketType]);

  // Reset scroll to top gently when toggling builder <-> review
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  const activeFilterCount =
    (filters.price !== 'all' ? 1 : 0) +
    (filters.discountedOnly ? 1 : 0) +
    (filters.favoritesOnly ? 1 : 0);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = GROCERY_PRODUCTS.filter((p) => {
      if (p.inStock === false) return false;
      if (activeChip !== 'All' && p.category !== activeChip) return false;
      if (q) {
        const hay = `${p.name} ${p.categoryDisplayName ?? ''} ${p.category} ${p.subcategory} ${p.unit}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.price === 'under-50' && p.price >= 50) return false;
      if (filters.price === '50-to-150' && (p.price < 50 || p.price > 150)) return false;
      if (filters.price === 'above-150' && p.price <= 150) return false;
      if (filters.discountedOnly && !(p.originalPrice && p.originalPrice > p.price)) {
        return false;
      }
      if (filters.favoritesOnly && !favoriteIds.includes(p.id)) return false;
      return true;
    });

    const sorted = [...list];
    switch (sortOption) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'discount-desc': {
        const pct = (p: GroceryProduct) =>
          p.originalPrice && p.originalPrice > p.price
            ? (p.originalPrice - p.price) / p.originalPrice
            : 0;
        sorted.sort((a, b) => pct(b) - pct(a));
        break;
      }
      case 'name-asc':
        sorted.sort((a, b) =>
          (a.categoryDisplayName ?? a.name).localeCompare(
            b.categoryDisplayName ?? b.name
          )
        );
        break;
      default:
        sorted.sort((a, b) => a.featuredRank - b.featuredRank);
    }
    return sorted;
  }, [activeChip, searchQuery, filters, sortOption, favoriteIds]);

  const getProductQtyInBasket = (productId: string) =>
    basketState.items
      .filter((i) => i.productId === productId)
      .reduce((sum, i) => sum + i.quantity, 0);

  const handleSetBasketQuantity = (product: GroceryProduct, delta: number) => {
    const defVar = getDefaultVariant(product);
    const prev = basketState.items;
    const idx = prev.findIndex((i) => i.productId === product.id);

    let nextItems: BasketBuilderState['items'];
    if (idx >= 0) {
      const updatedQty = prev[idx].quantity + delta;
      if (updatedQty <= 0) {
        nextItems = prev.filter((_, i) => i !== idx);
      } else {
        nextItems = prev.map((entry, i) =>
          i === idx ? { ...entry, quantity: updatedQty } : entry
        );
      }
    } else if (delta > 0) {
      nextItems = [
        ...prev,
        { productId: product.id, variantId: defVar.id, quantity: delta },
      ];
    } else {
      return;
    }

    onBasketStateChange({
      ...basketState,
      items: nextItems,
    });
  };

  const handleReviewItemQty = (productId: string, variantId: string, delta: number) => {
    const nextItems = basketState.items
      .map((entry) =>
        entry.productId === productId && entry.variantId === variantId
          ? { ...entry, quantity: entry.quantity + delta }
          : entry
      )
      .filter((entry) => entry.quantity > 0);
    onBasketStateChange({ ...basketState, items: nextItems });
  };

  const handleRemoveReviewItem = (productId: string, variantId: string) => {
    const nextItems = basketState.items.filter(
      (entry) => !(entry.productId === productId && entry.variantId === variantId)
    );
    onBasketStateChange({ ...basketState, items: nextItems });
  };

  const runSmartGeneration = (
    targetType: BasketType,
    targetBudgetMode = basketState.budgetMode,
    targetBudgetAmount = basketState.budgetAmount
  ) => {
    const nextSeed = basketState.generationSeed + 1;
    const previousIds = basketState.items.map((i) => i.productId);
    const recommended = generateSmartBasket(
      targetType,
      targetBudgetMode,
      targetBudgetAmount,
      nextSeed,
      previousIds
    );
    onBasketStateChange({
      ...basketState,
      basketType: targetType,
      budgetMode: targetBudgetMode,
      budgetAmount: targetBudgetAmount,
      buildMode: 'smart',
      items: recommended,
      generationSeed: nextSeed,
    });
    setPendingSmartType(null);
    setShowRegenerateModal(false);
  };

  const handleSmartBasketClick = () => {
    if (basketState.items.length > 0) {
      setPendingSmartType(basketState.basketType);
      setShowRegenerateModal(true);
      return;
    }
    runSmartGeneration(basketState.basketType);
  };

  const handleSelectBasketType = (type: BasketType) => {
    if (type === basketState.basketType) return;
    if (basketState.buildMode === 'smart' && basketState.items.length > 0) {
      // Never discard existing selections silently when switching category in Smart mode
      setPendingSmartType(type);
      setShowRegenerateModal(true);
      return;
    }
    onBasketStateChange({
      ...basketState,
      basketType: type,
    });
  };

  const handleApplyCustomBudget = () => {
    const parsed = Math.round(Number(customBudgetInput.replace(/[^\d.]/g, '')));
    if (!Number.isFinite(parsed) || parsed < 20 || parsed > 50000) {
      setCustomBudgetError('Enter a budget between ₹20 and ₹50,000.');
      return;
    }
    setCustomBudgetError('');
    setShowCustomBudget(false);
    onBasketStateChange({
      ...basketState,
      budgetMode: 'custom',
      budgetAmount: parsed,
    });
  };

  const handleAddEntireBasketToCart = () => {
    if (metrics.resolved.length === 0) return;
    const now = Date.now();
    // Guard against duplicate rapid submission
    if (now - lastAddBasketTapRef.current < 350) return;
    lastAddBasketTapRef.current = now;

    const snapshot = {
      productCount: metrics.productCount,
      packCount: metrics.packCount,
      subtotal: metrics.subtotal,
    };

    onAddBasketToCart(
      metrics.resolved.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
      }))
    );
    setAddedSnapshot(snapshot);
  };

  const replaceCandidates = useMemo(() => {
    if (!replaceTargetId) return [];
    const current = GROCERY_PRODUCTS.find((p) => p.id === replaceTargetId);
    const existingIds = new Set(basketState.items.map((i) => i.productId));
    return GROCERY_PRODUCTS.filter((p) => {
      if (p.inStock === false) return false;
      if (existingIds.has(p.id)) return false;
      if (current) return p.category === current.category;
      return true;
    }).sort((a, b) => a.featuredRank - b.featuredRank);
  }, [replaceTargetId, basketState.items]);

  const handleConfirmReplace = (replacement: GroceryProduct) => {
    if (!replaceTargetId) return;
    const defVar = getDefaultVariant(replacement);
    const nextItems = basketState.items.map((entry) =>
      entry.productId === replaceTargetId
        ? {
            productId: replacement.id,
            variantId: defVar.id,
            quantity: entry.quantity,
          }
        : entry
    );
    onBasketStateChange({ ...basketState, items: nextItems });
    setReplaceTargetId(null);
  };

  const budgetDisplayLabel = metrics.isUnlimited
    ? 'No Limit'
    : formatInr(metrics.effectiveBudget);

  const renderBottomNav = () => (
    <MobileBottomBar
      ariaLabel="Primary Shop Navigation"
      className="bg-white border-t border-[#E9EFE2]"
    >
      <button
        type="button"
        onClick={() => onNavigate('shop')}
        className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
      >
        <Home className="w-[18px] h-[18px]" aria-hidden="true" />
        <span className="text-[10px] font-medium mt-0.5">Home</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('categories', 'All')}
        className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
      >
        <LayoutGrid className="w-[18px] h-[18px]" aria-hidden="true" />
        <span className="text-[10px] font-medium mt-0.5">Categories</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('orders')}
        className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
      >
        <Package className="w-[18px] h-[18px]" aria-hidden="true" />
        <span className="text-[10px] font-medium mt-0.5">Orders</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('account')}
        className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
      >
        <User className="w-[18px] h-[18px]" aria-hidden="true" />
        <span className="text-[10px] font-medium mt-0.5">Account</span>
      </button>
    </MobileBottomBar>
  );

  return (
    <div className="relative h-full min-h-0 w-full bg-[#FAFDF8] text-[#141F0A]">
      {view === 'builder' ? (
        <ScrollableScreen
          id="build-basket-screen"
          ariaLabel="Build Your Basket"
          scrollRef={scrollContainerRef}
          className="bg-white text-[#141F0A]"
          header={
            <header className="shrink-0 z-30 bg-white border-b border-[#EEF2E9] pt-[env(safe-area-inset-top)]">
              <div className="h-[48px] px-3 flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('menu')}
                    aria-label="Open menu"
                    className="w-[38px] h-[38px] flex items-center justify-center rounded-full text-[#245A10] hover:bg-[#F3F8EC] cursor-pointer"
                  >
                    <Menu className="w-5 h-5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('shop')}
                    aria-label="greenO Home"
                    className="h-[34px] flex items-center cursor-pointer"
                  >
                    {!logoImgFailed ? (
                      <img
                        src={GREENO_HEADER_LOGO}
                        alt="greenO"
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

                <button
                  type="button"
                  onClick={() => onNavigate('location')}
                  aria-label={`Deliver to ${demoLocation}`}
                  className="h-[34px] max-w-[144px] px-2.5 rounded-full bg-[#F7FAF3] border border-[#E5ECE0] flex items-center gap-1.5 shrink min-w-0 cursor-pointer"
                >
                  <MapPin
                    className="w-3.5 h-3.5 text-[#498B1E] shrink-0 fill-[#498B1E]/15"
                    aria-hidden="true"
                  />
                  <span className="flex flex-col items-start min-w-0 leading-none">
                    <span className="text-[8.5px] text-[#66725B] font-medium leading-tight">
                      Deliver to
                    </span>
                    <span className="text-[11px] font-bold text-[#141F0A] leading-tight truncate max-w-[80px]">
                      {demoLocation}
                    </span>
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#2B3A1D] shrink-0" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('notifications')}
                    aria-label={
                      unreadNotifCount > 0
                        ? `Notifications (${unreadNotifCount} unread)`
                        : 'Notifications'
                    }
                    className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] cursor-pointer"
                  >
                    <Bell className="w-[17px] h-[17px]" aria-hidden="true" />
                    {unreadNotifCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E53935] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white">
                        {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                      </span>
                    )}
                  </button>

                  <button
                    id="basket-header-cart-btn"
                    type="button"
                    onClick={() => setIsCartOpen(true)}
                    aria-label={`Open cart with ${totalCartCount} items`}
                    className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] cursor-pointer"
                  >
                    <ShoppingCart className="w-[17px] h-[17px]" aria-hidden="true" />
                    {totalCartCount > 0 && (
                      <span
                        id="basket-header-cart-badge"
                        className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E53935] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
                      >
                        {totalCartCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </header>
          }
          footer={
            <div className="shrink-0 bg-white">
              {/* Floating Review Basket Bar cleanly stacked above 4-tab bottom nav */}
              <div className="px-2.5 pt-2 pb-1.5 bg-gradient-to-t from-white via-white to-white/95">
                <div
                  id="basket-floating-review-bar"
                  className="h-[46px] rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] px-3.5 flex items-center justify-between gap-2 shadow-[0_6px_18px_rgba(38,101,14,0.28)]"
                >
                  <div className="flex items-center gap-2 min-w-0 text-white">
                    <ShoppingBasket className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span
                      id="basket-bar-summary"
                      className="text-[13px] min-[390px]:text-[13.5px] font-bold truncate tabular-nums"
                    >
                      {metrics.productCount}{' '}
                      {metrics.productCount === 1 ? 'item' : 'items'} &bull;{' '}
                      {formatInr(metrics.subtotal)}
                    </span>
                  </div>

                  <button
                    id="open-review-basket-btn"
                    type="button"
                    disabled={metrics.resolved.length === 0}
                    onClick={() => setView('review')}
                    className={`h-[34px] px-3.5 rounded-full text-[12.5px] font-extrabold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all ${
                      metrics.resolved.length === 0
                        ? 'bg-white/60 text-[#2E5518] cursor-not-allowed'
                        : 'bg-white hover:bg-[#F3F8EC] active:scale-95 text-[#184B09] cursor-pointer shadow-sm'
                    }`}
                  >
                    <span>Review Basket</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              {renderBottomNav()}
            </div>
          }
        >
          <div className="pb-4 space-y-2.5">
            {/* Compact Hero Banner */}
            <section className="px-3 pt-2">
              <div className="relative rounded-[16px] bg-gradient-to-r from-[#F0F7E6] via-[#EBF5DD] to-[#F4FAEC] border border-[#E0EBD2] px-3.5 py-2.5 flex items-center justify-between gap-2 overflow-hidden">
                <div className="min-w-0 flex-1 z-10">
                  <div className="flex items-center gap-1.5">
                    <h1 className="font-sans text-[19px] min-[390px]:text-[21px] font-extrabold text-[#164A09] leading-tight tracking-tight">
                      Build Your Basket
                    </h1>
                    <Leaf
                      className="w-4 h-4 text-[#4B911D] fill-[#4B911D]/70 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-0.5 text-[11px] min-[390px]:text-[11.5px] text-[#3E4C31] leading-snug max-w-[215px]">
                    Choose products, set your budget and build your own basket.
                  </p>
                </div>

                <div className="w-[96px] min-[390px]:w-[112px] aspect-[4/3] shrink-0 flex items-center justify-center">
                  <img
                    src={HOMEPAGE_MEDIA.buildBasketHarvest}
                    alt="Fresh woven harvest basket"
                    loading="eager"
                    fetchPriority="high"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </section>

            {/* 5 Basket Type Tiles */}
            <section
              aria-label="Choose Basket Type"
              className="px-3 grid grid-cols-5 gap-1.5"
            >
              {BASKET_TYPES.map((bt) => {
                const active = basketState.basketType === bt.id;
                return (
                  <button
                    key={bt.id}
                    type="button"
                    data-basket-type={bt.id}
                    aria-pressed={active}
                    onClick={() => handleSelectBasketType(bt.id)}
                    className={`rounded-[12px] py-1.5 px-1 flex flex-col items-center justify-between min-h-[64px] border transition-all cursor-pointer active:scale-[0.97] ${
                      active
                        ? 'bg-gradient-to-b from-[#4E961E] to-[#26650E] border-[#26650E] text-white shadow-[0_4px_10px_rgba(38,101,14,0.22)]'
                        : 'bg-[#FAFDF8] border-[#E7EFE0] text-[#1A290E] hover:bg-[#F0F7E6]'
                    }`}
                  >
                    <div className="w-full h-[34px] flex items-center justify-center overflow-hidden">
                      {bt.image ? (
                        <img
                          src={bt.image}
                          alt={bt.label}
                          loading="eager"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <ShoppingBasket
                          className={`w-6 h-6 ${active ? 'text-white' : 'text-[#3F7E1C]'}`}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="mt-0.5 text-[9.5px] min-[380px]:text-[10.5px] font-bold leading-tight whitespace-nowrap">
                      {bt.label}
                    </span>
                  </button>
                );
              })}
            </section>

            {/* Set Your Budget (Optional) */}
            <section aria-label="Set Your Budget" className="px-3 pt-0.5">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-[#4B911D] text-white text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                    ₹
                  </span>
                  <h2 className="font-sans text-[13.5px] font-extrabold text-[#164A09] truncate">
                    Set Your Budget{' '}
                    <span className="font-medium text-[11.5px] text-[#4C5A3F]">
                      (Optional)
                    </span>
                  </h2>
                </div>
                <span className="text-[10px] text-[#5B684E] whitespace-nowrap hidden min-[375px]:inline">
                  Choose a limit or none
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
                {PRESET_BUDGETS.map((amt) => {
                  const active =
                    basketState.budgetMode === 'preset' &&
                    basketState.budgetAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      data-budget-preset={amt}
                      aria-pressed={active}
                      onClick={() => {
                        setShowCustomBudget(false);
                        setCustomBudgetError('');
                        onBasketStateChange({
                          ...basketState,
                          budgetMode: 'preset',
                          budgetAmount: amt,
                        });
                      }}
                      className={`h-[29px] px-2.5 rounded-full text-[11px] font-bold border shrink-0 whitespace-nowrap tabular-nums transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#4E961E] to-[#26650E] border-[#26650E] text-white shadow-sm'
                          : 'bg-white border-[#DCE6D0] text-[#1A290E] hover:bg-[#F3F8EC]'
                      }`}
                    >
                      {formatInr(amt)}
                    </button>
                  );
                })}

                <button
                  id="budget-custom-btn"
                  type="button"
                  aria-pressed={basketState.budgetMode === 'custom'}
                  onClick={() => {
                    setShowCustomBudget((prev) => !prev);
                    setCustomBudgetError('');
                  }}
                  className={`h-[29px] px-2.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-all cursor-pointer ${
                    basketState.budgetMode === 'custom'
                      ? 'bg-gradient-to-r from-[#4E961E] to-[#26650E] border-[#26650E] text-white shadow-sm'
                      : 'bg-white border-[#DCE6D0] text-[#1A290E] hover:bg-[#F3F8EC]'
                  }`}
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>
                    {basketState.budgetMode === 'custom'
                      ? formatInr(basketState.budgetAmount)
                      : 'Custom'}
                  </span>
                </button>

                <button
                  id="budget-unlimited-btn"
                  type="button"
                  aria-pressed={basketState.budgetMode === 'unlimited'}
                  onClick={() => {
                    setShowCustomBudget(false);
                    setCustomBudgetError('');
                    onBasketStateChange({
                      ...basketState,
                      budgetMode: 'unlimited',
                      budgetAmount: 0,
                    });
                  }}
                  className={`h-[29px] px-2.5 rounded-full text-[11px] font-bold border shrink-0 whitespace-nowrap transition-all cursor-pointer ${
                    basketState.budgetMode === 'unlimited'
                      ? 'bg-gradient-to-r from-[#4E961E] to-[#26650E] border-[#26650E] text-white shadow-sm'
                      : 'bg-white border-[#DCE6D0] text-[#1A290E] hover:bg-[#F3F8EC]'
                  }`}
                >
                  No Limit
                </button>
              </div>

              {showCustomBudget && (
                <div className="mt-2 p-2.5 rounded-xl bg-[#F5FAEE] border border-[#D8E7C6] flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      id="custom-budget-input"
                      type="number"
                      min={20}
                      max={50000}
                      inputMode="numeric"
                      value={customBudgetInput}
                      onChange={(e) => {
                        setCustomBudgetInput(e.target.value);
                        setCustomBudgetError('');
                      }}
                      placeholder="Enter budget in ₹ (e.g. 450)"
                      className="flex-1 min-w-0 h-[36px] px-3 rounded-lg bg-white border border-[#CFE0BC] text-[12.5px] text-[#141F0A] focus:outline-none focus:border-[#2F7514]"
                    />
                    <button
                      id="apply-custom-budget-btn"
                      type="button"
                      onClick={handleApplyCustomBudget}
                      className="h-[36px] px-3.5 rounded-lg bg-[#2F7514] hover:bg-[#255E0F] text-white text-[12px] font-bold shrink-0 cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {customBudgetError && (
                    <p className="text-[11px] font-medium text-[#A6281F]">
                      {customBudgetError}
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Mode Cards: Smart Basket & Build It Yourself */}
            <section className="px-3 grid grid-cols-2 gap-2">
              <div
                className={`relative rounded-[14px] p-2.5 border transition-all flex flex-col justify-between ${
                  basketState.buildMode === 'smart'
                    ? 'bg-[#EFF7E4] border-[1.5px] border-[#2F7514] shadow-[0_2px_8px_rgba(47,117,20,0.12)]'
                    : 'bg-white border-[#E4ECE0]'
                }`}
              >
                {basketState.buildMode === 'smart' && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 -right-1.5 w-5 h-5 rounded-full bg-[#2F7514] text-white flex items-center justify-center ring-2 ring-white"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <button
                  id="smart-basket-mode-btn"
                  type="button"
                  onClick={handleSmartBasketClick}
                  className="text-left flex items-start gap-2 cursor-pointer"
                >
                  <Sparkles
                    className="w-5 h-5 text-[#3F8919] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="text-[12.5px] min-[390px]:text-[13.5px] font-extrabold text-[#141F0A] leading-tight">
                      Smart Basket
                    </h3>
                    <p className="mt-0.5 text-[10px] text-[#4C5A3F] leading-snug">
                      Suggested basket within your budget.
                    </p>
                  </div>
                </button>

                {basketState.buildMode === 'smart' && basketState.items.length > 0 && (
                  <button
                    id="regenerate-basket-trigger-btn"
                    type="button"
                    onClick={() => {
                      setPendingSmartType(basketState.basketType);
                      setShowRegenerateModal(true);
                    }}
                    className="mt-2 h-[24px] px-2 rounded-full bg-white border border-[#C6DDA9] text-[#1E580C] text-[10px] font-bold inline-flex items-center justify-center gap-1 hover:bg-[#E7F4DA] cursor-pointer w-fit"
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    <span>Regenerate</span>
                  </button>
                )}
              </div>

              <button
                id="build-yourself-mode-btn"
                type="button"
                onClick={() =>
                  onBasketStateChange({ ...basketState, buildMode: 'custom' })
                }
                className={`relative rounded-[14px] p-2.5 border text-left flex items-start gap-2 transition-all cursor-pointer ${
                  basketState.buildMode === 'custom'
                    ? 'bg-[#EFF7E4] border-[1.5px] border-[#2F7514] shadow-[0_2px_8px_rgba(47,117,20,0.12)]'
                    : 'bg-white border-[#E4ECE0]'
                }`}
              >
                {basketState.buildMode === 'custom' && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 -right-1.5 w-5 h-5 rounded-full bg-[#2F7514] text-white flex items-center justify-center ring-2 ring-white"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <ShoppingBasket
                  className="w-5 h-5 text-[#3F8919] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h3 className="text-[12.5px] min-[390px]:text-[13.5px] font-extrabold text-[#141F0A] leading-tight">
                    Build It Yourself
                  </h3>
                  <p className="mt-0.5 text-[10px] text-[#4C5A3F] leading-snug">
                    Add products, set quantity freely.
                  </p>
                </div>
              </button>
            </section>

            {/* Your Basket Progress Bar */}
            <section className="px-3">
              <div className="rounded-[14px] bg-[#F2F8EA] border border-[#E0EBD2] px-3 py-2 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white border border-[#E0EBD2] flex items-center justify-center text-[#3D8219] shrink-0">
                  <ShoppingBasket className="w-4 h-4" aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-[12px] min-[390px]:text-[12.5px] font-extrabold text-[#16270B] truncate">
                      Your Basket Progress
                    </h2>
                    <span
                      id="basket-progress-value"
                      className="text-[11.5px] font-extrabold text-[#16270B] tabular-nums shrink-0"
                    >
                      {formatInr(metrics.subtotal)}{' '}
                      <span className="font-medium text-[#4E5C41]">
                        {metrics.isUnlimited
                          ? '• No Limit'
                          : `of ${formatInr(metrics.effectiveBudget)}`}
                      </span>
                    </span>
                  </div>

                  <div className="mt-1.5 h-2 w-full rounded-full bg-[#DCE6D0] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        metrics.overBudgetBy > 0
                          ? 'bg-[#D94E28]'
                          : 'bg-gradient-to-r from-[#58A320] to-[#2B6E10]'
                      }`}
                      style={{ width: `${metrics.progressPct}%` }}
                    />
                  </div>

                  <div className="mt-1 flex items-center justify-between text-[10.5px]">
                    <span className="text-[#566449] tabular-nums">
                      {metrics.productCount}{' '}
                      {metrics.productCount === 1 ? 'product' : 'products'} &bull;{' '}
                      {metrics.packCount}{' '}
                      {metrics.packCount === 1 ? 'pack' : 'packs'}
                    </span>

                    <span
                      id="basket-progress-remaining"
                      className={`font-bold tabular-nums ${
                        metrics.overBudgetBy > 0 ? 'text-[#C23E1B]' : 'text-[#23650D]'
                      }`}
                    >
                      {metrics.isUnlimited
                        ? 'Flexible budget'
                        : metrics.overBudgetBy > 0
                        ? `Over by ${formatInr(metrics.overBudgetBy)}`
                        : `Remaining: ${formatInr(metrics.remainingBudget)}`}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Search, Sort & Filter Bar */}
            <section className="px-3 flex items-center gap-1.5">
              <div className="flex-1 min-w-0 h-[36px] rounded-full bg-[#FAFDF8] border border-[#DCE6D0] px-3 flex items-center gap-1.5 focus-within:border-[#4B8B20]">
                <Search className="w-4 h-4 text-[#4B8B20] shrink-0" aria-hidden="true" />
                <input
                  id="basket-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tomato, apple..."
                  className="w-full min-w-0 bg-transparent text-[12px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="text-[#5B684E] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                id="basket-sort-btn"
                type="button"
                onClick={() => setShowSortSheet(true)}
                className="h-[36px] px-2.5 rounded-full bg-white border border-[#DCE6D0] text-[11.5px] font-bold text-[#1A290E] inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[#3F7E1C]" aria-hidden="true" />
                <span className="hidden min-[360px]:inline">Sort</span>
              </button>

              <button
                id="basket-filter-btn"
                type="button"
                onClick={() => setShowFilterSheet(true)}
                className={`h-[36px] px-2.5 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                  activeFilterCount > 0
                    ? 'bg-[#EFF7E4] border-[#2F7514] text-[#1C540B]'
                    : 'bg-white border-[#DCE6D0] text-[#1A290E]'
                }`}
              >
                <SlidersHorizontal
                  className="w-3.5 h-3.5 text-[#3F7E1C]"
                  aria-hidden="true"
                />
                <span className="hidden min-[360px]:inline">
                  Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>
            </section>

            {/* Category Sub-Filter Pills */}
            <section className="px-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {CATEGORY_CHIPS.map((chip) => {
                const active = activeChip === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveChip(chip)}
                    className={`h-[29px] px-3.5 rounded-full text-[11.5px] font-bold border shrink-0 whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#4E961E] to-[#26650E] border-[#26650E] text-white'
                        : 'bg-[#F5F8F1] border-[#E4ECE0] text-[#1F2E12] hover:bg-[#EAF3DF]'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </section>

            {/* 2-Column Compact Product Grid (1-col horizontal row on 320px for crisp readability) */}
            <section
              aria-label="Basket Catalogue"
              className="px-3 grid grid-cols-1 min-[355px]:grid-cols-2 gap-2"
            >
              {visibleProducts.length === 0 ? (
                <div className="col-span-full rounded-2xl bg-[#FAFDF8] border border-[#E6EEE0] p-6 text-center space-y-2">
                  <p className="text-sm font-bold text-[#1A4D09]">
                    No products match your filter
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilters(DEFAULT_FILTERS);
                      setActiveChip('All');
                    }}
                    className="h-9 px-4 rounded-full bg-[#2F7514] text-white text-xs font-bold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                visibleProducts.map((product) => {
                  const defVar = getDefaultVariant(product);
                  const qty = getProductQtyInBasket(product.id);
                  const isFav = favoriteIds.includes(product.id);
                  const displayName = product.categoryDisplayName ?? product.name;

                  return (
                    <article
                      key={product.id}
                      data-basket-product={product.id}
                      className="rounded-[12px] bg-white border border-[#E7EFE0] shadow-[0_1px_2px_rgba(20,31,10,0.03)] p-1.5 flex items-center gap-2 min-w-0"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProduct?.(product.id)}
                        aria-label={`View ${displayName}`}
                        className="w-[58px] h-[54px] shrink-0 rounded-lg bg-[#FAFDF8] p-0.5 flex items-center justify-center overflow-hidden cursor-pointer"
                      >
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={displayName}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Leaf className="w-5 h-5 text-[#3D7E1C]" aria-hidden="true" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenProduct?.(product.id)}
                            className="min-w-0 text-left cursor-pointer"
                          >
                            <h3 className="text-[11.5px] font-bold text-[#141F0A] leading-tight truncate">
                              {product.name}
                            </h3>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(product.id)}
                            aria-label={
                              isFav
                                ? `Remove ${displayName} from wishlist`
                                : `Save ${displayName} to wishlist`
                            }
                            aria-pressed={isFav}
                            className="shrink-0 p-0.5 cursor-pointer"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                isFav
                                  ? 'fill-[#E53935] text-[#E53935]'
                                  : 'text-[#5A674F]'
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <p className="text-[9.5px] text-[#66725B] leading-tight truncate">
                          {defVar.label}
                        </p>

                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span className="text-[12px] font-extrabold text-[#141F0A] tabular-nums">
                            {formatInr(defVar.price)}
                          </span>

                          {qty > 0 ? (
                            <div className="h-[24px] rounded-full bg-[#EAF5DE] border border-[#CDE1B6] flex items-center px-0.5 gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSetBasketQuantity(product, -1)}
                                aria-label={`Decrease ${product.name} in basket`}
                                className="w-[20px] h-[20px] rounded-full bg-white text-[#22580E] flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-[14px] text-center text-[10.5px] font-extrabold text-[#1B4A09] tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleSetBasketQuantity(product, 1)}
                                aria-label={`Increase ${product.name} in basket`}
                                className="w-[20px] h-[20px] rounded-full bg-white text-[#22580E] flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-2.5 h-2.5" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetBasketQuantity(product, 1)}
                              aria-label={`Add ${product.name} to basket`}
                              className="h-[24px] px-2 rounded-full bg-[#EDF6E2] hover:bg-[#DFEFCE] border border-[#CFE2B8] text-[#22580E] text-[10px] font-extrabold inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer shrink-0"
                            >
                              <span>ADD +</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </div>
        </ScrollableScreen>
      ) : (
        /* ================= REVIEW YOUR BASKET VIEW ================= */
        <ScrollableScreen
          id="review-basket-screen"
          ariaLabel="Review Your Basket"
          scrollRef={scrollContainerRef}
          className="bg-[#FAFDF8] text-[#141F0A]"
          header={
            <header className="shrink-0 z-30 bg-white border-b border-[#EEF2E9] pt-[env(safe-area-inset-top)]">
              <div className="h-[52px] px-3 flex items-center justify-between gap-2">
                <button
                  id="review-back-btn"
                  type="button"
                  onClick={() => setView('builder')}
                  aria-label="Back to Build Your Basket"
                  className="w-[38px] h-[38px] rounded-full bg-[#F7FAF3] hover:bg-[#EDF6E2] border border-[#E5ECE0] flex items-center justify-center text-[#1B4A09] cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  aria-label="greenO Home"
                  className="h-[34px] flex items-center cursor-pointer"
                >
                  <img
                    src={GREENO_HEADER_LOGO}
                    alt="greenO"
                    className="h-[31px] w-auto object-contain select-none"
                  />
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate('notifications')}
                    aria-label={
                      unreadNotifCount > 0
                        ? `Notifications (${unreadNotifCount} unread)`
                        : 'Notifications'
                    }
                    className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] cursor-pointer"
                  >
                    <Bell className="w-[17px] h-[17px]" aria-hidden="true" />
                    {unreadNotifCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E53935] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white">
                        {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsCartOpen(true)}
                    aria-label={`Open cart with ${totalCartCount} items`}
                    className="relative w-[36px] h-[36px] rounded-full bg-[#F7FAF3] border border-[#E8EEE2] flex items-center justify-center text-[#1F3A0D] cursor-pointer"
                  >
                    <ShoppingCart className="w-[17px] h-[17px]" aria-hidden="true" />
                    {totalCartCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E53935] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white">
                        {totalCartCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </header>
          }
          footer={
            <footer className="shrink-0 bg-white border-t border-[#E6EEE0] px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
              <button
                id="add-basket-to-cart-btn"
                type="button"
                disabled={metrics.resolved.length === 0}
                onClick={handleAddEntireBasketToCart}
                className={`w-full h-[48px] rounded-full text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(38,101,14,0.25)] transition-all ${
                  metrics.resolved.length === 0
                    ? 'bg-[#B9C8AD] cursor-not-allowed'
                    : 'bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.98] cursor-pointer'
                }`}
              >
                <ShoppingBasket className="w-5 h-5" aria-hidden="true" />
                <span>
                  Add Basket to Cart &nbsp;|&nbsp; {formatInr(metrics.totalPayable)}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </footer>
          }
        >
          <div className="px-3 pt-2.5 pb-5 space-y-3">
            {/* Hero */}
            <section className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h1 className="font-sans text-[20px] min-[390px]:text-[22px] font-extrabold text-[#164A09] leading-tight">
                    Review Your Basket
                  </h1>
                  <Leaf
                    className="w-4 h-4 text-[#4B911D] fill-[#4B911D]/70 shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#3F4D32] leading-snug">
                  Check items, update quantity or replace products.
                </p>
              </div>
              <div className="w-[88px] min-[390px]:w-[100px] aspect-[4/3] shrink-0">
                <img
                  src={HOMEPAGE_MEDIA.buildBasketHarvest}
                  alt="Basket"
                  className="w-full h-full object-contain"
                />
              </div>
            </section>

            {/* Compact Summary Strip */}
            <section className="rounded-[14px] bg-white border border-[#E6EEE0] shadow-[0_1px_4px_rgba(20,38,8,0.04)] px-2.5 py-2 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[#EFF7E4] text-[#2F7514] flex items-center justify-center shrink-0">
                  <ShoppingBasket className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold text-[#141F0A] truncate">
                    {basketState.basketType} Basket
                  </p>
                  <p className="text-[9.5px] text-[#5B684E] leading-tight">
                    Type
                  </p>
                </div>
              </div>

              <div className="text-center shrink-0">
                <p className="text-[11px] font-extrabold text-[#141F0A] tabular-nums">
                  {budgetDisplayLabel}
                </p>
                <p className="text-[9.5px] text-[#5B684E] leading-tight">Budget</p>
              </div>

              <div className="text-center shrink-0">
                <p className="text-[11px] font-extrabold text-[#141F0A] tabular-nums">
                  {metrics.productCount} Items
                </p>
                <p className="text-[9.5px] text-[#5B684E] leading-tight">
                  {metrics.packCount} packs
                </p>
              </div>

              <button
                id="review-edit-basket-btn"
                type="button"
                onClick={() => setView('builder')}
                className="h-[28px] px-2.5 rounded-full bg-[#F5F9EE] hover:bg-[#EAF3DF] border border-[#CBE0B4] text-[#1D540B] text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Edit</span>
              </button>
            </section>

            {/* Basket Items List */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-[15px] font-extrabold text-[#141F0A]">
                  Basket Items
                </h2>
                <span className="text-[12px] font-semibold text-[#4E5C41] tabular-nums">
                  {metrics.productCount}{' '}
                  {metrics.productCount === 1 ? 'Item' : 'Items'}
                </span>
              </div>

              {metrics.resolved.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E6EEE0] p-6 text-center space-y-2">
                  <p className="text-sm font-bold text-[#1A4D09]">
                    Your basket is empty
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('builder')}
                    className="h-9 px-4 rounded-full bg-[#2F7514] text-white text-xs font-bold cursor-pointer"
                  >
                    Add Products
                  </button>
                </div>
              ) : (
                metrics.resolved.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="rounded-[14px] bg-white border border-[#E7EFE0] shadow-[0_1px_3px_rgba(20,38,8,0.03)] p-2.5 flex items-center gap-2.5"
                  >
                    <div className="w-[54px] h-[50px] rounded-lg bg-[#FAFDF8] p-0.5 shrink-0 flex items-center justify-center">
                      {item.product.image ? (
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Leaf className="w-5 h-5 text-[#3D7E1C]" aria-hidden="true" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[12.5px] font-bold text-[#141F0A] leading-tight truncate">
                            {item.product.name}
                          </h3>
                          <p className="text-[10.5px] text-[#5B684E] leading-tight mt-0.5 tabular-nums">
                            {item.variantLabel} | {formatInr(item.unitPrice)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveReviewItem(item.productId, item.variantId)
                          }
                          aria-label={`Remove ${item.product.name}`}
                          className="text-[#5B684E] hover:text-[#B3261E] p-0.5 cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setReplaceTargetId(item.productId)}
                          className="h-[24px] px-2 rounded-full bg-[#F5F9EE] hover:bg-[#EAF3DF] border border-[#D4E6BF] text-[#1D540B] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Replace</span>
                        </button>

                        <div className="flex items-center gap-2">
                          <div className="h-[26px] rounded-full bg-[#EAF5DE] border border-[#CDE1B6] flex items-center px-1 gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleReviewItemQty(item.productId, item.variantId, -1)
                              }
                              aria-label={`Decrease quantity of ${item.product.name}`}
                              className="w-5 h-5 rounded-full bg-white text-[#22580E] flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <span className="min-w-[16px] text-center text-[11px] font-extrabold text-[#1A4D09] tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleReviewItemQty(item.productId, item.variantId, 1)
                              }
                              aria-label={`Increase quantity of ${item.product.name}`}
                              className="w-5 h-5 rounded-full bg-white text-[#22580E] flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>

                          <span className="min-w-[40px] text-right text-[13px] font-extrabold text-[#141F0A] tabular-nums">
                            {formatInr(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Dual Action Strip: Add More Items | Apply Offers */}
            <section className="rounded-[14px] bg-[#EFF7E4] border border-[#DCEBCA] grid grid-cols-2 divide-x divide-[#D4E6BF]">
              <button
                type="button"
                onClick={() => setView('builder')}
                className="p-2.5 flex items-center gap-2 text-left hover:bg-[#E7F4DA] rounded-l-[14px] cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full border-[1.5px] border-[#2F7514] text-[#2F7514] flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11.5px] font-extrabold text-[#141F0A] truncate">
                    Add More Items
                  </span>
                  <span className="block text-[9.5px] text-[#4C5A3F] truncate">
                    Continue building
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowOffersSheet(true)}
                className="p-2.5 flex items-center gap-2 text-left hover:bg-[#E7F4DA] rounded-r-[14px] cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-white text-[#2F7514] flex items-center justify-center shrink-0">
                  <Tag className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11.5px] font-extrabold text-[#141F0A] truncate">
                    Apply Offers
                  </span>
                  <span className="block text-[9.5px] text-[#4C5A3F] truncate">
                    View deals
                  </span>
                </span>
              </button>
            </section>

            {/* Side-by-side Basket Summary & Budget Status */}
            <section className="grid grid-cols-1 min-[355px]:grid-cols-2 gap-2.5">
              <div className="rounded-[14px] bg-white border border-[#E6EEE0] p-3 space-y-2">
                <h2 className="text-[13px] font-extrabold text-[#141F0A]">
                  Basket Summary
                </h2>
                <div className="space-y-1 text-[11.5px]">
                  <div className="flex justify-between gap-2 text-[#4C5A3F]">
                    <span>Items ({metrics.productCount})</span>
                    <span className="font-bold text-[#141F0A] tabular-nums">
                      {formatInr(metrics.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-[#4C5A3F]">
                    <span>Delivery Fee</span>
                    <span className="font-bold text-[#141F0A] tabular-nums">
                      {metrics.deliveryFee === 0
                        ? 'Free'
                        : formatInr(metrics.deliveryFee)}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-[#EFF7E4] px-2.5 py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-extrabold text-[#164A09]">
                    Total Payable
                  </span>
                  <span className="text-[13.5px] font-extrabold text-[#164A09] tabular-nums">
                    {formatInr(metrics.totalPayable)}
                  </span>
                </div>
              </div>

              <div className="rounded-[14px] bg-white border border-[#E6EEE0] p-3 space-y-2">
                <h2 className="text-[13px] font-extrabold text-[#141F0A]">
                  Budget Status
                </h2>
                <div className="space-y-1 text-[11.5px]">
                  <div className="flex justify-between gap-2 text-[#4C5A3F]">
                    <span>Your Budget</span>
                    <span className="font-bold text-[#141F0A] tabular-nums">
                      {budgetDisplayLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-[#4C5A3F]">
                    <span>Basket Value</span>
                    <span className="font-bold text-[#141F0A] tabular-nums">
                      {formatInr(metrics.subtotal)}
                    </span>
                  </div>
                </div>

                <div
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-bold flex items-center gap-1 ${
                    metrics.overBudgetBy > 0
                      ? 'bg-[#FFEBE4] text-[#C23E1B]'
                      : 'bg-[#EFF7E4] text-[#1D540B]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums truncate">
                    {metrics.isUnlimited
                      ? 'No spending limit'
                      : metrics.overBudgetBy > 0
                      ? `${formatInr(metrics.overBudgetBy)} over budget`
                      : `${formatInr(metrics.remainingBudget)} remaining`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-[#DCE6D0] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        metrics.overBudgetBy > 0
                          ? 'bg-[#D94E28]'
                          : 'bg-gradient-to-r from-[#58A320] to-[#2B6E10]'
                      }`}
                      style={{ width: `${metrics.progressPct}%` }}
                    />
                  </div>
                  <span className="text-[10.5px] font-bold text-[#2F3E21] tabular-nums">
                    {metrics.isUnlimited ? '—' : `${metrics.progressPct}%`}
                  </span>
                </div>
              </div>
            </section>
          </div>
        </ScrollableScreen>
      )}

      {/* Sort Bottom Sheet */}
      {showSortSheet && (
        <div
          className="absolute inset-0 z-50 bg-[#18210B]/40 flex items-end"
          onClick={() => setShowSortSheet(false)}
        >
          <div
            className="w-full rounded-t-[22px] bg-white p-4 pb-[max(20px,env(safe-area-inset-bottom))] space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-[15px] font-extrabold text-[#164A09]">
                Sort Products
              </h3>
              <button
                type="button"
                onClick={() => setShowSortSheet(false)}
                aria-label="Close sort"
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSortOption(opt);
                  setShowSortSheet(false);
                }}
                className={`w-full h-11 px-3.5 rounded-xl text-left text-[13px] font-semibold flex items-center justify-between cursor-pointer ${
                  sortOption === opt
                    ? 'bg-[#EFF7E4] text-[#1D540B] font-bold'
                    : 'text-[#1E2B12] hover:bg-[#FAFDF8]'
                }`}
              >
                <span>{SORT_LABELS[opt]}</span>
                {sortOption === opt && <Check className="w-4 h-4 text-[#2F7514]" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bottom Sheet */}
      {showFilterSheet && (
        <div
          className="absolute inset-0 z-50 bg-[#18210B]/40 flex items-end"
          onClick={() => setShowFilterSheet(false)}
        >
          <div
            className="w-full rounded-t-[22px] bg-white p-4 pb-[max(20px,env(safe-area-inset-bottom))] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-extrabold text-[#164A09]">
                Filter Products
              </h3>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                aria-label="Close filters"
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11.5px] font-bold text-[#4C5A3F]">Price Range</p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'All Prices'],
                    ['under-50', 'Under ₹50'],
                    ['50-to-150', '₹50 – ₹150'],
                    ['above-150', 'Above ₹150'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, price: key }))}
                    className={`h-8 px-3 rounded-full text-[11.5px] font-bold border cursor-pointer ${
                      filters.price === key
                        ? 'bg-[#2F7514] border-[#2F7514] text-white'
                        : 'bg-white border-[#DCE6D0] text-[#1D2B10]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between text-[13px] font-semibold text-[#1D2B10] cursor-pointer">
                <span>Discounted items only</span>
                <input
                  type="checkbox"
                  checked={filters.discountedOnly}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      discountedOnly: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#2F7514]"
                />
              </label>

              <label className="flex items-center justify-between text-[13px] font-semibold text-[#1D2B10] cursor-pointer">
                <span>Wishlist items only</span>
                <input
                  type="checkbox"
                  checked={filters.favoritesOnly}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      favoritesOnly: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#2F7514]"
                />
              </label>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="flex-1 h-11 rounded-full border border-[#2F7514] text-[#1D540B] text-[13px] font-bold cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setShowFilterSheet(false)}
                className="flex-1 h-11 rounded-full bg-[#2F7514] text-white text-[13px] font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Replace Item Picker Sheet */}
      {replaceTargetId && (
        <div
          className="absolute inset-0 z-50 bg-[#18210B]/45 flex items-end"
          onClick={() => setReplaceTargetId(null)}
        >
          <div
            className="w-full max-h-[72%] rounded-t-[22px] bg-white p-4 pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF2E9]">
              <h3 className="text-[15px] font-extrabold text-[#164A09]">
                Replace with Similar Item
              </h3>
              <button
                type="button"
                onClick={() => setReplaceTargetId(null)}
                aria-label="Close replace sheet"
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar pt-2 space-y-2">
              {replaceCandidates.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#5B684E]">
                  All eligible items from this category are already in your basket.
                </p>
              ) : (
                replaceCandidates.map((cand) => {
                  const def = getDefaultVariant(cand);
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => handleConfirmReplace(cand)}
                      className="w-full p-2.5 rounded-xl bg-[#FAFDF8] hover:bg-[#EFF7E4] border border-[#E6EEE0] flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <div className="w-12 h-11 rounded-lg bg-white p-0.5 shrink-0 flex items-center justify-center">
                        {cand.image && (
                          <img
                            src={cand.image}
                            alt={cand.name}
                            className="w-full h-full object-contain"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12.5px] font-bold text-[#141F0A] truncate">
                          {cand.categoryDisplayName ?? cand.name}
                        </p>
                        <p className="text-[10.5px] text-[#5B684E]">{def.label}</p>
                      </div>
                      <span className="text-[13px] font-extrabold text-[#1D540B] tabular-nums shrink-0">
                        {formatInr(def.price)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sample Offers Sheet */}
      {showOffersSheet && (
        <div
          className="absolute inset-0 z-50 bg-[#18210B]/40 flex items-end"
          onClick={() => setShowOffersSheet(false)}
        >
          <div
            className="w-full rounded-t-[22px] bg-white p-4 pb-[max(20px,env(safe-area-inset-bottom))] space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-extrabold text-[#164A09]">
                Available Delivery Benefits
              </h3>
              <button
                type="button"
                onClick={() => setShowOffersSheet(false)}
                aria-label="Close offers"
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl bg-[#EFF7E4] border border-[#CFE2B8] p-3 text-[12px] text-[#1D430D] space-y-1">
              <p className="font-bold">
                Free Delivery on orders {formatInr(FREE_DELIVERY_THRESHOLD)} and above
              </p>
              <p className="text-[11px] text-[#455537]">
                {metrics.subtotal >= FREE_DELIVERY_THRESHOLD
                  ? 'Unlocked automatically for this basket.'
                  : `Add ${formatInr(
                      FREE_DELIVERY_THRESHOLD - metrics.subtotal
                    )} more to unlock free delivery.`}
              </p>
            </div>
            <p className="text-[10.5px] text-[#66725B] italic">
              Promo coupon codes are not enabled in development mode.
            </p>
          </div>
        </div>
      )}

      {/* Confirmation Popups */}
      <RegenerateBasketModal
        isOpen={showRegenerateModal}
        onRegenerate={() =>
          runSmartGeneration(pendingSmartType ?? basketState.basketType)
        }
        onKeepCurrent={() => {
          setPendingSmartType(null);
          setShowRegenerateModal(false);
        }}
        onClose={() => {
          setPendingSmartType(null);
          setShowRegenerateModal(false);
        }}
      />

      <BasketAddedModal
        isOpen={addedSnapshot !== null}
        productCount={addedSnapshot?.productCount ?? 0}
        packCount={addedSnapshot?.packCount ?? 0}
        subtotal={addedSnapshot?.subtotal ?? 0}
        onViewCart={() => {
          setAddedSnapshot(null);
          setIsCartOpen(true);
        }}
        onContinueShopping={() => {
          setAddedSnapshot(null);
          onNavigate('shop');
        }}
        onClose={() => setAddedSnapshot(null)}
      />

      {/* Shared Cart Drawer */}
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
