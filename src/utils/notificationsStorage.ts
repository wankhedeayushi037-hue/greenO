import {
  ActiveOrderSummary,
  NotificationCategory,
  NotificationItem,
  NotificationPreferences,
} from '../types/notifications';

const NOTIFICATIONS_STORAGE_KEY = 'greeno_notifications_v1';
const NOTIFICATION_PREFS_STORAGE_KEY = 'greeno_notification_prefs_v1';
const ACTIVE_ORDER_STORAGE_KEY = 'greeno_active_order_v1';

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  orderAndDeliveryUpdates: true,
  offersAndPromotions: true,
  cateringAndBulkUpdates: true,
};

export function formatNotificationClockTime(timestampMs: number): string {
  const target = new Date(timestampMs);
  const now = new Date();
  const isSameDay =
    target.getFullYear() === now.getFullYear() &&
    target.getMonth() === now.getMonth() &&
    target.getDate() === now.getDate();

  if (isSameDay) {
    return `Today, ${target.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })}`;
  }

  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const isYesterday =
    target.getFullYear() === yesterday.getFullYear() &&
    target.getMonth() === yesterday.getMonth() &&
    target.getDate() === yesterday.getDate();

  if (isYesterday) {
    return 'Yesterday';
  }

  const diffDays = Math.max(
    1,
    Math.floor((now.getTime() - target.getTime()) / (24 * 60 * 60 * 1000))
  );
  if (diffDays <= 6) {
    return `${diffDays} days ago`;
  }

  return target.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatRelativeDayLabel(timestampMs: number): string {
  const now = new Date();
  const target = new Date(timestampMs);
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();
  const diffDays = Math.round((startToday - startTarget) / (24 * 60 * 60 * 1000));

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 6) return `${diffDays} days ago`;
  return target.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function createInitialSampleNotifications(
  sampleOrderNumber: string
): NotificationItem[] {
  const now = Date.now();
  const dealsTime = now - 20 * 60 * 1000;
  const quoteTime = now - 75 * 60 * 1000;

  return [
    {
      id: 'sample-whats-new-deals',
      section: 'whats_new',
      category: 'offers',
      icon: 'fresh_deals',
      title: 'Fresh Deals Today',
      subtitle: "Explore today's latest offers",
      createdAtMs: dealsTime,
      timestampLabel: formatNotificationClockTime(dealsTime),
      isRead: false,
      isDemoSample: true,
      targetRoute: 'shop',
      targetSectionId: 'great-deals-section',
    },
    {
      id: 'sample-whats-new-quote',
      section: 'whats_new',
      category: 'catering',
      icon: 'quote',
      title: 'Your quote is ready',
      subtitle: 'Catering Solutions (Sample)',
      createdAtMs: quoteTime,
      timestampLabel: formatNotificationClockTime(quoteTime),
      isRead: false,
      isDemoSample: true,
      targetRoute: 'catering',
    },
    {
      id: 'sample-whats-new-upcoming',
      section: 'whats_new',
      category: 'orders',
      icon: 'upcoming_delivery',
      title: 'Upcoming delivery',
      subtitle: 'Regular Supply (Sample)',
      createdAtMs: now - 3 * 60 * 60 * 1000,
      isRead: true,
      isDemoSample: true,
      targetRoute: 'orders',
    },
    {
      id: 'sample-activity-confirmed',
      section: 'recent_activity',
      category: 'orders',
      icon: 'order_confirmed',
      title: 'Order confirmed',
      subtitle: `Sample Order #${sampleOrderNumber}`,
      orderIdLabel: sampleOrderNumber,
      createdAtMs: now - 2 * 60 * 60 * 1000,
      isRead: true,
      isDemoSample: true,
      targetRoute: 'orders',
    },
    {
      id: 'sample-activity-delivered',
      section: 'recent_activity',
      category: 'orders',
      icon: 'order_delivered',
      title: 'Order delivered',
      subtitle: 'Sample Order #GRN941820',
      orderIdLabel: 'GRN941820',
      createdAtMs: now - 26 * 60 * 60 * 1000,
      isRead: true,
      isDemoSample: true,
      targetRoute: 'orders',
    },
    {
      id: 'sample-activity-refund',
      section: 'recent_activity',
      category: 'orders',
      icon: 'refund_processed',
      title: 'Refund processed',
      subtitle: 'Sample Order #GRN938214',
      orderIdLabel: 'GRN938214',
      createdAtMs: now - 52 * 60 * 60 * 1000,
      isRead: true,
      isDemoSample: true,
      targetRoute: 'orders',
    },
    {
      id: 'sample-activity-bulk-estimate',
      section: 'recent_activity',
      category: 'catering',
      icon: 'bulk_update',
      title: 'Bulk estimate updated',
      subtitle: 'Sample Bulk #BLK4108',
      orderIdLabel: 'BLK4108',
      createdAtMs: now - 76 * 60 * 60 * 1000,
      isRead: true,
      isDemoSample: true,
      targetRoute: 'bulk-order',
    },
    {
      id: 'sample-activity-prior-delivery',
      section: 'recent_activity',
      category: 'orders',
      icon: 'order_delivered',
      title: 'Order delivered',
      subtitle: 'Sample Order #GRN931045',
      orderIdLabel: 'GRN931045',
      createdAtMs: now - 120 * 60 * 60 * 1000,
      isRead: true,
      isDemoSample: true,
      targetRoute: 'orders',
    },
  ];
}

export function readStoredNotifications(
  fallbackOrderNumber: string
): NotificationItem[] {
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return createInitialSampleNotifications(fallbackOrderNumber);
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createInitialSampleNotifications(fallbackOrderNumber);
    }
    return parsed as NotificationItem[];
  } catch {
    return createInitialSampleNotifications(fallbackOrderNumber);
  }
}

