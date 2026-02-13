// app-example/types/navigation.ts

export type RootStackParamList = {
  // Auth
  Login: undefined;
  Registration: undefined;
  ForgotPassword: undefined;
  
  // Onboarding
  BusinessSetup: undefined;
  
  // Main
  Main: undefined;
  
  // Dashboard & Reports
  Dashboard: undefined;
  Sales: undefined;
  Stock: undefined;
  Reports: undefined;
  
  // Invoice
  NewInvoice: {
    invoiceId?: string;
    type?: 'sale' | 'purchase';
    duplicateFrom?: string;
    newItem?: {
      id: string;
      name: string;
      type: 'goods' | 'service';
      unit: string;
      salePrice: number;
      gstRate: number;
      stock: number;
    };
    newParty?: {
      id: string;
      name: string;
      gstin: string;
      phone: string;
    };
  };
  InvoiceDetails: {
    invoiceId: string;
  };
  
  // Items
  Items: undefined;
  ItemDetails: {
    itemId: string;
  };
  AddItem: {
    fromScreen?: 'NewInvoice' | 'Items' | 'PurchaseEntry';
    prefilledData?: {
      name?: string;
      type?: 'goods' | 'service';
      unit?: string;
      salePrice?: number;
      purchasePrice?: number;
      gstRate?: number;
    };
  };
  EditItem: {
    itemId: string;
  };
  
  // Purchase
  PurchaseEntry: {
    purchaseId?: string;
    newItem?: {
      id: string;
      name: string;
      type: 'goods' | 'service';
      unit: string;
      salePrice: number;
      gstRate: number;
      stock: number;
    };
    newParty?: {
      id: string;
      name: string;
      gstin: string;
      phone: string;
    };
  };
  Purchases: undefined;
  
  // Parties
  Parties: undefined;
  PartyDetails: {
    partyId: string;
  };
  AddParty: {
    type?: 'customer' | 'supplier';
    fromScreen?: 'NewInvoice' | 'PurchaseEntry' | 'Parties';
    prefilledData?: {
      name?: string;
      phone?: string;
      email?: string;
      gstin?: string;
    };
  };
  EditParty: {
    partyId: string;
  };
  
  // E-Way Bill (SINGULAR)
  EWayBill: {
    invoiceId?: string;
    billNumber?: string;
    action?: 'view' | 'generate';
    prefilledData?: {
      invoiceNumber?: string;
      partyName?: string;
      amount?: number;
    };
  };
  EWayBillDetail: {
    billId: string;
  };
  GenerateEWayBill: {
    invoiceId?: string;
  };
  
  // Payments
  PaymentIn: {
    partyId?: string;
    invoiceId?: string;
    amount?: number;
  };
  PaymentOut: {
    partyId?: string;
    invoiceId?: string;
    amount?: number;
  };
  
  // Settings
  Settings: undefined;
  BusinessProfile: undefined;
  UserProfile: undefined;
  Preferences: undefined;
  BackupRestore: undefined;
  
  // More/Additional
  More: undefined;
  Notifications: undefined;
  Help: undefined;
  About: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Sales: undefined;
  Stock: undefined;
  Reports: undefined;
  More: undefined;
};

// Navigation prop types for type-safe navigation
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp as RNCompositeNavigationProp } from '@react-navigation/native';

// Stack Navigation Props
export type RootStackNavigationProp<T extends keyof RootStackParamList> = 
  NativeStackNavigationProp<RootStackParamList, T>;

export type RootStackRouteProp<T extends keyof RootStackParamList> = 
  RouteProp<RootStackParamList, T>;

// Tab Navigation Props
export type MainTabNavigationProp<T extends keyof MainTabParamList> = 
  BottomTabNavigationProp<MainTabParamList, T>;

export type MainTabRouteProp<T extends keyof MainTabParamList> = 
  RouteProp<MainTabParamList, T>;

