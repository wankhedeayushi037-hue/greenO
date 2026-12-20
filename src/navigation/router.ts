import { ProductCategory } from '../types/grocery';

export type AppRoute =
  | 'splash'
  | 'landing'
  | 'login'
  | 'otp'
  | 'shop'
  | 'search'
  | 'location'
  | 'categories'
  | 'basket-builder'
  | 'catering'
  | 'catering-bulk-order'
  | 'catering-request-quote'
  | 'catering-regular-supply'
  | 'bulk-order'
  | 'bulk-offers'
  | 'orders'
  | 'account'
  | 'notifications'
  | 'menu'
  | 'product'
  | 'order-confirmed'
  | 'address-new'
  | 'address-edit'
  | 'order-details'
  | 'order-help'
  | 'checkout';

export const ROUTE_PATHS: Record<AppRoute, string> = {
  splash: '/splash',
  landing: '/landing',
  login: '/login',
  otp: '/otp',
  shop: '/shop',
  search: '/search',
  location: '/location',
  categories: '/categories',
  'basket-builder': '/build-basket',
  catering: '/catering',
  'catering-bulk-order': '/catering/bulk-order',
  'catering-request-quote': '/catering/request-quote',
  'catering-regular-supply': '/catering/regular-supply',
  'bulk-order': '/bulk-order',
  'bulk-offers': '/bulk-offers',
  orders: '/orders',
  account: '/account',
  notifications: '/notifications',
  menu: '/menu',
  product: '/product',
  'order-confirmed': '/order-confirmed',
  'address-new': '/address/new',
  'address-edit': '/address',
  'order-details': '/orders',
  'order-help': '/orders',
  checkout: '/checkout',
};

export function getAddressEditPath(addressId: string): string {
  return `/address/${encodeURIComponent(addressId)}/edit`;
}

export function parseAddressEditIdFromPath(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, '');
  const match = normalized.match(/^\/address\/([^/]+)\/edit$/);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function getOrderDetailsPath(orderId: string): string {
  return `/orders/${encodeURIComponent(orderId)}`;
}

export function parseOrderIdFromPath(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, '');
  const match = normalized.match(/^\/orders\/([^/]+)$/);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function getOrderHelpPath(orderId: string): string {
  return `/orders/${encodeURIComponent(orderId)}/help`;
}

export function parseOrderHelpIdFromPath(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, '');
  const match = normalized.match(/^\/orders\/([^/]+)\/help$/);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function getProductPath(productId: string): string {
  return `/product/${encodeURIComponent(productId)}`;
}

export function parseProductIdFromPath(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, '');
  const match = normalized.match(/^\/product\/([^/]+)$/);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export const CATEGORY_SLUGS: Record<ProductCategory, string> = {
  All: 'all',
  Fruits: 'fruits',
  Vegetables: 'vegetables',
  'Cut Veg': 'cut-veg',
  Flowers: 'flowers',
};

export function getCategoryPath(category: ProductCategory): string {
  return `/categories/${CATEGORY_SLUGS[category]}`;
}

export function parseCategoryFromPath(pathname: string): ProductCategory | null {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  switch (normalized) {
    case '/categories':
    case '/categories/all':
      return 'All';
    case '/categories/fruits':
      return 'Fruits';
    case '/categories/vegetables':
      return 'Vegetables';
    case '/categories/cut-veg':
      return 'Cut Veg';
    case '/categories/flowers':
      return 'Flowers';
    default:
      return null;
  }
}

export interface SearchRouteParams {
  query: string;
  category?: ProductCategory;
}

export function getSearchPath(
  query?: string,
  category?: ProductCategory
): string {
  const params = new URLSearchParams();
  const trimmed = query?.trim() ?? '';
  if (trimmed) {
    params.set('q', trimmed);
  }
  if (category && category !== 'All') {
    params.set('category', category);
  }
  const qs = params.toString();
  return qs ? `/search?${qs}` : '/search';
}

export function parseSearchParamsFromLocation(
  search: string = window.location.search
): SearchRouteParams {
  const params = new URLSearchParams(search);
  const query = params.get('q') ?? '';
  const rawCategory = params.get('category');
  const validCategories: ProductCategory[] = [
    'All',
    'Fruits',
    'Vegetables',
    'Cut Veg',
    'Flowers',
  ];
  const category = validCategories.includes(rawCategory as ProductCategory)
    ? (rawCategory as ProductCategory)
    : undefined;
  return { query, category };
}

