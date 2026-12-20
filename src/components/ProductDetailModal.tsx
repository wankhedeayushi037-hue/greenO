import { useEffect, useState } from 'react';
import { Heart, Minus, Plus, X } from 'lucide-react';
import { calcDiscountPercent, formatInr } from '../data/products';
import { GroceryProduct } from '../types/grocery';
import { BotanicalVisual } from './BotanicalVisual';

interface ProductDetailModalProps {
  product: GroceryProduct | null;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onClose: () => void;
  onAddToCart: (productId: string, variantId: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  isFavorite,
  onToggleFavorite,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? '');
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const unitPrice = activeVariant?.price ?? product.price;
  const origPrice = activeVariant?.originalPrice ?? product.originalPrice;
  const discountPct = calcDiscountPercent(unitPrice, origPrice);
  const linePrice = unitPrice * quantity;

  const handleConfirmAdd = () => {
    if (!activeVariant) return;
    onAddToCart(product.id, activeVariant.id, quantity);
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#18210B]/55 animate-screen-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full bg-[#F8FAF0] rounded-t-3xl overflow-hidden shadow-2xl border-t border-[#243114]/10 max-h-[88%] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3 right-3 z-20 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/95 hover:bg-white text-[#162409] border border-[#243114]/10 shadow-sm cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1">
          <div className="aspect-[4/3] bg-white p-4 overflow-hidden flex items-center justify-center">
            <BotanicalVisual
              image={product.image}
              illustration={product.illustration}
              alt={product.name}
              className="!object-contain"
            />
          </div>

          <div className="p-[clamp(14px,4.5cqw,22px)] pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#4D5E33]">
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.origin}</span>
                <span aria-hidden="true">·</span>
                <span>{product.harvestNote}</span>
              </div>

              <h2
                id="pdp-modal-title"
                className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#162409] leading-tight text-balance"
              >
                {product.name}
              </h2>

              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="text-2xl font-bold text-[#162409] tabular-nums">
                  {formatInr(unitPrice)}
                </span>
                {origPrice && origPrice > unitPrice && (
                  <span className="text-base text-[#7D8774] line-through tabular-nums">
                    {formatInr(origPrice)}
                  </span>
                )}
                {discountPct !== null && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#E7F3D8] text-[#285E12] tabular-nums">
                    {discountPct}% OFF
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm text-[#425229] leading-relaxed">
                {product.description}
              </p>

              <p className="mt-3 text-xs text-[#2F7514] font-medium">
                {product.nutritionHighlight}
              </p>

              {/* Variant Selector */}
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4D5E33]">
                  Select Pack Size
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const selected = variant.id === activeVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          selected
                            ? 'bg-[#162409] text-[#F8FAF0] border-[#162409]'
                            : 'bg-white text-[#162409] border-[#243114]/15 hover:border-[#2F7514]'
                        }`}
                      >
                        {variant.label} · {formatInr(variant.price)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Contiguous Purchase Actions */}
            <div className="pt-4 border-t border-[#243114]/10 flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-[#243114]/15 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#162409] hover:bg-[#EDF2DA] rounded-l-xl cursor-pointer transition-colors"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="w-9 text-center text-sm font-semibold tabular-nums text-[#162409]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#162409] hover:bg-[#EDF2DA] rounded-r-xl cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirmAdd}
                className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap truncate"
              >
                Add to Basket · {formatInr(linePrice)}
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(product.id)}
                aria-label={isFavorite ? 'Remove from saved items' : 'Save item'}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-[#EDF2DA] border-[#2F7514] text-[#286812]'
                    : 'bg-white border-[#243114]/15 text-[#4D5E33] hover:text-[#162409]'
                }`}
              >
                <Heart
                  className={`w-5 h-5 ${isFavorite ? 'fill-[#2F7514] text-[#2F7514]' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
