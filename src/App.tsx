/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuildYourBasketPage } from './components/BuildYourBasketPage';
import { BulkOrderPage } from './components/BulkOrderPage';
import { CateringBulkOrderPage } from './components/catering/CateringBulkOrderPage';
import { CateringRegularSupplyPage } from './components/catering/CateringRegularSupplyPage';
import { CateringRequestQuotePage } from './components/catering/CateringRequestQuotePage';
import { CateringSolutionsPage } from './components/catering/CateringSolutionsPage';
import { DeliveryAddressPage } from './components/DeliveryAddressPage';
import { LandingPage } from './components/LandingPage';
import { CategoryPage, CategoryViewSnapshot } from './components/CategoryPage';
import { MobileAppShell } from './components/layout/MobileLayout';
import { LoginSignupScreen } from './components/LoginSignupScreen';
import { NotificationsPage } from './components/NotificationsPage';
import { OrderConfirmedScreen } from './components/OrderConfirmedScreen';
import { OrderDetailsPage } from './components/OrderDetailsPage';
import { OrderHelpPage } from './components/OrderHelpPage';
import { OrdersPage } from './components/OrdersPage';
import { OtpVerificationScreen } from './components/OtpVerificationScreen';
import { PendingRouteView } from './components/PendingRouteView';
import { ProductDetailsPage } from './components/ProductDetailsPage';
import {
  SearchResultsPage,
  SearchViewSnapshot,
} from './components/SearchResultsPage';
import { SplashScreen } from './components/SplashScreen';
import { Storefront } from './components/Storefront';
import { AddressProvider } from './context/AddressContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { GROCERY_PRODUCTS } from './data/products';
import {
  AppRoute,
  clearGuestSession,
  DemoVerifiedSession,
  getPostSplashRoute,
  GuestSession,
  isPreparedSubRoute,
  isSplashCompletedThisLaunch,
  issueDevMockOtp,
  markSplashCompleted,
  parseAddressEditIdFromPath,
  parseCategoryFromPath,
  parseOrderHelpIdFromPath,
  parseOrderIdFromPath,
  parseProductIdFromPath,
  parseRouteFromPath,
  parseSearchParamsFromLocation,
  pushRoute,
  readAuthSession,
  readDemoLocation,
  readDemoVerifiedSession,
  readGuestSession,
  readPendingPhoneNumber,
  replaceRoute,
  resolveInitialRoute,
  saveDemoLocation,
  savePendingPhoneNumber,
  startGuestSession,
  verifyDevMockOtp,
} from './navigation/router';
import {
  AddressFormValues,
  AddressOwnerScope,
  AddressReturnTarget,
  ScopedAddressState,
} from './types/address';
import { BulkDraftEntry } from './types/bulkOrder';
import { CartItem, ProductCategory } from './types/grocery';
import {
  isAddressValid,
  readScopedAddressState,
  sanitizeIndianPhone,
  saveScopedAddressState,
  upsertScopedAddress,
} from './utils/addressStorage';
import { preloadLoginImage, preloadOtpImage } from './utils/assetPreloader';
import {
  BASKET_STORAGE_KEY,
  BasketBuilderState,
  BasketItemEntry,
  createSampleDevOrder,
  getDefaultBasketState,
  mergeBasketIntoCart,
} from './utils/basketEngine';
import {
  BULK_DRAFT_STORAGE_KEY,
  mergeBulkDraftIntoCart,
} from './utils/bulkPricingEngine';

