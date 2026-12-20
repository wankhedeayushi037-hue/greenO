import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { GREENO_HEADER_LOGO, HOMEPAGE_MEDIA } from '../../data/products';
import { AppRoute } from '../../navigation/router';
import {
  BUSINESS_TYPE_OPTIONS,
  BusinessTypeOption,
  QUOTE_MANUAL_UNITS,
  QuoteDraftState,
  QuoteManualItem,
  QuoteManualUnit,
  SavedDemoQuoteRequest,
} from '../../types/catering';
import { ProductCategory } from '../../types/grocery';
import { sanitizeIndianPhone } from '../../utils/addressStorage';
import {
  clearQuoteDraft,
  formatDisplayDate,
  getTodayLocalIsoDate,
  isPastIsoDate,
  readQuoteDraft,
  saveDemoQuoteRequest,
  saveQuoteDraft,
  validateRequirementFile,
} from '../../utils/cateringStorage';
import {
  AttachedRequirementCard,
  REQUIREMENT_ACCEPT_ATTR,
} from './CateringRequirementUploadModal';
import { CateringSupportStrip } from './CateringSupportStrip';

interface CateringRequestQuotePageProps {
  demoLocation: string;
  isGuest: boolean;
  profileName: string;
  profilePhone: string;
  onBack: () => void;
  onNavigate: (
    route: Exclude<AppRoute, 'splash'>,
    categoryFilter?: ProductCategory
  ) => void;
}