export const IS_DEV_DEMO_MODE =
  import.meta.env.DEV ||
  import.meta.env.VITE_DEMO_MODE === 'true';
export const DEFAULT_DEV_COUNTRY_CODE = '+91';
export const DEFAULT_DEV_MOBILE_NUMBER = '7030429119';
export const DEFAULT_DEV_TEST_OTP = '123456';
export const DEFAULT_DEMO_LOCATION = 'Nagpur';

const SPLASH_SESSION_KEY = 'greeno_splash_completed';
const AUTH_STORAGE_KEY = 'greeno_auth_session_v1';
const GUEST_SESSION_KEY = 'greeno_guest_session_v1';
const DEMO_VERIFIED_SESSION_KEY = 'greeno_demo_verified_session_v1';
const PENDING_PHONE_KEY = 'greeno_pending_phone_v1';
const DEV_MOCK_OTP_KEY = 'greeno_dev_mock_otp_v1';
const DEMO_LOCATION_KEY = 'greeno_demo_location_v1';

// In-memory launch guard: false on every fresh page/app launch, true once splash finishes
// so internal navigation, Start Shopping clicks, and Back navigation never replay splash.
let splashCompletedThisLaunch = false;

export interface AuthSession {
  authenticated: boolean;
  userLabel?: string;
  locationLabel?: string;
}

export interface GuestSession {
  isGuest: boolean;
  startedAt: string;
}

export interface DemoVerifiedSession {
  verified: boolean;
  phone: string;
  verifiedAt: string;
  isDemoOnly: true;
}

export interface DevMockOtpState {
  countryCode: '+91';
  phoneNumber: string;
  devOnlyMockOtp: string;
  issuedAt: string;
  isDevMockOnly: true;
}

export function readAuthSession(): AuthSession {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { authenticated: false };
    const parsed = JSON.parse(raw) as AuthSession;
    return { ...parsed, authenticated: Boolean(parsed?.authenticated) };
  } catch {
    return { authenticated: false };
  }
}

export function readDemoLocation(): string {
  try {
    const stored = window.localStorage.getItem(DEMO_LOCATION_KEY);
    return stored && stored.trim() ? stored.trim() : DEFAULT_DEMO_LOCATION;
  } catch {
    return DEFAULT_DEMO_LOCATION;
  }
}

export function saveDemoLocation(label: string): void {
  try {
    window.localStorage.setItem(
      DEMO_LOCATION_KEY,
      label.trim() || DEFAULT_DEMO_LOCATION
    );
  } catch {
    // Ignore storage errors
  }
}

