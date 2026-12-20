import { useEffect, useState } from 'react';
import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { formatInr } from '../../data/products';
import { BulkDraftTotals } from '../../types/bulkOrder';
import { formatBulkQty } from '../../utils/bulkPricingEngine';

interface BulkReviewDrawerProps {
  isOpen: boolean;
  totals: BulkDraftTotals;
  onClose: () => void;
  onUpdateQty: (bulkId: string, nextQty: number) => void;
  onRemoveItem: (bulkId: string) => void;
  onConfirmAddToCart: () => boolean;
}

export function BulkReviewDrawer({
  isOpen,
  totals,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onConfirmAddToCart,
}: BulkReviewDrawerProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsSubmitting(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (isSubmitting || totals.distinctProductCount === 0) return;
    setIsSubmitting(true);
    const ok = onConfirmAddToCart();
    if (!ok) {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/55 animate-screen-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Review Bulk Order"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[86%] rounded-t-[22px] bg-[#F8FAF2] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 pt-3.5 pb-3 bg-white border-b border-[#E5ECDC] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-bold text-[#141F0A]">
              Review Bulk Order
            </h2>
            <p className="text-[11px] text-[#5B684B]">
              {totals.distinctProductCount}{' '}
              {totals.distinctProductCount === 1 ? 'Item' : 'Items'}
              {totals.unitSummaryText ? ` • ${totals.unitSummaryText}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Return to bulk selection"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#EDF4E2] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Selected Lines */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
          {totals.lines.length === 0 ? (
            <div className="rounded-xl bg-white border border-[#E4ECDA] p-6 text-center">
              <p className="text-[13.5px] font-semibold text-[#141F0A]">
                No bulk items selected yet
              </p>
              <p className="mt-1 text-[12px] text-[#5B684B]">
                Return to product selection to add bulk items.
              </p>
            </div>
          ) : (
            totals.lines.map((line) => {
              const { config, image, quantity, unitPrice, lineSubtotal, activeTier } =
                line;
              const atMax = quantity + config.stepQty > config.maxAvailableQty;

              return (
                <div
                  key={config.id}
                  className="rounded-xl bg-white border border-[#E1EBD5] p-2.5 flex items-center gap-2.5"
                >
                  <div className="w-[62px] aspect-[4/3] rounded-lg bg-white border border-[#ECF1E4] flex items-center justify-center shrink-0 overflow-hidden">
                    {image && (
                      <img
                        src={image}
                        alt={config.displayName}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-[13px] font-bold text-[#141F0A] truncate">
                          {config.displayName}
                        </h3>
                        <p className="text-[11px] text-[#4D5E33] tabular-nums">
                          {formatInr(unitPrice)}/{config.unitShort} &bull;{' '}
                          {activeTier.label}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(config.id)}
                        aria-label={`Remove ${config.displayName}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#758462] hover:text-[#B42318] hover:bg-[#FEE4E2] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full bg-[#357C16] text-white h-[30px] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            if (quantity - config.stepQty < config.minOrderQty) {
                              onRemoveItem(config.id);
                            } else {
                              onUpdateQty(config.id, quantity - config.stepQty);
                            }
                          }}
                          aria-label={`Decrease ${config.displayName}`}
                          className="w-7 h-full flex items-center justify-center hover:bg-black/10 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="px-1.5 text-[11.5px] font-bold tabular-nums whitespace-nowrap">
                          {formatBulkQty(quantity, config)}
                        </span>
                        <button
                          type="button"
                          disabled={atMax}
                          onClick={() =>
                            onUpdateQty(
                              config.id,
                              Math.min(
                                config.maxAvailableQty,
                                quantity + config.stepQty
                              )
                            )
                          }
                          aria-label={`Increase ${config.displayName}`}
                          className="w-7 h-full flex items-center justify-center hover:bg-black/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-[13.5px] font-extrabold text-[#141F0A] tabular-nums">
                        {formatInr(lineSubtotal)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {totals.distinctProductCount > 0 && (
            <p className="px-1 text-[10.5px] text-[#5B684B] leading-snug">
              Adding to cart saves these items as separate <strong>Bulk</strong> lines
              without merging into retail items. Delivery charges, taxes, and dispatch
              scheduling are confirmed during checkout. Instant delivery is not promised
              for bulk quantities.
            </p>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] bg-white border-t border-[#E3EBDA] space-y-2.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[#4D5E33] font-medium">
              Estimated Product Subtotal
            </span>
            <span className="text-[16px] font-extrabold text-[#141F0A] tabular-nums">
              {formatInr(totals.estimatedSubtotal)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-full border border-[#C9DEC0] bg-white text-[12.5px] font-bold text-[#2F7514] cursor-pointer whitespace-nowrap"
            >
              Keep Editing
            </button>
            <button
              id="bulk-confirm-add-to-cart-btn"
              type="button"
              disabled={isSubmitting || totals.distinctProductCount === 0}
              onClick={handleConfirm}
              className="flex-1 h-11 px-4 rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.985] disabled:opacity-50 disabled:cursor-not-allowed text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_12px_rgba(38,101,14,0.22)]"
            >
              <span>{isSubmitting ? 'Adding...' : 'Add to Cart'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
