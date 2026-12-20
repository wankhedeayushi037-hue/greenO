import { useState, useMemo, useRef, useEffect, FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Filter,
  Home,
  LayoutGrid,
  Leaf,
  Package,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  Truck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { formatInr, GREENO_HEADER_LOGO, GROCERY_PRODUCTS } from '../data/products';
import { AppRoute } from '../navigation/router';
import { CartItem, ProductCategory } from '../types/grocery';
import {
  CustomerOrderRecord,
  DateRangeFilter,
  OrderTabType,
} from '../types/orders';
import {
  readCustomerOrders,
  reorderItemsForCart,
  saveCustomerOrders,
} from '../utils/ordersStorage';
import { CartDrawer } from './CartDrawer';
import { MobileBottomBar, ScrollableScreen } from './layout/MobileLayout';

interface OrdersPageProps {
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onAddToCart: (productId: string, variantId: string, quantity: number) => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
  onOpenOrderDetails: (orderId: string) => void;
}

export function OrdersPage({
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onAddToCart,
  onNavigate,
  onOpenOrderDetails,
}: OrdersPageProps) {
  const [orders, setOrders] = useState<CustomerOrderRecord[]>(() => readCustomerOrders());
  const [activeTab, setActiveTab] = useState<OrderTabType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRangeFilter>('30-days');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [reorderNotice, setReorderNotice] = useState<string | null>(null);
  const [selectedDetailsOrder, setSelectedDetailsOrder] = useState<CustomerOrderRecord | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveCustomerOrders(orders);
  }, [orders]);

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const activeOrdersList = useMemo(
    () => orders.filter((o) => o.status === 'active' || o.status === 'out_for_delivery' || o.status === 'preparing'),
    [orders]
  );

  const pastOrdersList = useMemo(
    () => orders.filter((o) => o.status === 'delivered' || o.status === 'cancelled'),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (activeTab === 'active') {
      list = activeOrdersList;
    } else if (activeTab === 'past') {
      list = pastOrdersList;
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((o) => {
        const matchId = o.id.toLowerCase().includes(q) || o.orderNumber.toLowerCase().includes(q);
        const matchStatus = o.statusLabel.toLowerCase().includes(q);
        const matchDate = o.placedAt.toLowerCase().includes(q);
        const matchItems = o.items.some((i) => i.name.toLowerCase().includes(q));
        return matchId || matchStatus || matchDate || matchItems;
      });
    }

    if (selectedStatusFilter !== 'all') {
      list = list.filter((o) => o.status === selectedStatusFilter);
    }

    return list;
  }, [orders, activeTab, activeOrdersList, pastOrdersList, searchQuery, selectedStatusFilter]);

  const handleBuyAgain = (order: CustomerOrderRecord) => {
    const result = reorderItemsForCart(order, cartItems);
    // Add items to cart
    for (const item of order.items) {
      onAddToCart(item.productId, item.variantId, item.quantity);
    }
    const unavailableMsg = result.unavailableNames.length > 0
      ? ` Note: ${result.unavailableNames.join(', ')} currently unavailable.`
      : '';
    setReorderNotice(`Successfully added items from order #${order.orderNumber} to cart!${unavailableMsg}`);
    window.setTimeout(() => setReorderNotice(null), 4000);
  };

  return (
    <div
      id="orders-screen"
      className="relative w-full h-full flex flex-col bg-[#F9FBF6] overflow-hidden"
      aria-label="My Orders"
    >
      {/* Top Header */}
      <header className="shrink-0 bg-white border-b border-[#EEF3E7] px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            id="orders-back-btn"
            type="button"
            onClick={() => onNavigate('shop')}
            aria-label="Go to Home"
            className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#141F0A] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-sans text-[19px] min-[390px]:text-[21px] font-extrabold text-[#141F0A] tracking-[-0.02em] truncate">
            My Orders
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="orders-search-toggle-btn"
            type="button"
            onClick={() => {
              setIsSearchOpen((prev) => !prev);
              window.setTimeout(() => searchInputRef.current?.focus(), 50);
            }}
            aria-label="Search orders"
            className="w-9 h-9 rounded-full bg-[#F5F9EE] border border-[#E0ECCF] flex items-center justify-center text-[#2F7514] hover:bg-[#EAF3DE] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            id="orders-filter-toggle-btn"
            type="button"
            onClick={() => setIsFilterOpen(true)}
            aria-label="Filter orders"
            className="w-9 h-9 rounded-full bg-[#F5F9EE] border border-[#E0ECCF] flex items-center justify-center text-[#2F7514] hover:bg-[#EAF3DE] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            id="orders-header-cart-btn"
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Open cart with ${totalCartCount} items`}
            className="relative w-9 h-9 rounded-full bg-[#F2F7EB] border border-[#DCE8CC] flex items-center justify-center text-[#1B4F0A] hover:bg-[#E6F1D8] transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            {totalCartCount > 0 && (
              <span id="orders-header-cart-badge" className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#2F7514] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                {totalCartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Expandable Search Bar */}
      {isSearchOpen && (
        <div className="bg-white border-b border-[#EEF3E7] px-3 py-2 flex items-center gap-2 animate-screen-enter">
          <div className="flex-1 h-[36px] bg-[#F7FAEC] border border-[#DCE7CC] rounded-full px-3 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#5B6B49] shrink-0" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Order ID, item name, date..."
              className="w-full bg-transparent text-xs text-[#141F0A] placeholder:text-[#7A886B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[#5B6B49] hover:text-[#141F0A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="text-xs font-bold text-[#2F7514] px-2 py-1 cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Reorder Notification Toast */}
      {reorderNotice && (
        <div className="mx-3 mt-2.5 p-3 rounded-xl bg-[#EAF5DE] border border-[#CBE2B2] text-[#1D520A] text-xs font-semibold flex items-center justify-between gap-2 shadow-sm animate-screen-enter">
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

      {/* Scrollable Main Content */}
      <ScrollableScreen
        ariaLabel="My Orders List"
        className="bg-[#F9FBF6] text-[#141F0A]"
        mainClassName="px-3 py-3 space-y-3.5"
        footer={
          <MobileBottomBar
            ariaLabel="Primary Shop Navigation"
            className="bg-white border-t border-[#E9EFE2]"
          >
            <button
              id="orders-nav-home-btn"
              type="button"
              onClick={() => onNavigate('shop')}
              className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
            >
              <Home className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium mt-0.5">Home</span>
            </button>

            <button
              id="orders-nav-categories-btn"
              type="button"
              onClick={() => onNavigate('categories', 'All')}
              className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
            >
              <LayoutGrid className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium mt-0.5">Categories</span>
            </button>

            <button
              id="orders-nav-orders-btn"
              type="button"
              aria-current="page"
              className="min-h-[44px] flex flex-col items-center justify-center cursor-pointer"
            >
              <span className="px-4 py-1 rounded-full bg-[#EAF5DE] text-[#245D0E] flex flex-col items-center justify-center">
                <Package
                  className="w-[18px] h-[18px] fill-[#3E861D] text-[#245D0E]"
                  aria-hidden="true"
                />
                <span className="text-[10px] font-bold leading-tight mt-0.5">
                  Orders
                </span>
              </span>
            </button>

            <button
              id="orders-nav-account-btn"
              type="button"
              onClick={() => onNavigate('account')}
              className="min-h-[44px] flex flex-col items-center justify-center text-[#3D4733] hover:text-[#245A10] cursor-pointer"
            >
              <User className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="text-[10px] font-medium mt-0.5">Account</span>
            </button>
          </MobileBottomBar>
        }
      >
        {/* Order Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white border border-[#E2EBD6] shadow-[0_1px_2px_rgba(20,31,10,0.03)]">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`flex-1 h-[34px] rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-[#2F7514] text-white shadow-sm'
                : 'text-[#455139] hover:bg-[#F5F9EE]'
            }`}
          >
            All Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`flex-1 h-[34px] rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'active'
                ? 'bg-[#2F7514] text-white shadow-sm'
                : 'text-[#455139] hover:bg-[#F5F9EE]'
            }`}
          >
            Active ({activeOrdersList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('past')}
            className={`flex-1 h-[34px] rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'past'
                ? 'bg-[#2F7514] text-white shadow-sm'
                : 'text-[#455139] hover:bg-[#F5F9EE]'
            }`}
          >
            Past ({pastOrdersList.length})
          </button>
        </div>

        {/* Compact Active Order Banner (shown if active order exists and tab is 'all' or 'active') */}
        {(activeTab === 'all' || activeTab === 'active') && activeOrdersList.length > 0 && (
          <div className="rounded-[16px] bg-gradient-to-br from-[#F4FAED] to-[#E9F4DB] border border-[#D5E8BC] p-3 shadow-[0_2px_8px_rgba(47,117,20,0.08)]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#2F7514] animate-pulse" />
                <span className="text-[11px] font-bold text-[#1F540A] uppercase tracking-wider">
                  Active Order #{activeOrdersList[0].orderNumber}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#D4EFC3] text-[#1B4E08] text-[10px] font-bold">
                {activeOrdersList[0].statusLabel}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-sans text-[13.5px] font-bold text-[#141F0A] leading-tight truncate">
                  {activeOrdersList[0].deliveryWindow}
                </p>
                <p className="text-[11px] text-[#556348] truncate">
                  {activeOrdersList[0].items.length} item{activeOrdersList[0].items.length > 1 ? 's' : ''} &bull; {formatInr(activeOrdersList[0].total)}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenOrderDetails(activeOrdersList[0].id)}
                  className="h-[32px] px-3 rounded-full bg-white border border-[#C5DCAB] text-[#245D0E] hover:bg-[#F2F8EA] text-xs font-bold cursor-pointer transition-colors"
                >
                  Details
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Order History Header + Date Range Dropdown */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <h2 className="font-sans text-sm font-bold text-[#141F0A]">
            Order History
          </h2>
          <div className="relative inline-flex items-center">
            <select
              aria-label="Filter orders by date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
              className="appearance-none bg-white border border-[#DCE5D1] rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#1F2E14] focus:outline-none focus:border-[#2F7514] cursor-pointer pr-6"
            >
              <option value="30-days">Last 30 days</option>
              <option value="3-months">Last 3 months</option>
              <option value="6-months">Last 6 months</option>
              <option value="all">All time</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 w-3 h-3 text-[#5A684C]" aria-hidden="true" />
          </div>
        </div>

        {/* Orders Cards List or Empty State */}
        {filteredOrders.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#EAEFE4] p-8 text-center my-4 space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#EAF5DE] text-[#2F7514] mx-auto flex items-center justify-center">
              <Package className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="font-sans text-base font-bold text-[#141F0A]">
              {activeTab === 'active' ? 'No active orders' : 'No orders yet'}
            </h3>
            <p className="text-xs text-[#66725B] max-w-[260px] mx-auto leading-relaxed">
              {activeTab === 'active'
                ? 'You do not have any orders currently out for delivery or processing.'
                : 'Explore our fresh produce catalogue and place your first order.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('categories', 'All')}
              className="mt-2 h-[38px] px-5 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredOrders.map((order) => {
              const isDelivered = order.status === 'delivered';
              const isCancelled = order.status === 'cancelled';
              const isActive = !isDelivered && !isCancelled;
              const displayItems = order.items.slice(0, 3);
              const extraCount = order.items.length - displayItems.length;

              return (
                <article
                  key={order.id}
                  className="bg-white rounded-[14px] border border-[#E6EFE0] shadow-[0_1px_3px_rgba(20,31,10,0.04)] p-3 flex flex-col justify-between"
                >
                  {/* Top Row: Status Icon & Label + Date & ID */}
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F2F6ED]">
                    <div className="flex items-center gap-2 min-w-0">
                      {isDelivered ? (
                        <div className="w-6 h-6 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                      ) : isCancelled ? (
                        <div className="w-6 h-6 rounded-full bg-[#FCE8E6] text-[#D93829] flex items-center justify-center shrink-0">
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-[#FFF5E6] text-[#D97706] flex items-center justify-center shrink-0">
                          <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold text-[#141F0A] truncate">
                          {order.statusLabel}
                        </p>
                        <p className="text-[10.5px] text-[#5B674F] truncate">
                          Order #{order.orderNumber} &bull; {order.placedAt}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[13px] font-extrabold text-[#111D07] tabular-nums">
                        {formatInr(order.total)}
                      </p>
                      <p className="text-[10px] text-[#6E7A63]">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} items
                      </p>
                    </div>
                  </div>

                  {/* Middle Row: Thumbnails + Buy Again / Details */}
                  <div className="pt-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {displayItems.map((item, idx) => (
                        <div
                          key={`${item.productId}-${idx}`}
                          className="w-10 h-10 rounded-lg bg-[#FAFDF8] border border-[#E9EFE3] p-0.5 shrink-0 flex items-center justify-center overflow-hidden"
                          title={item.name}
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-contain"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Leaf className="w-4 h-4 text-[#3D7E1C]" aria-hidden="true" />
                          )}
                        </div>
                      ))}
                      {extraCount > 0 && (
                        <span className="text-[11px] font-bold text-[#5B674F] px-1">
                          +{extraCount}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isDelivered && (
                        <button
                          type="button"
                          onClick={() => handleBuyAgain(order)}
                          className="h-[30px] px-3 rounded-full bg-[#EAF5DE] hover:bg-[#DEEFE8] text-[#1E520A] text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          Buy Again
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenOrderDetails(order.id)}
                        className="h-[30px] px-3 rounded-full bg-[#F5F8F0] hover:bg-[#EAEFE4] text-[#334227] text-[11px] font-semibold cursor-pointer transition-colors inline-flex items-center gap-1"
                      >
                        <span>Details</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </ScrollableScreen>

      {/* Order Details Modal / Bottom Sheet */}
      {selectedDetailsOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Order Details"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={() => setSelectedDetailsOrder(null)}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Order Details #{selectedDetailsOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#5B674F]">
                  Placed on {selectedDetailsOrder.placedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailsOrder(null)}
                aria-label="Close details"
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-[#F8FBF3] border border-[#E3EDD6] space-y-1">
                <p className="text-[11px] font-bold text-[#455139] uppercase tracking-wider">
                  Delivery Address
                </p>
                <p className="text-xs font-semibold text-[#141F0A]">
                  {selectedDetailsOrder.addressLabel}
                </p>
                <p className="text-xs text-[#556348]">
                  {selectedDetailsOrder.deliveryAddress}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#F8FBF3] border border-[#E3EDD6] space-y-1">
                <p className="text-[11px] font-bold text-[#455139] uppercase tracking-wider">
                  Delivery Window &amp; Payment
                </p>
                <p className="text-xs text-[#141F0A]">
                  {selectedDetailsOrder.deliveryWindow}
                </p>
                <p className="text-xs text-[#556348]">
                  Payment: {selectedDetailsOrder.paymentMethod}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-bold text-[#455139] uppercase tracking-wider mb-2">
                  Ordered Items ({selectedDetailsOrder.items.reduce((s, i) => s + i.quantity, 0)})
                </p>
                <div className="space-y-2">
                  {selectedDetailsOrder.items.map((item, idx) => (
                    <div
                      key={`det-${item.productId}-${idx}`}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAFDF8] border border-[#EAEFE4]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-white border border-[#EAEFE4] p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-contain"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Leaf className="w-4 h-4 text-[#3D7E1C]" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#141F0A] truncate">
                            {item.name}
                          </p>
                          <p className="text-[10.5px] text-[#5B674F]">
                            {item.variantLabel} &times; {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#111D07] tabular-nums shrink-0">
                        {formatInr(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#EEF3E7] space-y-1 text-xs">
                <div className="flex justify-between text-[#5B674F]">
                  <span>Item Subtotal</span>
                  <span className="tabular-nums font-medium">{formatInr(selectedDetailsOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#5B674F]">
                  <span>Delivery Fee</span>
                  <span className="tabular-nums font-medium">
                    {selectedDetailsOrder.deliveryFee === 0 ? 'FREE' : formatInr(selectedDetailsOrder.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between font-extrabold text-[#141F0A] text-sm pt-1 border-t border-[#EEF3E7]">
                  <span>Total Amount</span>
                  <span className="tabular-nums">{formatInr(selectedDetailsOrder.total)}</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  handleBuyAgain(selectedDetailsOrder);
                  setSelectedDetailsOrder(null);
                }}
                className="w-full h-[42px] rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Buy Again (Add all items to cart)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Bottom Sheet */}
      {isFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter Orders"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={() => setIsFilterOpen(false)}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                Filter Orders
              </h3>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <p className="text-[11.5px] font-bold text-[#455139] mb-2">
                Order Status
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['all', 'All Statuses'],
                  ['out_for_delivery', 'Active / Out for delivery'],
                  ['delivered', 'Delivered'],
                  ['cancelled', 'Cancelled'],
                ].map(([key, label]) => {
                  const sel = selectedStatusFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedStatusFilter(key)}
                      className={`h-[32px] px-3 rounded-full text-xs font-semibold cursor-pointer ${
                        sel
                          ? 'bg-[#2F7514] text-white'
                          : 'bg-[#F5F9EE] border border-[#DCE6D0] text-[#141F0A]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedStatusFilter('all');
                  setDateRange('30-days');
                  setIsFilterOpen(false);
                }}
                className="h-[40px] px-4 rounded-xl border border-[#DCE6D0] bg-white text-[#1D2D0E] text-xs font-bold cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="flex-1 h-[40px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                Apply Filters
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
