import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Info,
  Leaf,
  Minus,
  Plus,
  Share2,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { getDynamicProductMeta } from '../data/productCareDetails';
import {
  calcDiscountPercent,
  formatInr,
  GREENO_HEADER_LOGO,
  GROCERY_PRODUCTS,
} from '../data/products';
import { AppRoute, getProductPath } from '../navigation/router';
import { CartItem, GroceryProduct, ProductCategory } from '../types/grocery';
import { CartDrawer } from './CartDrawer';
import { ScrollableScreen } from './layout/MobileLayout';

interface ProductDetailsPageProps {
  productId: string;
  cartItems: CartItem[];
  favoriteIds: string[];
  demoLocation: string;
  onBack: () => void;
  onOpenProduct: (productId: string) => void;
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

export function ProductDetailsPage({
  productId,
  cartItems,
  favoriteIds,
  demoLocation,
  onBack,
  onOpenProduct,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onToggleFavorite,
  onNavigate,
}: ProductDetailsPageProps) {
  const product = useMemo(
    () => GROCERY_PRODUCTS.find((p) => p.id === productId) ?? null,
    [productId]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCareOpen, setIsCareOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [addFeedback, setAddFeedback] = useState(false);

  const scrollContainerRef = useRef<HTMLElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const lastAddTapRef = useRef<number>(0);

  // Sync default variant, gallery slide, accordions, and scroll on product change
  useEffect(() => {
    if (!product) return;
    const firstAvailable =
      product.variants.find((v) => v.inStock !== false) ?? product.variants[0];
    setSelectedVariantId(firstAvailable?.id ?? '');
    setActiveImageIndex(0);
    setIsDetailsOpen(false);
    setIsCareOpen(false);
    setShareNotice(null);
    setAddFeedback(false);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [product]);

  // Auto-dismiss share toast gently
  useEffect(() => {
    if (!shareNotice) return;
    const t = window.setTimeout(() => setShareNotice(null), 2600);
    return () => window.clearTimeout(t);
  }, [shareNotice]);

  // Auto-clear add feedback pulse
  useEffect(() => {
    if (!addFeedback) return;
    const t = window.setTimeout(() => setAddFeedback(false), 700);
    return () => window.clearTimeout(t);
  }, [addFeedback]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  // Distinct high-resolution gallery images (indicators only show when >1 distinct image exists)
  const galleryImages = useMemo(() => {
    if (!product) return [];
    const candidates = [
      ...(product.galleryImages ?? []),
      ...(product.image ? [product.image] : []),
    ];
    return Array.from(new Set(candidates.filter(Boolean)));
  }, [product]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return GROCERY_PRODUCTS.filter(
      (p) => p.category === product.category && p.id !== product.id
    ).sort((a, b) => a.featuredRank - b.featuredRank);
  }, [product]);

  // Clean fallback when an invalid product URL is visited directly
  if (!product) {
    return (
      <ScrollableScreen
        id="product-not-found-screen"
        ariaLabel="Product Not Found"
        className="bg-white text-[#141F0A]"
        header={
          <header className="shrink-0 z-30 bg-white border-b border-[#EEF2E9] pt-[env(safe-area-inset-top)]">
            <div className="h-[54px] px-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="w-[38px] h-[38px] rounded-full bg-[#F7FAF3] border border-[#E6EEE0] flex items-center justify-center text-[#1B4A09] active:scale-95 transition-transform cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <img
                src={GREENO_HEADER_LOGO}
                alt="greenO"
                className="h-[31px] w-auto object-contain"
              />
              <span className="w-[38px]" aria-hidden="true" />
            </div>
          </header>
        }
      >
        <div className="px-6 py-16 text-center space-y-3">
          <h1 className="font-sans text-lg font-extrabold text-[#1A4D09]">
            Product unavailable
          </h1>
          <p className="text-sm text-[#5A674F]">
            We couldn&apos;t find this item in the current greenO catalogue.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('categories', 'All')}
            className="mt-2 h-[42px] px-5 rounded-full bg-[#2F7514] text-white text-sm font-bold cursor-pointer"
          >
            Browse All Products
          </button>
        </div>
      </ScrollableScreen>
    );
  }

  const titleText = product.categoryDisplayName ?? product.name;
  const displayVariants =
    product.variants.length > 0
      ? product.variants
      : [
          {
            id: 'default',
            label: product.unit,
            price: product.price,
            originalPrice: product.originalPrice,
            inStock: product.inStock,
          },
        ];
  const activeVariant =
    displayVariants.find((v) => v.id === selectedVariantId) ?? displayVariants[0];
  const variantId = activeVariant?.id ?? 'default';
  const variantLabel = activeVariant?.label ?? product.unit;
  const unitPrice = activeVariant?.price ?? product.price;
  const origPrice = activeVariant?.originalPrice ?? product.originalPrice;
  const discountPct = calcDiscountPercent(unitPrice, origPrice);
  const isVariantInStock =
    product.inStock !== false && activeVariant?.inStock !== false;
  const isFav = favoriteIds.includes(product.id);
  const isCutVegPack = product.category === 'Cut Veg';

  const variantCartQty =
    cartItems.find(
      (item) => item.productId === product.id && item.variantId === variantId
    )?.quantity ?? 0;

  const meta = getDynamicProductMeta(product, variantLabel);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${getProductPath(product.id)}`;
    const shareData = {
      title: `${titleText} | greenO`,
      text: `${titleText} (${variantLabel}) for ${formatInr(unitPrice)} on greenO`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch {
      // User dismissed share sheet or share unavailable; fall through to copy
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareNotice('Product link copied');
        return;
      }
    } catch {
      // Ignore clipboard permission errors
    }
    setShareNotice('Link ready to share');
  };

  const handlePrimaryAdd = () => {
    if (!isVariantInStock) return;
    const now = Date.now();
    // Guard against accidental rapid double-submission
    if (now - lastAddTapRef.current < 240) return;
    lastAddTapRef.current = now;
    onAddToCart(product.id, variantId, 1);
    setAddFeedback(true);
  };

  const handleGalleryTouchStart = (clientX: number) => {
    touchStartXRef.current = clientX;
  };

  const handleGalleryTouchEnd = (clientX: number) => {
    if (touchStartXRef.current === null || galleryImages.length <= 1) return;
    const delta = clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 36) return;
    if (delta < 0) {
      setActiveImageIndex((i) => (i + 1) % galleryImages.length);
    } else {
      setActiveImageIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length);
    }
  };

  const getRelatedDefaultQty = (rel: GroceryProduct) => {
    const defId = rel.variants[0]?.id ?? 'default';
    return (
      cartItems.find((item) => item.productId === rel.id && item.variantId === defId)
        ?.quantity ?? 0
    );
  };

  return (
    <div className="relative h-full min-h-0 w-full bg-white text-[#141F0A]">
      <ScrollableScreen
        id={`product-details-screen-${product.id}`}
        ariaLabel={`${titleText} Product Details`}
        scrollRef={scrollContainerRef}
        className="bg-white text-[#141F0A]"
        header={
          /* 1. Compact Header: Back, greenO logo, Share, Wishlist, Live Cart */
          <header className="shrink-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#F1F5EC] pt-[env(safe-area-inset-top)]">
            <div className="h-[54px] px-3 flex items-center justify-between gap-2">
              <div className="flex items-center shrink-0 min-w-[78px]">
                <button
                  id="pdp-back-btn"
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  className="w-[38px] h-[38px] rounded-full bg-[#F7FAF3] hover:bg-[#EDF6E2] border border-[#E5ECE0] shadow-[0_1px_3px_rgba(20,31,10,0.06)] flex items-center justify-center text-[#1B4A09] active:scale-95 transition-transform cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <button
                id="pdp-logo-btn"
                type="button"
                onClick={() => onNavigate('shop')}
                aria-label="greenO Home"
                className="h-[36px] flex items-center justify-center cursor-pointer shrink-0"
              >
                {!logoImgFailed ? (
                  <img
                    src={GREENO_HEADER_LOGO}
                    alt="greenO"
                    loading="eager"
                    fetchPriority="high"
                    onError={() => setLogoImgFailed(true)}
                    className="h-[33px] w-auto object-contain select-none"
                  />
                ) : (
                  <span className="font-display text-lg font-bold text-[#3D7E1C]">
                    greenO
                  </span>
                )}
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  id="pdp-share-btn"
                  type="button"
                  onClick={() => void handleShare()}
                  aria-label={`Share ${titleText}`}
                  className="w-[36px] h-[36px] rounded-full bg-white hover:bg-[#F3F8EC] border border-[#EAEFE4] flex items-center justify-center text-[#1F3A0D] active:scale-95 transition-transform cursor-pointer"
                >
                  <Share2 className="w-[17px] h-[17px]" aria-hidden="true" />
                </button>

                <button
                  id="pdp-wishlist-btn"
                  type="button"
                  onClick={() => onToggleFavorite(product.id)}
                  aria-label={
                    isFav
                      ? `Remove ${titleText} from wishlist`
                      : `Save ${titleText} to wishlist`
                  }
                  aria-pressed={isFav}
                  className={`w-[36px] h-[36px] rounded-full border flex items-center justify-center active:scale-90 transition-all cursor-pointer ${
                    isFav
                      ? 'bg-[#FFF1F0] border-[#F8C9C6] text-[#E53935]'
                      : 'bg-white hover:bg-[#F3F8EC] border-[#EAEFE4] text-[#1B4A09]'
                  }`}
                >
                  <Heart
                    className={`w-[17px] h-[17px] ${isFav ? 'fill-[#E53935]' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  id="pdp-cart-btn"
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  aria-label={`Open cart with ${totalCartCount} items`}
                  className="relative w-[36px] h-[36px] rounded-full bg-[#EFF7E4] hover:bg-[#E2F0CF] border border-[#DCE8CD] flex items-center justify-center text-[#1F560C] active:scale-95 transition-transform cursor-pointer"
                >
                  <ShoppingCart className="w-[17px] h-[17px]" aria-hidden="true" />
                  {totalCartCount > 0 && (
                    <span
                      id="pdp-cart-badge"
                      className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E53935] text-white text-[9.5px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white"
                    >
                      {totalCartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {shareNotice && (
              <div
                role="status"
                className="mx-3 mb-2 px-3 py-1.5 rounded-lg bg-[#EFF7E4] border border-[#CFE2B8] text-[11px] font-semibold text-[#22580E] text-center"
              >
                {shareNotice}
              </div>
            )}
          </header>
        }
        footer={
          /* 11. Fixed Bottom Add to Cart Bar (replaces 4-tab bottom nav on Product Details Page) */
          <footer
            id="pdp-bottom-action-bar"
            aria-label="Purchase actions"
            className="shrink-0 sticky bottom-0 z-30 bg-white border-t border-[#E6EEE0] shadow-[0_-4px_16px_rgba(20,31,10,0.06)] px-3.5 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center gap-3">
              {/* Left Price & Selected Variant Summary */}
              <div className="min-w-0 max-w-[44%] shrink-0">
                <div className="flex items-baseline gap-1.5 leading-none">
                  <span
                    id="pdp-bar-price"
                    className="text-[19px] min-[390px]:text-[20px] font-extrabold text-[#1F610C] tabular-nums"
                  >
                    {formatInr(unitPrice)}
                  </span>
                  {origPrice && origPrice > unitPrice && (
                    <span className="text-[12px] text-[#7D8774] line-through tabular-nums">
                      {formatInr(origPrice)}
                    </span>
                  )}
                </div>
                <p
                  id="pdp-bar-summary"
                  className="mt-1 text-[11px] font-medium text-[#4A573E] truncate"
                >
                  {titleText} &bull; {variantLabel}
                </p>
              </div>

              <div className="h-9 w-px bg-[#E3EBDA] shrink-0" aria-hidden="true" />

              {/* Right Primary CTA / Synchronized Quantity Stepper */}
              <div className="flex-1 min-w-0">
                {!isVariantInStock ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-[46px] rounded-full bg-[#ECEFE8] text-[#7D8774] text-[13.5px] font-bold cursor-not-allowed"
                  >
                    Out of Stock
                  </button>
                ) : variantCartQty > 0 ? (
                  <div
                    id="pdp-bar-stepper"
                    aria-label={`${titleText} quantity controls`}
                    className="w-full h-[46px] rounded-full bg-gradient-to-r from-[#4B921D] to-[#26650F] text-white flex items-center justify-between px-2 shadow-[0_3px_10px_rgba(38,101,15,0.22)]"
                  >
                    <button
                      id="pdp-qty-minus-btn"
                      type="button"
                      onClick={() => onUpdateQuantity(product.id, variantId, -1)}
                      aria-label={`Decrease quantity of ${titleText}`}
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 active:scale-90 flex items-center justify-center transition-transform cursor-pointer"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span
                      id="pdp-qty-value"
                      className="text-[15px] font-extrabold tabular-nums inline-flex items-center gap-1.5"
                    >
                      <span>{variantCartQty}</span>
                      <span className="text-[11px] font-semibold text-white/90">
                        in Cart
                      </span>
                    </span>
                    <button
                      id="pdp-qty-plus-btn"
                      type="button"
                      onClick={() => onUpdateQuantity(product.id, variantId, 1)}
                      aria-label={`Increase quantity of ${titleText}`}
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 active:scale-90 flex items-center justify-center transition-transform cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    id="pdp-add-to-cart-btn"
                    type="button"
                    onClick={handlePrimaryAdd}
                    className={`w-full h-[46px] rounded-full bg-gradient-to-r from-[#50981F] to-[#27680F] hover:brightness-105 active:scale-[0.98] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_3px_10px_rgba(39,104,15,0.22)] transition-all cursor-pointer whitespace-nowrap ${
                      addFeedback ? 'scale-[0.97]' : ''
                    }`}
                  >
                    <ShoppingCart className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                    <span>Add to Cart</span>
                  </button>
                )}
              </div>
            </div>
          </footer>
        }
      >
        <div className="pb-5">
          {/* 2. Large Prominent Product Image Gallery */}
          <section
            aria-label={`${titleText} Photos`}
            className="bg-white px-4 pt-2 pb-1"
            onTouchStart={(e) => handleGalleryTouchStart(e.touches[0]?.clientX ?? 0)}
            onTouchEnd={(e) =>
              handleGalleryTouchEnd(e.changedTouches[0]?.clientX ?? 0)
            }
          >
            <div className="relative w-full aspect-[4/3] max-h-[260px] mx-auto bg-white rounded-2xl overflow-hidden flex items-center justify-center">
              {galleryImages.length > 0 ? (
                <img
                  src={galleryImages[activeImageIndex]}
                  alt={isCutVegPack ? `${titleText} in greenO transparent pack` : titleText}
                  loading="eager"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain select-none"
                />
              ) : (
                <div className="w-full h-full bg-[#F5F9EE] flex items-center justify-center text-[#3D7E1C]">
                  <Leaf className="w-12 h-12" aria-hidden="true" />
                </div>
              )}
            </div>

            {/* 3. Carousel Indicators — displayed ONLY when multiple distinct images exist */}
            {galleryImages.length > 1 && (
              <div
                id="pdp-gallery-indicators"
                role="tablist"
                aria-label="Product photo selector"
                className="mt-2 flex items-center justify-center gap-1.5"
              >
                {galleryImages.map((_, idx) => {
                  const active = idx === activeImageIndex;
                  return (
                    <button
                      key={`slide-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`View photo ${idx + 1}`}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        active ? 'w-4 bg-[#2F7514]' : 'w-2 bg-[#D3DACD]'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. Product Name & Short Description */}
          <section className="px-4 pt-2">
            <h1
              id="pdp-product-title"
              className="font-sans text-[22px] min-[390px]:text-[24px] font-extrabold text-[#1A4D09] leading-[1.18] tracking-tight"
            >
              {titleText}
            </h1>
            <p className="mt-0.5 text-[13.5px] font-medium text-[#465339] leading-snug">
              {product.shortTagline ?? product.harvestNote}
            </p>

            {/* 5. Selling Price, MRP & Discount */}
            <div className="mt-2.5 flex items-center gap-2.5 flex-wrap">
              <span
                id="pdp-selling-price"
                className="text-[26px] font-extrabold text-[#24680E] leading-none tabular-nums"
              >
                {formatInr(unitPrice)}
              </span>

              {origPrice && origPrice > unitPrice && (
                <span
                  id="pdp-mrp-price"
                  className="text-[15.5px] font-medium text-[#7D8774] line-through leading-none tabular-nums"
                >
                  {formatInr(origPrice)}
                </span>
              )}

              {discountPct !== null && (
                <span
                  id="pdp-discount-badge"
                  className="inline-flex items-center rounded-full bg-[#FFEBE4] px-3 py-1 text-[12.5px] font-bold text-[#D23B1A] leading-none tabular-nums"
                >
                  {discountPct}% Off
                </span>
              )}
            </div>

            {!isVariantInStock && (
              <p className="mt-1.5 text-xs font-semibold text-[#9E2A2B]">
                Currently out of stock for {variantLabel}
              </p>
            )}
          </section>

          {/* 6. Delivery Information Strip (clearly marks Nagpur as demo/unconfirmed location) */}
          <section className="px-4 pt-3.5">
            <button
              id="pdp-delivery-strip-btn"
              type="button"
              onClick={() => onNavigate('location')}
              aria-label={`Demo city ${demoLocation}. Unconfirmed delivery location. Tap to update.`}
              className="w-full rounded-[14px] bg-gradient-to-r from-[#EEF7E5] to-[#E6F3DA] hover:from-[#E7F4DB] hover:to-[#DFEFCE] active:scale-[0.99] border border-[#DCE8CD] px-3.5 py-2.5 flex items-center gap-3 text-left transition-all cursor-pointer"
            >
              <Truck
                className="w-6 h-6 text-[#25690F] shrink-0"
                aria-hidden="true"
              />
              <span className="h-8 w-px bg-[#CFE0BE] shrink-0" aria-hidden="true" />
              <span className="flex-1 min-w-0">
                <span className="block text-[13.5px] font-bold text-[#143707] leading-tight truncate">
                  Demo city: {demoLocation}
                </span>
                <span className="block mt-0.5 text-[11px] text-[#455537] leading-tight truncate">
                  Location unconfirmed &bull; Set address
                </span>
              </span>
              <ChevronRight
                className="w-4 h-4 text-[#25690F] shrink-0"
                aria-hidden="true"
              />
            </button>
          </section>

          {/* 7. Select Pack Size */}
          <section aria-label="Select Pack Size" className="px-4 pt-4">
            <h2 className="font-sans text-[15.5px] font-extrabold text-[#1A4D09]">
              Select Pack Size
            </h2>

            <div
              className={`mt-2.5 grid gap-2.5 ${
                displayVariants.length === 1
                  ? 'grid-cols-1 max-w-[160px]'
                  : displayVariants.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3'
              }`}
            >
              {displayVariants.map((variant) => {
                const selected = variant.id === activeVariant?.id;
                const disabled =
                  product.inStock === false || variant.inStock === false;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    data-variant-id={variant.id}
                    disabled={disabled}
                    aria-pressed={selected}
                    onClick={() => {
                      if (!disabled) setSelectedVariantId(variant.id);
                    }}
                    className={`relative min-h-[60px] rounded-[12px] px-2 py-2.5 text-center flex flex-col items-center justify-center transition-all ${
                      disabled
                        ? 'bg-[#F5F6F3] border border-[#E5E8E2] text-[#98A090] cursor-not-allowed'
                        : selected
                        ? 'bg-[#EFF7E4] border-[1.5px] border-[#2F7514] shadow-[0_1px_3px_rgba(47,117,20,0.12)] cursor-pointer'
                        : 'bg-white border border-[#DCE5D2] hover:border-[#9CC379] active:scale-[0.98] cursor-pointer'
                    }`}
                  >
                    {selected && !disabled && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-2 -right-1.5 w-[20px] h-[20px] rounded-full bg-[#2F7514] text-white flex items-center justify-center shadow-sm ring-2 ring-white"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}

                    <span
                      className={`text-[12px] min-[390px]:text-[12.5px] font-bold leading-tight ${
                        selected && !disabled ? 'text-[#143707]' : 'text-[#1D2B10]'
                      }`}
                    >
                      {variant.label}
                    </span>
                    <span
                      className={`mt-0.5 text-[12.5px] min-[390px]:text-[13px] font-bold tabular-nums ${
                        selected && !disabled ? 'text-[#1F610C]' : 'text-[#2D3B1E]'
                      }`}
                    >
                      {disabled ? 'Unavailable' : formatInr(variant.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 8 & 9. Product Details & Storage & Care Accordions (collapsed initially) */}
          <section className="px-4 pt-4">
            <div className="border-t border-b border-[#E6EEE0] divide-y divide-[#E6EEE0]">
              {/* Product Details Accordion */}
              <div>
                <button
                  id="pdp-details-accordion-btn"
                  type="button"
                  aria-expanded={isDetailsOpen}
                  aria-controls="pdp-details-panel"
                  onClick={() => setIsDetailsOpen((prev) => !prev)}
                  className="w-full min-h-[48px] py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Info
                      className="w-[19px] h-[19px] text-[#2F7514] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-sans text-[14.5px] font-bold text-[#141F0A]">
                      Product Details
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-[18px] h-[18px] text-[#243114] transition-transform duration-200 ${
                      isDetailsOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isDetailsOpen && (
                  <div
                    id="pdp-details-panel"
                    className="pb-3.5 pl-[29px] pr-1 space-y-2.5 text-[12.5px] text-[#3F4D32] leading-relaxed"
                  >
                    <p>{product.description}</p>
                    <dl className="space-y-1.5 text-[12px]">
                      <div className="flex gap-2">
                        <dt className="font-bold text-[#18270B] shrink-0 w-[92px]">
                          Type / Variety
                        </dt>
                        <dd>{meta.varietyOrType}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="font-bold text-[#18270B] shrink-0 w-[92px]">
                          Pack Contents
                        </dt>
                        <dd>{meta.packContents}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="font-bold text-[#18270B] shrink-0 w-[92px]">
                          Look &amp; Taste
                        </dt>
                        <dd>{meta.appearanceAndTaste}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="font-bold text-[#18270B] shrink-0 w-[92px]">
                          Ideal For
                        </dt>
                        <dd>{meta.suitableUsage}</dd>
                      </div>
                      {meta.extraNotes && (
                        <div className="flex gap-2">
                          <dt className="font-bold text-[#18270B] shrink-0 w-[92px]">
                            Notes
                          </dt>
                          <dd>{meta.extraNotes}</dd>
                        </div>
                      )}
                    </dl>
                    <p className="text-[11px] text-[#66725B] italic">
                      {meta.sampleDataNotice}
                    </p>
                  </div>
                )}
              </div>

              {/* Storage & Care Accordion */}
              <div>
                <button
                  id="pdp-care-accordion-btn"
                  type="button"
                  aria-expanded={isCareOpen}
                  aria-controls="pdp-care-panel"
                  onClick={() => setIsCareOpen((prev) => !prev)}
                  className="w-full min-h-[48px] py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Leaf
                      className="w-[19px] h-[19px] text-[#2F7514] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-sans text-[14.5px] font-bold text-[#141F0A]">
                      Storage &amp; Care
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-[18px] h-[18px] text-[#243114] transition-transform duration-200 ${
                      isCareOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isCareOpen && (
                  <div
                    id="pdp-care-panel"
                    className="pb-3.5 pl-[29px] pr-1 space-y-2 text-[12.5px] text-[#3F4D32] leading-relaxed"
                  >
                    <ul className="list-disc pl-4 space-y-1">
                      {meta.storageTips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                    <p className="text-[12px] font-medium text-[#22580E]">
                      Tip: {meta.careNote}
                    </p>
                    <p className="text-[11px] text-[#66725B] italic">
                      {meta.sampleDataNotice}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 10. You May Also Like (dynamic same-category products, horizontal mobile scroll) */}
          {relatedProducts.length > 0 && (
            <section
              id="pdp-related-section"
              aria-label="You May Also Like"
              className="pt-4"
            >
              <div className="px-4 flex items-center justify-between gap-2 mb-2">
                <h2 className="font-sans text-[16px] font-extrabold text-[#1A4D09]">
                  You May Also Like
                </h2>
                <button
                  id="pdp-related-view-all-btn"
                  type="button"
                  onClick={() => onNavigate('categories', product.category)}
                  className="text-[12px] font-bold text-[#1F610C] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="px-4 flex gap-2.5 overflow-x-auto no-scrollbar snap-x pb-1">
                {relatedProducts.map((rel) => {
                  const defVariant = rel.variants[0];
                  const relVariantId = defVariant?.id ?? 'default';
                  const relLabel = defVariant?.label ?? rel.unit;
                  const relPrice = defVariant?.price ?? rel.price;
                  const relQty = getRelatedDefaultQty(rel);
                  const relTitle = rel.categoryDisplayName ?? rel.name;

                  return (
                    <article
                      key={`rel-${rel.id}`}
                      data-related-product={rel.id}
                      className="w-[106px] min-[390px]:w-[112px] shrink-0 snap-start bg-white rounded-[13px] border border-[#EAEFE4] shadow-[0_1px_2px_rgba(20,31,10,0.03)] p-2 flex flex-col justify-between"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProduct(rel.id)}
                        aria-label={`View ${relTitle}`}
                        className="block w-full aspect-[4/3] bg-white rounded-md overflow-hidden cursor-pointer"
                      >
                        {rel.image ? (
                          <img
                            src={rel.image}
                            alt={relTitle}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-full h-full bg-[#F5F9EE] flex items-center justify-center text-[#3D7E1C]">
                            <Leaf className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}
                      </button>

                      <div className="mt-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(rel.id)}
                          className="block w-full text-left cursor-pointer"
                        >
                          <h3 className="text-[11px] font-bold text-[#141F0A] leading-tight truncate">
                            {relTitle}
                          </h3>
                        </button>
                        <p className="text-[9.5px] text-[#66725B] leading-tight mt-[1px] truncate">
                          {relLabel}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="text-[12.5px] font-extrabold text-[#111D07] tabular-nums">
                            {formatInr(relPrice)}
                          </span>

                          <button
                            type="button"
                            onClick={() => onAddToCart(rel.id, relVariantId, 1)}
                            aria-label={`Add ${relTitle} to cart`}
                            className={`w-[26px] h-[26px] rounded-full flex items-center justify-center active:scale-90 transition-all cursor-pointer shrink-0 ${
                              relQty > 0
                                ? 'bg-[#2F7514] text-white text-[10.5px] font-bold tabular-nums'
                                : 'bg-[#EAF5DE] hover:bg-[#DCEECF] border border-[#CDE1B6] text-[#22580E]'
                            }`}
                          >
                            {relQty > 0 ? (
                              <span>{relQty}</span>
                            ) : (
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </ScrollableScreen>

      {/* Shared Cart Drawer */}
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
