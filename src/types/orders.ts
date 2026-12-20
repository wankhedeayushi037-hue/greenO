export type OrderStatusType = 'active' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'preparing';

export interface CustomerOrderItem {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  quantity: number;
  lineTotal: number;
  image?: string;
}

export interface CustomerOrderRecord {
  id: string; // e.g. "GO1042"
  orderNumber: string;
  status: OrderStatusType;
  statusLabel: string; // e.g. "Out for delivery", "Delivered", "Cancelled", "Order Confirmed"
  placedAt: string; // e.g. "Today, 10:24 AM" or "Yesterday"
  deliveryWindow: string;
  items: CustomerOrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  addressLabel?: string;
  deliveryAddress: string;
  paymentMethod: string;
  isSampleDemoOrder?: boolean;
}

export type OrderTabType = 'all' | 'active' | 'past';

export type DateRangeFilter = '30-days' | '3-months' | '6-months' | 'all';
