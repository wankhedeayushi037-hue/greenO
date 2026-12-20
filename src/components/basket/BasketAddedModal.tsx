import { useEffect } from 'react';
import { Check, Leaf, ShoppingCart, X } from 'lucide-react';
import { formatInr } from '../../data/products';

interface BasketAddedModalProps {
  isOpen: boolean;
  productCount: number;
  packCount: number;
  subtotal: number;
  onViewCart: () => void;
  onContinueShopping: () => void;
  onClose: () => void;
}

export function BasketAddedModal({
  isOpen,
  productCount,
  packCount,
  subtotal,
  onViewCart,
  onContinueShopping,
  onClose,
}: BasketAddedModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      id="basket-added-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="basket-added-title"
      className="absolute inset-0 z-50 bg-[#1B2B0E]/35 backdrop-blur-[4px] flex items-center justify-center p-4 animate-screen-enter"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[332px] rounded-[26px] bg-white shadow-[0_22px_50px_rgba(20,38,8,0.24)] overflow-hidden px-5 pt-7 pb-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          id="basket-added-close-btn"
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-[#F4F8EE] hover:bg-[#E7F2DA] text-[#243114] flex items-center justify-center active:scale-90 transition-transform cursor-pointer z-20"
        >
          <X className="w-4.5 h-4.5" aria-hidden="true" />
        </button>

        {/* Celebratory Green Checkmark Badge */}
        <div className="relative mx-auto w-[96px] h-[96px] flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-1 rounded-[42%_58%_54%_46%/48%_44%_56%_52%] bg-[#EFF8E3]"
          />
          <div className="relative w-[70px] h-[70px] rounded-full bg-gradient-to-br from-[#5CA81F] to-[#276B0D] shadow-[0_8px_20px_rgba(39,107,13,0.3)] flex items-center justify-center text-white">
            <Check className="w-9 h-9 stroke-[3.2]" aria-hidden="true" />
          </div>
          <span
            aria-hidden="true"
            className="absolute top-1 right-2 w-[3.5px] h-3.5 rounded-full bg-[#5CA81F] rotate-[20deg]"
          />
          <span
            aria-hidden="true"
            className="absolute top-4 -right-0.5 w-[3.5px] h-4 rounded-full bg-[#5CA81F] rotate-[54deg]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-5 -left-0.5 w-[3.5px] h-3 rounded-full bg-[#5CA81F] -rotate-[25deg]"
          />
        </div>

        <h2
          id="basket-added-title"
          className="relative z-10 mt-2 font-sans text-[26px] font-extrabold text-[#144B08] leading-tight tracking-tight inline-flex items-start justify-center gap-1"
        >
          <span>Basket Added!</span>
          <Leaf className="w-4.5 h-4.5 text-[#58A31F] fill-[#58A31F]/80 -mt-1" aria-hidden="true" />
        </h2>

        {/* Dynamic Product & Pack Count Pill */}
        <div className="relative z-10 mt-2.5 flex justify-center">
          <span
            id="basket-added-counts"
            className="inline-flex items-center rounded-full bg-[#EFF7E3] border border-[#DCEBCA] px-4 py-1 text-[13.5px] font-semibold text-[#182A0A] tabular-nums"
          >
            {productCount} {productCount === 1 ? 'product' : 'products'} &bull; {packCount}{' '}
            {packCount === 1 ? 'pack' : 'packs'}
          </span>
        </div>

        {/* Dynamic Subtotal Pill */}
        <div className="relative z-10 mt-3 flex justify-center">
          <span
            id="basket-added-subtotal"
            className="inline-flex items-center rounded-[18px] bg-[#E8F4D6] px-6 py-2 text-[28px] font-extrabold text-[#154A08] leading-none tabular-nums"
          >
            {formatInr(subtotal)}
          </span>
        </div>

        {/* Organic Wavy Green Graphic Band */}
        <div className="relative -mx-5 mt-3 h-[34px] pointer-events-none select-none overflow-hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 360 44"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <path
              d="M0,12 C85,46 210,-6 360,26 L360,44 L0,44 Z"
              fill="#ECF6DF"
            />
            <path
              d="M0,26 C110,50 230,4 360,34 L360,44 L0,44 Z"
              fill="#E0F0CC"
              opacity="0.7"
            />
          </svg>
        </div>

        <div className="relative z-10 mt-3 space-y-2.5">
          <button
            id="basket-added-view-cart-btn"
            type="button"
            onClick={onViewCart}
            className="w-full h-[46px] rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.98] text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(38,101,14,0.25)] transition-all cursor-pointer"
          >
            <ShoppingCart className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>View Cart</span>
          </button>

          <button
            id="basket-added-continue-btn"
            type="button"
            onClick={onContinueShopping}
            className="w-full h-[46px] rounded-full bg-white hover:bg-[#F3F8EC] active:scale-[0.98] border-[1.5px] border-[#2D7514] text-[#1A4D09] text-[14.5px] font-bold transition-all cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