export function readGuestSession(): GuestSession | null {
  try {
    const raw = window.sessionStorage.getItem(GUEST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSession;
    return parsed?.isGuest ? parsed : null;
  } catch {
    return null;
  }
}

export function startGuestSession(): GuestSession {
  const session: GuestSession = {
    isGuest: true,
    startedAt: new Date().toISOString(),
  };
  try {
    window.sessionStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
  return session;
}

export function clearGuestSession(): void {
  try {
    window.sessionStorage.removeItem(GUEST_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function readDemoVerifiedSession(): DemoVerifiedSession | null {
  if (!IS_DEV_DEMO_MODE) return null;
  try {
    const raw = window.sessionStorage.getItem(DEMO_VERIFIED_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoVerifiedSession;
    return parsed?.verified ? parsed : null;
  } catch {
    return null;
  }
}

export function readPendingPhoneNumber(): string {
  try {
    const stored = window.sessionStorage.getItem(PENDING_PHONE_KEY);
    if (stored !== null) {
      return stored;
    }
    return IS_DEV_DEMO_MODE ? DEFAULT_DEV_MOBILE_NUMBER : '';
  } catch {
    return IS_DEV_DEMO_MODE ? DEFAULT_DEV_MOBILE_NUMBER : '';
  }
}

export function savePendingPhoneNumber(digits: string): void {
  try {
    window.sessionStorage.setItem(PENDING_PHONE_KEY, digits);
  } catch {
    // Ignore storage errors
  }
}

export function formatMaskedIndianNumber(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(0, 10);
  if (clean.length < 6) {
    return `+91 ${clean}`;
  }
  return `+91 ${clean.slice(0, 2)}XXXX${clean.slice(-4)}`;
}

/**
 * Development/demo-only mock OTP generator.
 * Never enabled in production builds and never sends real SMS.
 */
export function issueDevMockOtp(phoneDigits: string): DevMockOtpState | null {
  if (!IS_DEV_DEMO_MODE) {
    return null;
  }
  const state: DevMockOtpState = {
    countryCode: DEFAULT_DEV_COUNTRY_CODE,
    phoneNumber: phoneDigits,
    devOnlyMockOtp: DEFAULT_DEV_TEST_OTP,
    issuedAt: new Date().toISOString(),
    isDevMockOnly: true,
  };
  try {
    window.sessionStorage.setItem(DEV_MOCK_OTP_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
  return state;
}

export function readDevMockOtp(): DevMockOtpState | null {
  if (!IS_DEV_DEMO_MODE) return null;
  try {
    const raw = window.sessionStorage.getItem(DEV_MOCK_OTP_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DevMockOtpState;
  } catch {
    return null;
  }
}

/**
 * Verifies the entered 6-digit OTP strictly in development/demo mode.
 * Hardcoded OTP verification is explicitly disabled when import.meta.env.DEV is false.
 */
export function verifyDevMockOtp(
  enteredOtp: string,
  phoneDigits: string
): { ok: true; session: DemoVerifiedSession } | { ok: false; error: string } {

  if (!IS_DEV_DEMO_MODE) {
    return {
      ok: false,
      error: 'Demo authentication is disabled.',
    };
  }

  // Accept any valid 6-digit OTP in demo mode
  if (!/^\d{6}$/.test(enteredOtp)) {
    return {
      ok: false,
      error: 'Please enter all 6 digits.',
    };
  }

  const session: DemoVerifiedSession = {
    verified: true,
    phone: `+91 ${phoneDigits}`,
    verifiedAt: new Date().toISOString(),
    isDemoOnly: true,
  };

  try {
    window.sessionStorage.setItem(
      DEMO_VERIFIED_SESSION_KEY,
      JSON.stringify(session)
    );
  } catch {
    // Ignore storage errors
  }

  return { ok: true, session };
}

export function isSplashCompletedThisLaunch(): boolean {
  return splashCompletedThisLaunch;
}

function isSplashCompletedInSession(): boolean {
  try {
    return window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSplashCompleted(): void {
  splashCompletedThisLaunch = true;
  try {
    window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
  } catch {
    // Ignore storage restriction errors
  }
}

export function parseRouteFromPath(pathname: string): AppRoute | null {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  switch (normalized) {
    case '/splash':
      return 'splash';
    case '/landing':
      return 'landing';
    case '/login':
      return 'login';
    case '/otp':
      return 'otp';
    case '/shop':
      return 'shop';
    case '/search':
      return 'search';
    case '/location':
      return 'location';
    case '/categories':
    case '/categories/all':
    case '/categories/fruits':
    case '/categories/vegetables':
    case '/categories/cut-veg':
    case '/categories/flowers':
      return 'categories';
    case '/build-basket':
      return 'basket-builder';
    case '/catering':
      return 'catering';
    case '/catering/bulk-order':
      return 'catering-bulk-order';
    case '/catering/request-quote':
      return 'catering-request-quote';
    case '/catering/regular-supply':
      return 'catering-regular-supply';
    case '/bulk-order':
      return 'bulk-order';
    case '/bulk-offers':
      return 'bulk-offers';
    case '/orders':
      return 'orders';
    case '/account':
      return 'account';
    case '/notifications':
      return 'notifications';
    case '/menu':
      return 'menu';
    case '/order-confirmed':
      return 'order-confirmed';
    case '/address/new':
      return 'address-new';
    case '/checkout':
      return 'checkout';
    default:
      if (parseOrderHelpIdFromPath(normalized)) {
        return 'order-help';
      }
      if (parseOrderIdFromPath(normalized)) {
        return 'order-details';
      }
      if (parseAddressEditIdFromPath(normalized)) {
        return 'address-edit';
      }
      if (parseProductIdFromPath(normalized)) {
        return 'product';
      }
      return null;
  }
}

export type PreparedSubRoute = Exclude<
  AppRoute,
  | 'splash'
  | 'landing'
  | 'login'
  | 'otp'
  | 'shop'
  | 'search'
  | 'product'
  | 'order-confirmed'
  | 'address-new'
  | 'address-edit'
  | 'bulk-order'
  | 'catering'
  | 'catering-bulk-order'
  | 'catering-request-quote'
  | 'catering-regular-supply'
  | 'notifications'
  | 'orders'
  | 'order-details'
  | 'order-help'
>;

export function isPreparedSubRoute(
  route: AppRoute | null
): route is PreparedSubRoute {
  return (
    route === 'location' ||
    route === 'categories' ||
    route === 'basket-builder' ||
    route === 'bulk-offers' ||
    route === 'account' ||
    route === 'menu' ||
    route === 'checkout'
  );
}

/**
 * Target route immediately after the splash animation completes:
 * - Returning authenticated customers go directly to /shop.
 * - New/unauthenticated customers go to /landing.
 */
export function getPostSplashRoute(): Exclude<AppRoute, 'splash'> {
  return readAuthSession().authenticated ? 'shop' : 'landing';
}

/**
 * Resolves the initial route on application launch:
 * - Fresh launches (root '/', '/splash', '/landing', or a new session) ALWAYS show Splash first.
 * - Mid-flow refreshes on deep routes stay on that route if splash already completed in session.
 */
export function resolveInitialRoute(): AppRoute {
  const currentPathRoute = parseRouteFromPath(window.location.pathname);
  const sessionDone = isSplashCompletedInSession();

  const isDeepRoute =
    currentPathRoute === 'login' ||
    currentPathRoute === 'otp' ||
    currentPathRoute === 'shop' ||
    currentPathRoute === 'search' ||
    currentPathRoute === 'product' ||
    currentPathRoute === 'order-confirmed' ||
    currentPathRoute === 'address-new' ||
    currentPathRoute === 'address-edit' ||
    currentPathRoute === 'bulk-order' ||
    currentPathRoute === 'catering' ||
    currentPathRoute === 'catering-bulk-order' ||
    currentPathRoute === 'catering-request-quote' ||
    currentPathRoute === 'catering-regular-supply' ||
    currentPathRoute === 'notifications' ||
    currentPathRoute === 'order-details' ||
    currentPathRoute === 'order-help' ||
    isPreparedSubRoute(currentPathRoute);

  if (sessionDone && isDeepRoute && currentPathRoute) {
    splashCompletedThisLaunch = true;
    return currentPathRoute;
  }

  // Fresh application launch (including dev preview refreshes at '/' or '/landing')
  splashCompletedThisLaunch = false;
  if (window.location.pathname !== ROUTE_PATHS.splash) {
    window.history.replaceState({ route: 'splash' }, '', ROUTE_PATHS.splash);
  }
  return 'splash';
}

export function replaceRoute(
  route: AppRoute,
  categoryFilter?: ProductCategory,
  productId?: string,
  addressId?: string,
  searchParams?: SearchRouteParams,
  orderId?: string
): void {
  const targetPath =
    route === 'categories'
      ? getCategoryPath(categoryFilter ?? 'All')
      : route === 'search'
      ? getSearchPath(searchParams?.query, searchParams?.category)
      : route === 'product' && productId
      ? getProductPath(productId)
      : route === 'order-help' && orderId
      ? getOrderHelpPath(orderId)
      : route === 'order-details' && orderId
      ? getOrderDetailsPath(orderId)
      : route === 'address-edit' && addressId
      ? getAddressEditPath(addressId)
      : ROUTE_PATHS[route];
  const currentFullPath = `${window.location.pathname}${window.location.search}`;
  if (currentFullPath !== targetPath) {
    window.history.replaceState(
      { route, categoryFilter, productId, addressId, searchParams, orderId },
      '',
      targetPath
    );
  }
}

export function pushRoute(
  route: AppRoute,
  categoryFilter?: ProductCategory,
  productId?: string,
  addressId?: string,
  searchParams?: SearchRouteParams,
  orderId?: string
): void {
  if (route === 'splash') return;
  const targetPath =
    route === 'categories'
      ? getCategoryPath(categoryFilter ?? 'All')
      : route === 'search'
      ? getSearchPath(searchParams?.query, searchParams?.category)
      : route === 'product' && productId
      ? getProductPath(productId)
      : route === 'order-help' && orderId
      ? getOrderHelpPath(orderId)
      : route === 'order-details' && orderId
      ? getOrderDetailsPath(orderId)
      : route === 'address-edit' && addressId
      ? getAddressEditPath(addressId)
      : ROUTE_PATHS[route];
  const currentFullPath = `${window.location.pathname}${window.location.search}`;
  if (currentFullPath !== targetPath) {
    window.history.pushState(
      { route, categoryFilter, productId, addressId, searchParams, orderId },
      '',
      targetPath
    );
  }
}
