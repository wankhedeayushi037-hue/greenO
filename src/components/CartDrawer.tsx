import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useOptionalAddressContext } from '../context/AddressContext';
import { useOptionalNotifications } from '../context/NotificationsContext';
import { getBulkProductById } from '../data/bulkProducts';
import {
  formatInr,
  FREE_DELIVERY_THRESHOLD,
  GROCERY_PRODUCTS,
  STANDARD_DELIVERY_FEE,
} from '../data/products';
import { CartItem, OrderSummary } from '../types/grocery';
import { formatFullAddress, getAddressDisplayLabel } from '../utils/addressStorage';
import { formatUnitQuantity, resolveActiveBulkTier } from '../utils/bulkPricingEngine';
import { recordNewPlacedOrder } from '../utils/ordersStorage';
import { BotanicalVisual } from './BotanicalVisual';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
}

const DELIVERY_WINDOWS = [
  'Today, 11:00 AM – 1:00 PM',
  'Today, 2:00 PM – 4:00 PM',
  'Tomorrow, 8:00 AM – 10:00 AM',
];

export function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const addressCtx = useOptionalAddressContext();
  const notificationsCtx = useOptionalNotifications();
  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryWindow, setDeliveryWindow] = useState(DELIVERY_WINDOWS[0]);
  const [paymentMethod, setPaymentMethod] = useState<'Card on Delivery' | 'Cash on Delivery'>(
    'Cash on Delivery'
  );
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderSummary | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedItems = cartItems
    .map((item) => {
      const product = GROCERY_PRODUCTS.find((p) => p.id === item.productId);
      if (!product) return null;

      if (item.purchaseType === 'bulk' && item.bulkConfigId) {
        const bulkConfig = getBulkProductById(item.bulkConfigId);
        const safeQty = bulkConfig
          ? Math.max(bulkConfig.minOrderQty, Math.min(bulkConfig.maxAvailableQty, item.quantity))
          : item.quantity;
        const activeTier = bulkConfig ? resolveActiveBulkTier(bulkConfig, safeQty) : null;
        const unitPrice = activeTier?.unitPrice ?? item.bulkUnitPrice ?? product.price;
        const unitShort = bulkConfig?.unitShort ?? item.bulkUnitLabel ?? product.unit;
        const displayName = bulkConfig?.displayName ?? item.bulkProductName ?? product.name;
        const stepQty = bulkConfig?.stepQty ?? item.bulkStepQty ?? 1;
        const minQty = bulkConfig?.minOrderQty ?? item.bulkMinQty ?? 1;
        const maxQty = bulkConfig?.maxAvailableQty ?? item.bulkMaxQty ?? 999;

        return {
          ...item,
          product,
          isBulk: true,
          displayName,
          variantLabel: `${activeTier?.label ?? item.bulkTierLabel ?? unitShort} (Bulk)`,
          unitLabel: unitShort,
          unitKey: bulkConfig?.unit,
          unitPrice,
          stepQty,
          minQty,
          maxQty,
          lineTotal: Math.round(unitPrice * item.quantity * 100) / 100,
        };
      }

      const variant =
        product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
      const unitPrice = variant?.price ?? product.price;
      return {
        ...item,
        product,
        isBulk: false,
        displayName: product.name,
        variantLabel: variant?.label ?? product.unit,
        unitLabel: '',
        unitKey: undefined,
        unitPrice,
        stepQty: 1,
        minQty: 1,
        maxQty: 99,
        lineTotal: unitPrice * item.quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const hasBulkItems = resolvedItems.some((item) => item.isBulk);
  const subtotal = Math.round(
    resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0) * 100
  ) / 100;
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = subtotal + deliveryFee;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPct = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !deliveryAddress.trim()) {
      setFormError('Please enter your full name and delivery address.');
      return;
    }
    setFormError('');
    const orderNum = `GO-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: OrderSummary = {
      orderNumber: orderNum,
      customerName: customerName.trim(),
      deliveryAddress: deliveryAddress.trim(),
      deliveryWindow,
      paymentMethod,
      items: resolvedItems.map((item) => ({
        name: item.product.name,
        variantLabel: item.variantLabel,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
      })),
      subtotal,
      deliveryFee,
      total,
      placedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setConfirmedOrder(newOrder);
    notificationsCtx?.recordPlacedOrder(newOrder);
    recordNewPlacedOrder(newOrder);
    onClearCart();
  };

  const handleStartNewOrder = () => {
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-50 flex justify-end bg-[#18210B]/55 animate-screen-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Your greenO Basket"
      onClick={onClose}
    >
      <aside
        className="w-full bg-[#F8FAF0] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-[clamp(14px,4.5cqw,24px)] pt-[max(14px,env(safe-area-inset-top))] pb-3.5 border-b border-[#243114]/10 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#2F7514]" aria-hidden="true" />
            <h2 className="font-display text-[clamp(18px,5cqw,20px)] font-semibold text-[#162409]">
              {confirmedOrder ? 'Order Preview Receipt' : 'Your greenO Basket'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close basket"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#4D5E33] hover:text-[#162409] hover:bg-[#EDF2DA] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Confirmed Order State */}
        {confirmedOrder ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div className="rounded-2xl bg-[#EDF2DA] p-6 border border-[#2F7514]/25">
              <div className="flex items-center gap-2 text-[#286812]">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Demo Order Placed · {confirmedOrder.placedAt}
                </span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-semibold text-[#162409]">
                Order #{confirmedOrder.orderNumber}
              </h3>
              <p className="mt-1 text-sm text-[#425229]">
                Scheduled for{' '}
                <strong className="font-semibold text-[#162409]">
                  {confirmedOrder.deliveryWindow}
                </strong>
                .
              </p>
            </div>

            <div className="space-y-3 text-sm border-b border-[#243114]/10 pb-5">
              <div className="flex justify-between gap-4">
                <span className="text-[#4D5E33]">Recipient</span>
                <span className="font-medium text-[#162409] text-right">
                  {confirmedOrder.customerName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#4D5E33]">Address</span>
                <span className="font-medium text-[#162409] text-right">
                  {confirmedOrder.deliveryAddress}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#4D5E33]">Payment</span>
                <span className="font-medium text-[#162409]">
                  {confirmedOrder.paymentMethod}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4D5E33]">
                Items Packed
              </p>
              {confirmedOrder.items.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="flex items-center justify-between text-sm text-[#162409]"
                >
                  <span>
                    {item.quantity} × {item.name}{' '}
                    <span className="text-xs text-[#4D5E33]">({item.variantLabel})</span>
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatInr(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#243114]/10 space-y-2 text-sm">
              <div className="flex justify-between text-[#4D5E33]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatInr(confirmedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#4D5E33]">
                <span>Fresh Delivery</span>
                <span className="tabular-nums">
                  {confirmedOrder.deliveryFee === 0
                    ? 'Free'
                    : formatInr(confirmedOrder.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#162409] pt-2 border-t border-[#243114]/10">
                <span>Total Due</span>
                <span className="tabular-nums">{formatInr(confirmedOrder.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartNewOrder}
              className="w-full min-h-[48px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : resolvedItems.length === 0 ? (
          /* Empty Basket State */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#EDF2DA] flex items-center justify-center text-[#2F7514] mb-4">
              <ShoppingBag className="w-7 h-7" aria-hidden="true" />
            </div>
            <h3 className="font-display text-xl font-semibold text-[#162409]">
              Your basket is empty
            </h3>
            <p className="mt-2 text-sm text-[#4D5E33] max-w-xs">
              Add fresh produce or ready-to-cook cut vegetables to see your basket summary.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 min-h-[44px] px-6 py-2.5 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Browse Fresh Deals
            </button>
          </div>
        ) : (
          /* Active Cart + Checkout Preview Form */
          <>
            {/* Free Delivery Progress / Bulk Scheduling Notice */}
            <div className="px-[clamp(14px,4.5cqw,24px)] py-3.5 bg-[#EDF2DA] border-b border-[#243114]/10">
              {hasBulkItems ? (
                <p className="text-xs font-medium text-[#162409] leading-snug">
                  Includes <strong className="font-bold text-[#2F7514]">Bulk Order</strong>{' '}
                  items. Scheduled dispatch slots &amp; final charges are confirmed during
                  checkout.
                </p>
              ) : (
                <>
                  <p className="text-xs font-medium text-[#162409] tabular-nums">
                    {remainingForFree === 0
                      ? 'Free doorstep delivery unlocked'
                      : `Add ${formatInr(remainingForFree)} more for free delivery`}
                  </p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#243114]/10 overflow-hidden">
                    <div
                      className="h-full bg-[#2F7514] transition-transform duration-300 origin-left"
                      style={{ transform: `scaleX(${progressPct / 100})` }}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-[clamp(14px,4.5cqw,24px)] py-4 space-y-6">
              {/* Itemized List */}
              <div className="divide-y divide-[#243114]/10">
                {resolvedItems.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="py-4 first:pt-1 flex gap-4 items-center"
                  >
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-white border border-[#E5ECD8] shrink-0 p-1">
                      <BotanicalVisual
                        image={item.product.image}
                        illustration={item.product.illustration}
                        alt={item.product.name}
                        className="!object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="text-sm font-semibold text-[#162409] truncate">
                          {item.displayName}
                        </h3>
                        {item.isBulk && (
                          <span className="shrink-0 rounded-full bg-[#E8F5D8] border border-[#BBD996] px-1.5 py-0.5 text-[9.5px] font-bold text-[#1E560B] leading-none">
                            Bulk
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4D5E33] truncate">
                        {item.variantLabel} · {formatInr(item.unitPrice)}
                        {item.isBulk ? `/${item.unitLabel}` : ' each'}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-[#243114]/15 bg-white">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.isBulk && item.quantity - item.stepQty < item.minQty) {
                                onRemoveItem(item.productId, item.variantId);
                              } else {
                                onUpdateQuantity(
                                  item.productId,
                                  item.variantId,
                                  -item.stepQty
                                );
                              }
                            }}
                            aria-label={`Decrease quantity of ${item.displayName}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#162409] hover:bg-[#EDF2DA] rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="px-2 min-w-[28px] text-center text-xs font-semibold tabular-nums whitespace-nowrap">
                            {item.isBulk
                              ? item.unitKey
                                ? formatUnitQuantity(item.quantity, item.unitKey)
                                : `${item.quantity} ${item.unitLabel}`
                              : item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity + item.stepQty > item.maxQty}
                            onClick={() =>
                              onUpdateQuantity(item.productId, item.variantId, item.stepQty)
                            }
                            aria-label={`Increase quantity of ${item.displayName}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#162409] hover:bg-[#EDF2DA] disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#162409] tabular-nums">
                            {formatInr(item.lineTotal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId, item.variantId)}
                            aria-label={`Remove ${item.displayName}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7A50] hover:text-[#9E2A2B] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Address Summary & Checkout Flow */}
              {addressCtx ? (
                <div className="pt-4 border-t border-[#243114]/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#162409]">
                      Delivery Address
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        addressCtx.openNewAddress('checkout');
                      }}
                      className="text-xs font-bold text-[#2F7514] hover:underline cursor-pointer"
                    >
                      + Add New
                    </button>
                  </div>

                  {addressCtx.selectedAddress ? (
                    <div
                      id="cart-selected-address-card"
                      className="rounded-xl bg-[#EEF7E2] border border-[#DCEBC9] p-3 flex items-start justify-between gap-2"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <MapPin
                          className="w-4 h-4 text-[#2F7514] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#141F0A]">
                            {getAddressDisplayLabel(addressCtx.selectedAddress)} &bull;{' '}
                            {addressCtx.selectedAddress.receiverName}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#3F4E32] leading-snug">
                            {formatFullAddress(addressCtx.selectedAddress)}
                          </p>
                        </div>
                      </div>

                      <button
                        id="cart-edit-address-btn"
                        type="button"
                        onClick={() => {
                          const id = addressCtx.selectedAddress!.id;
                          onClose();
                          addressCtx.openEditAddress(id, 'checkout');
                        }}
                        aria-label="Edit selected delivery address"
                        className="shrink-0 h-8 px-2.5 rounded-full bg-white border border-[#3C8319] text-[#1A4D09] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-white border border-[#DCE5D2] p-3 flex items-center gap-2.5 text-xs text-[#425229]">
                      <MapPin
                        className="w-4 h-4 text-[#2F7514] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        No address saved yet. Proceed to checkout to enter your delivery address.
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <form
                  id="greeno-checkout-form"
                  onSubmit={handleCheckoutSubmit}
                  className="pt-4 border-t border-[#243114]/10 space-y-4"
                >
                  <h3 className="font-display text-lg font-semibold text-[#162409]">
                    Delivery Details (Demo)
                  </h3>

                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-medium text-[#4D5E33] mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Customer Name"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#243114]/15 text-sm text-[#162409] placeholder:text-[#8E9B76] focus:outline-none focus:border-[#2F7514]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="block text-xs font-medium text-[#4D5E33] mb-1"
                    >
                      Delivery Street &amp; Locality
                    </label>
                    <input
                      id="checkout-address"
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Enter locality and city"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#243114]/15 text-sm text-[#162409] placeholder:text-[#8E9B76] focus:outline-none focus:border-[#2F7514]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-window"
                      className="block text-xs font-medium text-[#4D5E33] mb-1"
                    >
                      Delivery Slot
                    </label>
                    <select
                      id="checkout-window"
                      value={deliveryWindow}
                      onChange={(e) => setDeliveryWindow(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#243114]/15 text-sm text-[#162409] focus:outline-none focus:border-[#2F7514]"
                    >
                      {DELIVERY_WINDOWS.map((win) => (
                        <option key={win} value={win}>
                          {win}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-[#4D5E33] mb-1.5">
                      Payment on Arrival
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Cash on Delivery', 'Card on Delivery'] as const).map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            paymentMethod === method
                              ? 'bg-[#162409] text-[#F8FAF0] border-[#162409]'
                              : 'bg-white text-[#162409] border-[#243114]/15 hover:border-[#2F7514]'
                          }`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>

                  {formError && (
                    <p className="text-xs font-medium text-[#9E2A2B]" role="alert">
                      {formError}
                    </p>
                  )}
                </form>
              )}
            </div>

            {/* Sticky Footer Totals & Proceed to Checkout CTA */}
            <div className="px-[clamp(14px,4.5cqw,24px)] pt-4 pb-[max(16px,env(safe-area-inset-bottom))] bg-white border-t border-[#243114]/10 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#4D5E33]">
                  <span>{hasBulkItems ? 'Estimated Product Subtotal' : 'Subtotal'}</span>
                  <span className="tabular-nums">{formatInr(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#4D5E33]">
                  <span>{hasBulkItems ? 'Delivery / Taxes' : 'Delivery Fee'}</span>
                  <span className="tabular-nums text-right">
                    {hasBulkItems
                      ? 'Calculated at checkout'
                      : deliveryFee === 0
                      ? 'Free'
                      : formatInr(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-[#162409] pt-1.5 border-t border-[#243114]/10">
                  <span>{hasBulkItems ? 'Estimated Total' : 'Total'}</span>
                  <span className="tabular-nums">
                    {formatInr(hasBulkItems ? subtotal : total)}
                  </span>
                </div>
              </div>

              {addressCtx ? (
                <button
                  id="cart-proceed-to-checkout-btn"
                  type="button"
                  onClick={() => {
                    onClose();
                    addressCtx.proceedToCheckout();
                  }}
                  className="w-full min-h-[48px] rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.985] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_4px_12px_rgba(38,101,14,0.22)]"
                >
                  <span>Proceed to Checkout &bull; {formatInr(total)}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  form="greeno-checkout-form"
                  className="w-full min-h-[48px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Place Demo Order &bull; {formatInr(total)}
                </button>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
