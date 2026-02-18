// screens/PartiesScreen.tsx

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  Text,
  TextInput,
  Dimensions,
  ScrollView,
  Alert,
  Animated,
  Platform,
  Modal,
  KeyboardAvoidingView,
  Linking,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';
import type { Party } from '../types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface PartiesScreenProps {
  navigation: any;
}

type FilterType = 'all' | 'customer' | 'supplier';
type PartyType = 'customer' | 'supplier' | 'both';

type RootStackNav = NativeStackNavigationProp<any>;

// ─── COLORS ───────────────────────────────────────────────
const COLORS = {
  primary: '#4F46E5',
  primaryDark: '#4338CA',
  primaryLight: '#EEF2FF',
  success: '#10B981',
  successDark: '#059669',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningDark: '#D97706',
  warningLight: '#FFFBEB',
  danger: '#EF4444',
  dangerDark: '#DC2626',
  dangerLight: '#FEF2F2',
  purple: '#8B5CF6',
  purpleDark: '#7C3AED',
  purpleLight: '#F5F3FF',
  blue: '#3B82F6',
  blueLight: '#EFF6FF',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  overlay: 'rgba(0, 0, 0, 0.5)',
  teal: '#14B8A6',
  tealLight: '#F0FDFA',
  orange: '#F97316',
  orangeLight: '#FFF7ED',
} as const;

const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
};

const AVATAR_COLORS = [
  '#4F46E5', '#7C3AED', '#EC4899', '#EF4444',
  '#F59E0B', '#10B981', '#3B82F6', '#6366F1',
  '#8B5CF6', '#14B8A6', '#F97316', '#06B6D4',
];

// ─── EXTENDED PARTY TYPE ──────────────────────────────────
interface ExtendedParty extends Omit<Party, 'type'> {
  type: PartyType;
  creditLimit?: number;
  customerSince?: string;
  tags?: string[];
  transactions?: Transaction[];
}

interface Transaction {
  id: string;
  date: string;
  description: string;
  type: 'credit' | 'debit';
  amount: number;
  balance: number;
  invoiceNo?: string;
}

interface PartyFormData {
  name: string;
  type: PartyType;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  balance: string;
  creditLimit: string;
  customerSince: string;
}

// ─── UTILITIES ───────────────────────────────────────────
const formatCurrency = (amount: number): string => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const getInitials = (name: string): string =>
  name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);

const getAvatarColor = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const useDebouncedValue = (value: string, delay: number = 300): string => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
};

// ─── GSTIN VALIDATOR ─────────────────────────────────────
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const validateGSTIN = (gstin: string): { valid: boolean; message: string } => {
  if (!gstin) return { valid: true, message: '' };
  const cleaned = gstin.trim().toUpperCase();
  if (cleaned.length < 15) return { valid: false, message: `${cleaned.length}/15 characters entered` };
  if (!GSTIN_REGEX.test(cleaned)) return { valid: false, message: 'Invalid GSTIN format' };
  return { valid: true, message: 'Valid GSTIN ✓' };
};

const getGSTINState = (gstin: string): string => {
  const STATE_CODES: Record<string, string> = {
    '01': 'J&K', '02': 'HP', '03': 'Punjab', '04': 'Chandigarh',
    '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan',
    '09': 'UP', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
    '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura',
    '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand',
    '21': 'Odisha', '22': 'Chhattisgarh', '23': 'MP', '24': 'Gujarat',
    '27': 'Maharashtra', '29': 'Karnataka', '32': 'Kerala', '33': 'Tamil Nadu',
    '36': 'Telangana', '37': 'Andhra Pradesh',
  };
  const code = gstin.substring(0, 2);
  return STATE_CODES[code] || '';
};

// ─── MOCK DATA ───────────────────────────────────────────
const MOCK_TRANSACTIONS: Transaction[] = [
  { id: 't1', date: '2024-01-15', description: 'Invoice #INV-001', type: 'debit', amount: 15000, balance: 25000, invoiceNo: 'INV-001' },
  { id: 't2', date: '2024-01-20', description: 'Payment Received', type: 'credit', amount: 10000, balance: 10000 },
  { id: 't3', date: '2024-02-01', description: 'Invoice #INV-002', type: 'debit', amount: 25000, balance: 35000, invoiceNo: 'INV-002' },
  { id: 't4', date: '2024-02-10', description: 'Payment Received', type: 'credit', amount: 5000, balance: 30000 },
  { id: 't5', date: '2024-02-20', description: 'Invoice #INV-003', type: 'debit', amount: 5000, balance: 35000, invoiceNo: 'INV-003' },
];

const INITIAL_PARTIES: ExtendedParty[] = [
  {
    id: '1', name: 'ABC Traders', type: 'customer',
    gstin: '27AABCU9603R1ZM', phone: '+91 98765 43210',
    email: 'abc@traders.com',
    address: 'Shop No 12, Market Road, Mumbai, Maharashtra 400001',
    balance: 25000, createdAt: '2024-01-01',
    creditLimit: 50000, customerSince: '2024-01-01',
    transactions: MOCK_TRANSACTIONS,
  },
  {
    id: '2', name: 'XYZ Enterprises', type: 'both',
    gstin: '29AABCU9603R1ZN', phone: '+91 98765 43211',
    email: 'xyz@enterprises.com',
    address: '45, Industrial Area, Bangalore, Karnataka 560001',
    balance: -15000, createdAt: '2024-01-02',
    creditLimit: 20000, customerSince: '2024-01-02',
    transactions: MOCK_TRANSACTIONS.slice(0, 3),
  },
  {
    id: '3', name: 'Global Suppliers', type: 'supplier',
    gstin: '24AABCU9603R1ZO', phone: '+91 98765 43212',
    email: 'global@suppliers.com',
    address: 'Plot 7, GIDC, Ahmedabad, Gujarat 380015',
    balance: -45000, createdAt: '2024-01-03',
    creditLimit: 100000, customerSince: '2024-01-03',
    transactions: MOCK_TRANSACTIONS.slice(1, 4),
  },
  {
    id: '4', name: 'Metro Distributors', type: 'supplier',
    gstin: '07AABCU9603R1ZP', phone: '+91 98765 43213',
    email: 'metro@dist.com',
    address: 'B-12, Okhla Phase 2, New Delhi 110020',
    balance: 18500, createdAt: '2024-01-04',
    customerSince: '2024-01-04',
    transactions: MOCK_TRANSACTIONS.slice(2, 5),
  },
  {
    id: '5', name: 'Prime Electronics', type: 'customer',
    gstin: '33AABCU9603R1ZQ', phone: '+91 98765 43214',
    email: 'prime@electronics.in',
    address: '23, Anna Nagar, Chennai, Tamil Nadu 600040',
    balance: 67000, createdAt: '2024-01-05',
    creditLimit: 60000, customerSince: '2024-01-05',
    transactions: MOCK_TRANSACTIONS,
  },
  {
    id: '6', name: 'Sunrise Industries', type: 'supplier',
    phone: '+91 99887 76655', email: 'sunrise@ind.com',
    address: 'Sector 5, Noida, UP 201301',
    balance: 0, createdAt: '2024-01-06',
    customerSince: '2024-01-06',
    transactions: [],
  },
];

// ─── SKELETON ────────────────────────────────────────────
const SkeletonPulse: React.FC<{
  width: number | string; height: number;
  borderRadius?: number; style?: any;
}> = ({ width: w, height: h, borderRadius = 8, style }) => {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 0.7, duration: 800, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View style={[{ width: w as any, height: h, borderRadius, backgroundColor: '#E5E7EB', opacity: pulseAnim }, style]} />
  );
};

