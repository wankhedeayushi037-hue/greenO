import { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  Headphones,
  Leaf,
  MessageCircle,
  Phone,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { formatInr, GROCERY_PRODUCTS, HOMEPAGE_MEDIA } from '../data/products';
import { AppRoute } from '../navigation/router';
import { CartItem, ProductCategory } from '../types/grocery';
import { CustomerOrderRecord } from '../types/orders';
import { readCustomerOrders, reorderItemsForCart } from '../utils/ordersStorage';
import { CartDrawer } from './CartDrawer';
import { ScrollableScreen } from './layout/MobileLayout';

interface OrderDetailsPageProps {
  orderId: string;
  cartItems: CartItem[];
  onAddToCart: (productId: string, variantId: string, quantity: number) => void;
  onUpdateQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onBack: () => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
  onOpenOrderHelp?: (orderId: string) => void;
}

export function OrderDetailsPage({
  orderId,
  cartItems,
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onBack,
  onNavigate,
  onOpenOrderHelp,
}: OrderDetailsPageProps) {
  const [orders, setOrders] = useState<CustomerOrderRecord[]>(() => readCustomerOrders());
  const order = useMemo(
    () => orders.find((o) => o.id === orderId || o.orderNumber === orderId) ?? orders[0],
    [orders, orderId]
  );

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isRateModalOpen, setIsRateModalOpen] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingFeedback, setRatingFeedback] = useState('');
  const [submittedRating, setSubmittedRating] = useState<number | null>(null);
  const [isSupportSheetOpen, setIsSupportSheetOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [reorderNotice, setReorderNotice] = useState<string | null>(null);

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleBuyAgain = () => {
    if (!order) return;
    const result = reorderItemsForCart(order, cartItems);
    for (const item of order.items) {
      onAddToCart(item.productId, item.variantId, item.quantity);
    }
    const unavailableMsg = result.unavailableNames.length > 0
      ? ` Note: ${result.unavailableNames.join(', ')} unavailable.`
      : '';
    setReorderNotice(`Added items from order #${order.orderNumber} to cart!${unavailableMsg}`);
    window.setTimeout(() => setReorderNotice(null), 4000);
  };

  const handleDownloadInvoice = () => {
    if (!order) return;
    const lines = [
      `greenO Demo Order Summary #${order.orderNumber}`,
      `Placed At: ${order.placedAt}`,
      `Status: ${order.statusLabel}`,
      `Delivery Address: ${order.deliveryAddress}`,
      `Payment Method: ${order.paymentMethod}`,
      `----------------------------------------`,
      ...order.items.map((i) => `${i.name} (${i.variantLabel}) x ${i.quantity} - ${formatInr(i.lineTotal)}`),
      `----------------------------------------`,
      `Item Subtotal: ${formatInr(order.subtotal)}`,
      `Delivery Fee: ${formatInr(order.deliveryFee)}`,
      `Total Paid: ${formatInr(order.total)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `greenO_Invoice_${order.orderNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleWhatsAppSupport = () => {
    const text = encodeURIComponent(`Hi greenO! I need assistance with Order #${order?.orderNumber ?? ''}.`);
    window.open(`https://wa.me/917030429119?text=${text}`, '_blank');
  };

  const handleCallSupport = () => {
    window.location.href = 'tel:+917030429119';
  };

  if (!order) {
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center p-6 bg-white text-center">
        <p className="text-sm font-bold text-[#141F0A]">Order not found</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 px-4 py-2 rounded-full bg-[#2F7514] text-white text-xs font-semibold"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  const isDelivered = order.status === 'delivered';
  const totalItemsCount = order.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div
      id="order-details-screen"
      className="relative w-full h-full flex flex-col bg-[#F9FBF6] overflow-hidden"
      aria-label="Order Details"
    >
      {/* Top Header */}
      <header className="shrink-0 bg-white border-b border-[#EEF3E7] px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            id="order-details-back-btn"
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#141F0A] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-sans text-[18px] min-[390px]:text-[20px] font-extrabold text-[#141F0A] tracking-[-0.02em] truncate">
            Order Details
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenOrderHelp ? onOpenOrderHelp(order.id) : setIsSupportSheetOpen(true)}
            aria-label="Get customer help"
            className="h-[32px] px-2.5 rounded-full bg-[#F2F7EB] border border-[#DCE8CC] text-[#245D0E] hover:bg-[#E6F1D8] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Help</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open cart with ${totalCartCount} items`}
            className="relative w-9 h-9 rounded-full bg-[#F2F7EB] border border-[#DCE8CC] flex items-center justify-center text-[#1B4F0A] hover:bg-[#E6F1D8] transition-colors cursor-pointer"
          >
            <span className="text-[11px] font-bold">{totalCartCount}</span>
          </button>
        </div>
      </header>

      {/* Reorder Toast Notification */}
      {reorderNotice && (
        <div className="mx-3 mt-2.5 p-3 rounded-xl bg-[#EAF5DE] border border-[#CBE2B2] text-[#1D520A] text-xs font-semibold flex items-center justify-between gap-2 shadow-sm animate-screen-enter z-30">
          <span>{reorderNotice}</span>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="shrink-0 underline text-[11px] font-bold cursor-pointer"
          >
            View Cart
          </button>
        </div>
      )}

      {/* Main Scrollable Content */}
      <ScrollableScreen
        ariaLabel="Order Details Content"
        className="bg-[#F9FBF6] text-[#141F0A]"
        mainClassName="px-3 py-3 space-y-3 pb-24"
        footer={
          <div className="shrink-0 sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAEFE4] p-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBuyAgain}
              className="flex-1 h-[44px] rounded-full bg-[#2F7514] hover:bg-[#255E0F] active:scale-[0.98] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <Truck className="w-4 h-4" aria-hidden="true" />
              <span>Buy again</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenOrderHelp ? onOpenOrderHelp(order.id) : setIsSupportSheetOpen(true)}
              className="flex-1 h-[44px] rounded-full bg-white border border-[#D4E2C4] hover:bg-[#F4FAED] text-[#22580E] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Get help</span>
            </button>
          </div>
        }
      >
        {/* Compact Order Status Banner with grocery bag artwork */}
        <div className="relative rounded-[16px] bg-gradient-to-br from-[#F4FAED] to-[#EAF3DD] border border-[#D7E9BE] p-3.5 overflow-hidden flex items-center justify-between gap-2">
          <div className="relative z-10 flex items-start gap-2.5 min-w-0">
            {isDelivered ? (
              <div className="w-7 h-7 rounded-full bg-[#2F7514] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <Check className="w-4 h-4" aria-hidden="true" />
              </div>
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#FFF5E6] text-[#D97706] flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <Truck className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-sans text-[16px] min-[390px]:text-[17.5px] font-extrabold text-[#141F0A] leading-tight">
                {order.statusLabel}
              </h2>
              <p className="text-[11.5px] font-medium text-[#445236] mt-0.5">
                {order.placedAt}
              </p>
              <div className="mt-1 flex items-center gap-2 text-[11px] font-bold text-[#1F540A]">
                <span>#{order.orderNumber}</span>
                <span>&bull;</span>
                <span>{formatInr(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 w-[96px] min-[390px]:w-[110px] shrink-0 flex items-center justify-end">
            <img
              src={HOMEPAGE_MEDIA.buildBasketHarvest}
              alt="greenO grocery bag artwork"
              loading="eager"
              className="w-full h-auto max-h-[72px] object-contain select-none"
            />
          </div>
        </div>

        {/* Action Buttons: Download invoice & Rate order */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadInvoice}
            className="h-[38px] px-3 rounded-xl bg-white border border-[#DCE6D0] hover:bg-[#F5F9EE] text-[#1D2D0E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-[0_1px_2px_rgba(20,31,10,0.03)]"
          >
            <Download className="w-3.5 h-3.5 text-[#2F7514]" aria-hidden="true" />
            <span>Download invoice</span>
          </button>

          <button
            type="button"
            onClick={() => setIsRateModalOpen(true)}
            className="h-[38px] px-3 rounded-xl bg-white border border-[#DCE6D0] hover:bg-[#F5F9EE] text-[#1D2D0E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-[0_1px_2px_rgba(20,31,10,0.03)]"
          >
            <Star className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308]" aria-hidden="true" />
            <span>{submittedRating ? `Rated (${submittedRating}★)` : 'Rate order'}</span>
          </button>
        </div>

        {/* Items Ordered Header + Four-Column Table */}
        <section aria-label="Items ordered" className="bg-white rounded-[16px] border border-[#E5EFE0] overflow-hidden shadow-[0_1px_3px_rgba(20,31,10,0.04)]">
          <div className="px-3.5 py-2.5 border-b border-[#EEF3E7] flex items-center justify-between">
            <h2 className="font-sans text-xs min-[390px]:text-[13px] font-bold text-[#141F0A]">
              Items ordered ({totalItemsCount})
            </h2>
          </div>

          {/* Table Header */}
          <div className="grid grid-cols-12 gap-1 px-3 py-2 bg-[#F3F8EC] text-[10.5px] font-bold text-[#455139] border-b border-[#E6EFE0]">
            <div className="col-span-5">Item</div>
            <div className="col-span-2 text-center">Qty</div>
            <div className="col-span-2 text-right">Unit price</div>
            <div className="col-span-3 text-right">Amount</div>
          </div>

          {/* Table Rows */}
          <div className="divide-y divide-[#EEF4E8]">
            {order.items.map((item, idx) => {
              const unitPriceNum = item.lineTotal / Math.max(1, item.quantity);
              return (
                <div
                  key={`item-row-${item.productId}-${idx}`}
                  className="grid grid-cols-12 gap-1 items-center px-3 py-2.5 text-xs text-[#141F0A]"
                >
                  <div className="col-span-5 flex items-center gap-2 min-w-0 pr-1">
                    <div className="w-8 h-8 rounded-lg bg-[#FAFDF8] border border-[#EAEFE4] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <Leaf className="w-3.5 h-3.5 text-[#3D7E1C]" aria-hidden="true" />
                      )}
                    </div>
                    <span className="font-bold truncate leading-tight">
                      {item.name}
                    </span>
                  </div>

                  <div className="col-span-2 text-center">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF5DE] text-[#2F7514] font-semibold text-[10.5px] tabular-nums whitespace-nowrap">
                      {item.variantLabel}
                    </span>
                  </div>

                  <div className="col-span-2 text-right font-medium text-[#5B674F] tabular-nums text-[11px]">
                    {formatInr(unitPriceNum)}/{item.variantLabel.replace(/[^a-zA-Z]/g, '') || 'unit'}
                  </div>

                  <div className="col-span-3 text-right font-extrabold text-[#111D07] tabular-nums">
                    {formatInr(item.lineTotal)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Delivery Address Card */}
        <button
          type="button"
          onClick={() => setIsAddressModalOpen(true)}
          aria-label="View delivery address"
          className="w-full bg-white rounded-[16px] border border-[#E5EFE0] p-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFDF8] transition-colors cursor-pointer shadow-[0_1px_3px_rgba(20,31,10,0.04)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#141F0A] truncate">
                Delivered to {order.addressLabel ?? 'Home'}
              </p>
              <p className="text-[11px] text-[#556348] truncate">
                {order.deliveryAddress}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#7A886B] shrink-0" aria-hidden="true" />
        </button>

        {/* Bill Details Card */}
        <section aria-label="Bill details" className="bg-white rounded-[16px] border border-[#E5EFE0] p-3.5 space-y-2.5 shadow-[0_1px_3px_rgba(20,31,10,0.04)]">
          <h2 className="font-sans text-xs min-[390px]:text-[13px] font-bold text-[#141F0A] pb-1 border-b border-[#EEF3E7]">
            Bill details
          </h2>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-[#5B674F]">
              <span>Item total</span>
              <span className="tabular-nums font-medium">{formatInr(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5B674F]">
              <span>Delivery fee</span>
              <span className="tabular-nums font-medium">
                {order.deliveryFee === 0 ? 'FREE' : formatInr(order.deliveryFee)}
              </span>
            </div>
          </div>

          <div className="pt-2.5 border-t border-[#EEF3E7] rounded-xl bg-[#F4FAED] p-3 flex items-center justify-between">
            <div>
              <p className="text-[12.5px] font-extrabold text-[#141F0A]">
                Total paid
              </p>
              <p className="text-[10.5px] font-semibold text-[#2F7514] flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3 h-3 text-[#2F7514]" aria-hidden="true" />
                <span>Paid via {order.paymentMethod}</span>
              </p>
            </div>
            <span className="text-base font-extrabold text-[#111D07] tabular-nums">
              {formatInr(order.total)}
            </span>
          </div>
        </section>
      </ScrollableScreen>

      {/* Delivery Address Details Modal */}
      {isAddressModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delivery Address"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={() => setIsAddressModalOpen(false)}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                Delivery Address
              </h3>
              <button
                type="button"
                onClick={() => setIsAddressModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FBF3] border border-[#E3EDD6] space-y-1.5">
              <p className="text-xs font-bold text-[#141F0A]">
                {order.addressLabel ?? 'Home'}
              </p>
              <p className="text-xs text-[#556348] leading-relaxed">
                {order.deliveryAddress}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsAddressModalOpen(false)}
                className="w-full h-[40px] rounded-xl bg-[#2F7514] text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rate Order Bottom Sheet */}
      {isRateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rate Order"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={() => setIsRateModalOpen(false)}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                Rate Order #{order.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setIsRateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingStars(star)}
                  className="p-1 cursor-pointer hover:scale-110 transition-transform"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= ratingStars
                        ? 'text-[#EAB308] fill-[#EAB308]'
                        : 'text-[#DCE6D0]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1">
                Feedback (Optional)
              </label>
              <textarea
                value={ratingFeedback}
                onChange={(e) => setRatingFeedback(e.target.value)}
                placeholder="Tell us about the freshness and delivery experience..."
                rows={3}
                className="w-full bg-[#F7FAEC] border border-[#DCE7CC] rounded-xl p-2.5 text-xs text-[#141F0A] placeholder:text-[#7A886B] focus:outline-none focus:border-[#2F7514]"
              />
            </div>

            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRateModalOpen(false)}
                className="h-[40px] px-4 rounded-xl border border-[#DCE6D0] bg-white text-[#1D2D0E] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRating(ratingStars);
                  setIsRateModalOpen(false);
                }}
                className="flex-1 h-[40px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Submit Rating
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Support Sheet */}
      {isSupportSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer Support"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={() => setIsSupportSheetOpen(false)}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Customer Support
                </h3>
                <p className="text-xs text-[#5B674F]">
                  Order #{order.orderNumber} assistance
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSupportSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleWhatsAppSupport}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#EAF5DE] hover:bg-[#DEEFE8] border border-[#C5DCAB] text-[#1B520A] text-xs font-bold flex items-center gap-3 cursor-pointer transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#2F7514] text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="text-left min-w-0 flex-1">
                  <p className="font-bold">Chat on WhatsApp</p>
                  <p className="text-[10.5px] font-medium text-[#455139]">Official greenO Business Chat</p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleCallSupport}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F5F8F0] hover:bg-[#EAEFE4] border border-[#D5E3C4] text-[#141F0A] text-xs font-bold flex items-center gap-3 cursor-pointer transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#DCE6D0] text-[#2F7514] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="text-left min-w-0 flex-1">
                  <p className="font-bold">Call Support</p>
                  <p className="text-[10.5px] font-medium text-[#5B674F]">+91 70304 29119</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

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
