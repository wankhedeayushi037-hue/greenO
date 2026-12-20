import { GROCERY_PRODUCTS } from '../data/products';
import { CustomerOrderRecord } from '../types/orders';
import { CartItem, OrderSummary } from '../types/grocery';

const ORDERS_STORAGE_KEY = 'greeno_customer_orders_v1';

const INITIAL_SAMPLE_ORDERS: CustomerOrderRecord[] = [
  {
    id: 'GO1042',
    orderNumber: 'GO1042',
    status: 'out_for_delivery',
    statusLabel: 'Out for delivery',
    placedAt: 'Today, 10:24 AM',
    deliveryWindow: 'Arriving today · 9:00 AM – 11:00 AM',
    items: [
      {
        productId: 'deal-tomato',
        variantId: '1kg',
        name: 'Tomato',
        variantLabel: '1 kg',
        quantity: 2,
        lineTotal: 44,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'deal-tomato')?.image,
      },
      {
        productId: 'fruit-apple-indian',
        variantId: '1kg',
        name: 'Apple (Indian)',
        variantLabel: '1 kg',
        quantity: 1,
        lineTotal: 139,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'fruit-apple-indian')?.image,
      },
      {
        productId: 'deal-potato',
        variantId: '1kg',
        name: 'Potato',
        variantLabel: '1 kg',
        quantity: 1,
        lineTotal: 18,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'deal-potato')?.image,
      },
    ],
    subtotal: 201,
    deliveryFee: 0,
    total: 201,
    addressLabel: 'Home',
    deliveryAddress: 'Flat 402, Green Meadows, Civil Lines, Nagpur',
    paymentMethod: 'Cash on Delivery',
    isSampleDemoOrder: true,
  },
  {
    id: 'GO1038',
    orderNumber: 'GO1038',
    status: 'delivered',
    statusLabel: 'Delivered',
    placedAt: 'Yesterday',
    deliveryWindow: 'Delivered yesterday at 11:15 AM',
    items: [
      {
        productId: 'deal-onion',
        variantId: '1kg',
        name: 'Onion',
        variantLabel: '1 kg',
        quantity: 2,
        lineTotal: 48,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'deal-onion')?.image,
      },
      {
        productId: 'fruit-mango',
        variantId: '1kg',
        name: 'Alphonso Mango',
        variantLabel: '1 kg',
        quantity: 1,
        lineTotal: 299,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'fruit-mango')?.image,
      },
      {
        productId: 'flower-jasmine',
        variantId: '100g',
        name: 'Jasmine',
        variantLabel: '100 g',
        quantity: 1,
        lineTotal: 99,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'flower-jasmine')?.image,
      },
      {
        productId: 'cut-chopped-onion',
        variantId: '500g',
        name: 'Chopped Onion',
        variantLabel: '500 g',
        quantity: 1,
        lineTotal: 28,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'cut-chopped-onion')?.image,
      },
    ],
    subtotal: 474,
    deliveryFee: 0,
    total: 474,
    addressLabel: 'Work',
    deliveryAddress: 'Tech Park, 3rd Floor, Dharampeth, Nagpur',
    paymentMethod: 'Card on Delivery',
    isSampleDemoOrder: true,
  },
  {
    id: 'GO1036',
    orderNumber: 'GO1036',
    status: 'delivered',
    statusLabel: 'Delivered',
    placedAt: '2 days ago',
    deliveryWindow: 'Delivered successfully',
    items: [
      {
        productId: 'fruit-watermelon',
        variantId: '1pc',
        name: 'Watermelon',
        variantLabel: '1 pc (approx 2-3 kg)',
        quantity: 1,
        lineTotal: 85,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'fruit-watermelon')?.image,
      },
      {
        productId: 'veg-capsicum',
        variantId: '500g',
        name: 'Capsicum (Mix)',
        variantLabel: '500 g',
        quantity: 1,
        lineTotal: 34,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'veg-capsicum')?.image,
      },
    ],
    subtotal: 119,
    deliveryFee: 25,
    total: 144,
    addressLabel: 'Home',
    deliveryAddress: 'Flat 402, Green Meadows, Civil Lines, Nagpur',
    paymentMethod: 'Cash on Delivery',
    isSampleDemoOrder: true,
  },
  {
    id: 'GO1031',
    orderNumber: 'GO1031',
    status: 'cancelled',
    statusLabel: 'Cancelled',
    placedAt: '4 days ago',
    deliveryWindow: 'Cancelled by customer',
    items: [
      {
        productId: 'flower-red-rose',
        variantId: '20stems',
        name: 'Red Rose',
        variantLabel: '20 stems',
        quantity: 1,
        lineTotal: 180,
        image: GROCERY_PRODUCTS.find((p) => p.id === 'flower-red-rose')?.image,
      },
    ],
    subtotal: 180,
    deliveryFee: 25,
    total: 205,
    addressLabel: 'Home',
    deliveryAddress: 'Flat 402, Green Meadows, Civil Lines, Nagpur',
    paymentMethod: 'Cash on Delivery',
    isSampleDemoOrder: true,
  },
];