// Legacy support (for backward compatibility)
export type NavigationProp<T extends keyof RootStackParamList> = 
  NativeStackNavigationProp<RootStackParamList, T>;

export type RouteProps<T extends keyof RootStackParamList> = 
  RouteProp<RootStackParamList, T>;

// Composite Navigation Type (combines Stack and Tab navigation)
export type CompositeNavigationProp = RNCompositeNavigationProp<
  NativeStackNavigationProp<RootStackParamList>,
  BottomTabNavigationProp<MainTabParamList>
>;

// Helper type for screens with full type safety
export type ScreenProps<
  StackRoute extends keyof RootStackParamList = never,
  TabRoute extends keyof MainTabParamList = never
> = {
  navigation: CompositeNavigationProp;
  route: [StackRoute] extends [never] 
    ? [TabRoute] extends [never]
      ? never
      : RouteProp<MainTabParamList, TabRoute>
    : RouteProp<RootStackParamList, StackRoute>;
};

// Utility type for extracting params from a route
export type ExtractRouteParams<T extends keyof RootStackParamList> = 
  RootStackParamList[T];

// Type guard helpers
export const isNewInvoiceParams = (
  params: any
): params is RootStackParamList['NewInvoice'] => {
  return params && (
    params.invoiceId !== undefined ||
    params.type !== undefined ||
    params.duplicateFrom !== undefined ||
    params.newItem !== undefined ||
    params.newParty !== undefined
  );
};

export const isAddItemParams = (
  params: any
): params is RootStackParamList['AddItem'] => {
  return params && (
    params.fromScreen !== undefined ||
    params.prefilledData !== undefined
  );
};

export const isAddPartyParams = (
  params: any
): params is RootStackParamList['AddParty'] => {
  return params && (
    params.type !== undefined ||
    params.fromScreen !== undefined ||
    params.prefilledData !== undefined
  );
};

// Common item type used across the app
export interface Item {
  id: string;
  name: string;
  type: 'goods' | 'service';
  unit: string;
  salePrice: number;
  purchasePrice?: number;
  gstRate: number;
  stock: number;
  hsn?: string;
  sku?: string;
  category?: string;
  lowStockAlert?: number;
}

// Common party type used across the app
export interface Party {
  id: string;
  name: string;
  type: 'customer' | 'supplier';
  gstin?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  balance?: number;
}

// Navigation helper functions
export const navigationHelpers = {
  // Navigate to AddItem with context
  navigateToAddItem: (
    navigation: NativeStackNavigationProp<RootStackParamList>,
    fromScreen: 'NewInvoice' | 'Items' | 'PurchaseEntry',
    prefilledData?: RootStackParamList['AddItem']['prefilledData']
  ) => {
    navigation.navigate('AddItem', {
      fromScreen,
      prefilledData,
    });
  },

  // Navigate to AddParty with context
  navigateToAddParty: (
    navigation: NativeStackNavigationProp<RootStackParamList>,
    type: 'customer' | 'supplier',
    fromScreen: 'NewInvoice' | 'PurchaseEntry' | 'Parties',
    prefilledData?: RootStackParamList['AddParty']['prefilledData']
  ) => {
    navigation.navigate('AddParty', {
      type,
      fromScreen,
      prefilledData,
    });
  },

  // Navigate back with data
  navigateBackWithItem: (
    navigation: NativeStackNavigationProp<RootStackParamList>,
    targetScreen: 'NewInvoice' | 'PurchaseEntry',
    item: Item
  ) => {
    navigation.navigate(targetScreen, {
      newItem: item,
    } as any);
  },

  navigateBackWithParty: (
    navigation: NativeStackNavigationProp<RootStackParamList>,
    targetScreen: 'NewInvoice' | 'PurchaseEntry',
    party: Party
  ) => {
    navigation.navigate(targetScreen, {
      newParty: party,
    } as any);
  },
};