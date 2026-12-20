import { ArrowLeft, ArrowRight, Check, MapPin, Pencil, Plus } from 'lucide-react';
import { useOptionalAddressContext } from '../context/AddressContext';
import {
  DemoVerifiedSession,
  GuestSession,
  PreparedSubRoute,
  ROUTE_PATHS,
} from '../navigation/router';
import { DELIVERY_INSTRUCTION_OPTIONS } from '../types/address';
import { ProductCategory } from '../types/grocery';
import { formatFullAddress, getAddressDisplayLabel } from '../utils/addressStorage';
import {
  MobileTopBar,
  ResponsiveSection,
  ScrollableScreen,
} from './layout/MobileLayout';

interface PendingRouteViewProps {
  route: PreparedSubRoute;
  selectedCategory?: ProductCategory | null;
  demoLocation: string;
  onSelectDemoLocation: (locationLabel: string) => void;
  demoVerifiedSession: DemoVerifiedSession | null;
  guestSession: GuestSession | null;
  onBack: () => void;
  onContinueToShop: () => void;
}

const ROUTE_DETAILS: Record<
  PreparedSubRoute,
  { title: string; summary: string }
> = {
  location: {
    title: 'Location Selection',
    summary:
      'Choose a temporary Nagpur demo area below or continue with the default Nagpur location until the approved Location Selection screen is integrated.',
  },
  categories: {
    title: 'Shop Categories',
    summary:
      'Prepared route for browsing Fruits, Vegetables, Flowers, Cut Veg, and full greenO essentials.',
  },
  'basket-builder': {
    title: 'Build My Basket',
    summary:
      'Prepared route for building your custom fresh produce basket within your preferred budget.',
  },
  'bulk-offers': {
    title: 'Bulk Offers',
    summary:
      'Prepared route for wholesale crates, multi-kilogram packs, and recurring supply discounts.',
  },

  account: {
    title: 'Account & Profile',
    summary:
      'Prepared route for saved addresses, preferences, and greenO account details.',
  },
  menu: {
    title: 'Navigation Menu',
    summary:
      'Prepared route for quick links, help center, and store policies.',
  },
  checkout: {
    title: 'Checkout (Prepared Route)',
    summary:
      'Your cart items and selected delivery address are saved and ready for checkout integration. No order has been placed and no payment has been processed.',
  },
};

const NAGPUR_DEMO_AREAS = [
  'Nagpur',
  'Dharampeth, Nagpur',
  'Civil Lines, Nagpur',
  'Sitabuldi, Nagpur',
] as const;

