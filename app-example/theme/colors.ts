// app-example/theme/colors.ts

export const colors = {
  // Primary Colors
  primary: '#1E3A8A',
  primaryLight: '#3B82F6',
  primaryDark: '#1E40AF',
  primarySoft: '#DBEAFE', // Added for soft backgrounds
  
  // Background Colors
  background: '#F8FAFC',
  cardBackground: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceLight: '#F1F5F9', // Added for light surface backgrounds
  
  // Status Colors
  success: '#22C55E',
  successLight: '#DCFCE7',
  warning: '#FACC15',
  warningLight: '#FEF9C3',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  
  // Accent Colors
  accent: '#EC4899', // Added for accent elements
  accentLight: '#FCE7F3', // Added for light accent backgrounds
  
  // Text Colors
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textInverse: '#FFFFFF',
  textLink: '#3B82F6',
  
  // Border Colors
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  borderFocus: '#3B82F6',
  
  // Common Colors
  white: '#FFFFFF',
  black: '#000000',
  
  // Misc
  overlay: 'rgba(0, 0, 0, 0.5)',
  disabled: '#D1D5DB',
  shadow: 'rgba(0, 0, 0, 0.1)',
  placeholder: '#9CA3AF', // Added for placeholder text
  
  // Status Indicator
  online: '#22C55E',
  offline: '#9CA3AF',
  busy: '#EF4444',
} as const;

export type ColorKeys = keyof typeof colors;