const SkeletonList: React.FC = () => (
  <View style={{ padding: 16 }}>
    <SkeletonPulse width="40%" height={32} style={{ marginBottom: 8 }} />
    <SkeletonPulse width="55%" height={16} style={{ marginBottom: 20 }} />
    <SkeletonPulse width="100%" height={160} borderRadius={20} style={{ marginBottom: 16 }} />
    {[1, 2, 3].map((i) => (
      <View key={i} style={{ marginBottom: 12 }}>
        <View style={[styles.partyCard, { padding: 16 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <SkeletonPulse width={48} height={48} borderRadius={14} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <SkeletonPulse width="65%" height={16} />
              <SkeletonPulse width="45%" height={12} style={{ marginTop: 8 }} />
            </View>
          </View>
          <SkeletonPulse width="100%" height={60} borderRadius={12} />
        </View>
      </View>
    ))}
  </View>
);

// ─── BIG STATS CARD ──────────────────────────────────────
const BigStatsCard: React.FC<{
  toReceive: number; toPay: number; partyCount: number;
}> = React.memo(({ toReceive, toPay, partyCount }) => {
  const scale = useRef(new Animated.Value(0.9)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  const net = toReceive - toPay;
  const netColor = net >= 0 ? COLORS.success : COLORS.danger;

  return (
    <Animated.View style={[styles.bigStatsCard, { opacity: fade, transform: [{ scale }] }]}>
      <View style={styles.mainAmountSection}>
        <Text style={styles.mainAmountLabel}>Net Balance</Text>
        <Text style={[styles.mainAmount, { color: netColor }]}>{formatCurrency(net)}</Text>
        <View style={styles.invoiceCountBadge}>
          <Ionicons name="people-outline" size={14} color={COLORS.primary} />
          <Text style={styles.invoiceCountText}>{partyCount} Parties</Text>
        </View>
      </View>
      <View style={styles.statsDivider} />
      <View style={styles.subStatsRow}>
        <View style={styles.subStatItem}>
          <View style={[styles.subStatIcon, { backgroundColor: COLORS.successLight }]}>
            <Ionicons name="trending-down" size={18} color={COLORS.success} />
          </View>
          <View>
            <Text style={styles.subStatLabel}>To Receive</Text>
            <Text style={[styles.subStatAmount, { color: COLORS.success }]}>{formatCurrency(toReceive)}</Text>
          </View>
        </View>
        <View style={styles.subStatDivider} />
        <View style={styles.subStatItem}>
          <View style={[styles.subStatIcon, { backgroundColor: COLORS.dangerLight }]}>
            <Ionicons name="trending-up" size={18} color={COLORS.danger} />
          </View>
          <View>
            <Text style={styles.subStatLabel}>To Pay</Text>
            <Text style={[styles.subStatAmount, { color: COLORS.danger }]}>{formatCurrency(toPay)}</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
});

// ─── QUICK ACTIONS ───────────────────────────────────────
const QuickActionButton: React.FC<{
  onPress: () => void; icon: React.ReactNode;
  label: string; bgColor: string; delay: number;
}> = React.memo(({ onPress, icon, label, bgColor, delay }) => {
  const slideY = useRef(new Animated.Value(40)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, tension: 50, friction: 7, delay, useNativeDriver: true }),
    ]).start();
  }, [delay]);

  return (
    <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateY: slideY }, { scale: press }] }}>
      <TouchableOpacity
        style={styles.quickActionBtn} onPress={onPress}
        onPressIn={() => Animated.spring(press, { toValue: 0.93, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
        activeOpacity={1}
      >
        <View style={[styles.quickActionIcon, { backgroundColor: bgColor }]}>{icon}</View>
        <Text style={styles.quickActionLabel}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
});

const QuickActions: React.FC<{
  onAddParty: () => void; onAddCustomer: () => void;
  onAddSupplier: () => void; onImportContact: () => void;
}> = React.memo(({ onAddParty, onAddCustomer, onAddSupplier, onImportContact }) => (
  <View style={styles.quickActionsContainer}>
    <QuickActionButton
      onPress={onAddParty}
      icon={<Ionicons name="add" size={22} color="#FFF" />}
      label="Add Party" bgColor={COLORS.primary} delay={0}
    />
    <QuickActionButton
      onPress={onAddCustomer}
      icon={<Feather name="user" size={20} color="#FFF" />}
      label="Customer" bgColor={COLORS.success} delay={100}
    />
    <QuickActionButton
      onPress={onAddSupplier}
      icon={<Feather name="package" size={20} color="#FFF" />}
      label="Supplier" bgColor={COLORS.purple} delay={200}
    />
    <QuickActionButton
      onPress={onImportContact}
      icon={<Feather name="user-plus" size={20} color="#FFF" />}
      label="Import" bgColor={COLORS.teal} delay={300}
    />
  </View>
));

// ─── FILTER TAB ──────────────────────────────────────────
const FilterTab: React.FC<{
  filterKey: string; label: string; count: number;
  color: string; isActive: boolean; onPress: (k: string) => void;
}> = React.memo(({ filterKey, label, count, color, isActive, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const handle = useCallback(() => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 0.92, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }),
    ]).start();
    onPress(filterKey);
  }, [filterKey, onPress]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.filterTab, isActive && { backgroundColor: color, borderColor: color }]}
        onPress={handle} activeOpacity={0.7}
      >
        <Text style={[styles.filterTabLabel, isActive && { color: '#FFF' }]}>{label}</Text>
        <View style={[styles.filterTabBadge, isActive && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
          <Text style={[styles.filterTabCount, isActive && { color: '#FFF' }]}>{count}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const StatusFilters: React.FC<{
  activeFilter: string;
  counts: { all: number; customer: number; supplier: number; both: number };
  onFilterChange: (f: string) => void;
}> = React.memo(({ activeFilter, counts, onFilterChange }) => {
  const filters = useMemo(() => [
    { key: 'all', label: 'All', count: counts.all, color: COLORS.primary },
    { key: 'customer', label: 'Customers', count: counts.customer, color: COLORS.success },
    { key: 'supplier', label: 'Suppliers', count: counts.supplier, color: COLORS.purple },
    { key: 'both', label: 'Both', count: counts.both, color: COLORS.teal },
  ], [counts]);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScrollContent}>
      {filters.map((f) => (
        <FilterTab key={f.key} filterKey={f.key} label={f.label} count={f.count}
          color={f.color} isActive={activeFilter === f.key} onPress={onFilterChange} />
      ))}
    </ScrollView>
  );
});

// ─── CREDIT LIMIT BADGE ──────────────────────────────────
const CreditLimitBadge: React.FC<{ balance: number; creditLimit: number }> = React.memo(({ balance, creditLimit }) => {
  const used = Math.max(balance, 0);
  const pct = creditLimit > 0 ? Math.min((used / creditLimit) * 100, 100) : 0;
  const isWarning = pct >= 80;
  const isExceeded = used > creditLimit;

  const color = isExceeded ? COLORS.danger : isWarning ? COLORS.warning : COLORS.success;
  const bgColor = isExceeded ? COLORS.dangerLight : isWarning ? COLORS.warningLight : COLORS.successLight;

  return (
    <View style={[styles.creditLimitBadge, { backgroundColor: bgColor, borderColor: color + '30' }]}>
      <View style={styles.creditLimitHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons
            name={isExceeded ? 'warning' : isWarning ? 'alert-circle' : 'shield-checkmark'}
            size={12} color={color}
          />
          <Text style={[styles.creditLimitLabel, { color }]}>
            {isExceeded ? 'Limit Exceeded!' : isWarning ? 'Near Credit Limit' : 'Credit Limit'}
          </Text>
        </View>
        <Text style={[styles.creditLimitPct, { color }]}>{pct.toFixed(0)}%</Text>
      </View>
      <View style={styles.creditProgressBg}>
        <View style={[styles.creditProgressFill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
      <View style={styles.creditLimitFooter}>
        <Text style={[styles.creditLimitUsed, { color: COLORS.textSecondary }]}>
          Used: {formatCurrency(used)}
        </Text>
        <Text style={[styles.creditLimitMax, { color: COLORS.textSecondary }]}>
          Limit: {formatCurrency(creditLimit)}
        </Text>
      </View>
    </View>
  );
});

// ─── PARTY TYPE BADGE ────────────────────────────────────
const PartyTypeBadge: React.FC<{ type: PartyType }> = React.memo(({ type }) => {
  if (type === 'both') {
    return (
      <View style={styles.bothBadge}>
        <View style={[styles.miniTypeBadge, { backgroundColor: COLORS.successLight }]}>
          <Text style={[styles.miniTypeBadgeText, { color: COLORS.success }]}>Customer</Text>
        </View>
        <View style={[styles.miniTypeBadge, { backgroundColor: COLORS.purpleLight }]}>
          <Text style={[styles.miniTypeBadgeText, { color: COLORS.purple }]}>Supplier</Text>
        </View>
      </View>
    );
  }
  return (
    <Text style={styles.partyType}>
      {type === 'customer' ? 'Customer' : 'Supplier'}
    </Text>
  );
});

// ─── PARTY CARD ──────────────────────────────────────────
const PartyCard: React.FC<{
  party: ExtendedParty;
  onPress: () => void;
  onCall: () => void;
  onWhatsApp: () => void;
  onEmail: () => void;
  onDelete: () => void;
  onSendReminder: () => void;
  index: number;
}> = React.memo(({ party, onPress, onCall, onWhatsApp, onEmail, onDelete, onSendReminder, index }) => {
  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(30)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const delay = Math.min(index * 80, 400);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, tension: 50, friction: 7, delay, useNativeDriver: true }),
    ]).start();
  }, [index]);

  const initials = getInitials(party.name);
  const avatarColor = getAvatarColor(party.name);
  const balColor = party.balance > 0 ? COLORS.success : party.balance < 0 ? COLORS.danger : COLORS.textTertiary;
  const balLabel = party.balance > 0 ? 'To Receive' : party.balance < 0 ? 'To Pay' : 'Settled';

  // Credit limit warning
  const showCreditWarning = party.creditLimit && party.creditLimit > 0 &&
    party.balance > 0 && (party.balance / party.creditLimit) >= 0.8;

  // Customer since
  const customerSinceText = party.customerSince
    ? `Since ${new Date(party.customerSince).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`
    : null;

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }, { scale: press }] }}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={() => Animated.spring(press, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
        activeOpacity={1}
      >
        <View style={styles.partyCard}>
          {/* Header */}
          <View style={styles.partyHeader}>
            <View style={[styles.partyAvatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.partyAvatarText}>{initials}</Text>
            </View>
            <View style={styles.partyInfo}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.partyName} numberOfLines={1}>{party.name}</Text>
                {showCreditWarning && (
                  <Ionicons name="warning" size={14} color={COLORS.warning} />
                )}
              </View>
              <View style={styles.partyMeta}>
                <PartyTypeBadge type={party.type} />
                {party.gstin && (
                  <>
                    <View style={styles.metaDot} />
                    <Text style={styles.partyGstin} numberOfLines={1}>
                      {party.gstin.substring(0, 10)}...
                    </Text>
                  </>
                )}
              </View>
              {customerSinceText && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <Feather name="clock" size={10} color={COLORS.textTertiary} />
                  <Text style={styles.customerSinceText}>{customerSinceText}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Balance Section */}
          <View style={styles.balanceSection}>
            <View style={styles.balanceRow}>
              <View>
                <Text style={styles.balanceLabel}>Balance</Text>
                <Text style={[styles.balanceAmount, { color: balColor }]}>
                  {formatCurrency(party.balance)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <View style={[styles.balanceStatusBadge, { backgroundColor: balColor + '15' }]}>
                  <Ionicons
                    name={party.balance > 0 ? 'trending-down' : party.balance < 0 ? 'trending-up' : 'remove'}
                    size={14} color={balColor}
                  />
                  <Text style={[styles.balanceStatusText, { color: balColor }]}>{balLabel}</Text>
                </View>
                {party.creditLimit && party.creditLimit > 0 && (
                  <Text style={styles.creditLimitSmall}>
                    Limit: {formatCurrency(party.creditLimit)}
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Credit Limit Warning */}
          {party.creditLimit && party.creditLimit > 0 && party.balance > 0 && (
            <CreditLimitBadge balance={party.balance} creditLimit={party.creditLimit} />
          )}

          {/* Contact Info */}
          {(party.phone || party.email) && (
            <View style={styles.contactSection}>
              {party.phone && (
                <View style={styles.contactItem}>
                  <Feather name="phone" size={12} color={COLORS.textTertiary} />
                  <Text style={styles.contactText} numberOfLines={1}>{party.phone}</Text>
                </View>
              )}
              {party.email && (
                <View style={styles.contactItem}>
                  <Feather name="mail" size={12} color={COLORS.textTertiary} />
                  <Text style={styles.contactText} numberOfLines={1}>{party.email}</Text>
                </View>
              )}
            </View>
          )}

          {/* Actions */}
          <View style={styles.cardActions}>
            {party.phone && (
              <>
                <TouchableOpacity style={styles.actionBtn} onPress={onCall} activeOpacity={0.7}>
                  <Feather name="phone" size={16} color={COLORS.success} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={onWhatsApp} activeOpacity={0.7}>
                  <Ionicons name="logo-whatsapp" size={16} color="#25D366" />
                </TouchableOpacity>
              </>
            )}
            {party.email && (
              <TouchableOpacity style={styles.actionBtn} onPress={onEmail} activeOpacity={0.7}>
                <Feather name="mail" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            )}
            {/* Payment Reminder */}
            {party.balance !== 0 && party.phone && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: COLORS.warningLight }]}
                onPress={onSendReminder} activeOpacity={0.7}
              >
                <Ionicons name="notifications-outline" size={16} color={COLORS.warning} />
              </TouchableOpacity>
            )}
            <View style={{ flex: 1 }} />
            <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} activeOpacity={0.7}>
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

