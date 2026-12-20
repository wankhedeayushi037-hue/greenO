export type AddressType = 'Home' | 'Work' | 'Other';

export type DeliveryInstructionId =
  | 'ring-bell'
  | 'call-arrival'
  | 'leave-reception'
  | 'no-bell';

export interface DeliveryInstructionOption {
  id: DeliveryInstructionId;
  label: string;
  conflictsWith?: DeliveryInstructionId[];
}

export const DELIVERY_INSTRUCTION_OPTIONS: readonly DeliveryInstructionOption[] = [
  {
    id: 'ring-bell',
    label: 'Ring the doorbell',
    conflictsWith: ['no-bell'],
  },
  {
    id: 'call-arrival',
    label: 'Call on arrival',
  },
  {
    id: 'leave-reception',
    label: 'Leave at reception',
  },
  {
    id: 'no-bell',
    label: 'Do not ring doorbell',
    conflictsWith: ['ring-bell'],
  },
] as const;

export type AddressOwnerScope = 'auth' | 'guest';

export type LocationSource = 'demo' | 'manual' | 'map';

export interface SavedAddress {
  id: string;
  ownerScope: AddressOwnerScope;
  type: AddressType;
  customLabel?: string;
  flatHouseNo: string;
  buildingSociety?: string;
  streetRoad?: string;
  areaLocality: string;
  pinCode: string;
  landmark?: string;
  city: string;
  state: string;
  locationVerified: boolean;
  locationSource: LocationSource;
  receiverName: string;
  countryCode: '+91';
  receiverPhone: string;
  instructions: DeliveryInstructionId[];
  customInstructions?: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AddressFormValues = {
  type: AddressType;
  customLabel: string;
  flatHouseNo: string;
  buildingSociety: string;
  streetRoad: string;
  areaLocality: string;
  pinCode: string;
  landmark: string;
  city: string;
  state: string;
  locationSource: LocationSource;
  useProfileDetails: boolean;
  receiverName: string;
  receiverPhone: string;
  instructions: DeliveryInstructionId[];
  customInstructions: string;
  isDefault: boolean;
};

export interface ScopedAddressState {
  addresses: SavedAddress[];
  selectedAddressId: string | null;
}

export type AddressReturnTarget = 'checkout' | 'account' | 'shop' | 'cart' | 'back';

export type AddressFieldErrors = Partial<
  Record<
    | 'flatHouseNo'
    | 'areaLocality'
    | 'pinCode'
    | 'city'
    | 'state'
    | 'receiverName'
    | 'receiverPhone',
    string
  >
>;