export function saveStoredNotifications(items: NotificationItem[]): void {
  try {
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function readNotificationPreferences(): NotificationPreferences {
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      orderAndDeliveryUpdates:
        parsed.orderAndDeliveryUpdates ??
        DEFAULT_NOTIFICATION_PREFERENCES.orderAndDeliveryUpdates,
      offersAndPromotions:
        parsed.offersAndPromotions ??
        DEFAULT_NOTIFICATION_PREFERENCES.offersAndPromotions,
      cateringAndBulkUpdates:
        parsed.cateringAndBulkUpdates ??
        DEFAULT_NOTIFICATION_PREFERENCES.cateringAndBulkUpdates,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  try {
    window.localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function readStoredActiveOrder(
  fallbackOrderNumber: string
): ActiveOrderSummary | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
    if (raw === 'null') return null;
    if (!raw) {
      return {
        orderNumber: fallbackOrderNumber,
        statusHeading: 'Scheduled order',
        isDemoSample: true,
        placedAtMs: Date.now(),
      };
    }
    const parsed = JSON.parse(raw) as ActiveOrderSummary | null;
    if (!parsed || !parsed.orderNumber) return null;
    return parsed;
  } catch {
    return {
      orderNumber: fallbackOrderNumber,
      statusHeading: 'Scheduled order',
      isDemoSample: true,
      placedAtMs: Date.now(),
    };
  }
}

export function saveStoredActiveOrder(order: ActiveOrderSummary | null): void {
  try {
    window.localStorage.setItem(
      ACTIVE_ORDER_STORAGE_KEY,
      order ? JSON.stringify(order) : 'null'
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function isCategoryEnabled(
  category: NotificationCategory,
  prefs: NotificationPreferences
): boolean {
  switch (category) {
    case 'orders':
      return prefs.orderAndDeliveryUpdates;
    case 'offers':
      return prefs.offersAndPromotions;
    case 'catering':
      return prefs.cateringAndBulkUpdates;
  }
}
