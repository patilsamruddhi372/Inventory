// app-example/components/context/AuthContext.tsx
import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AuthState,
  User,
  Business,
  LoginCredentials,
  RegisterData,
  BusinessSetupData,
} from '../../types';

// Storage Keys
const STORAGE_KEYS = {
  AUTH_TOKEN: 'authToken',
  USER: 'user',
  BUSINESSES: 'businesses',
  CURRENT_BUSINESS: 'currentBusiness',
} as const;

// Helper: Generate initials from name
const getInitials = (name: string): string => {
  if (!name) return 'MB';
  return name
    .split(' ')
    .filter(word => word.length > 0)
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

// Initial State
const initialState: AuthState = {
  isLoading: true,
  isLoggedIn: false,
  user: null,
  currentBusiness: null,
  businesses: [],
  token: null,
  isFirstLogin: false,
  isOnline: true,
};

// Action Types
type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; token: string; businesses: Business[] } }
  | { type: 'LOGOUT' }
  | { type: 'SET_BUSINESS'; payload: Business }
  | { type: 'UPDATE_CURRENT_BUSINESS'; payload: Business; allBusinesses: Business[] }
  | { type: 'ADD_BUSINESS'; payload: Business }
  | { type: 'SET_FIRST_LOGIN'; payload: boolean }
  | { type: 'SET_ONLINE_STATUS'; payload: boolean }
  | {
      type: 'RESTORE_SESSION';
      payload: {
        user: User;
        token: string;
        businesses: Business[];
        currentBusiness: Business | null;
      };
    };

// Reducer
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_ONLINE_STATUS':
      return { ...state, isOnline: action.payload };

    case 'LOGIN_SUCCESS':
      return {
        ...state,
        isLoading: false,
        isLoggedIn: true,
        user: action.payload.user,
        token: action.payload.token,
        businesses: action.payload.businesses,
        currentBusiness: action.payload.businesses[0] || null,
        isFirstLogin: action.payload.businesses.length === 0,
      };

    case 'LOGOUT':
      return {
        ...initialState,
        isLoading: false,
        isOnline: state.isOnline,
      };

    case 'SET_BUSINESS':
      return {
        ...state,
        currentBusiness: action.payload,
      };

    // ⭐ FIXED: Proper business update
    case 'UPDATE_CURRENT_BUSINESS':
      return {
        ...state,
        currentBusiness: action.payload,
        businesses: action.allBusinesses,
      };

    case 'ADD_BUSINESS':
      return {
        ...state,
        businesses: [...state.businesses, action.payload],
        currentBusiness: action.payload,
        isFirstLogin: false,
      };

    case 'SET_FIRST_LOGIN':
      return {
        ...state,
        isFirstLogin: action.payload,
      };

    case 'RESTORE_SESSION':
      return {
        ...state,
        isLoading: false,
        isLoggedIn: true,
        user: action.payload.user,
        token: action.payload.token,
        businesses: action.payload.businesses,
        currentBusiness: action.payload.currentBusiness,
        isFirstLogin: action.payload.businesses.length === 0,
      };

    default:
      return state;
  }
};