export function readCustomerOrders(): CustomerOrderRecord[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return INITIAL_SAMPLE_ORDERS;
    const parsed = JSON.parse(raw) as CustomerOrderRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_SAMPLE_ORDERS;
    return parsed;
  } catch {
    return INITIAL_SAMPLE_ORDERS;
  }
}

export function saveCustomerOrders(orders: CustomerOrderRecord[]): void {
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage errors
  }
}

export function recordNewPlacedOrder(orderSummary: OrderSummary): CustomerOrderRecord {
  const existing = readCustomerOrders();
  const newItemRecord: CustomerOrderRecord = {
    id: orderSummary.orderNumber,
    orderNumber: orderSummary.orderNumber,
    status: 'out_for_delivery',
    statusLabel: 'Out for delivery',
    placedAt: 'Just now',
    deliveryWindow: orderSummary.deliveryWindow,
    items: orderSummary.items.map((i) => {
      const matchProduct = GROCERY_PRODUCTS.find(
        (p) => p.name.toLowerCase() === i.name.toLowerCase() || (p.categoryDisplayName && p.categoryDisplayName.toLowerCase() === i.name.toLowerCase())
      );
      const matchedVariant = matchProduct?.variants.find((v) => v.label.toLowerCase() === i.variantLabel.toLowerCase()) ?? matchProduct?.variants[0];
      return {
        productId: matchProduct?.id ?? 'deal-tomato',
        variantId: matchedVariant?.id ?? '1kg',
        name: i.name,
        variantLabel: i.variantLabel,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
        image: matchProduct?.image,
      };
    }),
    subtotal: orderSummary.subtotal,
    deliveryFee: orderSummary.deliveryFee,
    total: orderSummary.total,
    addressLabel: orderSummary.addressLabel ?? 'Home',
    deliveryAddress: orderSummary.deliveryAddress,
    paymentMethod: orderSummary.paymentMethod,
    isSampleDemoOrder: false,
  };

  // If there was an existing active order, transition it or insert at front
  const nextOrders = [newItemRecord, ...existing];
  saveCustomerOrders(nextOrders);
  return newItemRecord;
}

export interface ReorderResult {
  addedCount: number;
  unavailableNames: string[];
  priceChangedNames: string[];
  nextCart: CartItem[];
}

export function reorderItemsForCart(
  order: CustomerOrderRecord,
  currentCart: CartItem[]
): ReorderResult {
  let addedCount = 0;
  const unavailableNames: string[] = [];
  const priceChangedNames: string[] = [];
  let nextCart = [...currentCart];

  for (const item of order.items) {
    const product = GROCERY_PRODUCTS.find((p) => p.id === item.productId);
    if (!product || product.inStock === false) {
      unavailableNames.push(item.name);
      continue;
    }
    const variant =
      product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
    if (!variant) {
      unavailableNames.push(item.name);
      continue;
    }

    const currentPrice = variant.price;
    const historicalUnitPrice = item.lineTotal / Math.max(1, item.quantity);
    if (Math.abs(currentPrice - historicalUnitPrice) > 1) {
      priceChangedNames.push(item.name);
    }

    const idx = nextCart.findIndex(
      (c) => c.productId === product.id && c.variantId === variant.id
    );
    if (idx >= 0) {
      nextCart[idx] = {
        ...nextCart[idx],
        quantity: nextCart[idx].quantity + item.quantity,
      };
    } else {
      nextCart.push({
        productId: product.id,
        variantId: variant.id,
        quantity: item.quantity,
      });
    }
    addedCount += 1;
  }

  return {
    addedCount,
    unavailableNames,
    priceChangedNames,
    nextCart,
  };
}