// ─── PARTY LEDGER MODAL ──────────────────────────────────
const PartyLedgerModal: React.FC<{
  visible: boolean;
  party: ExtendedParty | null;
  onClose: () => void;
  onShareStatement: () => void;
}> = React.memo(({ visible, party, onClose, onShareStatement }) => {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!party) return null;

  const transactions = party.transactions || [];

  const renderTransaction = ({ item, index }: { item: Transaction; index: number }) => {
    const isCredit = item.type === 'credit';
    const color = isCredit ? COLORS.success : COLORS.danger;
    const isLast = index === transactions.length - 1;

    return (
      <View style={[styles.txRow, isLast && styles.txRowLast]}>
        <View style={styles.txTimeline}>
          <View style={[styles.txDot, { backgroundColor: color }]} />
          {!isLast && <View style={styles.txLine} />}
        </View>
        <View style={styles.txContent}>
          <View style={styles.txHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.txDescription} numberOfLines={1}>{item.description}</Text>
              {item.invoiceNo && (
                <Text style={styles.txInvoice}># {item.invoiceNo}</Text>
              )}
            </View>
            <Text style={[styles.txAmount, { color }]}>
              {isCredit ? '+' : '-'}{formatCurrency(item.amount)}
            </Text>
          </View>
          <View style={styles.txFooter}>
            <Text style={styles.txDate}>
              {new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
            <Text style={styles.txBalance}>Bal: {formatCurrency(item.balance)}</Text>
          </View>
        </View>
      </View>
    );
  };

  const balColor = party.balance > 0 ? COLORS.success : party.balance < 0 ? COLORS.danger : COLORS.textTertiary;

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.ledgerModal, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.dragHandle} />
        <View style={styles.ledgerHeader}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.ledgerTitle}>Party Ledger</Text>
            <Text style={styles.ledgerSubtitle}>{party.name}</Text>
          </View>
          <TouchableOpacity onPress={onShareStatement} style={styles.shareBtn} activeOpacity={0.7}>
            <Feather name="share-2" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Summary */}
        <View style={styles.ledgerSummary}>
          <View style={styles.ledgerSummaryItem}>
            <Text style={styles.ledgerSummaryLabel}>Opening</Text>
            <Text style={styles.ledgerSummaryValue}>₹0</Text>
          </View>
          <View style={styles.ledgerSummaryDivider} />
          <View style={styles.ledgerSummaryItem}>
            <Text style={styles.ledgerSummaryLabel}>Transactions</Text>
            <Text style={styles.ledgerSummaryValue}>{transactions.length}</Text>
          </View>
          <View style={styles.ledgerSummaryDivider} />
          <View style={styles.ledgerSummaryItem}>
            <Text style={styles.ledgerSummaryLabel}>Closing</Text>
            <Text style={[styles.ledgerSummaryValue, { color: balColor }]}>
              {formatCurrency(party.balance)}
            </Text>
          </View>
        </View>

        {/* Transaction List */}
        {transactions.length > 0 ? (
          <FlatList
            data={transactions}
            keyExtractor={(t) => t.id}
            renderItem={renderTransaction}
            contentContainerStyle={styles.txList}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <View style={styles.ledgerEmpty}>
            <Ionicons name="receipt-outline" size={48} color={COLORS.textTertiary} />
            <Text style={styles.ledgerEmptyText}>No transactions yet</Text>
          </View>
        )}

        {/* Share Statement Button */}
        <View style={styles.ledgerFooter}>
          <TouchableOpacity style={styles.shareStatementBtn} onPress={onShareStatement} activeOpacity={0.8}>
            <Feather name="file-text" size={18} color="#FFF" />
            <Text style={styles.shareStatementBtnText}>Share Statement (PDF)</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
});

