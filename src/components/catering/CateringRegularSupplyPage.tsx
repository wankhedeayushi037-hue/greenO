import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BULK_PRODUCTS, getBulkProductImage } from '../../data/bulkProducts';
import { GREENO_HEADER_LOGO, HOMEPAGE_MEDIA } from '../../data/products';
import { AppRoute } from '../../navigation/router';
import {
  BUSINESS_TYPE_OPTIONS,
  BusinessTypeOption,
  RegularSupplyDraftState,
  SavedDemoSupplyPlan,
  SUPPLY_TIME_SLOTS,
  SupplyFrequency,
  SupplyListItem,
  WEEKDAYS_SHORT,
  WeekdayShort,
} from '../../types/catering';
import { CartItem, ProductCategory } from '../../types/grocery';
import { formatUnitQuantity } from '../../utils/bulkPricingEngine';
import {
  clearSupplyDraft,
  formatDisplayDate,
  getTodayLocalIsoDate,
  isPastIsoDate,
  readSupplyDraft,
  saveDemoSupplyPlan,
  saveSupplyDraft,
  validateRequirementFile,
} from '../../utils/cateringStorage';
import { CartDrawer } from '../CartDrawer';
import {
  AttachedRequirementCard,
  REQUIREMENT_ACCEPT_ATTR,
} from './CateringRequirementUploadModal';
import { CateringSupportStrip } from './CateringSupportStrip';

interface CateringRegularSupplyPageProps {
  cartItems: CartItem[];
  demoLocation: string;
  onUpdateCartQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveCartItem: (productId: string, variantId: string) => void;
  onClearCart: () => void;
  onBack: () => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
}

