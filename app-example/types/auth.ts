// app-example/types/auth.ts

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id: string;
  userId: string;
  businessName: string;
  businessType: 'trading' | 'manufacturing' | 'service';
  isGSTRegistered: boolean;
  gstNumber?: string;
  isStockRequired: boolean;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  isLoading: boolean;
  isLoggedIn: boolean;
  user: User | null;
  currentBusiness: Business | null;
  businesses: Business[];
  token: string | null;
  isFirstLogin: boolean;
}

export interface LoginCredentials {
  emailOrMobile: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}

export interface BusinessSetupData {
  businessName: string;
  businessType: 'trading' | 'manufacturing' | 'service';
  isGSTRegistered: boolean;
  gstNumber?: string;
  isStockRequired: boolean;
}