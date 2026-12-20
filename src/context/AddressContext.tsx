import { createContext, ReactNode, useContext } from 'react';
import {
  AddressFormValues,
  AddressOwnerScope,
  AddressReturnTarget,
  SavedAddress,
} from '../types/address';

export interface AddressContextValue {
  ownerScope: AddressOwnerScope;
  isGuest: boolean;
  profilePhone: string;
  profileName: string;
  demoLocation: string;
  addresses: SavedAddress[];
  selectedAddress: SavedAddress | null;
  defaultAddress: SavedAddress | null;
  selectAddress: (addressId: string) => void;
  saveAddress: (values: AddressFormValues, editId?: string) => SavedAddress;
  deleteAddress: (addressId: string) => void;
  openNewAddress: (returnTo?: AddressReturnTarget) => void;
  openEditAddress: (addressId: string, returnTo?: AddressReturnTarget) => void;
  openLocationPicker: () => void;
  proceedToCheckout: () => void;
}

const AddressContext = createContext<AddressContextValue | null>(null);

export function AddressProvider({
  value,
  children,
}: {
  value: AddressContextValue;
  children: ReactNode;
}) {
  return <AddressContext.Provider value={value}>{children}</AddressContext.Provider>;
}

export function useAddressContext(): AddressContextValue {
  const ctx = useContext(AddressContext);
  if (!ctx) {
    throw new Error('useAddressContext must be used inside AddressProvider');
  }
  return ctx;
}

export function useOptionalAddressContext(): AddressContextValue | null {
  return useContext(AddressContext);
}
