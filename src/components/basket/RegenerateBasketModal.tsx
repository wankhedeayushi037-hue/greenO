import { useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';

interface RegenerateBasketModalProps {
  isOpen: boolean;
  onRegenerate: () => void;
  onKeepCurrent: () => void;
  onClose: () => void;
}

export function RegenerateBasketModal({
  isOpen,
  onRegenerate,
  onKeepCurrent,
  onClose,
}: RegenerateBasketModalProps) {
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
      id="regenerate-basket-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="regenerate-modal-title"
      className="absolute inset-0 z-50 bg-[#1B2B0E]/35 backdrop-blur-[4px] flex items-center justify-center p-4 animate-screen-enter"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[330px] rounded-[24px] bg-white shadow-[0_20px_48px_rgba(20,38,8,0.22)] overflow-hidden px-5 pt-7 pb-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle bottom organic curve matching original greenO confirmation design */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 72"
          preserveAspectRatio="none"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 w-full h-[54px]"
        >
          <path
            d="M0,44 C70,6 150,62 240,28 C295,8 335,36 360,22 L360,72 L0,72 Z"
            fill="#EEF7E4"
          />
          <path
            d="M0,56 C90,26 175,68 275,38 C318,26 344,44 360,36 L360,72 L0,72 Z"
            fill="#E0F0CC"
            opacity="0.72"
          />
        </svg>

        {/* Close Button */}
        <button
          id="regenerate-modal-close-btn"
          type="button"
          onClick={onClose}
          aria-label="Close confirmation"
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-[#F6FAF0] hover:bg-[#EAF4DD] text-[#243114] flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
        >
          <X className="w-4.5 h-4.5" aria-hidden="true" />
        </button>

        {/* Center Icon with subtle radiating accent ticks */}
        <div className="relative mx-auto w-[84px] h-[84px] flex items-center justify-center">
          <div className="w-[74px] h-[74px] rounded-full bg-[#E8F6D5] flex items-center justify-center">
            <RefreshCw className="w-9 h-9 text-[#2D7514] stroke-[2.4]" aria-hidden="true" />
          </div>
          <span
            aria-hidden="true"
            className="absolute -top-0.5 right-1 w-[3px] h-3 rounded-full bg-[#539B1F] rotate-[18deg]"
          />
          <span
            aria-hidden="true"
            className="absolute top-3 -right-2 w-[3px] h-3.5 rounded-full bg-[#539B1F] rotate-[52deg]"
          />
          <span
            aria-hidden="true"
            className="absolute top-7 -right-3 w-[3px] h-2.5 rounded-full bg-[#539B1F] rotate-[82deg]"
          />
        </div>

        <h2
          id="regenerate-modal-title"
          className="relative z-10 mt-3 font-sans text-[22px] font-extrabold text-[#164A09] leading-tight tracking-tight"
        >
          Regenerate Basket?
        </h2>

        <p className="relative z-10 mt-2 text-[13.5px] font-medium text-[#2A3520] leading-snug max-w-[260px] mx-auto">
          Your current selection will be replaced with a new suggested basket.
        </p>

        <div className="relative z-10 mt-5 space-y-2.5">
          <button
            id="regenerate-confirm-btn"
            type="button"
            onClick={onRegenerate}
            className="w-full h-[46px] rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.98] text-white text-[15px] font-bold shadow-[0_4px_12px_rgba(38,101,14,0.25)] transition-all cursor-pointer"
          >
            Regenerate
          </button>

          <button
            id="regenerate-keep-btn"
            type="button"
            onClick={onKeepCurrent}
            className="w-full h-[46px] rounded-full bg-white hover:bg-[#F3F8EC] active:scale-[0.98] border-[1.5px] border-[#2D7514] text-[#1A4D09] text-[14.5px] font-bold transition-all cursor-pointer"
          >
            Keep Current Basket
          </button>
        </div>
      </div>
    </div>
  );
}