// ─── ADD/EDIT PARTY MODAL ────────────────────────────────
const AddEditPartyModal: React.FC<{
  visible: boolean;
  party: ExtendedParty | null;
  onClose: () => void;
  onSave: (partyData: PartyFormData, isEdit: boolean, partyId?: string) => void;
}> = React.memo(({ visible, party, onClose, onSave }) => {
  const isEdit = !!(party && party.id);

  const [formData, setFormData] = useState<PartyFormData>({
    name: '', type: 'customer', gstin: '', phone: '',
    email: '', address: '', balance: '0', creditLimit: '', customerSince: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof PartyFormData, string>>>({});
  const [gstinStatus, setGstinStatus] = useState<{ valid: boolean; message: string; state?: string }>({ valid: true, message: '' });

  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      if (party && party.id) {
        setFormData({
          name: party.name,
          type: party.type,
          gstin: party.gstin || '',
          phone: party.phone || '',
          email: party.email || '',
          address: party.address || '',
          balance: party.balance.toString(),
          creditLimit: party.creditLimit?.toString() || '',
          customerSince: party.customerSince || '',
        });
        if (party.gstin) {
          const result = validateGSTIN(party.gstin);
          setGstinStatus({ ...result, state: result.valid ? getGSTINState(party.gstin) : '' });
        }
      } else {
        const defaultType = (party?.type as PartyType) || 'customer';
        setFormData({
          name: '', type: defaultType, gstin: '', phone: '',
          email: '', address: '', balance: '0', creditLimit: '', customerSince: '',
        });
        setGstinStatus({ valid: true, message: '' });
      }
      setErrors({});
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, party]);

  // Real-time GSTIN validation
  const handleGSTINChange = useCallback((val: string) => {
    const upper = val.toUpperCase();
    updateField('gstin', upper);
    if (upper.length === 0) {
      setGstinStatus({ valid: true, message: '' });
      return;
    }
    const result = validateGSTIN(upper);
    const state = result.valid ? getGSTINState(upper) : '';
    setGstinStatus({ ...result, state });
  }, []);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof PartyFormData, string>> = {};
    if (!formData.name.trim()) newErrors.name = 'Party name is required';
    if (formData.phone && !/^[+]?[\d\s-]{10,}$/.test(formData.phone)) newErrors.phone = 'Invalid phone number';
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email address';
    if (formData.gstin && !validateGSTIN(formData.gstin).valid) newErrors.gstin = 'Invalid GSTIN format';
    if (formData.creditLimit && isNaN(parseFloat(formData.creditLimit))) newErrors.creditLimit = 'Enter valid amount';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (validateForm()) {
      onSave(formData, isEdit, party?.id);
      onClose();
    }
  };

  const updateField = (field: keyof PartyFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[styles.formModal, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.dragHandle} />
          <View style={styles.formHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.formTitle}>{isEdit ? 'Edit Party' : 'Add New Party'}</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView style={styles.formContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

            {/* Party Type Selection — Now with "Both" option */}
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Party Type</Text>
              <View style={styles.typeSelector}>
                {([
                  { key: 'customer', label: 'Customer', icon: 'user', color: COLORS.success, bg: COLORS.successLight },
                  { key: 'supplier', label: 'Supplier', icon: 'package', color: COLORS.purple, bg: COLORS.purpleLight },
                  { key: 'both', label: 'Both', icon: 'users', color: COLORS.teal, bg: COLORS.tealLight },
                ] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.typeOption,
                      formData.type === opt.key && { ...styles.typeOptionActive, borderColor: opt.color },
                    ]}
                    onPress={() => updateField('type', opt.key)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.typeIcon, formData.type === opt.key && { backgroundColor: opt.bg }]}>
                      <Feather name={opt.icon} size={18} color={formData.type === opt.key ? opt.color : COLORS.textTertiary} />
                    </View>
                    <Text style={[styles.typeLabel, formData.type === opt.key && { color: opt.color, fontSize: 12 }]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Basic Information */}
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Basic Information</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Party Name <Text style={styles.required}>*</Text></Text>
                <TextInput
                  style={[styles.input, errors.name && styles.inputError]}
                  placeholder="Enter party name"
                  placeholderTextColor={COLORS.textTertiary}
                  value={formData.name}
                  onChangeText={(val) => updateField('name', val)}
                  autoCapitalize="words"
                />
                {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Opening Balance</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={COLORS.textTertiary}
                  value={formData.balance}
                  onChangeText={(val) => updateField('balance', val)}
                  keyboardType="numeric"
                />
                <Text style={styles.inputHint}>Positive for receivable, negative for payable</Text>
              </View>

              {/* Credit Limit */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Credit Limit
                  <Text style={{ color: COLORS.textTertiary, fontWeight: '400' }}> (optional)</Text>
                </Text>
                <View style={styles.inputWithIcon}>
                  <Ionicons name="shield-outline" size={18} color={COLORS.textTertiary} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.inputWithIconField, errors.creditLimit && styles.inputError]}
                    placeholder="e.g. 50000"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.creditLimit}
                    onChangeText={(val) => updateField('creditLimit', val)}
                    keyboardType="numeric"
                  />
                </View>
                {errors.creditLimit
                  ? <Text style={styles.errorText}>{errors.creditLimit}</Text>
                  : <Text style={styles.inputHint}>Warning will show when balance approaches this limit</Text>
                }
              </View>

              {/* Customer Since */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Customer Since
                  <Text style={{ color: COLORS.textTertiary, fontWeight: '400' }}> (optional)</Text>
                </Text>
                <View style={styles.inputWithIcon}>
                  <Feather name="calendar" size={18} color={COLORS.textTertiary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.inputWithIconField}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.customerSince}
                    onChangeText={(val) => updateField('customerSince', val)}
                  />
                </View>
                <Text style={styles.inputHint}>Date when this party relationship started</Text>
              </View>
            </View>

            {/* Contact Information */}
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Contact Information</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <View style={styles.inputWithIcon}>
                  <Feather name="phone" size={18} color={COLORS.textTertiary} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.inputWithIconField, errors.phone && styles.inputError]}
                    placeholder="+91 98765 43210"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.phone}
                    onChangeText={(val) => updateField('phone', val)}
                    keyboardType="phone-pad"
                  />
                </View>
                {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <View style={styles.inputWithIcon}>
                  <Feather name="mail" size={18} color={COLORS.textTertiary} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.inputWithIconField, errors.email && styles.inputError]}
                    placeholder="email@example.com"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.email}
                    onChangeText={(val) => updateField('email', val)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
                {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
              </View>
            </View>

            {/* Tax Information — Real-time GSTIN Validation */}
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Tax Information</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>GSTIN</Text>
                <View style={[
                  styles.inputWithIcon,
                  formData.gstin.length > 0 && !gstinStatus.valid && styles.inputError,
                  formData.gstin.length === 15 && gstinStatus.valid && { borderColor: COLORS.success },
                ]}>
                  <Ionicons name="shield-checkmark-outline" size={18}
                    color={
                      formData.gstin.length === 0 ? COLORS.textTertiary
                        : gstinStatus.valid && formData.gstin.length === 15 ? COLORS.success
                        : !gstinStatus.valid ? COLORS.danger
                        : COLORS.textTertiary
                    }
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.inputWithIconField}
                    placeholder="27AABCU9603R1ZM"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.gstin}
                    onChangeText={handleGSTINChange}
                    autoCapitalize="characters"
                    maxLength={15}
                  />
                  {formData.gstin.length > 0 && (
                    <View style={{ paddingRight: 8 }}>
                      {gstinStatus.valid && formData.gstin.length === 15
                        ? <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                        : formData.gstin.length === 15
                        ? <Ionicons name="close-circle" size={18} color={COLORS.danger} />
                        : <Text style={{ fontSize: 10, color: COLORS.textTertiary }}>{formData.gstin.length}/15</Text>
                      }
                    </View>
                  )}
                </View>
                {formData.gstin.length > 0 && (
                  <View style={styles.gstinStatusRow}>
                    {gstinStatus.valid && formData.gstin.length === 15 ? (
                      <>
                        <Ionicons name="checkmark-circle" size={13} color={COLORS.success} />
                        <Text style={[styles.gstinStatusText, { color: COLORS.success }]}>
                          Valid GSTIN{gstinStatus.state ? ` · ${gstinStatus.state}` : ''}
                        </Text>
                      </>
                    ) : !gstinStatus.valid && formData.gstin.length === 15 ? (
                      <>
                        <Ionicons name="close-circle" size={13} color={COLORS.danger} />
                        <Text style={[styles.gstinStatusText, { color: COLORS.danger }]}>
                          {gstinStatus.message}
                        </Text>
                      </>
                    ) : (
                      <>
                        <Ionicons name="information-circle-outline" size={13} color={COLORS.textTertiary} />
                        <Text style={[styles.gstinStatusText, { color: COLORS.textTertiary }]}>
                          {gstinStatus.message || `${formData.gstin.length}/15 characters`}
                        </Text>
                      </>
                    )}
                  </View>
                )}
                {errors.gstin && <Text style={styles.errorText}>{errors.gstin}</Text>}
              </View>
            </View>

            {/* Address */}
            <View style={styles.formSection}>
              <Text style={styles.formSectionTitle}>Address</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Address</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter complete address"
                  placeholderTextColor={COLORS.textTertiary}
                  value={formData.address}
                  onChangeText={(val) => updateField('address', val)}
                  multiline numberOfLines={4} textAlignVertical="top"
                />
              </View>
            </View>

            <View style={{ height: 100 }} />
          </ScrollView>

          <View style={styles.formFooter}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.8}>
              <Ionicons name="checkmark" size={20} color="#FFF" />
              <Text style={styles.saveBtnText}>{isEdit ? 'Update Party' : 'Save Party'}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

