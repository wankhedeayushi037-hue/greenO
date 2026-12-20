import {
  AddressFieldErrors,
  AddressFormValues,
  AddressOwnerScope,
  DELIVERY_INSTRUCTION_OPTIONS,
  DeliveryInstructionId,
  SavedAddress,
  ScopedAddressState,
} from '../types/address';

const AUTH_ADDRESS_KEY = 'greeno_addresses_auth_v1';
const GUEST_ADDRESS_KEY = 'greeno_addresses_guest_v1';
const DRAFT_PREFIX = 'greeno_address_draft_v1_';

function getStorageKey(scope: AddressOwnerScope): string {
  return scope === 'auth' ? AUTH_ADDRESS_KEY : GUEST_ADDRESS_KEY;
}

export function getEmptyScopedAddressState(): ScopedAddressState {
  return { addresses: [], selectedAddressId: null };
}

export function readScopedAddressState(scope: AddressOwnerScope): ScopedAddressState {
  try {
    const raw = window.localStorage.getItem(getStorageKey(scope));
    if (!raw) return getEmptyScopedAddressState();
    const parsed = JSON.parse(raw) as Partial<ScopedAddressState>;
    const addresses = Array.isArray(parsed.addresses)
      ? parsed.addresses.filter((a): a is SavedAddress => Boolean(a && a.id))
      : [];
    const selectedId =
      parsed.selectedAddressId && addresses.some((a) => a.id === parsed.selectedAddressId)
        ? parsed.selectedAddressId
        : addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null;
    return { addresses, selectedAddressId: selectedId };
  } catch {
    return getEmptyScopedAddressState();
  }
}

