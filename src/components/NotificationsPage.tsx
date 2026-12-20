import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  PackageCheck,
  Settings,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import dealOnionImg from '../assets/images/optimized/deal_onion.webp';
import dealPotatoImg from '../assets/images/optimized/deal_potato.webp';
import dealTomatoImg from '../assets/images/optimized/deal_tomato.webp';
import notifGroceryBagImg from '../assets/images/optimized/notif_grocery_bag.webp';
import { useNotifications } from '../context/NotificationsContext';
import { AppRoute } from '../navigation/router';
import { NotificationIconKind, NotificationItem } from '../types/notifications';
import { formatRelativeDayLabel } from '../utils/notificationsStorage';
import { ScrollableScreen } from './layout/MobileLayout';
import { NotificationSettingsSheet } from './NotificationSettingsSheet';

interface NotificationsPageProps {
  onBack: () => void;
  onNavigate: (route: Exclude<AppRoute, 'splash'>) => void;
  onOpenFreshDeals: () => void;
}

function RefundGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="w-[20px] h-[20px]"
      aria-hidden="true"
    >
      <path
        d="M4 12a8 8 0 0 1 13.85-5.45M20 4v4h-4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 12a8 8 0 0 1-13.85 5.45M4 20v-4h4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 8.5h5M9.5 11h5M11 8.5c1.5 0 2.3.8 2.3 2s-.8 2-2.3 2H9.8l3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FreshDealsThumb() {
  return (
    <div className="relative w-[52px] min-[375px]:w-[58px] h-[40px] rounded-[10px] bg-white overflow-hidden shrink-0 flex items-center justify-center">
      <img
        src={dealTomatoImg}
        alt=""
        referrerPolicy="no-referrer"
        className="w-[29px] min-[375px]:w-[32px] h-[25px] object-contain mix-blend-multiply -mr-2.5 translate-y-[1px]"
      />
      <img
        src={dealOnionImg}
        alt=""
        referrerPolicy="no-referrer"
        className="w-[27px] min-[375px]:w-[30px] h-[23px] object-contain mix-blend-multiply -translate-y-[3px] -mr-2.5"
      />
      <img
        src={dealPotatoImg}
        alt=""
        referrerPolicy="no-referrer"
        className="w-[26px] min-[375px]:w-[28px] h-[22px] object-contain mix-blend-multiply translate-y-[4px]"
      />
    </div>
  );
}

function NotificationLeadingVisual({ icon }: { icon: NotificationIconKind }) {
  if (icon === 'fresh_deals') {
    return <FreshDealsThumb />;
  }

  return (
    <div className="w-[38px] h-[38px] min-[375px]:w-[42px] min-[375px]:h-[42px] rounded-[11px] bg-[#EBF6E1] border border-[#E1EED4] flex items-center justify-center text-[#367E16] shrink-0">
      {icon === 'quote' && <ClipboardList className="w-[18px] h-[18px]" aria-hidden="true" />}
      {icon === 'upcoming_delivery' && (
        <Calendar className="w-[18px] h-[18px]" aria-hidden="true" />
      )}
      {icon === 'order_delivered' && (
        <Truck className="w-[18px] h-[18px]" aria-hidden="true" />
      )}
      {icon === 'refund_processed' && <RefundGlyph />}
      {icon === 'order_confirmed' && (
        <CheckCircle2 className="w-[18px] h-[18px]" aria-hidden="true" />
      )}
      {icon === 'bulk_update' && (
        <PackageCheck className="w-[18px] h-[18px]" aria-hidden="true" />
      )}
    </div>
  );
}

