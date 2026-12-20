/**
 * Centralized greenO Customer Support Configuration
 *
 * Configure official support contact details via Vite environment variables:
 * - VITE_SUPPORT_WHATSAPP_NUMBER (international format, e.g. 91XXXXXXXXXX)
 * - VITE_SUPPORT_CALL_NUMBER (dialable international or national format)
 * - VITE_SUPPORT_OPERATING_DAYS (e.g. "Mon – Sun")
 * - VITE_SUPPORT_BUSINESS_HOURS (e.g. "8:00 AM – 8:00 PM")
 *
 * NOTE: Never hardcode placeholder/random phone numbers or invent business hours.
 * When a support channel number is left blank/unconfigured, UI surfaces display
 * "Customer support is currently unavailable".
 */

export interface CustomerSupportConfig {
  whatsappNumber: string;
  callNumber: string;
  operatingDays: string;
  businessHours: string;
  defaultWhatsAppMessage: string;
  timeZone: 'Asia/Kolkata';
}

export const DEFAULT_WHATSAPP_SUPPORT_MESSAGE = 'Hi greenO! I need your assistance.';
export const SUPPORT_TIME_ZONE = 'Asia/Kolkata' as const;

function readEnvString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export const CUSTOMER_SUPPORT_CONFIG: CustomerSupportConfig = {
  whatsappNumber: readEnvString(import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER),
  callNumber: readEnvString(import.meta.env.VITE_SUPPORT_CALL_NUMBER),
  operatingDays: readEnvString(import.meta.env.VITE_SUPPORT_OPERATING_DAYS),
  businessHours: readEnvString(import.meta.env.VITE_SUPPORT_BUSINESS_HOURS),
  defaultWhatsAppMessage: DEFAULT_WHATSAPP_SUPPORT_MESSAGE,
  timeZone: SUPPORT_TIME_ZONE,
};

/**
 * Runtime test helper for overriding support config safely in automated verification
 * without shipping hardcoded phone numbers in production bundles.
 */
function getActiveRuntimeOverride(): Partial<CustomerSupportConfig> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem('greeno_support_config_override');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as Partial<CustomerSupportConfig>;
  } catch {
    return null;
  }
}

export function getCustomerSupportConfig(
  override?: Partial<CustomerSupportConfig>
): CustomerSupportConfig {
  const runtimeOverride = getActiveRuntimeOverride();
  return {
    ...CUSTOMER_SUPPORT_CONFIG,
    ...(runtimeOverride ?? {}),
    ...(override ?? {}),
    defaultWhatsAppMessage:
      override?.defaultWhatsAppMessage?.trim() ||
      runtimeOverride?.defaultWhatsAppMessage?.trim() ||
      CUSTOMER_SUPPORT_CONFIG.defaultWhatsAppMessage,
    timeZone: SUPPORT_TIME_ZONE,
  };
}

/**
 * Normalizes a WhatsApp Business number to international digits only for wa.me links.
 * Returns empty string if unconfigured or invalid.
 */
export function normalizeWhatsAppDigits(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return '';
  return digits;
}

/**
 * Normalizes a calling number for `tel:` links while preserving a leading `+`.
 * Returns empty string if unconfigured or invalid.
 */
export function normalizeTelNumber(rawNumber: string): string {
  const trimmed = rawNumber.trim();
  if (!trimmed) return '';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function isWhatsAppSupportConfigured(
  config: CustomerSupportConfig = getCustomerSupportConfig()
): boolean {
  return normalizeWhatsAppDigits(config.whatsappNumber).length > 0;
}

export function isCallSupportConfigured(
  config: CustomerSupportConfig = getCustomerSupportConfig()
): boolean {
  return normalizeTelNumber(config.callNumber).length > 0;
}

export function buildWhatsAppSupportUrl(
  config: CustomerSupportConfig = getCustomerSupportConfig()
): string | null {
  const digits = normalizeWhatsAppDigits(config.whatsappNumber);
  if (!digits) return null;
  const encodedText = encodeURIComponent(config.defaultWhatsAppMessage);
  return `https://wa.me/${digits}?text=${encodedText}`;
}

export function buildTelSupportUrl(
  config: CustomerSupportConfig = getCustomerSupportConfig()
): string | null {
  const tel = normalizeTelNumber(config.callNumber);
  if (!tel) return null;
  return `tel:${tel}`;
}

export function formatSupportNumberDisplay(
  config: CustomerSupportConfig = getCustomerSupportConfig()
): string {
  const raw = config.callNumber.trim();
  if (!raw) return '';
  return raw;
}

export function formatBusinessSchedule(
  config: CustomerSupportConfig = getCustomerSupportConfig()
): string | null {
  const days = config.operatingDays.trim();
  const hours = config.businessHours.trim();
  if (!days && !hours) return null;
  if (days && hours) return `${days} · ${hours}`;
  return days || hours;
}
