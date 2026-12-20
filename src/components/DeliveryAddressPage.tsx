import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Home,
  Info,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Route,
  ScanLine,
  Signpost,
  User,
} from 'lucide-react';
import deliveryPartnerArtwork from '../assets/images/optimized/delivery_partner_address.webp';
import { GREENO_HEADER_LOGO } from '../data/products';
import {
  AddressFieldErrors,
  AddressFormValues,
  AddressType,
  DELIVERY_INSTRUCTION_OPTIONS,
  DeliveryInstructionId,
  SavedAddress,
} from '../types/address';
import {
  clearAddressDraft,
  getSamplePinGuidance,
  readAddressDraft,
  sanitizeIndianPhone,
  sanitizePinCode,
  saveAddressDraft,
  toggleDeliveryInstruction,
  validateAddressForm,
} from '../utils/addressStorage';
import { ScrollableScreen } from './layout/MobileLayout';

interface DeliveryAddressPageProps {
  mode: 'new' | 'edit';
  editAddressId?: string;
  existingAddress?: SavedAddress | null;
  demoLocation: string;
  isGuest: boolean;
  profileName: string;
  profilePhone: string;
  hasExistingAddresses: boolean;
  onSaveAddress: (values: AddressFormValues, editId?: string) => SavedAddress;
  onChangeLocation: () => void;
  onBack: () => void;
  onCreateNewFromMissing?: () => void;
}

const ADDRESS_TYPE_OPTIONS: Array<{
  id: AddressType;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'Home', label: 'Home', icon: Home },
  { id: 'Work', label: 'Work', icon: Briefcase },
  { id: 'Other', label: 'Other', icon: MapPin },
];

function parseCityStateFromLocation(locationLabel: string): { city: string; state: string } {
  const clean = locationLabel.trim();
  if (!clean) return { city: 'Nagpur', state: 'Maharashtra' };
  const parts = clean.split(',').map((p) => p.trim()).filter(Boolean);
  const city = parts.length >= 2 ? parts[parts.length - 1] : parts[0];
  const state = city.toLowerCase() === 'nagpur' ? 'Maharashtra' : '';
  return { city, state };
}

function parseLocalityFromLocation(locationLabel: string): string {
  const parts = locationLabel.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.length >= 2 ? parts[0] : '';
}

function buildInitialFormValues(
  mode: 'new' | 'edit',
  existingAddress: SavedAddress | null | undefined,
  draftKey: string,
  demoLocation: string,
  isGuest: boolean,
  profileName: string,
  profilePhone: string,
  hasExistingAddresses: boolean
): AddressFormValues {
  const draft = readAddressDraft(draftKey);
  if (draft) {
    return draft;
  }

  if (mode === 'edit' && existingAddress) {
    return {
      type: existingAddress.type,
      customLabel: existingAddress.customLabel ?? '',
      flatHouseNo: existingAddress.flatHouseNo,
      buildingSociety: existingAddress.buildingSociety ?? '',
      streetRoad: existingAddress.streetRoad ?? '',
      areaLocality: existingAddress.areaLocality,
      pinCode: existingAddress.pinCode,
      landmark: existingAddress.landmark ?? '',
      city: existingAddress.city,
      state: existingAddress.state,
      locationSource: existingAddress.locationSource,
      useProfileDetails:
        !isGuest &&
        Boolean(profilePhone) &&
        sanitizeIndianPhone(existingAddress.receiverPhone) ===
          sanitizeIndianPhone(profilePhone),
      receiverName: existingAddress.receiverName,
      receiverPhone: sanitizeIndianPhone(existingAddress.receiverPhone),
      instructions: existingAddress.instructions ?? [],
      customInstructions: existingAddress.customInstructions ?? '',
      isDefault: existingAddress.isDefault,
    };
  }

  const { city, state } = parseCityStateFromLocation(demoLocation);
  const localityHint = parseLocalityFromLocation(demoLocation);
  const cleanProfilePhone = !isGuest ? sanitizeIndianPhone(profilePhone) : '';
  const shouldUseProfile = !isGuest && Boolean(cleanProfilePhone || profileName.trim());

  return {
    type: 'Home',
    customLabel: '',
    flatHouseNo: '',
    buildingSociety: '',
    streetRoad: '',
    areaLocality: localityHint,
    pinCode: '',
    landmark: '',
    city,
    state,
    locationSource: 'demo',
    useProfileDetails: shouldUseProfile,
    receiverName: shouldUseProfile ? profileName.trim() : '',
    receiverPhone: shouldUseProfile ? cleanProfilePhone : '',
    instructions: [],
    customInstructions: '',
    isDefault: !hasExistingAddresses,
  };
}