export function NotificationsPage({
  onBack,
  onNavigate,
  onOpenFreshDeals,
}: NotificationsPageProps) {
  const {
    visibleNotifications,
    activeOrder,
    preferences,
    unreadCount,
    markAsRead,
    updatePreferences,
  } = useNotifications();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [bagImgFailed, setBagImgFailed] = useState(false);

  const whatsNewItems = visibleNotifications.filter((n) => n.section === 'whats_new');
  const recentActivityItems = visibleNotifications.filter(
    (n) => n.section === 'recent_activity'
  );
  const displayedActivityItems = showAllActivity
    ? recentActivityItems
    : recentActivityItems.slice(0, 3);

  const handleNotificationClick = (item: NotificationItem) => {
    markAsRead(item.id);
    if (item.targetRoute === 'shop' && item.targetSectionId === 'great-deals-section') {
      onOpenFreshDeals();
      return;
    }
    onNavigate(item.targetRoute);
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <ScrollableScreen
        id="notifications-screen"
        ariaLabel="Notifications"
        className="bg-white text-[#141F0A]"
        header={
          <header className="shrink-0 z-20 bg-white border-b border-[#EEF2E9] pt-[env(safe-area-inset-top)]">
            <div className="h-[52px] px-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  id="notifications-back-btn"
                  type="button"
                  onClick={onBack}
                  aria-label="Go back"
                  className="w-[40px] h-[40px] -ml-1.5 rounded-full flex items-center justify-center text-[#2B6D12] hover:bg-[#F3F8EC] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-[21px] h-[21px]" aria-hidden="true" />
                </button>
                <h1 className="font-sans text-[18px] min-[380px]:text-[19px] font-bold text-[#141F0A] tracking-tight truncate">
                  Notifications
                </h1>
              </div>

              <button
                id="notifications-settings-btn"
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                aria-label="Notification settings"
                className="w-[40px] h-[40px] -mr-1 rounded-full flex items-center justify-center text-[#367E16] hover:bg-[#F3F8EC] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Settings className="w-[21px] h-[21px]" aria-hidden="true" />
              </button>
            </div>
          </header>
        }
      >
        <div className="px-3.5 pt-3 pb-6">
          {/* Active Order Banner Card (hidden cleanly when customer has no active order) */}
          {activeOrder && (
            <section
              id="notifications-active-order-card"
              aria-label="Active order"
              className="relative rounded-[16px] bg-gradient-to-r from-[#EDF7E3] via-[#EAF5DE] to-[#E2F0D5] border border-[#DCEBC9] px-3.5 py-3 flex items-center justify-between gap-2 overflow-hidden min-h-[124px]"
            >
              <div className="relative z-10 min-w-0 flex-1">
                <span className="inline-flex items-center px-2.5 py-[2px] rounded-full bg-[#D7EBC2] text-[#1D540B] text-[10.5px] font-semibold leading-tight">
                  Active order
                </span>

                <h2 className="mt-1.5 font-sans text-[16.5px] min-[375px]:text-[18.5px] font-bold text-[#141F0A] leading-tight tracking-tight">
                  {activeOrder.statusHeading}
                </h2>

                <p className="mt-0.5 text-[11px] min-[375px]:text-[12.5px] font-medium text-[#4A593C] leading-snug tabular-nums">
                  {activeOrder.isDemoSample
                    ? `Sample Order #${activeOrder.orderNumber}`
                    : `Order #${activeOrder.orderNumber}`}
                </p>

                <button
                  id="notifications-track-order-btn"
                  type="button"
                  onClick={() => onNavigate('orders')}
                  className="mt-2.5 h-[33px] min-[375px]:h-[34px] px-3.5 min-[375px]:px-4 rounded-full bg-[#2F7514] hover:bg-[#255E0F] active:scale-[0.97] text-white text-[12px] min-[375px]:text-[12.5px] font-bold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Track order</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {!bagImgFailed ? (
                <img
                  src={notifGroceryBagImg}
                  alt="greenO fresh produce grocery bag"
                  referrerPolicy="no-referrer"
                  onError={() => setBagImgFailed(true)}
                  className="pointer-events-none select-none shrink-0 w-[94px] min-[360px]:w-[122px] min-[390px]:w-[134px] h-auto max-h-[104px] object-contain -mr-1 -mb-1"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="shrink-0 w-[88px] h-[88px] rounded-2xl bg-[#DDF0CB] flex items-center justify-center text-[#2F7514]"
                >
                  <ShoppingBag className="w-9 h-9" />
                </div>
              )}
            </section>
          )}

          {/* What's New Section */}
          {whatsNewItems.length > 0 && (
            <section
              id="notifications-whats-new"
              aria-label="What's New"
              className={activeOrder ? 'mt-4' : 'mt-1'}
            >
              <h2 className="font-sans text-[16px] min-[380px]:text-[16.5px] font-bold text-[#141F0A] tracking-tight mb-0.5">
                What’s New
              </h2>

              <div className="divide-y divide-[#EEF2E9]">
                {whatsNewItems.map((item) => (
                  <button
                    key={item.id}
                    id={`notif-item-${item.id}`}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className="w-full min-h-[60px] py-2.5 flex items-center gap-2.5 text-left hover:bg-[#FAFDF8] active:bg-[#F3F8EC] transition-colors cursor-pointer"
                  >
                    <NotificationLeadingVisual icon={item.icon} />

                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] min-[375px]:text-[14px] font-bold text-[#141F0A] leading-snug truncate">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] min-[375px]:text-[11.5px] text-[#5B684F] leading-snug truncate">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5 pl-0.5">
                      {item.timestampLabel && (
                        <span className="text-[10px] min-[375px]:text-[10.5px] font-medium text-[#6C7761] tabular-nums whitespace-nowrap">
                          {item.timestampLabel}
                        </span>
                      )}
                      {!item.isRead && (
                        <span
                          aria-label="Unread notification"
                          className="w-[7px] h-[7px] rounded-full bg-[#3A8B17] shrink-0"
                        />
                      )}
                      <ChevronRight
                        className="w-4 h-4 text-[#2F7514] shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Recent Activity Section */}
          {recentActivityItems.length > 0 && (
            <section
              id="notifications-recent-activity"
              aria-label="Recent activity"
              className="mt-4"
            >
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <h2 className="font-sans text-[16px] min-[380px]:text-[16.5px] font-bold text-[#141F0A] tracking-tight">
                  Recent activity
                </h2>

                {recentActivityItems.length > 3 && (
                  <button
                    id="notifications-view-all-btn"
                    type="button"
                    onClick={() => setShowAllActivity((prev) => !prev)}
                    aria-expanded={showAllActivity}
                    className="min-h-[34px] px-1 text-[12.5px] font-bold text-[#2F7514] hover:text-[#22580E] inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                  >
                    <span>{showAllActivity ? 'Show less' : 'View all'}</span>
                    {showAllActivity ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#EEF2E9]">
                {displayedActivityItems.map((item) => (
                  <button
                    key={item.id}
                    id={`notif-item-${item.id}`}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className="w-full min-h-[62px] py-2.5 flex items-center gap-3 text-left hover:bg-[#FAFDF8] active:bg-[#F3F8EC] transition-colors cursor-pointer"
                  >
                    <NotificationLeadingVisual icon={item.icon} />

                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] min-[380px]:text-[14.5px] font-bold text-[#141F0A] leading-snug truncate">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] min-[380px]:text-[12px] text-[#5B684F] leading-snug truncate tabular-nums">
                        {item.subtitle} · {formatRelativeDayLabel(item.createdAtMs)}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5 pl-1">
                      {!item.isRead && (
                        <span
                          aria-label="Unread notification"
                          className="w-[7px] h-[7px] rounded-full bg-[#3A8B17] shrink-0"
                        />
                      )}
                      <ChevronRight
                        className="w-4 h-4 text-[#2F7514] shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Muted Preferences Notice if user disabled every category */}
          {visibleNotifications.length === 0 && (
            <div
              id="notifications-muted-state"
              className="mt-5 rounded-2xl bg-[#FAFDF8] border border-[#EAEFE4] px-4 py-6 text-center space-y-2.5"
            >
              <p className="text-[14px] font-bold text-[#141F0A]">
                All notification categories are turned off
              </p>
              <p className="text-[12px] text-[#5B684F]">
                Enable updates in notification preferences to view offers and order activity.
              </p>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="h-[36px] px-4 rounded-full bg-[#2F7514] text-white text-[12px] font-bold cursor-pointer"
              >
                Open Settings
              </button>
            </div>
          )}

          {/* Show "You're up to date" ONLY when there are no unread notifications */}
          {unreadCount === 0 && visibleNotifications.length > 0 && (
            <p
              id="notifications-up-to-date"
              className="pt-5 pb-1 text-center text-[13px] font-medium text-[#6B7660]"
            >
              You’re up to date
            </p>
          )}
        </div>
      </ScrollableScreen>

      <NotificationSettingsSheet
        isOpen={isSettingsOpen}
        preferences={preferences}
        onUpdatePreferences={updatePreferences}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
