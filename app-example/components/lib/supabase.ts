// lib/supabase.ts
/**
 * MOCK SUPABASE CLIENT - Frontend Development Only
 * Replace this entire file when you're ready to add backend
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock delay to simulate network requests
const delay = (ms: number = 500) => new Promise(resolve => setTimeout(resolve, ms));

// Mock user storage
const STORAGE_KEY = '@mock_user';

// Mock auth client
const mockAuth = {
  signUp: async ({ email, password, options }: any) => {
    await delay();
    
    const user = {
      id: `user_${Date.now()}`,
      email,
      phone: options?.data?.phone,
      user_metadata: {
        full_name: options?.data?.full_name,
      },
      created_at: new Date().toISOString(),
    };

    const session = {
      access_token: `mock_token_${Date.now()}`,
      user,
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));

    console.log('✅ Mock signup successful:', email);

    return {
      data: { user, session },
      error: null,
    };
  },

  signInWithPassword: async ({ email, password }: any) => {
    await delay();

    // Simple validation
    if (!email || !password) {
      return {
        data: { user: null, session: null },
        error: { message: 'Email and password required' },
      };
    }

    if (password.length < 6) {
      return {
        data: { user: null, session: null },
        error: { message: 'Invalid password' },
      };
    }

    const user = {
      id: `user_${Date.now()}`,
      email,
      user_metadata: {
        full_name: 'Demo User',
      },
      created_at: new Date().toISOString(),
    };

    const session = {
      access_token: `mock_token_${Date.now()}`,
      user,
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));

    console.log('✅ Mock login successful:', email);

    return {
      data: { user, session },
      error: null,
    };
  },

  signInWithOtp: async ({ phone }: any) => {
    await delay();
    console.log('✅ Mock OTP sent to:', phone);
    return { data: {}, error: null };
  },

  verifyOtp: async ({ phone, token, type }: any) => {
    await delay();

    const user = {
      id: `user_${Date.now()}`,
      phone,
      user_metadata: {
        full_name: 'Demo User',
      },
      created_at: new Date().toISOString(),
    };

    const session = {
      access_token: `mock_token_${Date.now()}`,
      user,
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));

    console.log('✅ Mock OTP verified:', phone);

    return {
      data: { user, session },
      error: null,
    };
  },

  signInWithIdToken: async ({ provider, token }: any) => {
    await delay();

    const user = {
      id: `user_${Date.now()}`,
      email: `demo@${provider}.com`,
      user_metadata: {
        full_name: 'Demo User',
      },
      created_at: new Date().toISOString(),
    };

    const session = {
      access_token: `mock_token_${Date.now()}`,
      user,
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));

    console.log('✅ Mock social login:', provider);

    return {
      data: { user, session },
      error: null,
    };
  },

  signOut: async () => {
    await delay(200);
    await AsyncStorage.removeItem(STORAGE_KEY);
    console.log('✅ Mock logout successful');
    return { error: null };
  },

  resetPasswordForEmail: async (email: string) => {
    await delay();
    console.log('✅ Mock password reset email sent to:', email);
    return { data: {}, error: null };
  },

  getSession: async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const session = JSON.parse(stored);
        return { data: { session }, error: null };
      }
    } catch (err) {
      console.error('Error reading session:', err);
    }
    return { data: { session: null }, error: null };
  },

  onAuthStateChange: (callback: (event: string, session: any) => void) => {
    // Simple mock listener
    let interval: NodeJS.Timeout;

    const checkSession = async () => {
      const { data: { session } } = await mockAuth.getSession();
      callback(session ? 'SIGNED_IN' : 'SIGNED_OUT', session);
    };

    checkSession(); // Initial check

    // Check every 30 seconds (optional)
    interval = setInterval(checkSession, 30000);

    return {
      data: {
        subscription: {
          unsubscribe: () => {
            clearInterval(interval);
          },
        },
      },
    };
  },

  getUser: async () => {
    const { data: { session } } = await mockAuth.getSession();
    return {
      data: { user: session?.user || null },
      error: null,
    };
  },
};

// Mock database client
const mockFrom = (table: string) => ({
  insert: async (data: any) => {
    await delay();
    console.log(`✅ Mock insert to ${table}:`, data);
    return { data: { id: `${table}_${Date.now()}`, ...data }, error: null };
  },

  select: (columns?: string) => ({
    eq: (column: string, value: any) => ({
      single: async () => {
        await delay();
        console.log(`✅ Mock select from ${table} where ${column}=${value}`);
        return { data: null, error: null };
      },
      then: async (callback: any) => {
        await delay();
        console.log(`✅ Mock select from ${table} where ${column}=${value}`);
        return callback({ data: [], error: null });
      },
    }),
    then: async (callback: any) => {
      await delay();
      console.log(`✅ Mock select from ${table}`);
      return callback({ data: [], error: null });
    },
  }),

  update: (data: any) => ({
    eq: (column: string, value: any) => ({
      then: async (callback: any) => {
        await delay();
        console.log(`✅ Mock update ${table} where ${column}=${value}:`, data);
        return callback({ data, error: null });
      },
    }),
  }),

  delete: () => ({
    eq: (column: string, value: any) => ({
      then: async (callback: any) => {
        await delay();
        console.log(`✅ Mock delete from ${table} where ${column}=${value}`);
        return callback({ error: null });
      },
    }),
  }),
});

// Export mock Supabase client
export const supabase = {
  auth: mockAuth,
  from: mockFrom,
};

// Log that we're using mock
console.log('🔶 Using MOCK Supabase - Frontend only mode');
console.log('🔶 All data is simulated and stored in AsyncStorage');
console.log('🔶 Replace lib/supabase.ts when ready to add backend');