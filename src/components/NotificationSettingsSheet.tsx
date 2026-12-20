import { useEffect } from 'react';
import { BellRing, PackageCheck, Tag, Truck, X } from 'lucide-react';
import { NotificationPreferences } from '../types/notifications';

interface NotificationSettingsSheetProps {
  isOpen: boolean;
  preferences: NotificationPreferences;
  onUpdatePreferences: (patch: Partial<NotificationPreferences>) => void;
  onClose: () => void;
}

interface PreferenceRowConfig {
  key: keyof NotificationPreferences;
  title: string;
  description: string;
  icon: 'orders' | 'offers' | 'catering';
}

const PREFERENCE_ROWS: PreferenceRowConfig[] = [
  {
    key: 'orderAndDeliveryUpdates',
    title: 'Order and delivery updates',
    description: 'Order confirmations, scheduled deliveries, and refunds',
    icon: 'orders',
  },
  {
    key: 'offersAndPromotions',
    title: 'Offers and promotions',
    description: 'Fresh Deals Today and seasonal produce alerts',
    icon: 'offers',
  },
  {
    key: 'cateringAndBulkUpdates',
    title: 'Catering and bulk order updates',
    description: 'Quotation readiness and bulk supply updates',
    icon: 'catering',
  },
];

export function NotificationSettingsSheet({
  isOpen,
  preferences,
  onUpdatePreferences,
  onClose,
}: NotificationSettingsSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      id="notification-settings-backdrop"
      className="absolute inset-0 z-50 flex flex-col justify-end bg-[#141F0A]/45 animate-screen-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notification-settings-title"
      onClick={onClose}
    >
      <div
        id="notification-settings-sheet"
        className="w-full bg-white rounded-t-[24px] shadow-[0_-8px_30px_rgba(20,31,10,0.16)] border-t border-[#E6EEE0] px-4 pt-2.5 pb-[max(20px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="w-10 h-1 rounded-full bg-[#D5E0CA] mx-auto mb-3"
        />

        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EEF3E8]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#EDF6E2] border border-[#DCEBC9] flex items-center justify-center text-[#2F7514] shrink-0">
              <BellRing className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="notification-settings-title"
                className="font-sans text-[16px] font-bold text-[#141F0A] leading-tight truncate"
              >
                Notification Preferences
              </h2>
              <p className="text-[11.5px] text-[#5C6950] leading-tight mt-0.5 truncate">
                Saved locally for your greenO session
              </p>
            </div>
          </div>

          <button
            id="notification-settings-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close notification settings"
            className="w-9 h-9 rounded-full bg-[#F7FAF3] hover:bg-[#EAF3DF] border border-[#E5ECE0] flex items-center justify-center text-[#2B3A1D] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="divide-y divide-[#F0F4EB] mt-1">
          {PREFERENCE_ROWS.map((row) => {
            const enabled = preferences[row.key];
            return (
              <div
                key={row.key}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-[10px] bg-[#EBF6E1] border border-[#E0EDD2] flex items-center justify-center text-[#3A7D18] shrink-0 mt-0.5">
                    {row.icon === 'orders' && (
                      <Truck className="w-[17px] h-[17px]" aria-hidden="true" />
                    )}
                    {row.icon === 'offers' && (
                      <Tag className="w-[17px] h-[17px]" aria-hidden="true" />
                    )}
                    {row.icon === 'catering' && (
                      <PackageCheck className="w-[17px] h-[17px]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[#141F0A] leading-snug">
                      {row.title}
                    </p>
                    <p className="text-[11.5px] text-[#5B684F] leading-snug mt-0.5">
                      {row.description}
                    </p>
                  </div>
                </div>

                <button
                  id={`pref-toggle-${row.key}`}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={row.title}
                  onClick={() => onUpdatePreferences({ [row.key]: !enabled })}
                  className={`relative w-[46px] h-[26px] rounded-full transition-colors duration-150 shrink-0 cursor-pointer flex items-center px-[3px] ${
                    enabled ? 'bg-[#367E16]' : 'bg-[#CFD8C7]'
                  }`}
                >
                  <span
                    className={`w-[20px] h-[20px] rounded-full bg-white shadow-sm transition-transform duration-150 ${
                      enabled ? 'translate-x-[20px]' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <button
          id="notification-settings-done-btn"
          type="button"
          onClick={onClose}
          className="mt-3 w-full min-h-[44px] rounded-full bg-[#2F7514] hover:bg-[#255E0F] active:scale-[0.98] text-white text-[13.5px] font-bold transition-all cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