// Context Type
interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  setupBusiness: (data: BusinessSetupData) => Promise<void>;
  switchBusiness: (businessId: string) => Promise<void>;
  updateBusiness: (data: Partial<Business>) => Promise<void>;
  updateBusinessName: (newName: string) => Promise<void>; // ⭐ NEW: Easy name update
  getBusinessInitials: () => string;
  getBusinessName: () => string;
  setOnlineStatus: (status: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const [token, userJson, businessesJson, currentBusinessJson] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN),
        AsyncStorage.getItem(STORAGE_KEYS.USER),
        AsyncStorage.getItem(STORAGE_KEYS.BUSINESSES),
        AsyncStorage.getItem(STORAGE_KEYS.CURRENT_BUSINESS),
      ]);

      if (token && userJson) {
        const user = JSON.parse(userJson);
        const businesses = businessesJson ? JSON.parse(businessesJson) : [];
        const currentBusiness = currentBusinessJson
          ? JSON.parse(currentBusinessJson)
          : businesses[0] || null;

        dispatch({
          type: 'RESTORE_SESSION',
          payload: { user, token, businesses, currentBusiness },
        });
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } catch (error) {
      console.error('Auth check error:', error);
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const login = async (credentials: LoginCredentials) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });

      const mockResponse = {
        user: {
          id: 'user_1',
          name: 'John Doe',
          email: credentials.emailOrMobile.includes('@')
            ? credentials.emailOrMobile
            : 'john@example.com',
          mobile: credentials.emailOrMobile.includes('@')
            ? '9876543210'
            : credentials.emailOrMobile,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        token: 'mock_jwt_token_123456',
        businesses: [] as Business[],
      };

      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, mockResponse.token),
        AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(mockResponse.user)),
        AsyncStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify(mockResponse.businesses)),
      ]);

      dispatch({ type: 'LOGIN_SUCCESS', payload: mockResponse });
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  };

  const register = async (data: RegisterData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });

      const mockResponse = {
        user: {
          id: 'user_' + Date.now(),
          name: data.name,
          email: data.email,
          mobile: data.mobile,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        token: 'mock_jwt_token_' + Date.now(),
        businesses: [] as Business[],
      };

      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, mockResponse.token),
        AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(mockResponse.user)),
        AsyncStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify(mockResponse.businesses)),
      ]);

      dispatch({ type: 'LOGIN_SUCCESS', payload: mockResponse });
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
      dispatch({ type: 'LOGOUT' });
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const setupBusiness = async (data: BusinessSetupData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });

      const isStockRequired =
        data.businessType === 'service' ? false : data.isStockRequired;
      const initials = getInitials(data.businessName);

      const newBusiness: Business = {
        id: 'business_' + Date.now(),
        name: data.businessName,
        initials,
        businessType: data.businessType,
        isGSTRegistered: data.isGSTRegistered,
        gstin: data.gstNumber,
        isStockRequired,
        isOnline: state.isOnline,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const updatedBusinesses = [...state.businesses, newBusiness];
      
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify(updatedBusinesses)),
        AsyncStorage.setItem(STORAGE_KEYS.CURRENT_BUSINESS, JSON.stringify(newBusiness)),
      ]);

      dispatch({ type: 'ADD_BUSINESS', payload: newBusiness });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  };

  const switchBusiness = async (businessId: string) => {
    const business = state.businesses.find((b) => b.id === businessId);
    if (business) {
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_BUSINESS, JSON.stringify(business));
      dispatch({ type: 'SET_BUSINESS', payload: business });
    }
  };

  // ⭐ FIXED: Update business with proper state management
  const updateBusiness = async (data: Partial<Business>) => {
    if (!state.currentBusiness) {
      console.error('No current business to update');
      return;
    }

    try {
      // Create updated business object
      const updatedBusiness: Business = {
        ...state.currentBusiness,
        ...data,
        initials: data.name ? getInitials(data.name) : state.currentBusiness.initials,
        updatedAt: new Date().toISOString(),
      };

      // Update in businesses array
      const updatedBusinesses = state.businesses.map(b =>
        b.id === updatedBusiness.id ? updatedBusiness : b
      );

      // Save to AsyncStorage FIRST
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_BUSINESS, JSON.stringify(updatedBusiness));
      await AsyncStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify(updatedBusinesses));

      // Then update state
      dispatch({ 
        type: 'UPDATE_CURRENT_BUSINESS', 
        payload: updatedBusiness,
        allBusinesses: updatedBusinesses,
      });

      console.log('✅ Business updated:', updatedBusiness.name);
    } catch (error) {
      console.error('❌ Update business error:', error);
      throw error;
    }
  };

  // ⭐ NEW: Simple function to update just the name
  const updateBusinessName = async (newName: string) => {
    if (!newName.trim()) {
      console.error('Business name cannot be empty');
      return;
    }
    await updateBusiness({ name: newName.trim() });
  };

  const getBusinessInitials = useCallback((): string => {
    return state.currentBusiness?.initials || 'MB';
  }, [state.currentBusiness]);

  const getBusinessName = useCallback((): string => {
    return state.currentBusiness?.name || 'My Business';
  }, [state.currentBusiness]);

  const setOnlineStatus = (status: boolean) => {
    dispatch({ type: 'SET_ONLINE_STATUS', payload: status });
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        register,
        logout,
        setupBusiness,
        switchBusiness,
        updateBusiness,
        updateBusinessName,
        getBusinessInitials,
        getBusinessName,
        setOnlineStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;