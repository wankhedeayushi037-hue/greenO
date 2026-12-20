import { BulkUnitKey } from './bulkOrder';

export type BusinessTypeOption =
  | 'Caterer'
  | 'Restaurant'
  | 'Hotel'
  | 'Cloud Kitchen'
  | 'Canteen or Mess'
  | 'Event Organizer'
  | 'Other';

export const BUSINESS_TYPE_OPTIONS: readonly BusinessTypeOption[] = [
  'Caterer',
  'Restaurant',
  'Hotel',
  'Cloud Kitchen',
  'Canteen or Mess',
  'Event Organizer',
  'Other',
] as const;

export type UploadedRequirementKind = 'excel' | 'pdf' | 'image';

export interface CateringUploadedFile {
  id: string;
  name: string;
  sizeBytes: number;
  sizeLabel: string;
  mimeType: string;
  kind: UploadedRequirementKind;
  selectedAt: string;
}

export type QuoteManualUnit = 'kg' | 'packs' | 'crates' | 'bunches' | 'bouquets' | 'pieces' | 'dozen';

export const QUOTE_MANUAL_UNITS: readonly QuoteManualUnit[] = [
  'kg',
  'packs',
  'crates',
  'bunches',
  'bouquets',
  'dozen',
  'pieces',
] as const;

export interface QuoteManualItem {
  id: string;
  productName: string;
  quantity: number;
  unit: QuoteManualUnit;
  notes?: string;
}

export interface QuoteDraftState {
  businessType: BusinessTypeOption | '';
  otherBusinessType: string;
  requiredByDate: string;
  uploadedFile: CateringUploadedFile | null;
  manualItems: QuoteManualItem[];
  additionalRequirements: string;
  contactName: string;
  contactPhone: string;
}

export interface SavedDemoQuoteRequest {
  requestId: string;
  createdAt: string;
  deliveryLocation: string;
  businessType: string;
  requiredByDate: string;
  uploadedFile: CateringUploadedFile | null;
  manualItems: QuoteManualItem[];
  additionalRequirements: string;
  contactName: string;
  contactPhone: string;
  isDemoOnly: true;
}

export type SupplyFrequency = 'Daily' | 'Weekly' | 'Custom';

export type WeekdayShort = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const WEEKDAYS_SHORT: readonly WeekdayShort[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
] as const;

export const SUPPLY_TIME_SLOTS = [
  '6:00 AM – 8:00 AM (Early Morning)',
  '8:00 AM – 10:00 AM (Morning)',
  '10:00 AM – 1:00 PM (Midday)',
  '4:00 PM – 7:00 PM (Evening)',
] as const;

export interface SupplyListItem {
  bulkId: string;
  productId: string;
  displayName: string;
  quantity: number;
  unit: BulkUnitKey;
  unitShort: string;
  unitPlural: string;
}

export interface RegularSupplyDraftState {
  businessType: BusinessTypeOption | '';
  otherBusinessType: string;
  supplyItems: SupplyListItem[];
  uploadedFile: CateringUploadedFile | null;
  frequency: SupplyFrequency;
  weeklyDays: WeekdayShort[];
  customIntervalDays: number;
  customDays: WeekdayShort[];
  preferredStartDate: string;
  preferredTimeSlot: string;
}

export interface SavedDemoSupplyPlan {
  planId: string;
  createdAt: string;
  deliveryLocation: string;
  businessType: string;
  supplyItems: SupplyListItem[];
  uploadedFile: CateringUploadedFile | null;
  frequency: SupplyFrequency;
  weeklyDays: WeekdayShort[];
  customIntervalDays: number;
  customDays: WeekdayShort[];
  preferredStartDate: string;
  preferredTimeSlot: string;
  isDemoOnly: true;
}