export function CateringRequestQuotePage({
  demoLocation,
  isGuest,
  profileName,
  profilePhone,
  onBack,
  onNavigate,
}: CateringRequestQuotePageProps) {
  const defaultName = !isGuest ? profileName.trim() : '';
  const defaultPhone = !isGuest ? sanitizeIndianPhone(profilePhone) : '';

  const [draft, setDraft] = useState<QuoteDraftState>(() =>
    readQuoteDraft(defaultName, defaultPhone)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fileError, setFileError] = useState<string | null>(null);
  const [submittedConfirmation, setSubmittedConfirmation] =
    useState<SavedDemoQuoteRequest | null>(null);

  // Manual Item Drawer state
  const [isItemDrawerOpen, setIsItemDrawerOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemNameInput, setItemNameInput] = useState('');
  const [itemQtyInput, setItemQtyInput] = useState('10');
  const [itemUnitInput, setItemUnitInput] = useState<QuoteManualUnit>('kg');
  const [itemNotesInput, setItemNotesInput] = useState('');
  const [itemDrawerError, setItemDrawerError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastSubmitRef = useRef(0);
  const todayIso = getTodayLocalIsoDate();

  useEffect(() => {
    saveQuoteDraft(draft);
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
      delete next.requirements;
      return next;
    });
  };

  const openAddItemDrawer = () => {
    setEditingItemId(null);
    setItemNameInput('');
    setItemQtyInput('10');
    setItemUnitInput('kg');
    setItemNotesInput('');
    setItemDrawerError(null);
    setIsItemDrawerOpen(true);
  };

  const openEditItemDrawer = (item: QuoteManualItem) => {
    setEditingItemId(item.id);
    setItemNameInput(item.productName);
    setItemQtyInput(String(item.quantity));
    setItemUnitInput(item.unit);
    setItemNotesInput(item.notes ?? '');
    setItemDrawerError(null);
    setIsItemDrawerOpen(true);
  };

  const handleSaveManualItem = () => {
    const cleanName = itemNameInput.trim();
    const parsedQty = parseFloat(itemQtyInput);
    if (!cleanName) {
      setItemDrawerError('Please enter a product name.');
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setItemDrawerError('Please enter a quantity greater than 0.');
      return;
    }

    const nextItem: QuoteManualItem = {
      id: editingItemId ?? `qitem_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      productName: cleanName,
      quantity: Math.round(parsedQty * 100) / 100,
      unit: itemUnitInput,
      notes: itemNotesInput.trim() || undefined,
    };

    setDraft((prev) => ({
      ...prev,
      manualItems: editingItemId
        ? prev.manualItems.map((it) => (it.id === editingItemId ? nextItem : it))
        : [...prev.manualItems, nextItem],
    }));

    setErrors((prev) => {
      const next = { ...prev };
      delete next.requirements;
      return next;
    });
    setIsItemDrawerOpen(false);
  };

  const handleRemoveManualItem = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      manualItems: prev.manualItems.filter((it) => it.id !== id),
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastSubmitRef.current < 400) return;

    const nextErrors: Record<string, string> = {};

    if (!draft.businessType) {
      nextErrors.businessType = 'Please select a business type.';
    } else if (draft.businessType === 'Other' && !draft.otherBusinessType.trim()) {
      nextErrors.otherBusinessType = 'Please specify your business type.';
    }

    if (!draft.requiredByDate) {
      nextErrors.requiredByDate = 'Please select a required delivery date.';
    } else if (isPastIsoDate(draft.requiredByDate)) {
      nextErrors.requiredByDate = 'Required date cannot be in the past.';
    }

    if (!draft.uploadedFile && draft.manualItems.length === 0) {
      nextErrors.requirements =
        'Please upload a requirement list or add at least one item manually.';
    }

    if (!draft.contactName.trim() || draft.contactName.trim().length < 2) {
      nextErrors.contactName = 'Please enter a valid contact name.';
    }

    const cleanPhone = sanitizeIndianPhone(draft.contactPhone);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      nextErrors.contactPhone = 'Please enter a valid 10-digit Indian mobile number.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    lastSubmitRef.current = now;
    const resolvedBusinessType =
      draft.businessType === 'Other'
        ? draft.otherBusinessType.trim()
        : draft.businessType;

    const saved = saveDemoQuoteRequest({
      deliveryLocation: demoLocation,
      businessType: resolvedBusinessType,
      requiredByDate: draft.requiredByDate,
      uploadedFile: draft.uploadedFile,
      manualItems: draft.manualItems,
      additionalRequirements: draft.additionalRequirements.trim(),
      contactName: draft.contactName.trim(),
      contactPhone: cleanPhone,
    });

    clearQuoteDraft();
    setSubmittedConfirmation(saved);
  };

  return (
    <div
      id="catering-request-quote-screen"
      className="relative w-full h-full flex flex-col bg-white overflow-hidden"
      aria-label="Request a Quote"
    >
      {/* Top Brand Logo + Page Title Header */}
      <header className="shrink-0 bg-white pt-[max(10px,env(safe-area-inset-top))] pb-2 px-3 border-b border-[#F0F5EA]">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            aria-label="greenO Home"
            className="cursor-pointer rounded-md"
          >
            <img
              src={GREENO_HEADER_LOGO}
              alt="greenO"
              className="h-[28px] w-auto object-contain select-none"
            />
          </button>
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          <button
            id="catering-quote-back-btn"
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#1B4A09] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-sans text-[clamp(18px,5cqw,21px)] font-extrabold text-[#141F0A] tracking-[-0.02em]">
            Request a Quote
          </h1>
        </div>
      </header>

      {/* Main Scrollable Form */}
      <main
        className="flex-1 overflow-y-auto overscroll-contain scrollbar-none"
        style={{ scrollbarWidth: 'none' }}
      >
        <form
          id="catering-quote-form"
          noValidate
          onSubmit={handleSubmit}
          className="px-3.5 pt-2.5 pb-6 space-y-3"
        >
          {/* Banner: Wooden Produce Crate Left + Copy Right */}
          <section className="rounded-[16px] bg-gradient-to-r from-[#EEF6E4] to-[#E6F1D8] border border-[#DCEAC9] px-3 py-2.5 flex items-center gap-3 overflow-hidden">
            <div className="w-[104px] min-[390px]:w-[118px] shrink-0 flex items-center justify-center">
              <img
                src={HOMEPAGE_MEDIA.bulkWoodenCrate}
                alt="Fresh produce wooden crate"
                loading="eager"
                className="w-full h-auto max-h-[82px] object-contain select-none"
              />
            </div>

            <div className="w-px h-14 bg-[#D0E2BC] shrink-0" aria-hidden="true" />

            <div className="min-w-0 flex-1">
              <h2 className="font-sans text-[16px] min-[390px]:text-[17.5px] font-extrabold text-[#141F0A] leading-tight">
                Get a custom price
              </h2>
              <p className="mt-1 text-[11.5px] min-[390px]:text-[12px] text-[#435235] leading-snug">
                Share your requirements for a tailored quote.
              </p>
            </div>
          </section>

          {/* Ordering for */}
          <div className="space-y-1.5">
            <label
              htmlFor="quote-business-type"
              className="block text-[13px] font-extrabold text-[#141F0A]"
            >
              Ordering for
            </label>
            <div className="relative">
              <select
                id="quote-business-type"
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
                className={`w-full h-[42px] rounded-[12px] bg-white border pl-3 pr-9 text-[13px] appearance-none focus:outline-none ${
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
                  id="quote-other-business-input"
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

          {/* Delivery location */}
          <div className="space-y-1.5">
            <p className="text-[13px] font-extrabold text-[#141F0A]">Delivery location</p>
            <div className="h-[42px] rounded-[12px] bg-[#F3F8EB] border border-[#DCEAC9] px-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
                <span className="text-[13px] font-extrabold text-[#141F0A] truncate">
                  {demoLocation}
                </span>
              </span>
              <button
                id="quote-change-location-btn"
                type="button"
                onClick={() => onNavigate('location')}
                className="pl-3 border-l border-[#D4E2C2] text-[12.5px] font-bold text-[#2F7514] hover:underline shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>
          </div>

          {/* Required by */}
          <div className="space-y-1.5">
            <label
              htmlFor="quote-required-date"
              className="block text-[13px] font-extrabold text-[#141F0A]"
            >
              Required by
            </label>
            <div className="relative">
              <Calendar
                className="w-4 h-4 text-[#2F7514] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="quote-required-date"
                type="date"
                min={todayIso}
                value={draft.requiredByDate}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, requiredByDate: e.target.value }));
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.requiredByDate;
                    return next;
                  });
                }}
                className={`w-full h-[42px] rounded-[12px] bg-white border pl-9 pr-3 text-[13px] focus:outline-none ${
                  draft.requiredByDate ? 'text-[#141F0A] font-medium' : 'text-[#76826A]'
                } ${
                  errors.requiredByDate
                    ? 'border-[#C93B2B]'
                    : 'border-[#DCE5D2] focus:border-[#2F7514]'
                }`}
              />
            </div>
            {errors.requiredByDate && (
              <p className="text-[11px] font-medium text-[#A6281F]">
                {errors.requiredByDate}
              </p>
            )}
          </div>

          {/* Your requirements */}
          <div className="space-y-2">
            <p className="text-[13px] font-extrabold text-[#141F0A]">Your requirements</p>
            <input
              ref={fileInputRef}
              id="quote-requirement-file-input"
              type="file"
              accept={REQUIREMENT_ACCEPT_ATTR}
              onChange={handleFileChange}
              className="sr-only"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                id="quote-upload-list-btn"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[82px] rounded-[12px] bg-[#F2F8EA] hover:bg-[#E7F2D9] border border-[#D4E4C1] px-2.5 py-3 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-colors"
              >
                <Upload className="w-4.5 h-4.5 text-[#2F7514]" aria-hidden="true" />
                <span className="text-[12px] font-bold text-[#141F0A] leading-tight">
                  Upload requirement list
                </span>
                <span className="text-[10.5px] text-[#556347]">
                  Excel, PDF or image
                </span>
              </button>

              <button
                id="quote-add-manual-btn"
                type="button"
                onClick={openAddItemDrawer}
                className="min-h-[82px] rounded-[12px] bg-[#F2F8EA] hover:bg-[#E7F2D9] border border-[#D4E4C1] px-2.5 py-3 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors"
              >
                <span className="w-5.5 h-5.5 rounded-full border-[1.5px] border-[#2F7514] flex items-center justify-center text-[#2F7514]">
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="text-[12px] font-bold text-[#141F0A] leading-tight">
                  Add items manually
                </span>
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

            {draft.manualItems.length > 0 && (
              <div className="space-y-1.5">
                {draft.manualItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#FAFDF8] border border-[#DCE6D0] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#141F0A] truncate">
                        {item.productName} &bull;{' '}
                        <span className="text-[#2F7514]">
                          {item.quantity} {item.unit}
                        </span>
                      </p>
                      {item.notes && (
                        <p className="text-[10.5px] text-[#556347] truncate">
                          {item.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditItemDrawer(item)}
                        aria-label={`Edit ${item.productName}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#2F7514] hover:bg-[#EFF7E4] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveManualItem(item.id)}
                        aria-label={`Remove ${item.productName}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#758462] hover:text-[#B42318] hover:bg-[#FEE4E2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {errors.requirements && (
              <p role="alert" className="text-[11px] font-medium text-[#A6281F]">
                {errors.requirements}
              </p>
            )}
          </div>

          {/* Additional requirements (optional) */}
          <div className="space-y-1.5">
            <label
              htmlFor="quote-additional-notes"
              className="block text-[13px] font-extrabold text-[#141F0A]"
            >
              Additional requirements{' '}
              <span className="font-medium text-[#556347]">(optional)</span>
            </label>
            <textarea
              id="quote-additional-notes"
              rows={2}
              value={draft.additionalRequirements}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  additionalRequirements: e.target.value,
                }))
              }
              placeholder="E.g. preferred brands, quality notes, recurring order, etc."
              className="w-full rounded-[12px] bg-white border border-[#DCE5D2] px-3 py-2.5 text-[12.5px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none focus:border-[#2F7514] resize-none"
            />
          </div>

          {/* Contact details */}
          <div className="space-y-2">
            <p className="text-[13px] font-extrabold text-[#141F0A]">Contact details</p>

            <div>
              <label
                htmlFor="quote-contact-name"
                className="block text-[12px] font-bold text-[#1A290E] mb-1"
              >
                Name
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-[#2F7514] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="quote-contact-name"
                  type="text"
                  value={draft.contactName}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, contactName: e.target.value }));
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.contactName;
                      return next;
                    });
                  }}
                  placeholder="Enter your name"
                  className={`w-full h-[42px] rounded-[12px] bg-white border pl-9 pr-3 text-[13px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none ${
                    errors.contactName
                      ? 'border-[#C93B2B]'
                      : 'border-[#DCE5D2] focus:border-[#2F7514]'
                  }`}
                />
              </div>
              {errors.contactName && (
                <p className="mt-1 text-[11px] font-medium text-[#A6281F]">
                  {errors.contactName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="quote-contact-phone"
                className="block text-[12px] font-bold text-[#1A290E] mb-1"
              >
                Mobile number
              </label>
              <div className="relative">
                <Phone
                  className="w-4 h-4 text-[#2F7514] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="quote-contact-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={draft.contactPhone}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      contactPhone: sanitizeIndianPhone(e.target.value),
                    }));
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.contactPhone;
                      return next;
                    });
                  }}
                  placeholder="Enter mobile number"
                  className={`w-full h-[42px] rounded-[12px] bg-white border pl-9 pr-3 text-[13px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none tabular-nums ${
                    errors.contactPhone
                      ? 'border-[#C93B2B]'
                      : 'border-[#DCE5D2] focus:border-[#2F7514]'
                  }`}
                />
              </div>
              {errors.contactPhone && (
                <p className="mt-1 text-[11px] font-medium text-[#A6281F]">
                  {errors.contactPhone}
                </p>
              )}
            </div>
          </div>

          {/* Primary Submit CTA */}
          <button
            id="quote-submit-btn"
            type="submit"
            className="w-full h-[46px] rounded-[12px] bg-[#2F7514] hover:bg-[#255E0F] active:scale-[0.985] text-white text-[14.5px] font-bold transition-all cursor-pointer shadow-[0_4px_12px_rgba(38,101,14,0.2)]"
          >
            Request Quote
          </button>

          {/* Bottom Support Row */}
          <CateringSupportStrip variant="quote" />
        </form>
      </main>

      {/* Manual Item Entry Drawer */}
      {isItemDrawerOpen && (
        <div
          className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/55"
          role="dialog"
          aria-modal="true"
          aria-label={editingItemId ? 'Edit Quote Item' : 'Add Quote Item'}
          onClick={() => setIsItemDrawerOpen(false)}
        >
          <div
            className="w-full rounded-t-[22px] bg-white border-t border-[#DCE6D0] p-4 pb-[max(16px,env(safe-area-inset-bottom))] space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-sans text-[15.5px] font-extrabold text-[#141F0A]">
                {editingItemId ? 'Edit Requirement Item' : 'Add Item Manually'}
              </h3>
              <button
                type="button"
                onClick={() => setIsItemDrawerOpen(false)}
                aria-label="Close item drawer"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#F0F6E7] cursor-pointer"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label
                htmlFor="quote-item-name"
                className="block text-[11.5px] font-bold text-[#1A290E] mb-1"
              >
                Product Name *
              </label>
              <input
                id="quote-item-name"
                type="text"
                value={itemNameInput}
                onChange={(e) => setItemNameInput(e.target.value)}
                placeholder="e.g., Fresh Tomato, Chopped Onion"
                className="w-full h-10 rounded-xl bg-white border border-[#DCE5D2] px-3 text-[13px] text-[#141F0A] focus:outline-none focus:border-[#2F7514]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="quote-item-qty"
                  className="block text-[11.5px] font-bold text-[#1A290E] mb-1"
                >
                  Quantity *
                </label>
                <input
                  id="quote-item-qty"
                  type="number"
                  min={1}
                  step="any"
                  value={itemQtyInput}
                  onChange={(e) => setItemQtyInput(e.target.value)}
                  className="w-full h-10 rounded-xl bg-white border border-[#DCE5D2] px-3 text-[13px] text-[#141F0A] focus:outline-none focus:border-[#2F7514] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="quote-item-unit"
                  className="block text-[11.5px] font-bold text-[#1A290E] mb-1"
                >
                  Unit *
                </label>
                <select
                  id="quote-item-unit"
                  value={itemUnitInput}
                  onChange={(e) => setItemUnitInput(e.target.value as QuoteManualUnit)}
                  className="w-full h-10 rounded-xl bg-white border border-[#DCE5D2] px-2.5 text-[13px] text-[#141F0A] focus:outline-none focus:border-[#2F7514]"
                >
                  {QUOTE_MANUAL_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="quote-item-notes"
                className="block text-[11.5px] font-bold text-[#1A290E] mb-1"
              >
                Requirement Notes (optional)
              </label>
              <input
                id="quote-item-notes"
                type="text"
                value={itemNotesInput}
                onChange={(e) => setItemNotesInput(e.target.value)}
                placeholder="e.g., Medium ripe, morning batch"
                className="w-full h-10 rounded-xl bg-white border border-[#DCE5D2] px-3 text-[12.5px] text-[#141F0A] focus:outline-none focus:border-[#2F7514]"
              />
            </div>

            {itemDrawerError && (
              <p className="text-[11.5px] font-medium text-[#A6281F]">
                {itemDrawerError}
              </p>
            )}

            <button
              id="quote-item-save-btn"
              type="button"
              onClick={handleSaveManualItem}
              className="w-full h-11 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-[13.5px] font-bold cursor-pointer"
            >
              {editingItemId ? 'Update Item' : 'Add Item to Request'}
            </button>
          </div>
        </div>
      )}

      {/* Demo Quotation Saved Confirmation Modal */}
      {submittedConfirmation && (
        <div
          id="quote-confirmation-modal"
          className="absolute inset-0 z-50 flex items-center justify-center bg-[#141F0A]/55 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Demo Quotation Saved"
        >
          <div className="w-full rounded-[22px] bg-white border border-[#DCE6D0] p-5 space-y-3.5 shadow-2xl text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#EAF5DC] border border-[#CBE0B3] flex items-center justify-center text-[#2F7514]">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F7514]">
                Demo Request Saved &bull; {submittedConfirmation.requestId}
              </p>
              <h2 className="font-sans mt-1 text-[17px] font-extrabold text-[#141F0A]">
                Quotation Preview Recorded
              </h2>
            </div>

            <div className="rounded-xl bg-[#F7FAF2] border border-[#DCE8CC] p-3 text-left text-[12px] text-[#354426] space-y-1">
              <p>
                <strong>Business:</strong> {submittedConfirmation.businessType}
              </p>
              <p>
                <strong>Location:</strong> {submittedConfirmation.deliveryLocation}
              </p>
              <p>
                <strong>Required By:</strong>{' '}
                {formatDisplayDate(submittedConfirmation.requiredByDate)}
              </p>
              <p>
                <strong>Requirements:</strong>{' '}
                {submittedConfirmation.manualItems.length} manual{' '}
                {submittedConfirmation.manualItems.length === 1 ? 'item' : 'items'}
                {submittedConfirmation.uploadedFile
                  ? ` + ${submittedConfirmation.uploadedFile.name}`
                  : ''}
              </p>
            </div>

            <p className="text-[11px] text-[#556347] leading-snug">
              Saved locally in browser preview state only. This quote has{' '}
              <strong>not</strong> been submitted to a live greenO backend, and no
              order or payment has been created.
            </p>

            <button
              id="quote-confirmation-done-btn"
              type="button"
              onClick={() => {
                setSubmittedConfirmation(null);
                onNavigate('catering');
              }}
              className="w-full h-11 rounded-full bg-[#2F7514] hover:bg-[#255E0F] text-white text-[13.5px] font-bold cursor-pointer"
            >
              Back to Catering Solutions
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