export function PendingRouteView({
  route,
  selectedCategory,
  demoLocation,
  onSelectDemoLocation,
  demoVerifiedSession,
  guestSession,
  onBack,
  onContinueToShop,
}: PendingRouteViewProps) {
  const info = ROUTE_DETAILS[route];
  const addressCtx = useOptionalAddressContext();

  return (
    <ScrollableScreen
      id={`route-${route}`}
      ariaLabel={info.title}
      header={
        <MobileTopBar className="bg-[#F8FAF0] border-b border-[#E5ECD8]">
          <button
            id="pending-route-back-btn"
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-full text-sm font-medium text-[#243114] hover:bg-[#EDF2DA] active:scale-[0.97] transition-transform duration-100 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <span className="font-display text-xl font-bold text-[#2E7516]">
            greenO
          </span>
          <span className="w-16" aria-hidden="true" />
        </MobileTopBar>
      }
      footer={
        <footer className="shrink-0 px-[clamp(12px,4cqw,20px)] pt-3 pb-[max(16px,env(safe-area-inset-bottom))] bg-[#F8FAF0] border-t border-[#E5ECD8]">
          <button
            type="button"
            onClick={onContinueToShop}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#2F7514] hover:bg-[#255E0F] active:scale-[0.98] text-white text-sm font-semibold transition-transform duration-100 cursor-pointer"
          >
            <span>Return to Shopping Homepage</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </footer>
      }
      mainClassName="flex flex-col justify-center"
    >
      <ResponsiveSection className="py-8 space-y-4">
        <p className="text-xs font-medium text-[#3E7A1D]">
          Route Ready · {ROUTE_PATHS[route]}
        </p>

        <h1 className="font-display text-[clamp(22px,6cqw,28px)] font-semibold text-[#18270B]">
          {route === 'categories' && selectedCategory
            ? `${info.title} · ${selectedCategory}`
            : info.title}
        </h1>

        <p className="text-sm text-[#4A573B] leading-relaxed">{info.summary}</p>

        {route === 'location' && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold text-[#2E421B]">
              Demo Delivery Area (Temporary State)
            </p>
            <div className="grid grid-cols-1 gap-2">
              {NAGPUR_DEMO_AREAS.map((area) => {
                const active = demoLocation === area;
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => {
                      onSelectDemoLocation(area);
                      onBack();
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EAF5DE] border-[#3B7D19] text-[#1D4B0C]'
                        : 'bg-white border-[#DCE5D0] text-[#243114] hover:border-[#667B34]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#4B8B20]" aria-hidden="true" />
                      <span>{area}</span>
                    </span>
                    {active && <Check className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {route === 'checkout' && addressCtx && (
          <div className="space-y-3 pt-2">
            {addressCtx.selectedAddress ? (
              <div
                id="checkout-selected-address-card"
                className="rounded-2xl bg-[#EEF7E2] border border-[#DCEBC9] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#1A4D09] uppercase tracking-wide">
                    {getAddressDisplayLabel(addressCtx.selectedAddress)}
                    {addressCtx.selectedAddress.isDefault ? ' • Default' : ''}
                  </span>
                  <button
                    id="checkout-edit-address-btn"
                    type="button"
                    onClick={() =>
                      addressCtx.openEditAddress(addressCtx.selectedAddress!.id, 'checkout')
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-[#3C8319] px-3 py-1 text-[11px] font-bold text-[#1A4D09] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>

                <p className="text-sm font-bold text-[#141F0A]">
                  {addressCtx.selectedAddress.receiverName} &bull;{' '}
                  {addressCtx.selectedAddress.countryCode}{' '}
                  {addressCtx.selectedAddress.receiverPhone}
                </p>
                <p className="text-xs text-[#3D4E2F] leading-relaxed">
                  {formatFullAddress(addressCtx.selectedAddress)}
                </p>
                {(addressCtx.selectedAddress.instructions.length > 0 ||
                  addressCtx.selectedAddress.customInstructions) && (
                  <p className="text-[11px] text-[#2B5915] pt-1 border-t border-[#D6E6C2]">
                    Instructions:{' '}
                    {[
                      ...addressCtx.selectedAddress.instructions.map(
                        (id) =>
                          DELIVERY_INSTRUCTION_OPTIONS.find((o) => o.id === id)?.label ?? id
                      ),
                      addressCtx.selectedAddress.customInstructions ?? '',
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs font-semibold text-[#8A4E0B] bg-[#FFF7E6] border border-[#F0D59A] rounded-xl p-3">
                No delivery address selected yet.
              </p>
            )}

            <button
              id="checkout-add-new-address-btn"
              type="button"
              onClick={() => addressCtx.openNewAddress('checkout')}
              className="w-full min-h-[44px] rounded-full bg-white border-[1.5px] border-[#2F7514] text-[#1A4D09] text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add New Delivery Address</span>
            </button>
          </div>
        )}

        {route === 'account' && demoVerifiedSession?.verified && (
          <div className="rounded-xl bg-[#EDF2DA] p-4 border border-[#243114]/10 text-xs text-[#425229] space-y-1">
            <p className="font-semibold text-[#243114]">
              Development Session Active ({demoVerifiedSession.phone})
            </p>
            <p>Demo OTP verified for customer homepage preview.</p>
          </div>
        )}

        {route === 'account' && !demoVerifiedSession?.verified && guestSession?.isGuest && (
          <p className="text-sm font-medium text-[#2B6B1B]">
            Guest Session Active (No authentication required)
          </p>
        )}

        {route === 'account' && addressCtx && (
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#1A4D09]">
                Saved Addresses ({addressCtx.addresses.length})
              </p>
              <button
                id="account-add-address-btn"
                type="button"
                onClick={() => addressCtx.openNewAddress('account')}
                className="text-xs font-bold text-[#2F7514] hover:underline cursor-pointer"
              >
                + Add Address
              </button>
            </div>
            {addressCtx.addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-xl bg-white border border-[#DCE5D0] p-3 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#141F0A]">
                    {getAddressDisplayLabel(addr)}
                    {addr.isDefault ? ' • Default' : ''}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#455339] leading-snug">
                    {formatFullAddress(addr)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addressCtx.openEditAddress(addr.id, 'account')}
                  className="shrink-0 h-7 px-2.5 rounded-full bg-[#EEF7E2] text-[#1A4D09] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </ResponsiveSection>
    </ScrollableScreen>
  );
}