// ─── PARTY DETAILS MODAL ─────────────────────────────────
const PartyDetailsModal: React.FC<{
  visible: boolean;
  party: ExtendedParty | null;
  onClose: () => void;
  onEdit: (party: ExtendedParty) => void;
  onDelete: (party: ExtendedParty) => void;
  onCall: (phone: string) => void;
  onWhatsApp: (phone: string) => void;
  onEmail: (email: string) => void;
  onViewLedger: (party: ExtendedParty) => void;
  onSendReminder: (party: ExtendedParty) => void;
  onShareStatement: (party: ExtendedParty) => void;
}> = React.memo(({ visible, party, onClose, onEdit, onDelete, onCall, onWhatsApp, onEmail, onViewLedger, onSendReminder, onShareStatement }) => {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!party) return null;

  const initials = getInitials(party.name);
  const avatarColor = getAvatarColor(party.name);
  const balColor = party.balance > 0 ? COLORS.success : party.balance < 0 ? COLORS.danger : COLORS.textTertiary;
  const balLabel = party.balance > 0 ? 'Amount to Receive' : party.balance < 0 ? 'Amount to Pay' : 'Balance Settled';

  const handleDelete = () => {
    Alert.alert(
      'Delete Party',
      `Are you sure you want to delete "${party.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => { onDelete(party); onClose(); } },
      ]
    );
  };

  // Customer Since formatted
  const customerSinceFormatted = party.customerSince
    ? new Date(party.customerSince).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  // Days since
  const daysSince = party.customerSince
    ? Math.floor((Date.now() - new Date(party.customerSince).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[styles.detailsModal, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.dragHandle} />
          <View style={styles.detailsHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.detailsTitle}>Party Details</Text>
            <TouchableOpacity onPress={() => { onEdit(party); onClose(); }} style={styles.editBtn} activeOpacity={0.7}>
              <Feather name="edit-2" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.detailsContent} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Profile Section */}
            <View style={styles.profileSection}>
              <View style={[styles.profileAvatar, { backgroundColor: avatarColor }]}>
                <Text style={styles.profileAvatarText}>{initials}</Text>
              </View>
              <Text style={styles.profileName}>{party.name}</Text>

              {/* Type Badge — supports "both" */}
              {party.type === 'both' ? (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  <View style={[styles.profileTypeBadge, { backgroundColor: COLORS.successLight }]}>
                    <Feather name="user" size={13} color={COLORS.success} />
                    <Text style={[styles.profileTypeBadgeText, { color: COLORS.success }]}>Customer</Text>
                  </View>
                  <View style={[styles.profileTypeBadge, { backgroundColor: COLORS.purpleLight }]}>
                    <Feather name="package" size={13} color={COLORS.purple} />
                    <Text style={[styles.profileTypeBadgeText, { color: COLORS.purple }]}>Supplier</Text>
                  </View>
                </View>
              ) : (
                <View style={[styles.profileTypeBadge, {
                  backgroundColor: party.type === 'customer' ? COLORS.successLight : COLORS.purpleLight
                }]}>
                  <Feather name={party.type === 'customer' ? 'user' : 'package'} size={14}
                    color={party.type === 'customer' ? COLORS.success : COLORS.purple} />
                  <Text style={[styles.profileTypeBadgeText, {
                    color: party.type === 'customer' ? COLORS.success : COLORS.purple
                  }]}>
                    {party.type === 'customer' ? 'Customer' : 'Supplier'}
                  </Text>
                </View>
              )}

              {/* Customer Since Banner */}
              {customerSinceFormatted && (
                <View style={styles.customerSinceBanner}>
                  <Feather name="clock" size={13} color={COLORS.primary} />
                  <Text style={styles.customerSinceBannerText}>
                    Customer since {customerSinceFormatted}
                    {daysSince !== null && daysSince > 0 && ` · ${daysSince} days`}
                  </Text>
                </View>
              )}
            </View>

            {/* Balance Card */}
            <View style={[styles.balanceCard, { borderColor: balColor + '30' }]}>
              <Text style={styles.balanceCardLabel}>{balLabel}</Text>
              <Text style={[styles.balanceCardAmount, { color: balColor }]}>{formatCurrency(party.balance)}</Text>
              <View style={[styles.balanceCardBadge, { backgroundColor: balColor + '15' }]}>
                <Ionicons name={party.balance > 0 ? 'trending-down' : party.balance < 0 ? 'trending-up' : 'remove'} size={14} color={balColor} />
                <Text style={[styles.balanceCardBadgeText, { color: balColor }]}>
                  {party.balance > 0 ? 'Receivable' : party.balance < 0 ? 'Payable' : 'Settled'}
                </Text>
              </View>
            </View>

            {/* Credit Limit in Details */}
            {party.creditLimit && party.creditLimit > 0 && (
              <View style={styles.detailCreditSection}>
                <CreditLimitBadge balance={party.balance} creditLimit={party.creditLimit} />
              </View>
            )}

            {/* Quick Contact Actions */}
            <View style={styles.quickContactSection}>
              {party.phone && (
                <>
                  <TouchableOpacity style={styles.quickContactBtn} onPress={() => onCall(party.phone!)} activeOpacity={0.7}>
                    <View style={[styles.quickContactIcon, { backgroundColor: COLORS.successLight }]}>
                      <Feather name="phone" size={22} color={COLORS.success} />
                    </View>
                    <Text style={styles.quickContactLabel}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.quickContactBtn} onPress={() => onWhatsApp(party.phone!)} activeOpacity={0.7}>
                    <View style={[styles.quickContactIcon, { backgroundColor: '#25D366' + '15' }]}>
                      <Ionicons name="logo-whatsapp" size={22} color="#25D366" />
                    </View>
                    <Text style={styles.quickContactLabel}>WhatsApp</Text>
                  </TouchableOpacity>
                </>
              )}
              {party.email && (
                <TouchableOpacity style={styles.quickContactBtn} onPress={() => onEmail(party.email!)} activeOpacity={0.7}>
                  <View style={[styles.quickContactIcon, { backgroundColor: COLORS.primaryLight }]}>
                    <Feather name="mail" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.quickContactLabel}>Email</Text>
                </TouchableOpacity>
              )}
              {/* Ledger Button */}
              <TouchableOpacity style={styles.quickContactBtn} onPress={() => { onViewLedger(party); onClose(); }} activeOpacity={0.7}>
                <View style={[styles.quickContactIcon, { backgroundColor: COLORS.blueLight }]}>
                  <Feather name="book-open" size={22} color={COLORS.blue} />
                </View>
                <Text style={styles.quickContactLabel}>Ledger</Text>
              </TouchableOpacity>
              {/* Payment Reminder */}
              {party.balance !== 0 && party.phone && (
                <TouchableOpacity style={styles.quickContactBtn} onPress={() => onSendReminder(party)} activeOpacity={0.7}>
                  <View style={[styles.quickContactIcon, { backgroundColor: COLORS.warningLight }]}>
                    <Ionicons name="notifications-outline" size={22} color={COLORS.warning} />
                  </View>
                  <Text style={styles.quickContactLabel}>Remind</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Statement Share */}
            <TouchableOpacity
              style={styles.statementShareRow}
              onPress={() => { onShareStatement(party); onClose(); }}
              activeOpacity={0.7}
            >
              <View style={[styles.statementShareIcon, { backgroundColor: COLORS.primaryLight }]}>
                <Feather name="file-text" size={18} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.statementShareTitle}>Party Statement (PDF)</Text>
                <Text style={styles.statementShareDesc}>Share full transaction history as PDF</Text>
              </View>
              <Feather name="chevron-right" size={18} color={COLORS.textTertiary} />
            </TouchableOpacity>

            {/* Contact Information */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Contact Information</Text>
              <View style={styles.detailSectionCard}>
                {party.phone && (
                  <View style={styles.detailRow}>
                    <View style={styles.detailRowIcon}><Feather name="phone" size={16} color={COLORS.textTertiary} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailRowLabel}>Phone Number</Text>
                      <Text style={styles.detailRowValue}>{party.phone}</Text>
                    </View>
                  </View>
                )}
                {party.email && (
                  <View style={[styles.detailRow, !party.address && styles.detailRowLast]}>
                    <View style={styles.detailRowIcon}><Feather name="mail" size={16} color={COLORS.textTertiary} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailRowLabel}>Email</Text>
                      <Text style={styles.detailRowValue}>{party.email}</Text>
                    </View>
                  </View>
                )}
                {party.address && (
                  <View style={[styles.detailRow, styles.detailRowLast]}>
                    <View style={styles.detailRowIcon}><Feather name="map-pin" size={16} color={COLORS.textTertiary} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailRowLabel}>Address</Text>
                      <Text style={styles.detailRowValue}>{party.address}</Text>
                    </View>
                  </View>
                )}
                {!party.phone && !party.email && !party.address && (
                  <View style={styles.noDataRow}>
                    <Ionicons name="information-circle-outline" size={18} color={COLORS.textTertiary} />
                    <Text style={styles.noDataText}>No contact information available</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Tax Information */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Tax Information</Text>
              <View style={styles.detailSectionCard}>
                <View style={[styles.detailRow, styles.detailRowLast]}>
                  <View style={styles.detailRowIcon}>
                    <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.textTertiary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailRowLabel}>GSTIN</Text>
                    <Text style={styles.detailRowValue}>{party.gstin || 'Not provided'}</Text>
                    {party.gstin && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
                        <Text style={{ fontSize: 11, color: COLORS.success }}>
                          Valid · {getGSTINState(party.gstin) || 'State detected'}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>

            {/* Additional Information */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Additional Information</Text>
              <View style={styles.detailSectionCard}>
                {customerSinceFormatted && (
                  <View style={styles.detailRow}>
                    <View style={styles.detailRowIcon}><Feather name="clock" size={16} color={COLORS.textTertiary} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailRowLabel}>Customer Since</Text>
                      <Text style={styles.detailRowValue}>{customerSinceFormatted}</Text>
                      {daysSince !== null && daysSince > 0 && (
                        <Text style={{ fontSize: 12, color: COLORS.textTertiary, marginTop: 2 }}>
                          {daysSince >= 365
                            ? `${Math.floor(daysSince / 365)} year${Math.floor(daysSince / 365) > 1 ? 's' : ''} ago`
                            : `${daysSince} days ago`}
                        </Text>
                      )}
                    </View>
                  </View>
                )}
                {party.creditLimit && party.creditLimit > 0 && (
                  <View style={styles.detailRow}>
                    <View style={styles.detailRowIcon}><Ionicons name="shield-outline" size={16} color={COLORS.textTertiary} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.detailRowLabel}>Credit Limit</Text>
                      <Text style={styles.detailRowValue}>{formatCurrency(party.creditLimit)}</Text>
                    </View>
                  </View>
                )}
                <View style={styles.detailRow}>
                  <View style={styles.detailRowIcon}><Feather name="calendar" size={16} color={COLORS.textTertiary} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailRowLabel}>Created On</Text>
                    <Text style={styles.detailRowValue}>
                      {new Date(party.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </Text>
                  </View>
                </View>
                <View style={[styles.detailRow, styles.detailRowLast]}>
                  <View style={styles.detailRowIcon}><Feather name="hash" size={16} color={COLORS.textTertiary} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailRowLabel}>Party ID</Text>
                    <Text style={styles.detailRowValue}>{party.id}</Text>
                  </View>
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={styles.detailsFooter}>
            <TouchableOpacity style={styles.footerEditBtn} onPress={() => { onEdit(party); onClose(); }} activeOpacity={0.8}>
              <Feather name="edit-2" size={18} color={COLORS.primary} />
              <Text style={styles.footerEditBtnText}>Edit Party</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.footerDeleteBtn} onPress={handleDelete} activeOpacity={0.8}>
              <Feather name="trash-2" size={18} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

// ─── IMPORT CONTACT MODAL ────────────────────────────────
const ImportContactModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onImport: (contact: { name: string; phone: string }) => void;
}> = React.memo(({ visible, onClose, onImport }) => {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Mock contacts from phone
  const mockContacts = useMemo(() => [
    { id: 'c1', name: 'Rajesh Kumar', phone: '+91 98765 11111' },
    { id: 'c2', name: 'Priya Sharma', phone: '+91 98765 22222' },
    { id: 'c3', name: 'Amit Patel', phone: '+91 98765 33333' },
    { id: 'c4', name: 'Sunita Verma', phone: '+91 98765 44444' },
    { id: 'c5', name: 'Vikram Singh', phone: '+91 98765 55555' },
    { id: 'c6', name: 'Neha Gupta', phone: '+91 98765 66666' },
  ], []);

  const [search, setSearch] = useState('');
  const filtered = useMemo(() =>
    mockContacts.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search)
    ), [mockContacts, search]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
      setSearch('');
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.formModal, { transform: [{ translateY: slideAnim }], maxHeight: SCREEN_HEIGHT * 0.75 }]}>
        <View style={styles.dragHandle} />
        <View style={styles.formHeader}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.formTitle}>Import from Contacts</Text>
            <Text style={{ fontSize: 12, color: COLORS.textTertiary, marginTop: 2 }}>
              {mockContacts.length} contacts found
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* Search */}
        <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <View style={[styles.searchBar, { height: 44 }]}>
            <Ionicons name="search" size={18} color={COLORS.textTertiary} />
            <TextInput
              style={[styles.searchInput, { fontSize: 14 }]}
              placeholder="Search contacts..."
              placeholderTextColor={COLORS.textTertiary}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.contactImportRow}
              onPress={() => { onImport({ name: item.name, phone: item.phone }); onClose(); }}
              activeOpacity={0.7}
            >
              <View style={[styles.contactImportAvatar, { backgroundColor: getAvatarColor(item.name) }]}>
                <Text style={styles.contactImportAvatarText}>{getInitials(item.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.contactImportName}>{item.name}</Text>
                <Text style={styles.contactImportPhone}>{item.phone}</Text>
              </View>
              <View style={styles.contactImportBtn}>
                <Ionicons name="add" size={18} color={COLORS.primary} />
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', padding: 32 }}>
              <Ionicons name="search-outline" size={40} color={COLORS.textTertiary} />
              <Text style={{ color: COLORS.textTertiary, marginTop: 12, fontSize: 14 }}>No contacts found</Text>
            </View>
          }
        />
      </Animated.View>
    </Modal>
  );
});

// ─── EMPTY STATE ─────────────────────────────────────────
const EmptyState: React.FC<{ onAddParty: () => void; filterActive: boolean }> = React.memo(({ onAddParty, filterActive }) => (
  <View style={styles.emptyState}>
    <View style={styles.emptyIconBg}>
      {filterActive
        ? <Ionicons name="filter" size={48} color={COLORS.textTertiary} />
        : <Ionicons name="people-outline" size={48} color={COLORS.textTertiary} />}
    </View>
    <Text style={styles.emptyTitle}>{filterActive ? 'No Matching Parties' : 'No Parties Yet'}</Text>
    <Text style={styles.emptyDesc}>
      {filterActive ? 'Try adjusting your filters' : 'Start adding customers & suppliers'}
    </Text>
    {!filterActive && (
      <TouchableOpacity style={styles.emptyBtn} onPress={onAddParty} activeOpacity={0.8}>
        <Ionicons name="add" size={20} color="#FFF" />
        <Text style={styles.emptyBtnText}>Add First Party</Text>
      </TouchableOpacity>
    )}
  </View>
));

// ─── FAB ─────────────────────────────────────────────────
const AnimatedFAB: React.FC<{ onPress: () => void; bottom: number }> = React.memo(({ onPress, bottom }) => {
  const scale = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, tension: 50, friction: 5, delay: 600, useNativeDriver: true }).start();
  }, []);

  return (
    <Animated.View style={[styles.fab, { bottom, transform: [{ scale: Animated.multiply(scale, press) }] }]}>
      <TouchableOpacity
        style={styles.fabTouchable} onPress={onPress}
        onPressIn={() => Animated.spring(press, { toValue: 0.88, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
        activeOpacity={1}
      >
        <Ionicons name="add" size={28} color="#FFF" />
      </TouchableOpacity>
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════
export const PartiesScreen: React.FC<PartiesScreenProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();

  const [parties, setParties] = useState<ExtendedParty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [selectedParty, setSelectedParty] = useState<ExtendedParty | null>(null);
  const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);
  const [isFormModalVisible, setIsFormModalVisible] = useState(false);
  const [editingParty, setEditingParty] = useState<ExtendedParty | null>(null);
  const [isLedgerModalVisible, setIsLedgerModalVisible] = useState(false);
  const [ledgerParty, setLedgerParty] = useState<ExtendedParty | null>(null);
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);

  const debouncedSearch = useDebouncedValue(searchQuery);

  // Stats
  const { toReceive, toPay, counts } = useMemo(() => {
    let toReceive = 0, toPay = 0;
    const counts = { all: parties.length, customer: 0, supplier: 0, both: 0 };
    parties.forEach((p) => {
      if (p.balance > 0) toReceive += p.balance;
      else toPay += Math.abs(p.balance);
      if (p.type === 'customer') counts.customer++;
      else if (p.type === 'supplier') counts.supplier++;
      else counts.both++;
    });
    return { toReceive, toPay, counts };
  }, [parties]);

  // Filtered
  const filteredParties = useMemo(() => {
    let result = [...parties];
    if (activeFilter !== 'all') result = result.filter((p) => p.type === activeFilter);
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase().trim();
      result = result.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.gstin?.toLowerCase().includes(q) ||
        p.phone?.includes(q) ||
        p.email?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [parties, activeFilter, debouncedSearch]);

  const isFilterActive = activeFilter !== 'all' || searchQuery.trim().length > 0;

  // Load
  useFocusEffect(useCallback(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        await new Promise((r) => setTimeout(r, 500));
        setParties(INITIAL_PARTIES);
      } catch {
        Alert.alert('Error', 'Failed to load parties.');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 1200));
    setRefreshing(false);
  }, []);

  const handleAddParty = useCallback(() => { setEditingParty(null); setIsFormModalVisible(true); }, []);
  const handleAddCustomer = useCallback(() => { setEditingParty({ type: 'customer' } as ExtendedParty); setIsFormModalVisible(true); }, []);
  const handleAddSupplier = useCallback(() => { setEditingParty({ type: 'supplier' } as ExtendedParty); setIsFormModalVisible(true); }, []);
  const handleImportContact = useCallback(() => setIsImportModalVisible(true), []);

  const handlePartyPress = useCallback((p: ExtendedParty) => { setSelectedParty(p); setIsDetailsModalVisible(true); }, []);
  const handleCloseDetailsModal = useCallback(() => { setIsDetailsModalVisible(false); setTimeout(() => setSelectedParty(null), 300); }, []);
  const handleCloseFormModal = useCallback(() => { setIsFormModalVisible(false); setTimeout(() => setEditingParty(null), 300); }, []);
  const handleEditParty = useCallback((p: ExtendedParty) => { setEditingParty(p); setIsFormModalVisible(true); }, []);

  const handleViewLedger = useCallback((p: ExtendedParty) => { setLedgerParty(p); setIsLedgerModalVisible(true); }, []);
  const handleCloseLedger = useCallback(() => { setIsLedgerModalVisible(false); setTimeout(() => setLedgerParty(null), 300); }, []);

  const handleSaveParty = useCallback((formData: PartyFormData, isEdit: boolean, partyId?: string) => {
    if (isEdit && partyId) {
      setParties((prev) => prev.map((p) =>
        p.id === partyId ? {
          ...p,
          name: formData.name, type: formData.type,
          gstin: formData.gstin, phone: formData.phone,
          email: formData.email, address: formData.address,
          balance: parseFloat(formData.balance) || 0,
          creditLimit: formData.creditLimit ? parseFloat(formData.creditLimit) : undefined,
          customerSince: formData.customerSince || p.customerSince,
        } : p
      ));
      Alert.alert('Success', 'Party updated successfully!');
    } else {
      const newParty: ExtendedParty = {
        id: Date.now().toString(),
        name: formData.name, type: formData.type,
        gstin: formData.gstin || undefined,
        phone: formData.phone || undefined,
        email: formData.email || undefined,
        address: formData.address || undefined,
        balance: parseFloat(formData.balance) || 0,
        createdAt: new Date().toISOString(),
        creditLimit: formData.creditLimit ? parseFloat(formData.creditLimit) : undefined,
        customerSince: formData.customerSince || new Date().toISOString().split('T')[0],
        transactions: [],
      };
      setParties((prev) => [newParty, ...prev]);
      Alert.alert('Success', 'Party added successfully!');
    }
  }, []);

  const handleImportFromContact = useCallback((contact: { name: string; phone: string }) => {
    setEditingParty({
      type: 'customer',
      name: contact.name,
      phone: contact.phone,
    } as ExtendedParty);
    setIsFormModalVisible(true);
  }, []);

  const handleFilterChange = useCallback((f: string) => setActiveFilter(f as FilterType), []);

  const handleCall = useCallback((phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
  }, []);

  const handleWhatsApp = useCallback((phone: string) => {
    Linking.openURL(`whatsapp://send?phone=${phone.replace(/[\s+\-]/g, '')}`);
  }, []);

  const handleEmail = useCallback((email: string) => {
    Linking.openURL(`mailto:${email}`);
  }, []);

  const handleDelete = useCallback((p: ExtendedParty) => {
    setParties((prev) => prev.filter((x) => x.id !== p.id));
    Alert.alert('Deleted', `${p.name} has been deleted.`);
  }, []);

  // Payment Reminder via WhatsApp
  const handleSendReminder = useCallback((p: ExtendedParty) => {
    if (!p.phone) return;
    const isReceivable = p.balance > 0;
    const amount = formatCurrency(Math.abs(p.balance));
    const message = isReceivable
      ? `Hello ${p.name},\n\nThis is a gentle reminder that you have an outstanding payment of *${amount}* due to us.\n\nKindly arrange the payment at the earliest.\n\nThank you! 🙏`
      : `Hello ${p.name},\n\nThis is a reminder regarding our payment of *${amount}* pending with you.\n\nKindly let us know the status.\n\nThank you! 🙏`;

    Alert.alert(
      'Send Payment Reminder',
      `Send WhatsApp reminder to ${p.name} for ${amount}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send via WhatsApp',
          onPress: () => {
            const phone = p.phone!.replace(/[\s+\-]/g, '');
            Linking.openURL(`whatsapp://send?phone=${phone}&text=${encodeURIComponent(message)}`);
          },
        },
      ]
    );
  }, []);

  // Share Statement
  const handleShareStatement = useCallback((p: ExtendedParty) => {
    Alert.alert(
      'Share Statement',
      `Statement for ${p.name} will be generated as PDF and shared.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Share PDF', onPress: () => Alert.alert('PDF Shared', `Statement for ${p.name} has been shared!`) },
      ]
    );
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: ExtendedParty; index: number }) => (
      <PartyCard
        party={item}
        onPress={() => handlePartyPress(item)}
        onCall={() => item.phone && handleCall(item.phone)}
        onWhatsApp={() => item.phone && handleWhatsApp(item.phone)}
        onEmail={() => item.email && handleEmail(item.email)}
        onDelete={() => handleDelete(item)}
        onSendReminder={() => handleSendReminder(item)}
        index={index}
      />
    ),
    [handlePartyPress, handleCall, handleWhatsApp, handleEmail, handleDelete, handleSendReminder]
  );

  const renderHeader = useCallback(() => (
    <View>
      <View style={styles.pageTitleSection}>
        <Text style={styles.pageTitle}>Parties</Text>
        <Text style={styles.pageSubtitle}>
          {filteredParties.length} part{filteredParties.length !== 1 ? 'ies' : 'y'} · Manage relationships
        </Text>
      </View>
      <BigStatsCard toReceive={toReceive} toPay={toPay} partyCount={counts.all} />
      <QuickActions
        onAddParty={handleAddParty}
        onAddCustomer={handleAddCustomer}
        onAddSupplier={handleAddSupplier}
        onImportContact={handleImportContact}
      />
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, GSTIN, phone..."
            placeholderTextColor={COLORS.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <StatusFilters activeFilter={activeFilter} counts={counts} onFilterChange={handleFilterChange} />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {activeFilter === 'all' ? 'All Parties'
            : activeFilter === 'customer' ? 'Customers'
            : activeFilter === 'supplier' ? 'Suppliers'
            : 'Both (Customer & Supplier)'}
        </Text>
        <View style={styles.sectionCountBadge}>
          <Text style={styles.sectionCount}>{filteredParties.length}</Text>
        </View>
      </View>
    </View>
  ), [
    filteredParties.length, toReceive, toPay, counts, activeFilter,
    searchQuery, handleAddParty, handleAddCustomer, handleAddSupplier,
    handleImportContact, handleFilterChange,
  ]);

  if (isLoading) return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      <Header showBackButton onBackPress={() => navigation.goBack()} />
      <SkeletonList />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      <Header showBackButton onBackPress={() => navigation.goBack()} />
      <FlatList
        data={filteredParties}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<EmptyState onAddParty={handleAddParty} filterActive={isFilterActive} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        initialNumToRender={5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh}
            colors={[COLORS.primary]} tintColor={COLORS.primary} />
        }
      />
      <AnimatedFAB onPress={handleAddParty} bottom={insets.bottom + 80} />

      <PartyDetailsModal
        visible={isDetailsModalVisible}
        party={selectedParty}
        onClose={handleCloseDetailsModal}
        onEdit={handleEditParty}
        onDelete={handleDelete}
        onCall={handleCall}
        onWhatsApp={handleWhatsApp}
        onEmail={handleEmail}
        onViewLedger={handleViewLedger}
        onSendReminder={handleSendReminder}
        onShareStatement={handleShareStatement}
      />
      <AddEditPartyModal
        visible={isFormModalVisible}
        party={editingParty}
        onClose={handleCloseFormModal}
        onSave={handleSaveParty}
      />
      <PartyLedgerModal
        visible={isLedgerModalVisible}
        party={ledgerParty}
        onClose={handleCloseLedger}
        onShareStatement={() => ledgerParty && handleShareStatement(ledgerParty)}
      />
      <ImportContactModal
        visible={isImportModalVisible}
        onClose={() => setIsImportModalVisible(false)}
        onImport={handleImportFromContact}
      />
    </View>
  );
};

// ═══════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { padding: 16, paddingBottom: 120 },

  pageTitleSection: { marginBottom: 20 },
  pageTitle: { fontSize: 32, fontWeight: '800', color: COLORS.text, marginBottom: 4, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },

  bigStatsCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 16, ...SHADOWS.medium },
  mainAmountSection: { alignItems: 'center', paddingBottom: 16 },
  mainAmountLabel: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 4 },
  mainAmount: { fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  invoiceCountBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginTop: 12, gap: 6 },
  invoiceCountText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  statsDivider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: 16 },
  subStatsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  subStatItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subStatIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  subStatLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  subStatAmount: { fontSize: 18, fontWeight: '700' },
  subStatDivider: { width: 1, height: 40, backgroundColor: COLORS.borderLight },

  quickActionsContainer: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  quickActionBtn: { backgroundColor: COLORS.card, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center', ...SHADOWS.small },
  quickActionIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  quickActionLabel: { fontSize: 11, fontWeight: '600', color: COLORS.text },

  searchSection: { marginBottom: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, paddingHorizontal: 14, height: 50, gap: 10, borderWidth: 1.5, borderColor: COLORS.border },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text, paddingVertical: 0 },

  filtersScrollContent: { paddingBottom: 8, gap: 8 },
  filterTab: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 25, backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.border, gap: 6 },
  filterTabLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  filterTabBadge: { backgroundColor: COLORS.borderLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  filterTabCount: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  sectionCountBadge: { backgroundColor: COLORS.borderLight, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
  sectionCount: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },

  // Party Card
  partyCard: { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, ...SHADOWS.small },
  partyHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  partyAvatar: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  partyAvatarText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  partyInfo: { flex: 1, marginLeft: 12 },
  partyName: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  partyMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginBottom: 2 },
  partyType: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#D1D5DB', marginHorizontal: 6 },
  partyGstin: { fontSize: 12, color: COLORS.textSecondary },
  customerSinceText: { fontSize: 11, color: COLORS.textTertiary, fontWeight: '400' },

  // Both badge
  bothBadge: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  miniTypeBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  miniTypeBadgeText: { fontSize: 10, fontWeight: '600' },

  balanceSection: { backgroundColor: '#F9FAFB', borderRadius: 14, padding: 14, marginBottom: 12 },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 3 },
  balanceAmount: { fontSize: 22, fontWeight: '800' },
  balanceStatusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, gap: 4 },
  balanceStatusText: { fontSize: 12, fontWeight: '600' },
  creditLimitSmall: { fontSize: 11, color: COLORS.textTertiary },

  // Credit Limit Badge
  creditLimitBadge: { borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1 },
  creditLimitHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  creditLimitLabel: { fontSize: 11, fontWeight: '600' },
  creditLimitPct: { fontSize: 12, fontWeight: '700' },
  creditProgressBg: { height: 6, backgroundColor: 'rgba(0,0,0,0.08)', borderRadius: 3, marginBottom: 8 },
  creditProgressFill: { height: 6, borderRadius: 3 },
  creditLimitFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  creditLimitUsed: { fontSize: 11 },
  creditLimitMax: { fontSize: 11 },

  contactSection: { marginBottom: 12, gap: 6 },
  contactItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  contactText: { fontSize: 12, color: COLORS.textSecondary },

  cardActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  actionBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  deleteBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center' },

  modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: COLORS.overlay },
  dragHandle: { width: 36, height: 4, backgroundColor: COLORS.borderLight, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 8 },

  // Form Modal
  formModal: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: SCREEN_HEIGHT * 0.92, ...SHADOWS.large },
  formHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  closeBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  formTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  formContent: { flex: 1, paddingHorizontal: 20 },
  formSection: { marginTop: 24 },
  formSectionTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  typeSelector: { flexDirection: 'row', gap: 8 },
  typeOption: { flex: 1, alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 14, padding: 12, gap: 8, borderWidth: 2, borderColor: COLORS.borderLight },
  typeOptionActive: { backgroundColor: COLORS.card, borderWidth: 2 },
  typeIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  typeLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  required: { color: COLORS.danger },
  input: { backgroundColor: COLORS.background, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border },
  inputError: { borderColor: COLORS.danger },
  inputHint: { fontSize: 12, color: COLORS.textTertiary, marginTop: 6 },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: 16 },
  inputIcon: { marginRight: 12 },
  inputWithIconField: { flex: 1, paddingVertical: 14, fontSize: 15, color: COLORS.text },
  textArea: { height: 100, textAlignVertical: 'top', paddingTop: 14 },
  errorText: { fontSize: 12, color: COLORS.danger, marginTop: 6 },

  // GSTIN Status
  gstinStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  gstinStatusText: { fontSize: 12, fontWeight: '500' },

  formFooter: { flexDirection: 'row', padding: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 20, borderTopWidth: 1, borderTopColor: COLORS.borderLight, gap: 12 },
  cancelBtn: { flex: 1, paddingVertical: 16, borderRadius: 14, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  cancelBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  saveBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 14, gap: 8, ...SHADOWS.medium },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },

  // Details Modal
  detailsModal: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: SCREEN_HEIGHT * 0.9, ...SHADOWS.large },
  detailsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  detailsTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  editBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  detailsContent: { paddingHorizontal: 20 },

  profileSection: { alignItems: 'center', paddingVertical: 24 },
  profileAvatar: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  profileAvatarText: { fontSize: 32, fontWeight: '700', color: '#FFF' },
  profileName: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginBottom: 10, textAlign: 'center' },
  profileTypeBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, gap: 6 },
  profileTypeBadgeText: { fontSize: 13, fontWeight: '600' },

  customerSinceBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, marginTop: 10, gap: 6 },
  customerSinceBannerText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },

  balanceCard: { backgroundColor: COLORS.background, borderRadius: 18, padding: 24, alignItems: 'center', marginBottom: 20, borderWidth: 1 },
  balanceCardLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500', marginBottom: 8 },
  balanceCardAmount: { fontSize: 36, fontWeight: '800', letterSpacing: -1, marginBottom: 12 },
  balanceCardBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, gap: 4 },
  balanceCardBadgeText: { fontSize: 12, fontWeight: '600' },

  detailCreditSection: { marginBottom: 20 },

  quickContactSection: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 24 },
  quickContactBtn: { alignItems: 'center', gap: 8, minWidth: 64 },
  quickContactIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  quickContactLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },

  // Statement Share Row
  statementShareRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 16, padding: 16, marginBottom: 24, gap: 12 },
  statementShareIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statementShareTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  statementShareDesc: { fontSize: 12, color: COLORS.textSecondary },

  detailSection: { marginBottom: 24 },
  detailSectionTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  detailSectionCard: { backgroundColor: COLORS.background, borderRadius: 16, overflow: 'hidden' },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  detailRowLast: { borderBottomWidth: 0 },
  detailRowIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.card, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  detailRowLabel: { fontSize: 12, color: COLORS.textTertiary, fontWeight: '500', marginBottom: 4 },
  detailRowValue: { fontSize: 15, color: COLORS.text, fontWeight: '600' },
  noDataRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  noDataText: { fontSize: 14, color: COLORS.textTertiary, fontStyle: 'italic' },

  detailsFooter: { flexDirection: 'row', padding: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 20, borderTopWidth: 1, borderTopColor: COLORS.borderLight, gap: 12 },
  footerEditBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 14, gap: 8, ...SHADOWS.medium },
  footerEditBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  footerDeleteBtn: { width: 56, height: 56, borderRadius: 14, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center' },

  // Ledger Modal
  ledgerModal: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: SCREEN_HEIGHT * 0.85, ...SHADOWS.large },
  ledgerHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  ledgerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  ledgerSubtitle: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  shareBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },

  ledgerSummary: { flexDirection: 'row', backgroundColor: COLORS.background, marginHorizontal: 16, marginVertical: 16, borderRadius: 16, padding: 16 },
  ledgerSummaryItem: { flex: 1, alignItems: 'center' },
  ledgerSummaryLabel: { fontSize: 11, color: COLORS.textTertiary, fontWeight: '500', marginBottom: 4 },
  ledgerSummaryValue: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  ledgerSummaryDivider: { width: 1, backgroundColor: COLORS.border, marginHorizontal: 8 },

  txList: { paddingHorizontal: 16, paddingBottom: 16 },
  txRow: { flexDirection: 'row', paddingBottom: 16 },
  txRowLast: { paddingBottom: 8 },
  txTimeline: { alignItems: 'center', marginRight: 12, paddingTop: 4 },
  txDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 4 },
  txLine: { width: 2, flex: 1, backgroundColor: COLORS.borderLight, borderRadius: 1 },
  txContent: { flex: 1, backgroundColor: COLORS.background, borderRadius: 14, padding: 14 },
  txHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  txDescription: { fontSize: 14, fontWeight: '600', color: COLORS.text, flex: 1 },
  txInvoice: { fontSize: 11, color: COLORS.textTertiary, marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700', marginLeft: 8 },
  txFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  txDate: { fontSize: 12, color: COLORS.textTertiary },
  txBalance: { fontSize: 12, color: COLORS.textTertiary },

  ledgerEmpty: { alignItems: 'center', padding: 48 },
  ledgerEmptyText: { fontSize: 15, color: COLORS.textTertiary, marginTop: 12, fontWeight: '500' },

  ledgerFooter: { padding: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 20, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  shareStatementBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 14, gap: 8, ...SHADOWS.medium },
  shareStatementBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },

  // Import Contact Modal
  contactImportRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 14, padding: 14, gap: 12 },
  contactImportAvatar: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  contactImportAvatarText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  contactImportName: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 },
  contactImportPhone: { fontSize: 13, color: COLORS.textSecondary },
  contactImportBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },

  // Empty State
  emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 40 },
  emptyIconBg: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  emptyDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, gap: 8 },
  emptyBtnText: { fontSize: 16, fontWeight: '600', color: '#FFF' },

  // FAB
  fab: { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 18, backgroundColor: COLORS.primary, ...SHADOWS.large, shadowColor: COLORS.primary, shadowOpacity: 0.4 },
  fabTouchable: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
});

export default PartiesScreen;