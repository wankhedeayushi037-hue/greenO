import {
  CateringUploadedFile,
  QuoteDraftState,
  RegularSupplyDraftState,
  SavedDemoQuoteRequest,
  SavedDemoSupplyPlan,
  UploadedRequirementKind,
} from '../types/catering';

export const CATERING_QUOTE_DRAFT_KEY = 'greeno_catering_quote_draft_v1';
export const CATERING_SUPPLY_DRAFT_KEY = 'greeno_catering_supply_draft_v1';
export const CATERING_SAVED_QUOTES_KEY = 'greeno_catering_demo_quotes_v1';
export const CATERING_SAVED_SUPPLIES_KEY = 'greeno_catering_demo_supply_plans_v1';

export const MAX_REQUIREMENT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function getTodayLocalIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function isPastIsoDate(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  return isoDate < getTodayLocalIsoDate();
}

export function formatFileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateRequirementFile(
  file: File
): { ok: true; metadata: CateringUploadedFile } | { ok: false; error: string } {
  const lowerName = file.name.toLowerCase();
  const extMatch = lowerName.match(/\.([a-z0-9]+)$/)?.[1] ?? '';

  const isExcelExt = ['xlsx', 'xls', 'csv'].includes(extMatch);
  const isPdfExt = extMatch === 'pdf';
  const isImageExt = ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(extMatch);

  const mime = (file.type || '').toLowerCase();
  const isExcelMime =
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime === 'text/csv';
  const isPdfMime = mime === 'application/pdf';
  const isImageMime = mime.startsWith('image/');

  let kind: UploadedRequirementKind | null = null;
  if (isExcelExt || isExcelMime) kind = 'excel';
  else if (isPdfExt || isPdfMime) kind = 'pdf';
  else if (isImageExt || isImageMime) kind = 'image';

  if (!kind) {
    return {
      ok: false,
      error: 'Unsupported file format. Please choose an Excel (.xlsx, .xls, .csv), PDF, or image file.',
    };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: 'Selected file appears empty. Please select a valid file.',
    };
  }

  if (file.size > MAX_REQUIREMENT_FILE_BYTES) {
    return {
      ok: false,
      error: 'File exceeds 10 MB limit. Please choose a smaller Excel, PDF, or image file.',
    };
  }

  return {
    ok: true,
    metadata: {
      id: `reqfile_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      sizeBytes: file.size,
      sizeLabel: formatFileSizeLabel(file.size),
      mimeType: file.type || extMatch,
      kind,
      selectedAt: new Date().toISOString(),
    },
  };
}

export function getDefaultQuoteDraft(
  defaultName = '',
  defaultPhone = ''
): QuoteDraftState {
  return {
    businessType: '',
    otherBusinessType: '',
    requiredByDate: '',
    uploadedFile: null,
    manualItems: [],
    additionalRequirements: '',
    contactName: defaultName,
    contactPhone: defaultPhone,
  };
}

export function readQuoteDraft(fallbackName = '', fallbackPhone = ''): QuoteDraftState {
  try {
    const raw = window.sessionStorage.getItem(CATERING_QUOTE_DRAFT_KEY);
    if (!raw) return getDefaultQuoteDraft(fallbackName, fallbackPhone);
    const parsed = JSON.parse(raw) as Partial<QuoteDraftState>;
    return {
      ...getDefaultQuoteDraft(fallbackName, fallbackPhone),
      ...parsed,
      manualItems: Array.isArray(parsed.manualItems) ? parsed.manualItems : [],
    };
  } catch {
    return getDefaultQuoteDraft(fallbackName, fallbackPhone);
  }
}

export function saveQuoteDraft(draft: QuoteDraftState): void {
  try {
    window.sessionStorage.setItem(CATERING_QUOTE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearQuoteDraft(): void {
  try {
    window.sessionStorage.removeItem(CATERING_QUOTE_DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function saveDemoQuoteRequest(
  req: Omit<SavedDemoQuoteRequest, 'requestId' | 'createdAt' | 'isDemoOnly'>
): SavedDemoQuoteRequest {
  const saved: SavedDemoQuoteRequest = {
    ...req,
    requestId: `GQ-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
    isDemoOnly: true,
  };
  try {
    const raw = window.localStorage.getItem(CATERING_SAVED_QUOTES_KEY);
    const existing = raw ? (JSON.parse(raw) as SavedDemoQuoteRequest[]) : [];
    const next = Array.isArray(existing) ? [saved, ...existing].slice(0, 20) : [saved];
    window.localStorage.setItem(CATERING_SAVED_QUOTES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return saved;
}

export function getDefaultSupplyDraft(): RegularSupplyDraftState {
  return {
    businessType: '',
    otherBusinessType: '',
    supplyItems: [],
    uploadedFile: null,
    frequency: 'Daily',
    weeklyDays: ['Mon', 'Wed', 'Fri'],
    customIntervalDays: 2,
    customDays: [],
    preferredStartDate: '',
    preferredTimeSlot: '',
  };
}

export function readSupplyDraft(): RegularSupplyDraftState {
  try {
    const raw = window.sessionStorage.getItem(CATERING_SUPPLY_DRAFT_KEY);
    if (!raw) return getDefaultSupplyDraft();
    const parsed = JSON.parse(raw) as Partial<RegularSupplyDraftState>;
    return {
      ...getDefaultSupplyDraft(),
      ...parsed,
      supplyItems: Array.isArray(parsed.supplyItems) ? parsed.supplyItems : [],
      weeklyDays: Array.isArray(parsed.weeklyDays) ? parsed.weeklyDays : ['Mon', 'Wed', 'Fri'],
      customDays: Array.isArray(parsed.customDays) ? parsed.customDays : [],
    };
  } catch {
    return getDefaultSupplyDraft();
  }
}

export function saveSupplyDraft(draft: RegularSupplyDraftState): void {
  try {
    window.sessionStorage.setItem(CATERING_SUPPLY_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

export function clearSupplyDraft(): void {
  try {
    window.sessionStorage.removeItem(CATERING_SUPPLY_DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function saveDemoSupplyPlan(
  plan: Omit<SavedDemoSupplyPlan, 'planId' | 'createdAt' | 'isDemoOnly'>
): SavedDemoSupplyPlan {
  const saved: SavedDemoSupplyPlan = {
    ...plan,
    planId: `GS-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
    isDemoOnly: true,
  };
  try {
    const raw = window.localStorage.getItem(CATERING_SAVED_SUPPLIES_KEY);
    const existing = raw ? (JSON.parse(raw) as SavedDemoSupplyPlan[]) : [];
    const next = Array.isArray(existing) ? [saved, ...existing].slice(0, 20) : [saved];
    window.localStorage.setItem(CATERING_SAVED_SUPPLIES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return saved;
}