export function DeliveryAddressPage({
  mode,
  editAddressId,
  existingAddress,
  demoLocation,
  isGuest,
  profileName,
  profilePhone,
  hasExistingAddresses,
  onSaveAddress,
  onChangeLocation,
  onBack,
  onCreateNewFromMissing,
}: DeliveryAddressPageProps) {
  const draftKey = mode === 'edit' && editAddressId ? `edit_${editAddressId}` : 'new';

  const [values, setValues] = useState<AddressFormValues>(() =>
    buildInitialFormValues(
      mode,
      existingAddress,
      draftKey,
      demoLocation,
      isGuest,
      profileName,
      profilePhone,
      hasExistingAddresses
    )
  );
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [showCityStateEditor, setShowCityStateEditor] = useState(
    () => !values.city.trim() || !values.state.trim()
  );
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  const lastSubmitRef = useRef(0);
  const scrollContainerRef = useRef<HTMLElement>(null);

  // Sync draft safely into sessionStorage so temporary navigation (e.g., Change Location) keeps user inputs
  useEffect(() => {
    saveAddressDraft(draftKey, values);
  }, [draftKey, values]);

  // Update city/locality hint when user returns from /location with a newly chosen demo area
  const prevDemoLocRef = useRef(demoLocation);
  useEffect(() => {
    if (prevDemoLocRef.current === demoLocation) return;
    prevDemoLocRef.current = demoLocation;
    const { city, state } = parseCityStateFromLocation(demoLocation);
    const localityHint = parseLocalityFromLocation(demoLocation);
    setValues((prev) => ({
      ...prev,
      city: city || prev.city,
      state: state || prev.state,
      areaLocality: localityHint || prev.areaLocality,
      locationSource: 'demo',
    }));
    if (!state) {
      setShowCityStateEditor(true);
    }
  }, [demoLocation]);

  const allErrors = useMemo(() => validateAddressForm(values), [values]);
  const pinGuidance = useMemo(() => getSamplePinGuidance(values.pinCode), [values.pinCode]);

  const visibleError = (field: keyof AddressFieldErrors): string | undefined => {
    if (!submitted && !touched[field]) return undefined;
    return allErrors[field];
  };

  const hasVisibleErrors =
    submitted && Object.keys(allErrors).length > 0;

  const updateField = <K extends keyof AddressFormValues>(
    field: K,
    nextVal: AddressFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextVal }));
  };

  const markTouched = (field: keyof AddressFieldErrors) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const hasAnyProfileDetails =
    !isGuest && Boolean(profileName.trim() || sanitizeIndianPhone(profilePhone));

  const handleToggleProfileDetails = (checked: boolean) => {
    if (!hasAnyProfileDetails) return;
    setValues((prev) => {
      if (!checked) {
        return { ...prev, useProfileDetails: false };
      }
      const availablePhone = !isGuest ? sanitizeIndianPhone(profilePhone) : '';
      const availableName = !isGuest ? profileName.trim() : '';
      return {
        ...prev,
        useProfileDetails: true,
        receiverName: availableName || prev.receiverName,
        receiverPhone: availablePhone || prev.receiverPhone,
      };
    });
  };

  const handleToggleInstruction = (id: DeliveryInstructionId) => {
    setValues((prev) => ({
      ...prev,
      instructions: toggleDeliveryInstruction(prev.instructions, id),
    }));
  };

  const handleInputFocus = (target: EventTarget & HTMLElement) => {
    window.setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
  };

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    const now = Date.now();
    // Prevent duplicate rapid taps/submissions
    if (now - lastSubmitRef.current < 400) return;

    setSubmitted(true);
    const errors = validateAddressForm(values);
    if (Object.keys(errors).length > 0) {
      if (errors.city || errors.state) {
        setShowCityStateEditor(true);
      }
      const firstErrorField = (
        [
          'flatHouseNo',
          'areaLocality',
          'pinCode',
          'city',
          'state',
          'receiverName',
          'receiverPhone',
        ] as const
      ).find((key) => Boolean(errors[key]));
      if (firstErrorField) {
        const el = document.getElementById(`addr-field-${firstErrorField}`);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    lastSubmitRef.current = now;
    clearAddressDraft(draftKey);
    onSaveAddress(values, mode === 'edit' ? editAddressId : undefined);
  };

  const handleCancelBack = () => {
    clearAddressDraft(draftKey);
    onBack();
  };

  const handleChangeLocationClick = () => {
    saveAddressDraft(draftKey, values);
    onChangeLocation();
  };

  // Recovery view if editing a missing/deleted address ID
  if (mode === 'edit' && !existingAddress) {
    return (
      <ScrollableScreen
        id="delivery-address-missing"
        ariaLabel="Address Not Found"
        className="bg-[#FAFDF8] text-[#141F0A]"
        header={
          <header className="shrink-0 z-20 bg-white border-b border-[#EEF3E8] pt-[env(safe-area-inset-top)]">
            <div className="h-[52px] px-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="w-[38px] h-[38px] rounded-full bg-[#EFF7E4] hover:bg-[#E2F0CF] flex items-center justify-center text-[#1B4A09] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <img
                src={GREENO_HEADER_LOGO}
                alt="greenO"
                className="h-[30px] w-auto object-contain"
              />
              <span className="w-[38px]" aria-hidden="true" />
            </div>
          </header>
        }
      >
        <div className="px-5 py-12 text-center space-y-3">
          <h1 className="font-sans text-xl font-extrabold text-[#164A09]">
            Address not found
          </h1>
          <p className="text-sm text-[#4A573B]">
            This saved address could not be loaded for the active profile.
          </p>
          <button
            type="button"
            onClick={onCreateNewFromMissing ?? onBack}
            className="mt-2 h-[44px] px-6 rounded-full bg-[#2F7514] text-white text-sm font-bold cursor-pointer"
          >
            Add New Address
          </button>
        </div>
      </ScrollableScreen>
    );
  }

  const addressSectionHeading = `${values.type} Address Details`;
  const locationCityDisplay =
    values.city.trim() && values.areaLocality.trim()
      ? `${values.city.trim()} • ${values.areaLocality.trim()}`
      : values.city.trim() || demoLocation;

  const locationStatusLabel =
    values.locationSource === 'map'
      ? 'Location selected on map'
      : values.locationSource === 'manual'
      ? 'Manual city & locality entered'
      : 'Demo city • Manual address entry';

  const inputBaseClass = (hasError: boolean) =>
    `w-full min-h-[42px] rounded-[12px] bg-white border pl-9 pr-3 text-[13px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none transition-colors ${
      hasError
        ? 'border-[#C93B2B] bg-[#FFF8F7] focus:border-[#A6281F]'
        : 'border-[#DCE5D2] focus:border-[#2F7514]'
    }`;

  return (
    <ScrollableScreen
      id="delivery-address-screen"
      ariaLabel={mode === 'edit' ? 'Edit Delivery Address' : 'Enter Delivery Address'}
      scrollRef={scrollContainerRef}
      className="bg-white text-[#141F0A]"
      header={
        <header className="shrink-0 z-30 bg-white pt-[env(safe-area-inset-top)] border-b border-[#F1F5EC]">
          <div className="h-[48px] px-3 flex items-center justify-between gap-2">
            <button
              id="address-back-btn"
              type="button"
              onClick={handleCancelBack}
              aria-label="Go back"
              className="w-[38px] h-[38px] rounded-full bg-[#EFF7E4] hover:bg-[#E1F0CE] border border-[#DFECD0] flex items-center justify-center text-[#1B4A09] active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="h-[34px] flex items-center justify-center">
              {!logoImgFailed ? (
                <img
                  src={GREENO_HEADER_LOGO}
                  alt="greenO"
                  onError={() => setLogoImgFailed(true)}
                  className="h-[32px] w-auto object-contain select-none"
                />
              ) : (
                <span className="font-display text-xl font-bold text-[#2F7514]">
                  greenO
                </span>
              )}
            </div>

            <span className="w-[38px] shrink-0" aria-hidden="true" />
          </div>
        </header>
      }
      footer={
        <div className="shrink-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E6EEE0] px-3.5 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
          {hasVisibleErrors && (
            <p
              id="address-form-error-banner"
              role="alert"
              className="mb-2 text-[11.5px] font-semibold text-[#A6281F] text-center"
            >
              Please complete all required fields correctly before saving.
            </p>
          )}
          <button
            id="save-address-continue-btn"
            type="submit"
            form="greeno-delivery-address-form"
            className="w-full h-[48px] rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] hover:brightness-105 active:scale-[0.985] text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(38,101,14,0.26)] transition-all cursor-pointer"
          >
            <span>
              {mode === 'edit' ? 'Update Address & Continue' : 'Save Address & Continue'}
            </span>
            <ArrowRight className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
        </div>
      }
    >
      <form
        id="greeno-delivery-address-form"
        noValidate
        onSubmit={handleSubmit}
        className="px-3.5 pt-2 pb-5 space-y-3.5"
      >
        {/* Hero Heading + Delivery Partner Artwork sitting flush onto Selected Delivery Location card */}
        <div>
          <section className="flex items-end justify-between gap-1.5 pt-0.5">
            <div className="min-w-0 flex-1 pb-2.5">
              <h1 className="font-sans text-[19px] min-[375px]:text-[20.5px] min-[412px]:text-[22px] font-extrabold text-[#164A09] leading-[1.15] tracking-tight">
                {mode === 'edit' ? 'Edit Delivery Address' : 'Enter Delivery Address'}
              </h1>
              <p className="mt-1 text-[12px] min-[390px]:text-[12.5px] font-medium text-[#435136] leading-snug">
                Freshness delivered to your doorstep.
              </p>
            </div>

            <div className="w-[126px] min-[360px]:w-[144px] min-[390px]:w-[152px] min-[412px]:w-[162px] shrink-0 flex items-end justify-end overflow-hidden -mb-[1px] relative z-10">
              <img
                src={deliveryPartnerArtwork}
                alt="greenO delivery partner carrying fresh produce crate"
                loading="eager"
                fetchPriority="high"
                className="w-full h-auto object-contain object-right-bottom select-none block"
              />
            </div>
          </section>

          {/* Selected Delivery Location Strip */}
          <section
            aria-label="Selected Delivery Location"
            className="rounded-[16px] bg-gradient-to-r from-[#EEF7E2] to-[#E9F4DA] border border-[#DCEBC9] px-3 py-2.5 flex items-center justify-between gap-2 relative"
          >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <MapPin
              className="w-6 h-6 text-[#3E8E19] fill-[#3E8E19]/20 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#1E5D0E] leading-tight">
                Selected Delivery Location
              </p>
              <p
                id="address-selected-location"
                className="text-[14px] font-extrabold text-[#141F0A] leading-tight truncate mt-0.5"
              >
                {locationCityDisplay}
              </p>
              <p
                id="address-location-status"
                className="text-[10.5px] font-medium text-[#4D5C3F] leading-tight mt-0.5"
              >
                {locationStatusLabel}
              </p>
            </div>
          </div>

          <button
            id="address-change-location-btn"
            type="button"
            onClick={handleChangeLocationClick}
            className="h-[34px] px-3 rounded-full bg-white hover:bg-[#F5FAEE] border-[1.25px] border-[#3C8319] text-[#1A4D09] text-[12px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-transform"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Change</span>
          </button>
          </section>
        </div>

        {/* Address Type Selection */}
        <section aria-label="Address Type" className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <span className="w-[3.5px] h-4 rounded-full bg-[#3D8B18]" aria-hidden="true" />
            <h2 className="font-sans text-[14.5px] font-extrabold text-[#141F0A]">
              Address Type
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-0.5">
            {ADDRESS_TYPE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = values.type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-address-type={opt.id}
                  aria-pressed={active}
                  onClick={() => updateField('type', opt.id)}
                  className={`relative h-[44px] rounded-[12px] px-2 border flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98] ${
                    active
                      ? 'bg-[#EFF7E4] border-[1.5px] border-[#2F7514] text-[#141F0A] shadow-[0_2px_6px_rgba(47,117,20,0.12)]'
                      : 'bg-white border-[#DCE5D2] text-[#1E2C12] hover:bg-[#F8FCF3]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-2 -right-1.5 w-[18px] h-[18px] rounded-full bg-[#2F7514] text-white flex items-center justify-center ring-2 ring-white"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                    </span>
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#2F7514]' : 'text-[#3D8819]'}`}
                    aria-hidden="true"
                  />
                  <span className="text-[12.5px] font-bold truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {values.type === 'Other' && (
            <div className="pt-0.5">
              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-[#3D8819] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="addr-field-customLabel"
                  type="text"
                  value={values.customLabel}
                  onFocus={(e) => handleInputFocus(e.currentTarget)}
                  onChange={(e) => updateField('customLabel', e.target.value)}
                  placeholder="Custom label (Optional, e.g., Parents' Home)"
                  className={inputBaseClass(false)}
                />
              </div>
            </div>
          )}
        </section>

        {/* Address Details Form */}
        <section aria-label={addressSectionHeading} className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <span className="w-[3.5px] h-4 rounded-full bg-[#3D8B18]" aria-hidden="true" />
            <h2
              id="address-details-heading"
              className="font-sans text-[14.5px] font-extrabold text-[#141F0A]"
            >
              {addressSectionHeading}
            </h2>
          </div>

          <div className="space-y-2">
            {/* Flat / House No. * */}
            <div>
              <div className="relative">
                <Home
                  className="w-4 h-4 text-[#3D8819] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="addr-field-flatHouseNo"
                  type="text"
                  required
                  value={values.flatHouseNo}
                  onFocus={(e) => handleInputFocus(e.currentTarget)}
                  onBlur={() => markTouched('flatHouseNo')}
                  onChange={(e) => updateField('flatHouseNo', e.target.value)}
                  placeholder="Flat / House No. *"
                  aria-invalid={Boolean(visibleError('flatHouseNo'))}
                  className={inputBaseClass(Boolean(visibleError('flatHouseNo')))}
                />
              </div>
              {visibleError('flatHouseNo') && (
                <p className="mt-1 pl-2 text-[11px] font-medium text-[#A6281F]">
                  {visibleError('flatHouseNo')}
                </p>
              )}
            </div>

            {/* Building / Society Name (Optional) */}
            <div className="relative">
              <Building2
                className="w-4 h-4 text-[#3D8819] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="addr-field-buildingSociety"
                type="text"
                value={values.buildingSociety}
                onFocus={(e) => handleInputFocus(e.currentTarget)}
                onChange={(e) => updateField('buildingSociety', e.target.value)}
                placeholder="Building / Society Name (Optional)"
                className={inputBaseClass(false)}
              />
            </div>

            {/* Street / Road (Optional) */}
            <div className="relative">
              <Route
                className="w-4 h-4 text-[#3D8819] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="addr-field-streetRoad"
                type="text"
                value={values.streetRoad}
                onFocus={(e) => handleInputFocus(e.currentTarget)}
                onChange={(e) => updateField('streetRoad', e.target.value)}
                placeholder="Street / Road (Optional)"
                className={inputBaseClass(false)}
              />
            </div>

            {/* Area / Locality * & PIN Code * */}
            <div className="grid grid-cols-1 min-[360px]:grid-cols-[1.2fr_1fr] gap-2">
              <div className="min-w-0">
                <div className="relative">
                  <MapPin
                    className="w-4 h-4 text-[#3D8819] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="addr-field-areaLocality"
                    type="text"
                    required
                    value={values.areaLocality}
                    onFocus={(e) => handleInputFocus(e.currentTarget)}
                    onBlur={() => markTouched('areaLocality')}
                    onChange={(e) => {
                      updateField('areaLocality', e.target.value);
                      if (values.locationSource === 'demo') {
                        updateField('locationSource', 'manual');
                      }
                    }}
                    placeholder="Area / Locality *"
                    aria-invalid={Boolean(visibleError('areaLocality'))}
                    className={inputBaseClass(Boolean(visibleError('areaLocality')))}
                  />
                </div>
                {visibleError('areaLocality') && (
                  <p className="mt-1 pl-2 text-[11px] font-medium text-[#A6281F]">
                    {visibleError('areaLocality')}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <div className="relative">
                  <ScanLine
                    className="w-4 h-4 text-[#3D8819] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="addr-field-pinCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={values.pinCode}
                    onFocus={(e) => handleInputFocus(e.currentTarget)}
                    onBlur={() => markTouched('pinCode')}
                    onChange={(e) =>
                      updateField('pinCode', sanitizePinCode(e.target.value))
                    }
                    placeholder="PIN Code *"
                    aria-invalid={Boolean(visibleError('pinCode'))}
                    className={`${inputBaseClass(Boolean(visibleError('pinCode')))} tabular-nums`}
                  />
                </div>
                {visibleError('pinCode') && (
                  <p className="mt-1 pl-2 text-[11px] font-medium text-[#A6281F]">
                    {visibleError('pinCode')}
                  </p>
                )}
              </div>
            </div>

            {pinGuidance && !visibleError('pinCode') && (
              <p
                id="address-pin-guidance"
                className="pl-2 text-[10.5px] font-medium text-[#3B6B20]"
              >
                {pinGuidance}
              </p>
            )}

            {/* Nearby Landmark (Optional) */}
            <div className="relative">
              <Signpost
                className="w-4 h-4 text-[#3D8819] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="addr-field-landmark"
                type="text"
                value={values.landmark}
                onFocus={(e) => handleInputFocus(e.currentTarget)}
                onChange={(e) => updateField('landmark', e.target.value)}
                placeholder="Nearby Landmark (Optional)"
                className={inputBaseClass(false)}
              />
            </div>

            {/* Editable City, State Strip matching reference */}
            {!showCityStateEditor ? (
              <button
                id="address-city-state-strip"
                type="button"
                onClick={() => setShowCityStateEditor(true)}
                className="w-full min-h-[40px] rounded-[12px] bg-[#EEF7E2] hover:bg-[#E5F2D5] border border-[#DCEBC9] px-3 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
                  <span className="text-[12.5px] font-semibold text-[#1E330E] truncate">
                    {[values.city.trim(), values.state.trim()].filter(Boolean).join(', ') ||
                      'City, State'}
                  </span>
                </span>
                <span className="text-[11px] font-bold text-[#2F7514] shrink-0">
                  Edit
                </span>
              </button>
            ) : (
              <div className="rounded-[12px] bg-[#F3F9EB] border border-[#DCEBC9] p-2.5 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                <div>
                  <input
                    id="addr-field-city"
                    type="text"
                    required
                    value={values.city}
                    onFocus={(e) => handleInputFocus(e.currentTarget)}
                    onBlur={() => markTouched('city')}
                    onChange={(e) => {
                      updateField('city', e.target.value);
                      if (values.locationSource === 'demo') {
                        updateField('locationSource', 'manual');
                      }
                    }}
                    placeholder="City *"
                    aria-invalid={Boolean(visibleError('city'))}
                    className={`w-full min-h-[38px] rounded-[10px] bg-white border px-3 text-[12.5px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none ${
                      visibleError('city')
                        ? 'border-[#C93B2B]'
                        : 'border-[#DCE5D2] focus:border-[#2F7514]'
                    }`}
                  />
                  {visibleError('city') && (
                    <p className="mt-1 pl-1 text-[10.5px] font-medium text-[#A6281F]">
                      {visibleError('city')}
                    </p>
                  )}
                </div>

                <div>
                  <input
                    id="addr-field-state"
                    type="text"
                    required
                    value={values.state}
                    onFocus={(e) => handleInputFocus(e.currentTarget)}
                    onBlur={() => markTouched('state')}
                    onChange={(e) => {
                      updateField('state', e.target.value);
                      if (values.locationSource === 'demo') {
                        updateField('locationSource', 'manual');
                      }
                    }}
                    placeholder="State *"
                    aria-invalid={Boolean(visibleError('state'))}
                    className={`w-full min-h-[38px] rounded-[10px] bg-white border px-3 text-[12.5px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none ${
                      visibleError('state')
                        ? 'border-[#C93B2B]'
                        : 'border-[#DCE5D2] focus:border-[#2F7514]'
                    }`}
                  />
                  {visibleError('state') && (
                    <p className="mt-1 pl-1 text-[10.5px] font-medium text-[#A6281F]">
                      {visibleError('state')}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Receiver Details Section */}
        <section aria-label="Receiver Details" className="space-y-2">
          <div className="flex items-center gap-1.5">
            <span className="w-[3.5px] h-4 rounded-full bg-[#3D8B18]" aria-hidden="true" />
            <h2 className="font-sans text-[14.5px] font-extrabold text-[#141F0A]">
              Receiver Details
            </h2>
          </div>

          <label
            className={`inline-flex items-center gap-2 select-none ${
              hasAnyProfileDetails ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'
            }`}
          >
            <input
              id="addr-use-profile-checkbox"
              type="checkbox"
              disabled={!hasAnyProfileDetails}
              checked={hasAnyProfileDetails && values.useProfileDetails}
              onChange={(e) => handleToggleProfileDetails(e.target.checked)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`w-[18px] h-[18px] rounded-[5px] border-[1.5px] flex items-center justify-center transition-colors ${
                hasAnyProfileDetails && values.useProfileDetails
                  ? 'bg-[#469119] border-[#469119] text-white'
                  : 'bg-white border-[#8BA375]'
              }`}
            >
              {hasAnyProfileDetails && values.useProfileDetails && (
                <Check className="w-3 h-3 stroke-[3.2]" />
              )}
            </span>
            <span className="text-[12.5px] font-semibold text-[#1D2D10]">
              Use my profile details
            </span>
            {!hasAnyProfileDetails && (
              <span className="text-[10.5px] text-[#5F6D51]">
                {isGuest ? '(Guest — enter manually)' : '(Enter details below)'}
              </span>
            )}
          </label>

          <div className="flex flex-col min-[375px]:flex-row gap-2">
            <div className="min-w-0 min-[375px]:w-[42%] min-[375px]:shrink-0">
              <div className="relative">
                <User
                  className="w-4 h-4 text-[#3D8819] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="addr-field-receiverName"
                  type="text"
                  required
                  value={values.receiverName}
                  onFocus={(e) => handleInputFocus(e.currentTarget)}
                  onBlur={() => markTouched('receiverName')}
                  onChange={(e) => updateField('receiverName', e.target.value)}
                  placeholder="Receiver's Name *"
                  aria-invalid={Boolean(visibleError('receiverName'))}
                  className={`w-full min-h-[42px] rounded-[12px] bg-white border pl-8 pr-2 text-[12px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none transition-colors ${
                    visibleError('receiverName')
                      ? 'border-[#C93B2B] bg-[#FFF8F7] focus:border-[#A6281F]'
                      : 'border-[#DCE5D2] focus:border-[#2F7514]'
                  }`}
                />
              </div>
              {visibleError('receiverName') && (
                <p className="mt-1 pl-2 text-[11px] font-medium text-[#A6281F]">
                  {visibleError('receiverName')}
                </p>
              )}
            </div>

            <div className="min-w-0 min-[375px]:flex-1">
              <div
                className={`min-h-[42px] rounded-[12px] bg-white border flex items-center overflow-hidden transition-colors ${
                  visibleError('receiverPhone')
                    ? 'border-[#C93B2B] bg-[#FFF8F7]'
                    : 'border-[#DCE5D2] focus-within:border-[#2F7514]'
                }`}
              >
                <span className="pl-2 pr-1.5 inline-flex items-center gap-0.5 border-r border-[#E4ECDC] text-[11.5px] font-bold text-[#1A290E] shrink-0">
                  <Phone className="w-3.5 h-3.5 text-[#3D8819]" aria-hidden="true" />
                  <span>+91</span>
                </span>
                <input
                  id="addr-field-receiverPhone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={values.receiverPhone}
                  onFocus={(e) => handleInputFocus(e.currentTarget)}
                  onBlur={() => markTouched('receiverPhone')}
                  onChange={(e) => {
                    const sanitized = sanitizeIndianPhone(e.target.value);
                    setValues((prev) => ({
                      ...prev,
                      receiverPhone: sanitized,
                      useProfileDetails:
                        hasAnyProfileDetails &&
                        sanitized === sanitizeIndianPhone(profilePhone) &&
                        prev.useProfileDetails,
                    }));
                  }}
                  placeholder="Mobile Number *"
                  aria-invalid={Boolean(visibleError('receiverPhone'))}
                  className="w-full min-w-0 h-[40px] px-1.5 bg-transparent text-[12px] min-[390px]:text-[12.5px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none tabular-nums"
                />
              </div>
              {visibleError('receiverPhone') && (
                <p className="mt-1 pl-2 text-[11px] font-medium text-[#A6281F]">
                  {visibleError('receiverPhone')}
                </p>
              )}
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-[#4C5B3E] pt-0.5">
            <Info className="w-3.5 h-3.5 text-[#586A47] shrink-0" aria-hidden="true" />
            <span>Delivery partner will contact this number if required.</span>
          </p>
        </section>

        {/* Expandable Delivery Instructions Section */}
        <section
          aria-label="Delivery Instructions"
          className="rounded-[16px] bg-white border border-[#DCE6D2] shadow-[0_1px_4px_rgba(20,38,8,0.03)] overflow-hidden"
        >
          <button
            id="addr-instructions-toggle-btn"
            type="button"
            aria-expanded={showInstructions}
            onClick={() => setShowInstructions((prev) => !prev)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FAFDF8]"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <MessageSquare
                className="w-4.5 h-4.5 text-[#3D8819] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h2 className="font-sans text-[13.5px] font-extrabold text-[#164A09] leading-tight">
                  Delivery Instructions{' '}
                  <span className="font-medium text-[#526043]">(Optional)</span>
                </h2>
                <p className="text-[11px] text-[#4D5C3F] mt-0.5">
                  Help us deliver smoothly.
                </p>
              </div>
            </div>
            {showInstructions ? (
              <ChevronUp className="w-4.5 h-4.5 text-[#1F560C] shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown
                className="w-4.5 h-4.5 text-[#1F560C] shrink-0"
                aria-hidden="true"
              />
            )}
          </button>

          {showInstructions && (
            <div className="px-3.5 pb-3 pt-1 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {DELIVERY_INSTRUCTION_OPTIONS.map((opt) => {
                  const selected = values.instructions.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-instruction-chip={opt.id}
                      aria-pressed={selected}
                      onClick={() => handleToggleInstruction(opt.id)}
                      className={`h-[30px] px-2.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer active:scale-95 ${
                        selected
                          ? 'bg-gradient-to-r from-[#4E961E] to-[#26650E] border-[#26650E] text-white shadow-sm'
                          : 'bg-white border-[#8DB56D] text-[#1A4B0A] hover:bg-[#F2F8E9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                id="addr-field-customInstructions"
                rows={2}
                value={values.customInstructions}
                onFocus={(e) => handleInputFocus(e.currentTarget)}
                onChange={(e) => updateField('customInstructions', e.target.value)}
                placeholder="Add special delivery instructions (e.g., 2nd floor, use side gate, etc.)"
                className="w-full rounded-[12px] bg-[#FCFDFB] border border-[#DCE5D2] px-3 py-2 text-[12px] text-[#141F0A] placeholder:text-[#76826A] focus:outline-none focus:border-[#2F7514] resize-none"
              />
            </div>
          )}
        </section>

        {/* Set as Default Delivery Address */}
        <label className="flex items-start gap-2.5 pt-0.5 cursor-pointer select-none">
          <input
            id="addr-default-checkbox"
            type="checkbox"
            checked={values.isDefault}
            onChange={(e) => updateField('isDefault', e.target.checked)}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={`mt-0.5 w-[18px] h-[18px] rounded-[5px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
              values.isDefault
                ? 'bg-[#469119] border-[#469119] text-white'
                : 'bg-white border-[#7E9668]'
            }`}
          >
            {values.isDefault && <Check className="w-3 h-3 stroke-[3.2]" />}
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-bold text-[#141F0A] leading-tight">
              Set as default delivery address
            </span>
            <span className="block text-[11px] text-[#526043] mt-0.5">
              Use this address for your future orders.
            </span>
          </span>
        </label>
      </form>
    </ScrollableScreen>
  );
}
