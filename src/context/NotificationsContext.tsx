import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ActiveOrderSummary,
  NotificationItem,
  NotificationPreferences,
} from '../types/notifications';
import { OrderSummary } from '../types/grocery';
import {
  isCategoryEnabled,
  readNotificationPreferences,
  readStoredActiveOrder,
  readStoredNotifications,
  saveNotificationPreferences,
  saveStoredActiveOrder,
  saveStoredNotifications,
} from '../utils/notificationsStorage';

interface NotificationsContextValue {
  notifications: NotificationItem[];
  visibleNotifications: NotificationItem[];
  activeOrder: ActiveOrderSummary | null;
  preferences: NotificationPreferences;
  unreadCount: number;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  updatePreferences: (patch: Partial<NotificationPreferences>) => void;
  recordPlacedOrder: (order: OrderSummary) => void;
  clearActiveOrder: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

interface NotificationsProviderProps {
  children: ReactNode;
  fallbackOrderNumber: string;
}

export function NotificationsProvider({
  children,
  fallbackOrderNumber,
}: NotificationsProviderProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readStoredNotifications(fallbackOrderNumber)
  );
  const [preferences, setPreferences] = useState<NotificationPreferences>(() =>
    readNotificationPreferences()
  );
  const [activeOrder, setActiveOrder] = useState<ActiveOrderSummary | null>(() =>
    readStoredActiveOrder(fallbackOrderNumber)
  );

  useEffect(() => {
    saveStoredNotifications(notifications);
  }, [notifications]);

  useEffect(() => {
    saveNotificationPreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    saveStoredActiveOrder(activeOrder);
  }, [activeOrder]);

  const visibleNotifications = useMemo(
    () =>
      notifications
        .filter((n) => isCategoryEnabled(n.category, preferences))
        .sort((a, b) => b.createdAtMs - a.createdAtMs),
    [notifications, preferences]
  );

  const unreadCount = useMemo(
    () => visibleNotifications.filter((n) => !n.isRead).length,
    [visibleNotifications]
  );

  const markAsRead = useCallback((notificationId: string) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === notificationId && !item.isRead
          ? { ...item, isRead: true }
          : item
      )
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((item) => (item.isRead ? item : { ...item, isRead: true }))
    );
  }, []);

  const updatePreferences = useCallback(
    (patch: Partial<NotificationPreferences>) => {
      setPreferences((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const recordPlacedOrder = useCallback((order: OrderSummary) => {
    const now = Date.now();
    setActiveOrder({
      orderNumber: order.orderNumber,
      statusHeading: 'Order confirmed',
      isDemoSample: false,
      placedAtMs: now,
    });
    const newItem: NotificationItem = {
      id: `order-confirmed-${order.orderNumber}-${now}`,
      section: 'recent_activity',
      category: 'orders',
      icon: 'order_confirmed',
      title: 'Order confirmed',
      subtitle: `Order #${order.orderNumber}`,
      orderIdLabel: order.orderNumber,
      createdAtMs: now,
      isRead: false,
      isDemoSample: false,
      targetRoute: 'orders',
    };
    setNotifications((prev) => [newItem, ...prev]);
  }, []);

  const clearActiveOrder = useCallback(() => {
    setActiveOrder(null);
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      visibleNotifications,
      activeOrder,
      preferences,
      unreadCount,
      markAsRead,
      markAllAsRead,
      updatePreferences,
      recordPlacedOrder,
      clearActiveOrder,
    }),
    [
      activeOrder,
      clearActiveOrder,
      markAllAsRead,
      markAsRead,
      notifications,
      preferences,
      recordPlacedOrder,
      unreadCount,
      updatePreferences,
      visibleNotifications,
    ]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return ctx;
}

export function useOptionalNotifications(): NotificationsContextValue | null {
  return useContext(NotificationsContext);
}
