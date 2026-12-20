import { AppRoute } from '../navigation/router';

export type NotificationCategory = 'orders' | 'offers' | 'catering';

export type NotificationSection = 'whats_new' | 'recent_activity';

export type NotificationIconKind =
  | 'fresh_deals'
  | 'quote'
  | 'upcoming_delivery'
  | 'order_delivered'
  | 'refund_processed'
  | 'order_confirmed'
  | 'bulk_update';

export interface NotificationItem {
  id: string;
  section: NotificationSection;
  category: NotificationCategory;
  icon: NotificationIconKind;
  title: string;
  subtitle: string;
  orderIdLabel?: string;
  createdAtMs: number;
  timestampLabel?: string;
  isRead: boolean;
  isDemoSample: boolean;
  targetRoute: Exclude<AppRoute, 'splash'>;
  targetSectionId?: 'great-deals-section';
}

export interface ActiveOrderSummary {
  orderNumber: string;
  statusHeading: string;
  isDemoSample: boolean;
  placedAtMs: number;
}

export interface NotificationPreferences {
  orderAndDeliveryUpdates: boolean;
  offersAndPromotions: boolean;
  cateringAndBulkUpdates: boolean;
}
