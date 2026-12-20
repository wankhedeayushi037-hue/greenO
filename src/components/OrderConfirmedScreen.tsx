import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Leaf,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  formatInr,
  GREENO_HEADER_LOGO,
  GROCERY_PRODUCTS,
} from '../data/products';
import { OrderSummary } from '../types/grocery';
import { ScrollableScreen } from './layout/MobileLayout';

interface OrderConfirmedScreenProps {
  order: OrderSummary;
  isSampleDemoOrder?: boolean;
  onBack: () => void;
  onContinueShopping: () => void;
}

export function OrderConfirmedScreen({
  order,
  isSampleDemoOrder = true,
  onBack,
  onContinueShopping,
}: OrderConfirmedScreenProps) {
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showItems, setShowItems] = useState(false);
  const [trackNotice, setTrackNotice] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(t);
  }, [copied]);

  const productThumbs = useMemo(() => {
    return order.items
      .map((item) => {
        const match = GROCERY_PRODUCTS.find(
          (p) => p.name === item.name || p.categoryDisplayName === item.name
        );
        return {
          name: item.name,
          image: match?.image,
        };
      })
      .slice(0, 4);
  }, [order.items]);

  const productCount = order.items.length;
  const packCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

  const handleCopyOrderId = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(order.orderNumber);
      } else {
        const ta = document.createElement('textarea');
        ta.value = order.orderNumber;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
    } catch {
      // Fallback silently while still confirming feedback for demo UX
    }
    setCopied(true);
  };

  const slotParts = order.deliveryWindow.split('·').map((s) => s.trim());
  const datePart = slotParts[0] || order.deliveryWindow;
  const timePart = slotParts[1] || '';

  return (
    <ScrollableScreen
      id="order-confirmed-screen"
      ariaLabel="Order Confirmed"
      className="bg-[#FAFDF8] text-[#141F0A]"
      header={
        <header className="shrink-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#EEF3E8] pt-[env(safe-area-inset-top)]">
          <div className="h-[52px] px-3 flex items-center justify-between gap-2">
            <button
              id="order-confirmed-back-btn"
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-[38px] h-[38px] rounded-full bg-[#F7FAF3] hover:bg-[#EDF6E2] border border-[#E5ECE0] flex items-center justify-center text-[#1B4A09] active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="h-[34px] flex items-center justify-center shrink-0">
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
            </div>

            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F8EC] border border-[#DFE9D4] px-2.5 py-1 text-[10px] font-bold text-[#1D540B] shrink-0 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-[#367E16]" aria-hidden="true" />
              <span>Secure Order</span>
            </span>
          </div>
        </header>
      }
    >
      <div className="relative pb-6">
        {/* Soft green curved backdrop behind hero confirmation */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-0 h-[180px] overflow-hidden"
        >
          <div className="w-[140%] -ml-[20%] h-full rounded-b-[50%] bg-gradient-to-b from-[#EDF7E1] via-[#F3F9EC] to-transparent" />
        </div>

        <div className="relative z-10 px-3.5 pt-3 space-y-3">
          {/* Clear Development-Only Sample Order Label */}
          {isSampleDemoOrder && (
            <div
              id="order-confirmed-demo-banner"
              className="mx-auto w-fit max-w-full rounded-full bg-[#FFF7E6] border border-[#F0D59A] px-3 py-1 text-[10.5px] font-semibold text-[#7A4E0B] text-center"
            >
              Development Sample Order &bull; No real payment processed
            </div>
          )}

          {/* Celebratory Checkmark & Title */}
          <section className="pt-1 pb-1 text-center">
            <div className="relative mx-auto w-[86px] h-[74px] flex items-center justify-center">
              <div className="w-[68px] h-[68px] rounded-full bg-gradient-to-br from-[#5CA81F] to-[#276B0D] shadow-[0_8px_22px_rgba(39,107,13,0.28)] ring-[5px] ring-white flex items-center justify-center text-white">
                <Check className="w-9 h-9 stroke-[3.2]" aria-hidden="true" />
              </div>
              <span
                aria-hidden="true"
                className="absolute top-3 left-0.5 w-[3px] h-3.5 rounded-full bg-[#4A911C] -rotate-[32deg]"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-3 -left-0.5 w-[3px] h-2.5 rounded-full bg-[#4A911C] rotate-[18deg]"
              />
              <span
                aria-hidden="true"
                className="absolute top-3 right-0.5 w-[3px] h-3.5 rounded-full bg-[#4A911C] rotate-[32deg]"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-3 -right-0.5 w-[3px] h-2.5 rounded-full bg-[#4A911C] -rotate-[18deg]"
              />
            </div>

            <h1
              id="order-confirmed-title"
              className="mt-1 font-sans text-[26px] font-extrabold text-[#164A09] leading-tight tracking-tight"
            >
              Order Confirmed!
            </h1>
            <p className="mt-0.5 text-[13.5px] font-medium text-[#2A371E]">
              Thank you for shopping with{' '}
              <span className="font-extrabold text-[#2F7514]">greenO</span>.
            </p>
          </section>

          {/* Order ID & Placed On Card */}
          <section className="rounded-[16px] bg-white border border-[#E6EEE0] shadow-[0_2px_10px_rgba(20,38,8,0.04)] px-3.5 py-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShoppingBag
                className="w-5 h-5 text-[#2F7514] shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#5A674F] leading-tight">
                  Order ID
                </p>
                <div className="mt-0.5 flex items-center gap-2 flex-wrap">
                  <span
                    id="order-confirmed-id"
                    className="text-[14.5px] font-extrabold text-[#141F0A] tabular-nums"
                  >
                    {order.orderNumber}
                  </span>
                  <button
                    id="order-copy-id-btn"
                    type="button"
                    onClick={() => void handleCopyOrderId()}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EFF7E4] hover:bg-[#E1F0CE] border border-[#D4E6BF] px-2.5 py-0.5 text-[10.5px] font-bold text-[#1D540B] active:scale-95 transition-all cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <span className="h-9 w-px bg-[#E6EEE0] shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-2 shrink-0">
              <Calendar
                className="w-5 h-5 text-[#2F7514] shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-[11px] font-medium text-[#5A674F] leading-tight">
                  Placed on
                </p>
                <p
                  id="order-confirmed-date"
                  className="mt-0.5 text-[12.5px] min-[390px]:text-[13.5px] font-extrabold text-[#141F0A] whitespace-nowrap"
                >
                  {order.placedAt}
                </p>
              </div>
            </div>
          </section>

          {/* Delivery Details Card */}
          <section className="rounded-[16px] bg-white border border-[#E6EEE0] shadow-[0_2px_10px_rgba(20,38,8,0.04)] px-3.5 py-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#2F7514] shrink-0" aria-hidden="true" />
              <h2 className="font-sans text-[14.5px] font-extrabold text-[#141F0A]">
                Delivery Details
              </h2>
            </div>

            <div className="flex items-start gap-2 pl-0.5">
              <MapPin
                className="w-4 h-4 text-[#388017] fill-[#388017]/20 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p
                  id="order-confirmed-address-label"
                  className="text-[12.5px] font-bold text-[#141F0A] leading-tight"
                >
                  {order.addressLabel ?? 'Delivery Address'}
                  {order.customerName && order.customerName !== 'Not provided yet'
                    ? ` • ${order.customerName}`
                    : ''}
                </p>
                {order.receiverPhone && (
                  <p className="mt-0.5 text-[11px] font-medium text-[#3C5129] tabular-nums">
                    {order.receiverPhone}
                  </p>
                )}
                <p
                  id="order-confirmed-address"
                  className="mt-0.5 text-[12px] text-[#455339] leading-snug"
                >
                  {order.deliveryAddress}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#EEF3E8] flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[#28351C]">
                <Calendar
                  className="w-3.5 h-3.5 text-[#388017] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Delivery: <strong className="font-bold">{datePart}</strong>
                </span>
              </span>

              {timePart && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF7E4] border border-[#DCEBCA] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D540B] whitespace-nowrap">
                  <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{timePart}</span>
                </span>
              )}
            </div>
          </section>

          {/* Order Summary Card */}
          <section className="rounded-[16px] bg-white border border-[#E6EEE0] shadow-[0_2px_10px_rgba(20,38,8,0.04)] px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="w-5 h-5 text-[#2F7514] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="font-sans text-[14.5px] font-extrabold text-[#141F0A]">
                  Order Summary
                </h2>
              </div>

              <button
                id="order-view-items-btn"
                type="button"
                aria-expanded={showItems}
                onClick={() => setShowItems((prev) => !prev)}
                className="inline-flex items-center gap-0.5 text-[12px] font-bold text-[#1F610C] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>{showItems ? 'Hide Items' : 'View Items'}</span>
                {showItems ? (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-[375px]:gap-2 min-w-0 overflow-hidden">
                {productThumbs.map((thumb, idx) => (
                  <div
                    key={`${thumb.name}-${idx}`}
                    className="w-[40px] h-[36px] min-[375px]:w-[48px] min-[375px]:h-[42px] min-[412px]:w-[52px] min-[412px]:h-[44px] rounded-lg bg-[#FAFDF8] border border-[#EDF2E7] p-0.5 flex items-center justify-center shrink-0"
                  >
                    {thumb.image ? (
                      <img
                        src={thumb.image}
                        alt={thumb.name}
                        loading="lazy"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Leaf className="w-4 h-4 text-[#3D7E1C]" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>

              <div className="pl-2.5 border-l border-[#E6EEE0] shrink-0 text-left">
                <p
                  id="order-confirmed-counts"
                  className="text-[12.5px] font-extrabold text-[#141F0A] leading-tight whitespace-nowrap"
                >
                  {productCount} {productCount === 1 ? 'product' : 'products'}
                </p>
                <p className="text-[11px] font-medium text-[#5A674F] leading-tight mt-0.5 whitespace-nowrap">
                  {packCount} {packCount === 1 ? 'pack' : 'packs'}
                </p>
              </div>
            </div>

            {showItems && (
              <div
                id="order-confirmed-items-list"
                className="mt-3 pt-2.5 border-t border-[#EEF3E8] space-y-1.5 text-[12px]"
              >
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between gap-2 text-[#263418]"
                  >
                    <span className="truncate">
                      {item.quantity} &times; {item.name}{' '}
                      <span className="text-[#5A674F]">({item.variantLabel})</span>
                    </span>
                    <span className="font-bold tabular-nums shrink-0">
                      {formatInr(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Payment Details Card */}
          <section className="rounded-[16px] bg-white border border-[#E6EEE0] shadow-[0_2px_10px_rgba(20,38,8,0.04)] px-3.5 py-3">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-5 h-5 text-[#2F7514] shrink-0" aria-hidden="true" />
              <h2 className="font-sans text-[14.5px] font-extrabold text-[#141F0A]">
                Payment Details
              </h2>
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="px-2.5 py-1.5 rounded-lg bg-[#F6FAF0] border border-[#E3ECD6] text-[12px] font-extrabold tracking-tight text-[#1E3B10] shrink-0">
                  {order.paymentMethod === 'Cash on Delivery'
                    ? 'COD'
                    : order.paymentMethod === 'Card on Delivery'
                    ? 'CARD'
                    : 'UPI'}
                </div>

                <div className="pl-2.5 border-l border-[#E6EEE0] flex-1 min-w-0">
                  <p className="text-[12.5px] font-bold text-[#141F0A] leading-tight truncate">
                    {order.paymentMethod}
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-semibold text-[#2B7312] flex items-start gap-1 leading-snug">
                    <span className="w-3.5 h-3.5 mt-0.5 rounded-full bg-[#2B7312] text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 break-words">
                      {isSampleDemoOrder
                        ? 'Sample preview • no charge'
                        : 'Recorded for delivery'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="pl-2.5 border-l border-[#E6EEE0] shrink-0">
                <span
                  id="order-confirmed-total"
                  className="text-[18px] font-extrabold text-[#141F0A] tabular-nums"
                >
                  {formatInr(order.total)}
                </span>
              </div>
            </div>
          </section>

          {/* Info Note Strip */}
          <div className="rounded-[12px] bg-[#EFF7E4] border border-[#DCEBCA] px-3 py-2 flex items-center gap-2 text-[11.5px] font-medium text-[#1D3E0E]">
            <Leaf className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
            <span>
              {isSampleDemoOrder
                ? 'Demo order confirmation preview. Delivery slot tracking will be active after live checkout integration.'
                : 'Your order is confirmed and will be delivered as per the selected slot.'}
            </span>
          </div>

          {trackNotice && (
            <div
              id="order-track-notice"
              role="status"
              className="rounded-[12px] bg-[#F5F9EE] border border-[#CBE0B4] px-3 py-2 text-[11.5px] font-semibold text-[#1F560C] text-center"
            >
              Live order tracking will be connected here once delivery services are enabled.
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-1 space-y-2.5">
            <button
              id="order-track-btn"
              type="button"
              onClick={() => setTrackNotice(true)}
              className="w-full h-[48px] rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.98] text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(38,101,14,0.22)] transition-all cursor-pointer"
            >
              <MapPin className="w-4.5 h-4.5" aria-hidden="true" />
              <span>Track Order</span>
            </button>

            <button
              id="order-continue-shopping-btn"
              type="button"
              onClick={onContinueShopping}
              className="w-full h-[48px] rounded-full bg-white hover:bg-[#F3F8EC] active:scale-[0.98] border-[1.5px] border-[#2D7514] text-[#1A4D09] text-[15px] font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <ShoppingBasket className="w-4.5 h-4.5" aria-hidden="true" />
              <span>Continue Shopping</span>
            </button>
          </div>
        </div>
      </div>
    </ScrollableScreen>
  );
}