export function saveScopedAddressState(
  scope: AddressOwnerScope,
  state: ScopedAddressState
): void {
  try {
    window.localStorage.setItem(getStorageKey(scope), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAddressDisplayLabel(address: SavedAddress): string {
  if (address.type === 'Other' && address.customLabel?.trim()) {
    return address.customLabel.trim();
  }
  return address.type;
}

export function formatFullAddress(address: SavedAddress): string {
  const trimmedLandmark = (address.landmark ?? '').trim();
  const formattedLandmark = trimmedLandmark
    ? /^near\b/i.test(trimmedLandmark)
      ? trimmedLandmark
      : `Near ${trimmedLandmark}`
    : '';
  const parts = [
    address.flatHouseNo,
    address.buildingSociety,
    address.streetRoad,
    address.areaLocality,
    formattedLandmark,
    address.city && address.state
      ? `${address.city}, ${address.state}`
      : address.city || address.state,
  ]
    .map((p) => (p ?? '').trim())
    .filter(Boolean);

  const base = parts.join(', ');
  return address.pinCode ? `${base} – ${address.pinCode}` : base;
}

export function toggleDeliveryInstruction(
  current: DeliveryInstructionId[],
  toggled: DeliveryInstructionId
): DeliveryInstructionId[] {
  if (current.includes(toggled)) {
    return current.filter((id) => id !== toggled);
  }
  const option = DELIVERY_INSTRUCTION_OPTIONS.find((o) => o.id === toggled);
  const conflicts = new Set(option?.conflictsWith ?? []);
  return [...current.filter((id) => !conflicts.has(id)), toggled];
}

export function sanitizePinCode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function sanitizeIndianPhone(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 10);
}

export function validateAddressForm(values: AddressFormValues): AddressFieldErrors {
  const errors: AddressFieldErrors = {};

  if (!values.flatHouseNo.trim()) {
    errors.flatHouseNo = 'Please enter Flat / House Number.';
  }

  if (!values.areaLocality.trim()) {
    errors.areaLocality = 'Please enter Area / Locality.';
  }

  const cleanPin = values.pinCode.trim();
  if (!cleanPin) {
    errors.pinCode = 'Please enter a 6-digit PIN code.';
  } else if (!/^\d{6}$/.test(cleanPin)) {
    errors.pinCode = 'PIN code must be exactly 6 numeric digits.';
  }

  if (!values.city.trim()) {
    errors.city = 'Please enter City.';
  }

  if (!values.state.trim()) {
    errors.state = 'Please enter State.';
  }

  const cleanName = values.receiverName.trim();
  if (!cleanName) {
    errors.receiverName = "Please enter the receiver's name.";
  } else if (cleanName.length < 2) {
    errors.receiverName = 'Name must be at least 2 characters.';
  }

  const cleanPhone = sanitizeIndianPhone(values.receiverPhone);
  if (!cleanPhone) {
    errors.receiverPhone = 'Please enter a 10-digit mobile number.';
  } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    errors.receiverPhone = 'Enter a valid 10-digit Indian mobile number.';
  }

  return errors;
}

/**
 * Clearly marked development sample PIN guidance.
 * Never claims confirmed delivery serviceability without the real backend serviceability API.
 */
export function getSamplePinGuidance(pinCode: string): string | null {
  const clean = sanitizePinCode(pinCode);
  if (clean.length !== 6) return null;
  if (/^4400\d{2}$/.test(clean)) {
    return 'Sample Nagpur zone PIN format valid • live serviceability pending launch.';
  }
  return 'Valid 6-digit PIN format • delivery availability checked at live launch.';
}

export function isAddressValid(address: SavedAddress | null | undefined): boolean {
  if (!address) return false;
  return (
    Boolean(address.flatHouseNo.trim()) &&
    Boolean(address.areaLocality.trim()) &&
    /^\d{6}$/.test(address.pinCode.trim()) &&
    Boolean(address.city.trim()) &&
    Boolean(address.state.trim()) &&
    Boolean(address.receiverName.trim()) &&
    /^[6-9]\d{9}$/.test(sanitizeIndianPhone(address.receiverPhone))
  );
}

export function upsertScopedAddress(
  state: ScopedAddressState,
  scope: AddressOwnerScope,
  values: AddressFormValues,
  editId?: string
): { nextState: ScopedAddressState; saved: SavedAddress } {
  const now = new Date().toISOString();
  const existing = editId ? state.addresses.find((a) => a.id === editId) : undefined;
  const shouldBeDefault =
    values.isDefault || state.addresses.length === 0 || existing?.isDefault === true;

  const saved: SavedAddress = {
    id: existing?.id ?? `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ownerScope: scope,
    type: values.type,
    customLabel:
      values.type === 'Other' && values.customLabel.trim()
        ? values.customLabel.trim()
        : undefined,
    flatHouseNo: values.flatHouseNo.trim(),
    buildingSociety: values.buildingSociety.trim() || undefined,
    streetRoad: values.streetRoad.trim() || undefined,
    areaLocality: values.areaLocality.trim(),
    pinCode: sanitizePinCode(values.pinCode),
    landmark: values.landmark.trim() || undefined,
    city: values.city.trim(),
    state: values.state.trim(),
    locationVerified: values.locationSource === 'map',
    locationSource: values.locationSource,
    receiverName: values.receiverName.trim(),
    countryCode: '+91',
    receiverPhone: sanitizeIndianPhone(values.receiverPhone),
    instructions: values.instructions,
    customInstructions: values.customInstructions.trim() || undefined,
    isDefault: shouldBeDefault,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  let nextAddresses: SavedAddress[];
  if (existing) {
    nextAddresses = state.addresses.map((a) => {
      if (a.id === existing.id) return saved;
      return shouldBeDefault ? { ...a, isDefault: false } : a;
    });
  } else {
    const baseList = shouldBeDefault
      ? state.addresses.map((a) => ({ ...a, isDefault: false }))
      : [...state.addresses];
    nextAddresses = [saved, ...baseList];
  }

  return {
    saved,
    nextState: {
      addresses: nextAddresses,
      selectedAddressId: saved.id,
    },
  };
}

export function readAddressDraft(draftKey: string): AddressFormValues | null {
  try {
    const raw = window.sessionStorage.getItem(`${DRAFT_PREFIX}${draftKey}`);
    if (!raw) return null;
    return JSON.parse(raw) as AddressFormValues;
  } catch {
    return null;
  }
}

export function saveAddressDraft(draftKey: string, values: AddressFormValues): void {
  try {
    window.sessionStorage.setItem(`${DRAFT_PREFIX}${draftKey}`, JSON.stringify(values));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAddressDraft(draftKey: string): void {
  try {
    window.sessionStorage.removeItem(`${DRAFT_PREFIX}${draftKey}`);
  } catch {
    // Ignore storage errors
  }
}