export function CateringRegularSupplyPage({
  cartItems,
  demoLocation,
  onUpdateCartQuantity,
  onRemoveCartItem,
  onClearCart,
  onBack,
  onNavigate,
}: CateringRegularSupplyPageProps) {
  const [draft, setDraft] = useState<RegularSupplyDraftState>(() => readSupplyDraft());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fileError, setFileError] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [isReviewDrawerOpen, setIsReviewDrawerOpen] = useState(false);
  const [savedPlanConfirmation, setSavedPlanConfirmation] =
    useState<SavedDemoSupplyPlan | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const todayIso = getTodayLocalIsoDate();

  useEffect(() => {
    saveSupplyDraft(draft);
  }, [draft]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = validateRequirementFile(file);
    if (!res.ok) {
      setFileError(res.error);
      return;
    }
    setFileError(null);
    setDraft((prev) => ({ ...prev, uploadedFile: res.metadata }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.supplyList;
      return next;
    });
  };

  const toggleSupplyProduct = (bulkId: string, delta: number) => {
    const config = BULK_PRODUCTS.find((p) => p.id === bulkId);
    if (!config || !config.inStock) return;

    setDraft((prev) => {
      const existing = prev.supplyItems.find((it) => it.bulkId === bulkId);
      if (!existing) {
        if (delta <= 0) return prev;
        const added: SupplyListItem = {
          bulkId: config.id,
          productId: config.productId,
          displayName: config.displayName,
          quantity: config.minOrderQty,
          unit: config.unit,
          unitShort: config.unitShort,
          unitPlural: config.unitPlural,
        };
        return { ...prev, supplyItems: [...prev.supplyItems, added] };
      }

      const nextQty = existing.quantity + delta * config.stepQty;
      if (nextQty < config.minOrderQty) {
        return {
          ...prev,
          supplyItems: prev.supplyItems.filter((it) => it.bulkId !== bulkId),
        };
      }
      const clamped = Math.min(config.maxAvailableQty, nextQty);
      return {
        ...prev,
        supplyItems: prev.supplyItems.map((it) =>
          it.bulkId === bulkId ? { ...it, quantity: clamped } : it
        ),
      };
    });

    setErrors((prev) => {
      const next = { ...prev };
      delete next.supplyList;
      return next;
    });
  };

  const toggleWeekday = (day: WeekdayShort, field: 'weeklyDays' | 'customDays') => {
    setDraft((prev) => {
      const current = prev[field];
      const next = current.includes(day)
        ? current.filter((d) => d !== day)
        : [...current, day];
      return { ...prev, [field]: next };
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.frequency;
      return next;
    });
  };

  const formatFrequencySummary = (): string => {
    if (draft.frequency === 'Daily') return 'Daily';
    if (draft.frequency === 'Weekly') {
      return `Weekly (${draft.weeklyDays.join(', ')})`;
    }
    const dayText =
      draft.customDays.length > 0 ? ` • Preferred: ${draft.customDays.join(', ')}` : '';
    return `Custom (Every ${draft.customIntervalDays} ${
      draft.customIntervalDays === 1 ? 'day' : 'days'
    }${dayText})`;
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!draft.businessType) {
      nextErrors.businessType = 'Please select a business type.';
    } else if (draft.businessType === 'Other' && !draft.otherBusinessType.trim()) {
      nextErrors.otherBusinessType = 'Please specify your business type.';
    }

    if (draft.supplyItems.length === 0 && !draft.uploadedFile) {
      nextErrors.supplyList = 'Please add products or upload a requirement list.';
    }

    if (draft.frequency === 'Weekly' && draft.weeklyDays.length === 0) {
      nextErrors.frequency = 'Please select at least one weekly delivery day.';
    }
    if (
      draft.frequency === 'Custom' &&
      (!Number.isFinite(draft.customIntervalDays) ||
        draft.customIntervalDays < 1 ||
        draft.customIntervalDays > 30)
    ) {
      nextErrors.frequency = 'Custom interval must be between 1 and 30 days.';
    }

    if (!draft.preferredStartDate) {
      nextErrors.preferredStartDate = 'Please select a preferred start date.';
    } else if (isPastIsoDate(draft.preferredStartDate)) {
      nextErrors.preferredStartDate = 'Start date cannot be in the past.';
    }

    if (!draft.preferredTimeSlot) {
      nextErrors.preferredTimeSlot = 'Please select a preferred delivery time slot.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsReviewDrawerOpen(true);
  };

  const handleConfirmDemoPlan = () => {
    const resolvedBusiness =
      draft.businessType === 'Other'
        ? draft.otherBusinessType.trim()
        : draft.businessType;

    const saved = saveDemoSupplyPlan({
      deliveryLocation: demoLocation,
      businessType: resolvedBusiness,
      supplyItems: draft.supplyItems,
      uploadedFile: draft.uploadedFile,
      frequency: draft.frequency,
      weeklyDays: draft.weeklyDays,
      customIntervalDays: draft.customIntervalDays,
      customDays: draft.customDays,
      preferredStartDate: draft.preferredStartDate,
      preferredTimeSlot: draft.preferredTimeSlot,
    });

    setIsReviewDrawerOpen(false);
    clearSupplyDraft();
    setSavedPlanConfirmation(saved);
  };

  const resolvedBusinessDisplay =
    draft.businessType === 'Other'
      ? draft.otherBusinessType.trim() || 'Other'
      : draft.businessType;

  const cartBadgeCount = cartItems.length;
  const filteredPickerProducts = BULK_PRODUCTS.filter((p) => {
    if (!p.inStock) return false;
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return `${p.displayName} ${p.category}`.toLowerCase().includes(q);
  });

  return (
    <div
      id="catering-regular-supply-screen"
      className="relative w-full h-full flex flex-col bg-white overflow-hidden"
      aria-label="Regular Supply"
    >
      {/* Top Header: greenO | Catering Solutions + Search & Cart + Subheader */}
      <header className="shrink-0 bg-white border-b border-[#EEF3E7] px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              aria-label="greenO Home"
              className="cursor-pointer shrink-0"
            >
              <img
                src={GREENO_HEADER_LOGO}
                alt="greenO"
                className="h-[24px] w-auto object-contain select-none"
              />
            </button>
            <span className="h-4 w-px bg-[#DCE5D2] shrink-0" aria-hidden="true" />
            <span className="text-[12.5px] font-semibold text-[#1E2C12] truncate">
              Catering Solutions
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('catering-bulk-order')}
              aria-label="Search bulk catalogue"
              className="w-8.5 h-8.5 rounded-full flex items-center justify-center text-[#2F7514] hover:bg-[#F2F7EB] cursor-pointer"
            >
              <Search className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
            <button
              id="catering-supply-cart-btn"
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open cart with ${cartBadgeCount} items`}
              className="relative w-8.5 h-8.5 rounded-full flex items-center justify-center text-[#2F7514] hover:bg-[#F2F7EB] cursor-pointer"
            >
              <ShoppingCart className="w-4.5 h-4.5" aria-hidden="true" />
              {cartBadgeCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#2F7514] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {cartBadgeCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          <button
            id="catering-supply-back-btn"
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#141F0A] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-sans text-[clamp(18px,5cqw,21px)] font-extrabold text-[#141F0A] tracking-[-0.02em]">
            Regular Supply
          </h1>
        </div>
      </header>

      {/* Main Scrollable Form */}
      <main
        className="flex-1 overflow-y-auto overscroll-contain scrollbar-none"
        style={{ scrollbarWidth: 'none' }}
      >
        <form
          id="catering-supply-form"
          noValidate
          onSubmit={handleReviewSubmit}
          className="px-3.5 pt-2.5 pb-6 space-y-3"
        >
          {/* Banner: Fresh stock, on your schedule */}
          <section className="rounded-[16px] bg-gradient-to-br from-[#EEF6E4] to-[#E5F1D7] border border-[#DAE9C8] px-3.5 py-3 flex items-center justify-between gap-2 overflow-hidden">
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="font-sans text-[clamp(17px,4.8cqw,20px)] font-extrabold text-[#141F0A] leading-[1.15] tracking-tight">
                Fresh stock, on your schedule
              </h2>
              <p className="text-[11.5px] min-[390px]:text-[12.5px] font-medium text-[#445236] leading-snug">
                Set up repeat deliveries for your kitchen.
              </p>
            </div>

            <div className="w-[120px] min-[360px]:w-[136px] min-[390px]:w-[148px] shrink-0 flex items-center justify-end">
              <img
                src={HOMEPAGE_MEDIA.bulkWoodenCrate}
                alt="Fresh vegetables in greenO wooden supply crate"
                loading="eager"
                className="w-full h-auto max-h-[96px] object-contain select-none"
              />
            </div>
          </section>

          {/* Delivery location */}
          <div className="space-y-1.5">
            <p className="text-[13px] font-extrabold text-[#141F0A]">Delivery location</p>
            <div className="h-[42px] rounded-[12px] bg-white border border-[#DCE5D2] px-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
                <span className="text-[13px] font-semibold text-[#141F0A] truncate">
                  {demoLocation}
                </span>
              </span>
              <button
                id="supply-change-location-btn"
                type="button"
                onClick={() => onNavigate('location')}
                className="text-[12.5px] font-bold text-[#2F7514] hover:underline shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>
          </div>

          {/* Ordering for */}
          <div className="space-y-1.5">
            <label
              htmlFor="supply-business-type"
              className="block text-[13px] font-extrabold text-[#141F0A]"
            >
              Ordering for
            </label>
            <div className="relative">
              <Store
                className="w-4 h-4 text-[#2F7514] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="supply-business-type"
                value={draft.businessType}
                onChange={(e) => {
                  const val = e.target.value as BusinessTypeOption | '';
                  setDraft((prev) => ({ ...prev, businessType: val }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.businessType;
                    return next;
                  });
                }}
                className={`w-full h-[42px] rounded-[12px] bg-white border pl-9 pr-9 text-[13px] appearance-none focus:outline-none ${
                  draft.businessType ? 'text-[#141F0A] font-medium' : 'text-[#76826A]'
                } ${
                  errors.businessType
                    ? 'border-[#C93B2B]'
                    : 'border-[#DCE5D2] focus:border-[#2F7514]'
                }`}
              >
                <option value="">Select business type</option>
                {BUSINESS_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#4C5B3E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
            {errors.businessType && (
              <p className="text-[11px] font-medium text-[#A6281F]">
                {errors.businessType}
              </p>
            )}

            {draft.businessType === 'Other' && (
              <div>
                <input
                  id="supply-other-business-input"
                  type="text"
                  value={draft.otherBusinessType}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, otherBusinessType: e.target.value }))
                  }
                  placeholder="Specify business type *"
                  className="w-full h-[40px] rounded-[12px] bg-white border border-[#DCE5D2] px-3 text-[12.5px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none focus:border-[#2F7514]"
                />
                {errors.otherBusinessType && (
                  <p className="mt-1 text-[11px] font-medium text-[#A6281F]">
                    {errors.otherBusinessType}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Your supply list card */}
          <section className="rounded-[14px] bg-[#F2F8EA] border border-[#DCEAC9] p-3 space-y-2.5">
            <p className="text-[13.5px] font-extrabold text-[#141F0A]">Your supply list</p>
            <input
              ref={fileInputRef}
              id="supply-file-input"
              type="file"
              accept={REQUIREMENT_ACCEPT_ATTR}
              onChange={handleFileChange}
              className="sr-only"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                id="supply-add-products-btn"
                type="button"
                onClick={() => setIsProductPickerOpen(true)}
                className="h-[40px] rounded-[10px] bg-white hover:bg-[#FAFDF8] border border-[#6EA940] text-[#1B4F0A] text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
                <span>Add products</span>
              </button>

              <button
                id="supply-upload-list-btn"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-[40px] rounded-[10px] bg-white hover:bg-[#FAFDF8] border border-[#C6D2B9] text-[#141F0A] text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-[#4C5B3E]" aria-hidden="true" />
                <span>Upload list</span>
              </button>
            </div>

            {fileError && (
              <p role="alert" className="text-[11px] font-medium text-[#A6281F]">
                {fileError}
              </p>
            )}

            {draft.uploadedFile && (
              <AttachedRequirementCard
                file={draft.uploadedFile}
                onReplace={() => fileInputRef.current?.click()}
                onRemove={() =>
                  setDraft((prev) => ({ ...prev, uploadedFile: null }))
                }
              />
            )}

            {draft.supplyItems.length > 0 && (
              <div className="space-y-1.5">
                {draft.supplyItems.map((item) => (
                  <div
                    key={item.bulkId}
                    className="rounded-xl bg-white border border-[#DCE5D2] px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="text-[12.5px] font-bold text-[#141F0A] truncate">
                      {item.displayName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="inline-flex items-center rounded-full border border-[#458B1C] h-[28px] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleSupplyProduct(item.bulkId, -1)}
                          aria-label={`Decrease ${item.displayName}`}
                          className="w-6 h-full flex items-center justify-center text-[#1A4D09] hover:bg-[#EFF7E4] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <span className="px-1.5 text-[11px] font-bold text-[#141F0A] tabular-nums whitespace-nowrap">
                          {formatUnitQuantity(item.quantity, item.unit)}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSupplyProduct(item.bulkId, 1)}
                          aria-label={`Increase ${item.displayName}`}
                          className="w-6 h-full flex items-center justify-center text-[#1A4D09] hover:bg-[#EFF7E4] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            supplyItems: prev.supplyItems.filter(
                              (it) => it.bulkId !== item.bulkId
                            ),
                          }))
                        }
                        aria-label={`Remove ${item.displayName}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#758462] hover:text-[#B42318] hover:bg-[#FEE4E2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {errors.supplyList && (
              <p role="alert" className="text-[11px] font-medium text-[#A6281F]">
                {errors.supplyList}
              </p>
            )}
          </section>

          {/* Delivery frequency */}
          <div className="space-y-2">
            <p className="text-[13px] font-extrabold text-[#141F0A]">Delivery frequency</p>
            <div
              role="tablist"
              aria-label="Delivery frequency"
              className="grid grid-cols-3 rounded-[11px] border border-[#DCE5D2] bg-white overflow-hidden divide-x divide-[#DCE5D2]"
            >
              {(['Daily', 'Weekly', 'Custom'] as SupplyFrequency[]).map((freq) => {
                const active = draft.frequency === freq;
                return (
                  <button
                    key={freq}
                    id={`supply-freq-${freq.toLowerCase()}`}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, frequency: freq }));
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.frequency;
                        return next;
                      });
                    }}
                    className={`h-[40px] text-[13px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EEF6E4] text-[#1A4D09]'
                        : 'bg-white text-[#141F0A] hover:bg-[#FAFDF8]'
                    }`}
                  >
                    {freq}
                  </button>
                );
              })}
            </div>

            {draft.frequency === 'Weekly' && (
              <div className="rounded-xl bg-[#F7FAF2] border border-[#DCE8CC] p-2.5 space-y-1.5">
                <p className="text-[11.5px] font-bold text-[#1A4D09]">
                  Select preferred weekly delivery days:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS_SHORT.map((day) => {
                    const checked = draft.weeklyDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleWeekday(day, 'weeklyDays')}
                        className={`h-8 px-2.5 rounded-full text-[11.5px] font-bold border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#2F7514] border-[#2F7514] text-white'
                            : 'bg-white border-[#C8D8B5] text-[#1E2C12]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {draft.frequency === 'Custom' && (
              <div className="rounded-xl bg-[#F7FAF2] border border-[#DCE8CC] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="supply-custom-interval"
                    className="text-[12px] font-bold text-[#1A4D09]"
                  >
                    Deliver every (days):
                  </label>
                  <input
                    id="supply-custom-interval"
                    type="number"
                    min={1}
                    max={30}
                    value={draft.customIntervalDays}
                    onChange={(e) => {
                      const val = Math.max(
                        1,
                        Math.min(30, parseInt(e.target.value || '1', 10))
                      );
                      setDraft((prev) => ({ ...prev, customIntervalDays: val }));
                    }}
                    className="w-20 h-8 rounded-lg bg-white border border-[#C8D8B5] px-2 text-center text-[12.5px] font-bold text-[#141F0A] tabular-nums"
                  />
                </div>
                <div>
                  <p className="text-[11px] text-[#556347] mb-1">
                    Optional preferred days:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS_SHORT.map((day) => {
                      const checked = draft.customDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={checked}
                          onClick={() => toggleWeekday(day, 'customDays')}
                          className={`h-7 px-2 rounded-full text-[11px] font-bold border cursor-pointer ${
                            checked
                              ? 'bg-[#2F7514] border-[#2F7514] text-white'
                              : 'bg-white border-[#C8D8B5] text-[#1E2C12]'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {errors.frequency && (
              <p className="text-[11px] font-medium text-[#A6281F]">{errors.frequency}</p>
            )}
          </div>

          {/* Preferred start date */}
          <div className="space-y-1.5">
            <label
              htmlFor="supply-start-date"
              className="block text-[13px] font-extrabold text-[#141F0A]"
            >
              Preferred start date
            </label>
            <div className="relative">
              <Calendar
                className="w-4 h-4 text-[#2F7514] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="supply-start-date"
                type="date"
                min={todayIso}
                value={draft.preferredStartDate}
                onChange={(e) => {
                  setDraft((prev) => ({
                    ...prev,
                    preferredStartDate: e.target.value,
                  }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.preferredStartDate;
                    return next;
                  });
                }}
                className={`w-full h-[42px] rounded-[12px] bg-white border pl-9 pr-3 text-[13px] focus:outline-none ${
                  draft.preferredStartDate
                    ? 'text-[#141F0A] font-medium'
                    : 'text-[#76826A]'
                } ${
                  errors.preferredStartDate
                    ? 'border-[#C93B2B]'
                    : 'border-[#DCE5D2] focus:border-[#2F7514]'
                }`}
              />
            </div>
            {errors.preferredStartDate && (
              <p className="text-[11px] font-medium text-[#A6281F]">
                {errors.preferredStartDate}
              </p>
            )}
          </div>

          {/* Preferred delivery time */}
          <div className="space-y-1.5">
            <label
              htmlFor="supply-time-slot"
              className="block text-[13px] font-extrabold text-[#141F0A]"
            >
              Preferred delivery time
            </label>
            <div className="relative">
              <Clock
                className="w-4 h-4 text-[#2F7514] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="supply-time-slot"
                value={draft.preferredTimeSlot}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, preferredTimeSlot: e.target.value }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.preferredTimeSlot;
                    return next;
                  });
                }}
                className={`w-full h-[42px] rounded-[12px] bg-white border pl-9 pr-9 text-[13px] appearance-none focus:outline-none ${
                  draft.preferredTimeSlot ? 'text-[#141F0A] font-medium' : 'text-[#76826A]'
                } ${
                  errors.preferredTimeSlot
                    ? 'border-[#C93B2B]'
                    : 'border-[#DCE5D2] focus:border-[#2F7514]'
                }`}
              >
                <option value="">Select time slot (preference)</option>
                {SUPPLY_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#4C5B3E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
            {errors.preferredTimeSlot && (
              <p className="text-[11px] font-medium text-[#A6281F]">
                {errors.preferredTimeSlot}
              </p>
            )}
          </div>

          {/* Availability and pricing note */}
          <p className="flex items-center gap-1.5 text-[11.5px] text-[#556347] pt-0.5">
            <Info className="w-3.5 h-3.5 text-[#5D6D4D] shrink-0" aria-hidden="true" />
            <span>Availability and pricing confirmed before activation.</span>
          </p>

          {/* Review Supply Plan CTA */}
          <button
            id="supply-review-plan-btn"
            type="submit"
            className="w-full h-[46px] rounded-[12px] bg-[#2F7514] hover:bg-[#255E0F] active:scale-[0.985] text-white text-[14.5px] font-bold transition-all cursor-pointer shadow-[0_4px_12px_rgba(38,101,14,0.2)]"
          >
            Review Supply Plan
          </button>

          {/* Support Links */}
          <CateringSupportStrip variant="supply" />
        </form>
      </main>

      {/* Product Picker Drawer */}
      {isProductPickerOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/55"
          role="dialog"
          aria-modal="true"
          aria-label="Add Products to Supply List"
          onClick={() => setIsProductPickerOpen(false)}
        >
          <div
            className="w-full max-h-[84%] rounded-t-[22px] bg-white border-t border-[#DCE6D0] flex flex-col overflow-hidden shadow-2xl pb-[max(12px,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-3.5 pb-2.5 border-b border-[#EEF3E7] flex items-center justify-between gap-2">
              <div>
                <h3 className="font-sans text-[15.5px] font-extrabold text-[#141F0A]">
                  Select Supply Products
                </h3>
                <p className="text-[11px] text-[#556347]">
                  Choose items &amp; recurring quantities
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsProductPickerOpen(false)}
                aria-label="Close product picker"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#F0F6E7] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-3.5 pt-2.5 pb-2">
              <label className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-[#5A6A4A] absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="supply-picker-search"
                  type="search"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search catalogue..."
                  className="w-full h-9 pl-9 pr-3 rounded-full bg-[#FAFDF8] border border-[#DCE5D2] text-[12.5px] text-[#141F0A] focus:outline-none focus:border-[#2F7514]"
                />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto px-3.5 pb-3 space-y-2">
              {filteredPickerProducts.map((config) => {
                const img = getBulkProductImage(config);
                const selected = draft.supplyItems.find((it) => it.bulkId === config.id);

                return (
                  <div
                    key={config.id}
                    className="rounded-xl bg-white border border-[#E2EAD8] p-2 flex items-center gap-2.5"
                  >
                    <div className="w-[52px] aspect-[4/3] rounded-lg bg-white shrink-0 flex items-center justify-center overflow-hidden">
                      {img && (
                        <img
                          src={img}
                          alt={config.displayName}
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-bold text-[#141F0A] truncate">
                        {config.displayName}
                      </p>
                      <p className="text-[10.5px] text-[#556347]">
                        Min. {formatUnitQuantity(config.minOrderQty, config.unit)}
                      </p>
                    </div>

                    {selected ? (
                      <div className="inline-flex items-center rounded-full bg-[#357C16] text-white h-[28px] overflow-hidden shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSupplyProduct(config.id, -1)}
                          aria-label={`Decrease ${config.displayName}`}
                          className="w-6.5 h-full flex items-center justify-center hover:bg-black/15 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <span className="px-1.5 text-[10.5px] font-bold tabular-nums whitespace-nowrap">
                          {formatUnitQuantity(selected.quantity, selected.unit)}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSupplyProduct(config.id, 1)}
                          aria-label={`Increase ${config.displayName}`}
                          className="w-6.5 h-full flex items-center justify-center hover:bg-black/15 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleSupplyProduct(config.id, 1)}
                        className="h-[28px] px-3 rounded-full bg-[#EFF7E4] border border-[#458B1C] text-[#1A4D09] text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="px-4 pt-2 border-t border-[#EEF3E7]">
              <button
                id="supply-picker-done-btn"
                type="button"
                onClick={() => setIsProductPickerOpen(false)}
                className="w-full h-10 rounded-full bg-[#2F7514] text-white text-[13px] font-bold cursor-pointer"
              >
                Done ({draft.supplyItems.length} selected)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Supply Plan Drawer */}
      {isReviewDrawerOpen && (
        <div
          id="supply-review-drawer"
          className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/55"
          role="dialog"
          aria-modal="true"
          aria-label="Review Supply Plan"
          onClick={() => setIsReviewDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[86%] rounded-t-[22px] bg-[#F8FAF2] border-t border-[#DCE6D0] flex flex-col overflow-hidden shadow-2xl pb-[max(14px,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-3.5 pb-3 bg-white border-b border-[#E5ECDC] flex items-center justify-between">
              <div>
                <h2 className="font-sans text-[16px] font-extrabold text-[#141F0A]">
                  Review Supply Plan
                </h2>
                <p className="text-[11px] text-[#556347]">
                  Verify schedule before submitting demo request
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewDrawerOpen(false)}
                aria-label="Close review drawer"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#EDF4E2] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-[12.5px]">
              <div className="rounded-xl bg-white border border-[#DCE5D2] p-3 space-y-1.5">
                <p>
                  <strong>Business Type:</strong> {resolvedBusinessDisplay}
                </p>
                <p>
                  <strong>Delivery Location:</strong> {demoLocation}
                </p>
                <p>
                  <strong>Delivery Frequency:</strong> {formatFrequencySummary()}
                </p>
                <p>
                  <strong>Preferred Start Date:</strong>{' '}
                  {formatDisplayDate(draft.preferredStartDate)}
                </p>
                <p>
                  <strong>Preferred Time Slot:</strong> {draft.preferredTimeSlot}{' '}
                  <span className="text-[11px] text-[#556347]">(preference only)</span>
                </p>
              </div>

              {draft.supplyItems.length > 0 && (
                <div className="rounded-xl bg-white border border-[#DCE5D2] p-3 space-y-1">
                  <p className="font-extrabold text-[#141F0A]">
                    Selected Products ({draft.supplyItems.length})
                  </p>
                  <ul className="space-y-0.5 text-[12px] text-[#354426]">
                    {draft.supplyItems.map((it) => (
                      <li key={it.bulkId}>
                        &bull; {it.displayName} —{' '}
                        <strong>{formatUnitQuantity(it.quantity, it.unit)}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {draft.uploadedFile && (
                <div className="rounded-xl bg-white border border-[#DCE5D2] p-3">
                  <p className="font-extrabold text-[#141F0A]">Attached List</p>
                  <p className="text-[12px] text-[#354426]">
                    {draft.uploadedFile.name} ({draft.uploadedFile.sizeLabel})
                  </p>
                </div>
              )}

              <p className="px-1 text-[11px] text-[#556347] leading-snug">
                No automatic deliveries, subscriptions, or payments are activated.
                greenO confirms availability and pricing before activation.
              </p>
            </div>

            <div className="px-4 pt-2.5 bg-white border-t border-[#E3EBDA] flex items-center gap-2">
              <button
                id="supply-review-edit-btn"
                type="button"
                onClick={() => setIsReviewDrawerOpen(false)}
                className="h-11 px-4 rounded-full border border-[#C9DEC0] bg-white text-[12.5px] font-bold text-[#2F7514] cursor-pointer"
              >
                Edit Details
              </button>
              <button
                id="supply-confirm-demo-btn"
                type="button"
                onClick={handleConfirmDemoPlan}
                className="flex-1 h-11 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-[13px] font-bold cursor-pointer shadow-[0_4px_12px_rgba(38,101,14,0.2)]"
              >
                Confirm Demo Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Demo Supply Request Confirmation */}
      {savedPlanConfirmation && (
        <div
          id="supply-confirmation-modal"
          className="absolute inset-0 z-50 flex items-center justify-center bg-[#141F0A]/55 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Demo Supply Plan Saved"
        >
          <div className="w-full rounded-[22px] bg-white border border-[#DCE6D0] p-5 space-y-3.5 shadow-2xl text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#EAF5DC] border border-[#CBE0B3] flex items-center justify-center text-[#2F7514]">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F7514]">
                Demo Supply Request &bull; {savedPlanConfirmation.planId}
              </p>
              <h2 className="font-sans mt-1 text-[17px] font-extrabold text-[#141F0A]">
                Supply Plan Draft Saved
              </h2>
            </div>

            <p className="text-[11.5px] text-[#556347] leading-relaxed">
              Your {savedPlanConfirmation.frequency.toLowerCase()} supply request for{' '}
              <strong>{savedPlanConfirmation.businessType}</strong> starting{' '}
              <strong>{formatDisplayDate(savedPlanConfirmation.preferredStartDate)}</strong>{' '}
              is saved locally for demo preview. Availability and pricing must be confirmed
              by greenO before any recurring schedule becomes active.
            </p>

            <button
              id="supply-confirmation-done-btn"
              type="button"
              onClick={() => {
                setSavedPlanConfirmation(null);
                onNavigate('catering');
              }}
              className="w-full h-11 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-[13.5px] font-bold cursor-pointer"
            >
              Back to Catering Solutions
            </button>
          </div>
        </div>
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={onUpdateCartQuantity}
        onRemoveItem={onRemoveCartItem}
        onClearCart={onClearCart}
      />
    </div>
  );
}