const CART_STORAGE_KEY = 'greeno_cart_v1';
const FAVORITES_STORAGE_KEY = 'greeno_favorites_v1';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => resolveInitialRoute());
  const [pendingMobileNumber, setPendingMobileNumber] = useState<string>(() =>
    readPendingPhoneNumber()
  );
  const [demoLocation, setDemoLocation] = useState<string>(() => readDemoLocation());
  const [selectedRouteCategory, setSelectedRouteCategory] = useState<ProductCategory>(
    () => parseCategoryFromPath(window.location.pathname) ?? 'All'
  );
  const [selectedSearchQuery, setSelectedSearchQuery] = useState<string>(
    () => parseSearchParamsFromLocation().query
  );
  const [selectedSearchCategory, setSelectedSearchCategory] = useState<ProductCategory>(
    () => parseSearchParamsFromLocation().category ?? 'All'
  );
  const [selectedProductId, setSelectedProductId] = useState<string>(
    () => parseProductIdFromPath(window.location.pathname) ?? ''
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    () =>
      parseOrderHelpIdFromPath(window.location.pathname) ??
      parseOrderIdFromPath(window.location.pathname) ??
      ''
  );
  const [editingAddressId, setEditingAddressId] = useState<string>(
    () => parseAddressEditIdFromPath(window.location.pathname) ?? ''
  );
  const [addressReturnTarget, setAddressReturnTarget] =
    useState<AddressReturnTarget>('checkout');
  const [demoVerifiedSession, setDemoVerifiedSession] =
    useState<DemoVerifiedSession | null>(() => readDemoVerifiedSession());
  const [guestSession, setGuestSession] = useState<GuestSession | null>(() =>
    readGuestSession()
  );

  const handleOpenOrderDetails = useCallback((orderId: string) => {
    setSelectedOrderId(orderId);
    pushRoute('order-details', undefined, undefined, undefined, undefined, orderId);
    setRoute('order-details');
  }, []);

  const handleOpenOrderHelp = useCallback((orderId: string) => {
    setSelectedOrderId(orderId);
    pushRoute('order-help', undefined, undefined, undefined, undefined, orderId);
    setRoute('order-help');
  }, []);

  // Separate address states for authenticated vs guest customers
  const isAuthenticatedUser =
    Boolean(demoVerifiedSession?.verified) || Boolean(readAuthSession().authenticated);
  const isGuestUser = Boolean(guestSession?.isGuest) && !isAuthenticatedUser;
  const addressOwnerScope: AddressOwnerScope = isGuestUser ? 'guest' : 'auth';

  const [authAddressState, setAuthAddressState] = useState<ScopedAddressState>(() =>
    readScopedAddressState('auth')
  );
  const [guestAddressState, setGuestAddressState] = useState<ScopedAddressState>(() =>
    readScopedAddressState('guest')
  );

  const activeAddressState =
    addressOwnerScope === 'guest' ? guestAddressState : authAddressState;

  const selectedAddress = useMemo(() => {
    if (activeAddressState.addresses.length === 0) return null;
    return (
      activeAddressState.addresses.find(
        (a) => a.id === activeAddressState.selectedAddressId
      ) ??
      activeAddressState.addresses.find((a) => a.isDefault) ??
      activeAddressState.addresses[0] ??
      null
    );
  }, [activeAddressState]);

  const defaultAddress = useMemo(
    () => activeAddressState.addresses.find((a) => a.isDefault) ?? null,
    [activeAddressState.addresses]
  );

  const profilePhone = useMemo(() => {
    if (isGuestUser) return '';
    if (demoVerifiedSession?.phone) {
      return sanitizeIndianPhone(demoVerifiedSession.phone);
    }
    return sanitizeIndianPhone(pendingMobileNumber);
  }, [isGuestUser, demoVerifiedSession, pendingMobileNumber]);

  const profileName = useMemo(() => {
    if (isGuestUser) return '';
    return readAuthSession().userLabel?.trim() ?? '';
  }, [isGuestUser]);

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStoredJson<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStoredJson<string[]>(FAVORITES_STORAGE_KEY, ['deal-tomato'])
  );
  const [basketState, setBasketState] = useState<BasketBuilderState>(() => {
    try {
      const raw = window.sessionStorage.getItem(BASKET_STORAGE_KEY);
      if (!raw) return getDefaultBasketState();
      const parsed = JSON.parse(raw) as Partial<BasketBuilderState>;
      if (!parsed || !Array.isArray(parsed.items)) return getDefaultBasketState();
      return { ...getDefaultBasketState(), ...parsed };
    } catch {
      return getDefaultBasketState();
    }
  });
  const [bulkDraft, setBulkDraft] = useState<BulkDraftEntry[]>(() => {
    try {
      const raw = window.sessionStorage.getItem(BULK_DRAFT_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as BulkDraftEntry[]) : [];
    } catch {
      return [];
    }
  });

  const sampleDevOrder = useMemo(
    () => createSampleDevOrder(demoLocation, selectedAddress),
    [demoLocation, selectedAddress]
  );

  // Preserve previous page state & scroll position when returning from Product Details Page or Search
  const shopScrollTopRef = useRef<number>(0);
  const restoreShopScrollRef = useRef<boolean>(false);
  const categoryViewSnapshotRef = useRef<CategoryViewSnapshot | null>(null);
  const restoreCategorySnapshotRef = useRef<boolean>(false);
  const searchViewSnapshotRef = useRef<SearchViewSnapshot | null>(null);
  const restoreSearchSnapshotRef = useRef<boolean>(false);
  const [targetShopSectionId, setTargetShopSectionId] = useState<'great-deals-section' | null>(
    null
  );

  useEffect(() => {
    try {
      window.sessionStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(basketState));
    } catch {
      // Ignore storage quota errors
    }
  }, [basketState]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(BULK_DRAFT_STORAGE_KEY, JSON.stringify(bulkDraft));
    } catch {
      // Ignore storage quota errors
    }
  }, [bulkDraft]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    saveScopedAddressState('auth', authAddressState);
  }, [authAddressState]);

  useEffect(() => {
    saveScopedAddressState('guest', guestAddressState);
  }, [guestAddressState]);

  // Preload next route artworks during user flow for instant transitions
  useEffect(() => {
    if (route === 'landing') {
      void preloadLoginImage();
    } else if (route === 'login') {
      void preloadOtpImage();
    }
  }, [route]);

  // Synchronize browser Back/Forward navigation while preventing returning to Splash
  useEffect(() => {
    const handlePopState = () => {
      const target = parseRouteFromPath(window.location.pathname);
      const auth = readAuthSession();

      if (auth.authenticated && isSplashCompletedThisLaunch()) {
        if (
          !target ||
          target === 'splash' ||
          target === 'landing' ||
          target === 'login' ||
          target === 'otp'
        ) {
          restoreShopScrollRef.current = true;
          replaceRoute('shop');
          setRoute('shop');
          return;
        }
        if (target === 'categories') {
          const cat = parseCategoryFromPath(window.location.pathname) ?? 'All';
          restoreCategorySnapshotRef.current =
            categoryViewSnapshotRef.current?.category === cat;
          setSelectedRouteCategory(cat);
        } else if (target === 'search') {
          const parsedSearch = parseSearchParamsFromLocation(window.location.search);
          restoreSearchSnapshotRef.current = Boolean(searchViewSnapshotRef.current);
          setSelectedSearchQuery(parsedSearch.query);
          setSelectedSearchCategory(parsedSearch.category ?? 'All');
        } else if (target === 'product') {
          setSelectedProductId(parseProductIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'order-help') {
          setSelectedOrderId(parseOrderHelpIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'order-details') {
          setSelectedOrderId(parseOrderIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'address-edit') {
          setEditingAddressId(parseAddressEditIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'shop') {
          restoreShopScrollRef.current = true;
        }
        setRoute(target);
        return;
      }

      if (!target || target === 'splash') {
        if (isSplashCompletedThisLaunch()) {
          const fallback = getPostSplashRoute();
          replaceRoute(fallback);
          setRoute(fallback);
          return;
        }
      }

      if (target && target !== 'splash') {
        if (target === 'categories') {
          const cat = parseCategoryFromPath(window.location.pathname) ?? 'All';
          restoreCategorySnapshotRef.current =
            categoryViewSnapshotRef.current?.category === cat;
          setSelectedRouteCategory(cat);
        } else if (target === 'search') {
          const parsedSearch = parseSearchParamsFromLocation(window.location.search);
          restoreSearchSnapshotRef.current = Boolean(searchViewSnapshotRef.current);
          setSelectedSearchQuery(parsedSearch.query);
          setSelectedSearchCategory(parsedSearch.category ?? 'All');
        } else if (target === 'product') {
          setSelectedProductId(parseProductIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'order-help') {
          setSelectedOrderId(parseOrderHelpIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'order-details') {
          setSelectedOrderId(parseOrderIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'address-edit') {
          setEditingAddressId(parseAddressEditIdFromPath(window.location.pathname) ?? '');
        } else if (target === 'shop') {
          restoreShopScrollRef.current = true;
        }
        setRoute(target);
      } else {
        const fallback = getPostSplashRoute();
        replaceRoute(fallback);
        setRoute(fallback);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSplashComplete = useCallback(() => {
    markSplashCompleted();
    const nextRoute = getPostSplashRoute();
    replaceRoute(nextRoute);
    setRoute((prev) => (prev === 'splash' ? nextRoute : prev));
  }, []);

  const navigate = useCallback(
    (
      nextRoute: Exclude<AppRoute, 'splash'>,
      categoryFilter?: ProductCategory
    ) => {
      if (nextRoute === 'categories') {
        const resolvedCategory = categoryFilter ?? 'All';
        restoreCategorySnapshotRef.current = false;
        categoryViewSnapshotRef.current = null;
        setSelectedRouteCategory(resolvedCategory);
        pushRoute('categories', resolvedCategory);
        setRoute('categories');
        return;
      }
      if (nextRoute === 'search') {
        const resolvedCategory = categoryFilter ?? 'All';
        restoreSearchSnapshotRef.current = false;
        searchViewSnapshotRef.current = null;
        setSelectedSearchQuery('');
        setSelectedSearchCategory(resolvedCategory);
        pushRoute('search', undefined, undefined, undefined, {
          query: '',
          category: resolvedCategory,
        });
        setRoute('search');
        return;
      }
      if (nextRoute === 'shop') {
        restoreShopScrollRef.current = false;
        shopScrollTopRef.current = 0;
      }
      pushRoute(nextRoute);
      setRoute(nextRoute);
    },
    []
  );

  const handleOpenSearchFromShop = useCallback(
    (query: string, scrollTop: number) => {
      shopScrollTopRef.current = scrollTop;
      restoreShopScrollRef.current = false;
      searchViewSnapshotRef.current = null;
      restoreSearchSnapshotRef.current = false;
      setSelectedSearchQuery(query);
      setSelectedSearchCategory('All');
      pushRoute('search', undefined, undefined, undefined, {
        query,
        category: 'All',
      });
      setRoute('search');
    },
    []
  );

  const handleOpenSearchFromCategory = useCallback(
    (
      query: string,
      category: ProductCategory,
      snapshot: CategoryViewSnapshot
    ) => {
      categoryViewSnapshotRef.current = snapshot;
      restoreCategorySnapshotRef.current = false;
      searchViewSnapshotRef.current = null;
      restoreSearchSnapshotRef.current = false;
      setSelectedSearchQuery(query);
      setSelectedSearchCategory(category);
      pushRoute('search', undefined, undefined, undefined, {
        query,
        category,
      });
      setRoute('search');
    },
    []
  );

  const handleOpenProductFromShop = useCallback(
    (productId: string, scrollTop: number) => {
      shopScrollTopRef.current = scrollTop;
      restoreShopScrollRef.current = false;
      setSelectedProductId(productId);
      pushRoute('product', undefined, productId);
      setRoute('product');
    },
    []
  );

  const handleOpenProductFromCategory = useCallback(
    (productId: string, snapshot: CategoryViewSnapshot) => {
      categoryViewSnapshotRef.current = snapshot;
      restoreCategorySnapshotRef.current = false;
      setSelectedProductId(productId);
      pushRoute('product', undefined, productId);
      setRoute('product');
    },
    []
  );

  const handleOpenProductFromSearch = useCallback(
    (productId: string, snapshot: SearchViewSnapshot) => {
      searchViewSnapshotRef.current = snapshot;
      restoreSearchSnapshotRef.current = false;
      setSelectedProductId(productId);
      pushRoute('product', undefined, productId);
      setRoute('product');
    },
    []
  );

  const handleOpenRelatedProduct = useCallback((productId: string) => {
    setSelectedProductId(productId);
    pushRoute('product', undefined, productId);
    setRoute('product');
  }, []);

  const handleMobileNumberChange = useCallback((digits: string) => {
    setPendingMobileNumber(digits);
    savePendingPhoneNumber(digits);
  }, []);

  const handleSelectDemoLocation = useCallback((label: string) => {
    setDemoLocation(label);
    saveDemoLocation(label);
  }, []);

  const handleSendOtp = useCallback(
    (digits: string) => {
      clearGuestSession();
      setGuestSession(null);
      setPendingMobileNumber(digits);
      savePendingPhoneNumber(digits);
      issueDevMockOtp(digits);
      navigate('otp');
    },
    [navigate]
  );

  // Updated navigation flow: OTP Verification navigates directly to Main Shopping Homepage (/shop)
  const handleVerifyOtp = useCallback(
    (otpCode: string): { ok: true } | { ok: false; error: string } => {
      const result = verifyDevMockOtp(otpCode, pendingMobileNumber);
      if (!result.ok) {
        return result;
      }
      setDemoVerifiedSession(result.session);
      navigate('shop');
      return { ok: true };
    },
    [navigate, pendingMobileNumber]
  );

  const handleResendOtp = useCallback(() => {
    issueDevMockOtp(pendingMobileNumber);
  }, [pendingMobileNumber]);

  // Updated navigation flow: Continue as Guest navigates directly to Main Shopping Homepage (/shop)
  const handleContinueAsGuest = useCallback(() => {
    const guest = startGuestSession();
    setGuestSession(guest);
    navigate('shop');
  }, [navigate]);

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    if (route === 'product') {
      const match = GROCERY_PRODUCTS.find((p) => p.id === selectedProductId);
      if (match) {
        setSelectedRouteCategory(match.category);
        replaceRoute('categories', match.category);
        setRoute('categories');
        return;
      }
      replaceRoute('shop');
      setRoute('shop');
      return;
    }
    if (route === 'search') {
      restoreShopScrollRef.current = true;
      replaceRoute('shop');
      setRoute('shop');
      return;
    }
    if (route === 'order-help') {
      if (selectedOrderId) {
        replaceRoute('order-details', undefined, undefined, undefined, undefined, selectedOrderId);
        setRoute('order-details');
        return;
      }
      replaceRoute('orders');
      setRoute('orders');
      return;
    }
    const fallback = getPostSplashRoute();
    replaceRoute(fallback);
    setRoute(fallback);
  }, [route, selectedProductId]);

  const handleAddToCart = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      setCartItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === productId && item.variantId === variantId
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
          return next;
        }
        return [...prev, { productId, variantId, quantity }];
      });
    },
    []
  );

  const handleUpdateQuantity = useCallback(
    (productId: string, variantId: string, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) =>
            item.productId === productId && item.variantId === variantId
              ? { ...item, quantity: item.quantity + delta }
              : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const handleRemoveItem = useCallback((productId: string, variantId: string) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.variantId === variantId)
      )
    );
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleAddBasketToCart = useCallback((entries: BasketItemEntry[]) => {
    setCartItems((prev) => mergeBasketIntoCart(prev, entries));
  }, []);

  const handleConfirmBulkToCart = useCallback((draft: BulkDraftEntry[]) => {
    if (draft.length === 0) {
      return { ok: false, addedCount: 0, skippedNames: [] as string[] };
    }
    let result = { addedCount: 0, skippedNames: [] as string[] };
    setCartItems((prev) => {
      const merged = mergeBulkDraftIntoCart(prev, draft);
      result = {
        addedCount: merged.addedCount,
        skippedNames: merged.skippedNames,
      };
      return merged.nextCart;
    });
    const probe = mergeBulkDraftIntoCart([], draft);
    if (probe.addedCount > 0) {
      setBulkDraft([]);
      return {
        ok: true,
        addedCount: probe.addedCount,
        skippedNames: probe.skippedNames,
      };
    }
    return {
      ok: false,
      addedCount: result.addedCount,
      skippedNames: probe.skippedNames,
    };
  }, []);

  const handleToggleFavorite = useCallback((productId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const handleSelectAddress = useCallback(
    (addressId: string) => {
      const updater = (prev: ScopedAddressState): ScopedAddressState => ({
        ...prev,
        selectedAddressId: addressId,
      });
      if (addressOwnerScope === 'guest') {
        setGuestAddressState(updater);
      } else {
        setAuthAddressState(updater);
      }
    },
    [addressOwnerScope]
  );

  const handleSaveAddress = useCallback(
    (values: AddressFormValues, editId?: string) => {
      const current =
        addressOwnerScope === 'guest' ? guestAddressState : authAddressState;
      const { nextState, saved } = upsertScopedAddress(
        current,
        addressOwnerScope,
        values,
        editId
      );
      if (addressOwnerScope === 'guest') {
        setGuestAddressState(nextState);
      } else {
        setAuthAddressState(nextState);
      }
      return saved;
    },
    [addressOwnerScope, authAddressState, guestAddressState]
  );

  const handleDeleteAddress = useCallback(
    (addressId: string) => {
      const updater = (prev: ScopedAddressState): ScopedAddressState => {
        const remaining = prev.addresses.filter((a) => a.id !== addressId);
        const nextSelected =
          prev.selectedAddressId === addressId
            ? remaining.find((a) => a.isDefault)?.id ?? remaining[0]?.id ?? null
            : prev.selectedAddressId;
        return { addresses: remaining, selectedAddressId: nextSelected };
      };
      if (addressOwnerScope === 'guest') {
        setGuestAddressState(updater);
      } else {
        setAuthAddressState(updater);
      }
    },
    [addressOwnerScope]
  );

  const handleOpenNewAddress = useCallback((returnTo: AddressReturnTarget = 'checkout') => {
    setAddressReturnTarget(returnTo);
    pushRoute('address-new');
    setRoute('address-new');
  }, []);

  const handleOpenEditAddress = useCallback(
    (addressId: string, returnTo: AddressReturnTarget = 'checkout') => {
      setAddressReturnTarget(returnTo);
      setEditingAddressId(addressId);
      pushRoute('address-edit', undefined, undefined, addressId);
      setRoute('address-edit');
    },
    []
  );

  const handleProceedToCheckout = useCallback(() => {
    if (isAddressValid(selectedAddress)) {
      pushRoute('checkout');
      setRoute('checkout');
      return;
    }
    setAddressReturnTarget('checkout');
    pushRoute('address-new');
    setRoute('address-new');
  }, [selectedAddress]);

  const handleAddressSavedNavigate = useCallback(
    (values: AddressFormValues, editId?: string) => {
      const saved = handleSaveAddress(values, editId);
      if (addressReturnTarget === 'account') {
        pushRoute('account');
        setRoute('account');
      } else if (addressReturnTarget === 'shop' || addressReturnTarget === 'cart') {
        pushRoute('shop');
        setRoute('shop');
      } else if (addressReturnTarget === 'back') {
        handleBack();
      } else {
        pushRoute('checkout');
        setRoute('checkout');
      }
      return saved;
    },
    [addressReturnTarget, handleBack, handleSaveAddress]
  );

  const addressContextValue = useMemo(
    () => ({
      ownerScope: addressOwnerScope,
      isGuest: isGuestUser,
      profilePhone,
      profileName,
      demoLocation,
      addresses: activeAddressState.addresses,
      selectedAddress,
      defaultAddress,
      selectAddress: handleSelectAddress,
      saveAddress: handleSaveAddress,
      deleteAddress: handleDeleteAddress,
      openNewAddress: handleOpenNewAddress,
      openEditAddress: handleOpenEditAddress,
      openLocationPicker: () => navigate('location'),
      proceedToCheckout: handleProceedToCheckout,
    }),
    [
      activeAddressState.addresses,
      addressOwnerScope,
      defaultAddress,
      demoLocation,
      handleDeleteAddress,
      handleOpenEditAddress,
      handleOpenNewAddress,
      handleProceedToCheckout,
      handleSaveAddress,
      handleSelectAddress,
      isGuestUser,
      navigate,
      profileName,
      profilePhone,
      selectedAddress,
    ]
  );

  return (
    <AddressProvider value={addressContextValue}>
    <NotificationsProvider fallbackOrderNumber={sampleDevOrder.orderNumber}>
    <MobileAppShell transitionKey={route}>
      {route === 'splash' && (
        <SplashScreen onComplete={handleSplashComplete} />
      )}

      {route === 'landing' && (
        <LandingPage onStartShopping={() => navigate('login')} />
      )}

      {route === 'login' && (
        <LoginSignupScreen
          initialMobileNumber={pendingMobileNumber}
          onMobileNumberChange={handleMobileNumberChange}
          onBack={handleBack}
          onSendOtp={handleSendOtp}
          onContinueAsGuest={handleContinueAsGuest}
        />
      )}

      {route === 'otp' && (
        <OtpVerificationScreen
          mobileNumber={pendingMobileNumber}
          onBack={handleBack}
          onVerifyOtp={handleVerifyOtp}
          onResendOtp={handleResendOtp}
        />
      )}

      {route === 'categories' && (
        <CategoryPage
          activeCategory={selectedRouteCategory}
          cartItems={cartItems}
          favoriteIds={favoriteIds}
          demoLocation={demoLocation}
          initialViewSnapshot={
            restoreCategorySnapshotRef.current
              ? categoryViewSnapshotRef.current
              : null
          }
          onOpenProduct={handleOpenProductFromCategory}
          onOpenSearch={handleOpenSearchFromCategory}
          onSelectCategory={(cat) => navigate('categories', cat)}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onToggleFavorite={handleToggleFavorite}
          onNavigate={navigate}
        />
      )}

      {route === 'search' && (
        <SearchResultsPage
          initialQuery={selectedSearchQuery}
          initialCategory={selectedSearchCategory}
          recentScope={addressOwnerScope}
          cartItems={cartItems}
          favoriteIds={favoriteIds}
          initialViewSnapshot={
            restoreSearchSnapshotRef.current
              ? searchViewSnapshotRef.current
              : null
          }
          onBack={handleBack}
          onOpenProduct={handleOpenProductFromSearch}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onToggleFavorite={handleToggleFavorite}
          onNavigate={navigate}
        />
      )}

      {route === 'product' && (
        <ProductDetailsPage
          productId={selectedProductId}
          cartItems={cartItems}
          favoriteIds={favoriteIds}
          demoLocation={demoLocation}
          onBack={handleBack}
          onOpenProduct={handleOpenRelatedProduct}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onToggleFavorite={handleToggleFavorite}
          onNavigate={navigate}
        />
      )}

      {route === 'basket-builder' && (
        <BuildYourBasketPage
          basketState={basketState}
          onBasketStateChange={setBasketState}
          cartItems={cartItems}
          favoriteIds={favoriteIds}
          demoLocation={demoLocation}
          onAddBasketToCart={handleAddBasketToCart}
          onUpdateCartQuantity={handleUpdateQuantity}
          onRemoveCartItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onToggleFavorite={handleToggleFavorite}
          onOpenProduct={handleOpenRelatedProduct}
          onNavigate={navigate}
        />
      )}

      {route === 'bulk-order' && (
        <BulkOrderPage
          bulkDraft={bulkDraft}
          onBulkDraftChange={setBulkDraft}
          cartItems={cartItems}
          demoLocation={demoLocation}
          onConfirmBulkToCart={handleConfirmBulkToCart}
          onUpdateCartQuantity={handleUpdateQuantity}
          onRemoveCartItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onBack={handleBack}
          onNavigate={navigate}
        />
      )}

      {route === 'catering' && (
        <CateringSolutionsPage
          bulkDraft={bulkDraft}
          onBulkDraftChange={setBulkDraft}
          cartItems={cartItems}
          demoLocation={demoLocation}
          onUpdateCartQuantity={handleUpdateQuantity}
          onRemoveCartItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onBack={handleBack}
          onNavigate={navigate}
        />
      )}

      {route === 'catering-bulk-order' && (
        <CateringBulkOrderPage
          bulkDraft={bulkDraft}
          onBulkDraftChange={setBulkDraft}
          cartItems={cartItems}
          demoLocation={demoLocation}
          onConfirmBulkToCart={handleConfirmBulkToCart}
          onUpdateCartQuantity={handleUpdateQuantity}
          onRemoveCartItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onBack={handleBack}
          onNavigate={navigate}
        />
      )}

      {route === 'catering-request-quote' && (
        <CateringRequestQuotePage
          demoLocation={demoLocation}
          isGuest={isGuestUser}
          profileName={profileName}
          profilePhone={profilePhone}
          onBack={handleBack}
          onNavigate={navigate}
        />
      )}

      {route === 'catering-regular-supply' && (
        <CateringRegularSupplyPage
          cartItems={cartItems}
          demoLocation={demoLocation}
          onUpdateCartQuantity={handleUpdateQuantity}
          onRemoveCartItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onBack={handleBack}
          onNavigate={navigate}
        />
      )}

      {route === 'orders' && (
        <OrdersPage
          cartItems={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
          onOpenOrderDetails={handleOpenOrderDetails}
        />
      )}

      {route === 'order-details' && (
        <OrderDetailsPage
          orderId={selectedOrderId}
          cartItems={cartItems}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onBack={handleBack}
          onNavigate={navigate}
          onOpenOrderHelp={handleOpenOrderHelp}
        />
      )}

      {route === 'order-help' && (
        <OrderHelpPage
          orderId={selectedOrderId}
          onBack={handleBack}
          onNavigateToOrder={handleOpenOrderDetails}
          onNavigate={navigate}
        />
      )}

      {route === 'order-confirmed' && (
        <OrderConfirmedScreen
          order={sampleDevOrder}
          isSampleDemoOrder
          onBack={handleBack}
          onContinueShopping={() => navigate('shop')}
        />
      )}

      {route === 'address-new' && (
        <DeliveryAddressPage
          mode="new"
          demoLocation={demoLocation}
          isGuest={isGuestUser}
          profileName={profileName}
          profilePhone={profilePhone}
          hasExistingAddresses={activeAddressState.addresses.length > 0}
          onSaveAddress={handleAddressSavedNavigate}
          onChangeLocation={() => navigate('location')}
          onBack={handleBack}
        />
      )}

      {route === 'address-edit' && (
        <DeliveryAddressPage
          mode="edit"
          editAddressId={editingAddressId}
          existingAddress={
            activeAddressState.addresses.find((a) => a.id === editingAddressId) ?? null
          }
          demoLocation={demoLocation}
          isGuest={isGuestUser}
          profileName={profileName}
          profilePhone={profilePhone}
          hasExistingAddresses={activeAddressState.addresses.length > 0}
          onSaveAddress={handleAddressSavedNavigate}
          onChangeLocation={() => navigate('location')}
          onBack={handleBack}
          onCreateNewFromMissing={() => handleOpenNewAddress('checkout')}
        />
      )}

      {route !== 'categories' &&
        route !== 'basket-builder' &&
        isPreparedSubRoute(route) && (
          <PendingRouteView
            route={route}
            selectedCategory={selectedRouteCategory}
            demoLocation={demoLocation}
            onSelectDemoLocation={handleSelectDemoLocation}
            demoVerifiedSession={demoVerifiedSession}
            guestSession={guestSession}
            onBack={handleBack}
            onContinueToShop={() => navigate('shop')}
          />
        )}

      {route === 'notifications' && (
        <NotificationsPage
          onBack={handleBack}
          onNavigate={navigate}
          onOpenFreshDeals={() => {
            setTargetShopSectionId('great-deals-section');
            navigate('shop');
          }}
        />
      )}

      {route === 'shop' && (
        <Storefront
          cartItems={cartItems}
          favoriteIds={favoriteIds}
          demoLocation={demoLocation}
          recentScope={addressOwnerScope}
          initialScrollTop={
            restoreShopScrollRef.current ? shopScrollTopRef.current : 0
          }
          initialSectionId={targetShopSectionId}
          onSectionScrolled={() => setTargetShopSectionId(null)}
          onOpenProduct={handleOpenProductFromShop}
          onOpenSearch={handleOpenSearchFromShop}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onToggleFavorite={handleToggleFavorite}
          onNavigate={navigate}
        />
      )}
    </MobileAppShell>
    </NotificationsProvider>
    </AddressProvider>
  );
}
