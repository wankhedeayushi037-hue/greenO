import { useEffect } from 'react';
import { AlertCircle, Check, Tag, X } from 'lucide-react';
import { formatInr } from '../../data/products';
import { BulkProductConfig } from '../../types/bulkOrder';
import {
  formatBulkQty,
  getPricingReviewNote,
  resolveActiveBulkTier,
} from '../../utils/bulkPricingEngine';

interface BulkPricingSheetProps {
  config: BulkProductConfig | null;
  productImage?: string;
  currentQty: number;
  onClose: () => void;
  onApplyTierQty: (bulkId: string, qty: number) => void;
}

export function BulkPricingSheet({
  config,
  productImage,
  currentQty,
  onClose,
  onApplyTierQty,
}: BulkPricingSheetProps) {
  useEffect(() => {
    if (!config) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [config, onClose]);

  if (!config) return null;

  const activeTier =
    currentQty >= config.minOrderQty
      ? resolveActiveBulkTier(config, currentQty)
      : null;
  const reviewNote = getPricingReviewNote(
    config,
    activeTier?.unitPrice ?? config.bulkPrice
  );

  return (
    <div
      className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/50 animate-screen-enter"
      role="dialog"
      aria-modal="true"
      aria-label={`Bulk pricing tiers for ${config.displayName}`}
      onClick={onClose}
    >
      <div
        className="w-full max-h-[82%] rounded-t-[22px] bg-white shadow-2xl flex flex-col overflow-hidden pb-[max(14px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 pt-3 pb-2.5 border-b border-[#E7EEE0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {productImage && (
              <div className="w-11 h-9 rounded-lg bg-white border border-[#E5ECD8] flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src={productImage}
                  alt={config.displayName}
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-[#141F0A] truncate">
                {config.displayName} — Bulk Prices
              </h2>
              <p className="text-[11px] text-[#5B684B] truncate">
                {config.packSizeLabel} &bull; Min. {formatBulkQty(config.minOrderQty, config)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bulk prices"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#F0F6E7] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between text-[11px] text-[#4D5E33]">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Tag className="w-3.5 h-3.5 text-[#2F7514]" aria-hidden="true" />
              Quantity-based sample tiers
            </span>
            {currentQty >= config.minOrderQty && (
              <span className="font-bold text-[#2F7514] tabular-nums">
                Selected: {formatBulkQty(currentQty, config)}
              </span>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE6D0] overflow-hidden divide-y divide-[#EDF3E4]">
            {config.tiers.map((tier) => {
              const isActive = activeTier?.minQty === tier.minQty;
              const tierDisabled = !config.inStock || tier.minQty > config.maxAvailableQty;
              const refSavings =
                config.referencePrice && config.referencePrice > tier.unitPrice
                  ? Math.round(
                      ((config.referencePrice - tier.unitPrice) /
                        config.referencePrice) *
                        100
                    )
                  : null;

              return (
                <div
                  key={tier.label}
                  className={`px-3 py-2.5 flex items-center justify-between gap-3 ${
                    isActive ? 'bg-[#EEF7E2]' : 'bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-bold text-[#141F0A]">
                        {tier.label}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#2F7514] text-white px-1.5 py-0.5 text-[9px] font-bold leading-none">
                          <Check className="w-2.5 h-2.5" aria-hidden="true" />
                          Active
                        </span>
                      )}
                    </div>
                    {refSavings !== null && (
                      <p className="text-[10.5px] text-[#357C16] font-medium">
                        {refSavings}% below ref. ₹{config.referencePrice}/{config.unitShort}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[14px] font-extrabold text-[#141F0A] tabular-nums">
                      {formatInr(tier.unitPrice)}
                      <span className="text-[11px] font-semibold text-[#5B684B]">
                        /{config.unitShort}
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={tierDisabled}
                      onClick={() => {
                        onApplyTierQty(config.id, tier.minQty);
                        onClose();
                      }}
                      className={`h-8 px-3 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                        isActive
                          ? 'bg-[#2F7514] text-white'
                          : 'bg-[#F0F7E6] border border-[#C6DDA9] text-[#1D530B] hover:bg-[#E2F1CF]'
                      }`}
                    >
                      {isActive ? 'Selected' : 'Use qty'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {reviewNote && (
            <div className="rounded-xl bg-[#FFF8E8] border border-[#F0D594] px-3 py-2 flex items-start gap-2 text-[11px] text-[#6A4A05]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{reviewNote}</span>
            </div>
          )}

          <p className="text-[10.5px] text-[#6B7A58] leading-snug">
            Development sample pricing shown for demonstration only. Final commercial bulk
            rates, applicable taxes, and delivery charges are confirmed separately.
          </p>
        </div>
      </div>
    </div>
  );
}
