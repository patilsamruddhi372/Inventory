// screens/SalesScreen.tsx
// COMPLETE UPDATED FILE - Shows new invoice after creation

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
  Modal,
  Platform,
  Pressable,
} from 'react-native';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ============================================================
// TYPES
// ============================================================
type InvoiceStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';

interface Invoice {
  id: string;
  invoiceNumber: string;
  partyName: string;
  date: string;
  dueDate: string;
  grandTotal: number;
  amountPaid: number;
  balance: number;
  status: InvoiceStatus;
  itemCount: number;
}

interface InvoiceStats {
  totalSales: number;
  collected: number;
  pending: number;
  invoiceCount: number;
}

interface FilterCounts {
  all: number;
  pending: number;
  partial: number;
  paid: number;
  overdue: number;
}

type RootStackNav = NativeStackNavigationProp<any>;

// ============================================================
// CONSTANTS
// ============================================================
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
} as const;

const SHADOWS = {
  small: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  medium: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 },
  large: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 8 },
};

const AVATAR_COLORS = ['#4F46E5', '#7C3AED', '#EC4899', '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#14B8A6', '#F97316', '#06B6D4'];

const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string; icon: string }> = {
  paid: { color: COLORS.success, bg: COLORS.successLight, label: 'Paid', icon: 'checkmark-circle' },
  partial: { color: COLORS.warning, bg: COLORS.warningLight, label: 'Partial', icon: 'pie-chart' },
  overdue: { color: COLORS.danger, bg: COLORS.dangerLight, label: 'Overdue', icon: 'alert-circle' },
  pending: { color: '#6366F1', bg: COLORS.primaryLight, label: 'Pending', icon: 'time' },
  cancelled: { color: COLORS.textSecondary, bg: COLORS.borderLight, label: 'Cancelled', icon: 'close-circle' },
};

// ============================================================
// UTILITIES
// ============================================================
const formatCurrency = (amount: number): string => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

const formatShortDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const getInitials = (name: string): string => name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);

const getAvatarColor = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getDaysOverdue = (dueDate: string): number => {
  const due = new Date(dueDate);
  const today = new Date();
  return Math.max(0, Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)));
};

// ============================================================
// HOOKS
// ============================================================
const useDebouncedValue = (value: string, delay: number = 300): string => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
};

const useInvoiceStats = (invoices: Invoice[]): { stats: InvoiceStats; filterCounts: FilterCounts } => {
  const stats = useMemo<InvoiceStats>(() =>
    invoices.reduce((acc, inv) => ({
      totalSales: acc.totalSales + inv.grandTotal,
      collected: acc.collected + inv.amountPaid,
      pending: acc.pending + inv.balance,
      invoiceCount: acc.invoiceCount + 1,
    }), { totalSales: 0, collected: 0, pending: 0, invoiceCount: 0 }),
  [invoices]);

  const filterCounts = useMemo<FilterCounts>(() => {
    const counts: FilterCounts = { all: invoices.length, pending: 0, partial: 0, paid: 0, overdue: 0 };
    invoices.forEach((inv) => {
      const key = inv.status as keyof Omit<FilterCounts, 'all'>;
      if (key in counts) counts[key]++;
    });
    return counts;
  }, [invoices]);

  return { stats, filterCounts };
};

const useFilteredInvoices = (
  invoices: Invoice[], activeFilter: string, searchQuery: string,
  activeSort: string, dateRange: { start: Date; end: Date }
): Invoice[] =>
  useMemo(() => {
    let result = [...invoices];
    result = result.filter((inv) => {
      const d = new Date(inv.date);
      const start = new Date(dateRange.start); start.setHours(0, 0, 0, 0);
      const end = new Date(dateRange.end); end.setHours(23, 59, 59, 999);
      return d >= start && d <= end;
    });
    if (activeFilter !== 'all') result = result.filter((inv) => inv.status === activeFilter);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((inv) => inv.partyName.toLowerCase().includes(q) || inv.invoiceNumber.toLowerCase().includes(q));
    }
    switch (activeSort) {
      case 'date_asc': result.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()); break;
      case 'amount_desc': result.sort((a, b) => b.grandTotal - a.grandTotal); break;
      case 'amount_asc': result.sort((a, b) => a.grandTotal - b.grandTotal); break;
      case 'name_asc': result.sort((a, b) => a.partyName.localeCompare(b.partyName)); break;
      case 'name_desc': result.sort((a, b) => b.partyName.localeCompare(a.partyName)); break;
      case 'balance_desc': result.sort((a, b) => b.balance - a.balance); break;
      default: result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    return result;
  }, [invoices, activeFilter, searchQuery, activeSort, dateRange]);

// ============================================================
// MOCK DATA - This simulates your database/storage
// ============================================================
const INITIAL_INVOICES: Invoice[] = [
  { id: '1', invoiceNumber: 'INV-2024-001', partyName: 'ABC Traders', date: '2024-01-15', dueDate: '2024-01-30', grandTotal: 203550, amountPaid: 100000, balance: 103550, status: 'partial', itemCount: 5 },
  { id: '2', invoiceNumber: 'INV-2024-002', partyName: 'XYZ Enterprises', date: '2024-01-14', dueDate: '2024-01-29', grandTotal: 90270, amountPaid: 90270, balance: 0, status: 'paid', itemCount: 3 },
  { id: '3', invoiceNumber: 'INV-2024-003', partyName: 'Global Industries', date: '2024-01-10', dueDate: '2024-01-20', grandTotal: 147500, amountPaid: 0, balance: 147500, status: 'overdue', itemCount: 2 },
  { id: '4', invoiceNumber: 'INV-2024-004', partyName: 'Tech Solutions Ltd', date: '2024-01-18', dueDate: '2024-02-02', grandTotal: 196175, amountPaid: 0, balance: 196175, status: 'pending', itemCount: 8 },
  { id: '5', invoiceNumber: 'INV-2024-005', partyName: 'Sharma Electronics', date: '2024-01-12', dueDate: '2024-01-27', grandTotal: 55000, amountPaid: 55000, balance: 0, status: 'paid', itemCount: 4 },
  { id: '6', invoiceNumber: 'INV-2024-006', partyName: 'Kumar Distributors', date: '2024-01-16', dueDate: '2024-01-31', grandTotal: 125000, amountPaid: 50000, balance: 75000, status: 'partial', itemCount: 6 },
  { id: '7', invoiceNumber: 'INV-2024-007', partyName: 'Patel Trading Co', date: '2024-01-17', dueDate: '2024-02-01', grandTotal: 87500, amountPaid: 0, balance: 87500, status: 'pending', itemCount: 3 },
  { id: '8', invoiceNumber: 'INV-2024-008', partyName: 'Singh Enterprises', date: '2024-01-08', dueDate: '2024-01-18', grandTotal: 165000, amountPaid: 0, balance: 165000, status: 'overdue', itemCount: 7 },
];

// ============================================================
// COMPONENT: Skeleton
// ============================================================
const SkeletonPulse: React.FC<{ width: number | string; height: number; borderRadius?: number; style?: any }> = ({ width: w, height: h, borderRadius = 8, style }) => {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 0.7, duration: 800, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, []);
  return <Animated.View style={[{ width: w as any, height: h, borderRadius, backgroundColor: '#E5E7EB', opacity: pulseAnim }, style]} />;
};

const SkeletonList: React.FC = () => (
  <View style={{ padding: 16 }}>
    <SkeletonPulse width="40%" height={32} borderRadius={8} style={{ marginBottom: 8 }} />
    <SkeletonPulse width="55%" height={16} borderRadius={6} style={{ marginBottom: 20 }} />
    <SkeletonPulse width="100%" height={160} borderRadius={20} style={{ marginBottom: 16 }} />
    {[1, 2, 3].map((i) => (
      <View key={i} style={{ marginBottom: 12 }}>
        <View style={[styles.invoiceCard, { padding: 16 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <SkeletonPulse width={48} height={48} borderRadius={14} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <SkeletonPulse width="65%" height={16} borderRadius={8} />
              <SkeletonPulse width="45%" height={12} borderRadius={6} style={{ marginTop: 8 }} />
            </View>
          </View>
          <SkeletonPulse width="100%" height={80} borderRadius={12} />
        </View>
      </View>
    ))}
  </View>
);

// ============================================================
// COMPONENT: New Invoice Success Toast
// ============================================================
const SuccessToast: React.FC<{ visible: boolean; invoiceNumber: string; onHide: () => void }> = ({ visible, invoiceNumber, onHide }) => {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();

      // Auto hide after 3 seconds
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(slideAnim, { toValue: -100, duration: 300, useNativeDriver: true }),
          Animated.timing(opacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]).start(() => onHide());
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[toastStyles.container, { transform: [{ translateY: slideAnim }], opacity: opacityAnim }]}>
      <View style={toastStyles.iconBg}>
        <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={toastStyles.title}>Invoice Created! 🎉</Text>
        <Text style={toastStyles.subtitle}>{invoiceNumber} saved successfully</Text>
      </View>
      <TouchableOpacity onPress={onHide} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ionicons name="close" size={20} color={COLORS.textTertiary} />
      </TouchableOpacity>
    </Animated.View>
  );
};

const toastStyles = StyleSheet.create({
  container: {
    position: 'absolute', top: 10, left: 16, right: 16, zIndex: 999,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.card, borderRadius: 16, padding: 16,
    borderLeftWidth: 4, borderLeftColor: COLORS.success,
    ...SHADOWS.large,
  },
  iconBg: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.successLight, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
});

// ============================================================
// COMPONENT: Big Stats Card
// ============================================================
const BigStatsCard: React.FC<{ totalSales: number; collected: number; pending: number; invoiceCount: number }> = React.memo(
  ({ totalSales, collected, pending, invoiceCount }) => {
    const scaleAnim = useRef(new Animated.Value(0.9)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      const animation = Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]);
      animation.start();
      return () => animation.stop();
    }, []);

    const collectionRate = totalSales > 0 ? Math.round((collected / totalSales) * 100) : 0;

    return (
      <Animated.View style={[styles.bigStatsCard, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.mainAmountSection}>
          <Text style={styles.mainAmountLabel}>Total Sales</Text>
          <Text style={styles.mainAmount}>{formatCurrency(totalSales)}</Text>
          <View style={styles.invoiceCountBadge}>
            <Ionicons name="receipt-outline" size={14} color={COLORS.primary} />
            <Text style={styles.invoiceCountText}>{invoiceCount} Invoices</Text>
            <View style={styles.badgeDot} />
            <Text style={styles.invoiceCountText}>{collectionRate}% Collected</Text>
          </View>
        </View>
        <View style={styles.statsDivider} />
        <View style={styles.subStatsRow}>
          <View style={styles.subStatItem}>
            <View style={[styles.subStatIcon, { backgroundColor: COLORS.successLight }]}>
              <Ionicons name="trending-down" size={18} color={COLORS.success} />
            </View>
            <View>
              <Text style={styles.subStatLabel}>Collected</Text>
              <Text style={[styles.subStatAmount, { color: COLORS.success }]}>{formatCurrency(collected)}</Text>
            </View>
          </View>
          <View style={styles.subStatDivider} />
          <View style={styles.subStatItem}>
            <View style={[styles.subStatIcon, { backgroundColor: COLORS.warningLight }]}>
              <Ionicons name="trending-up" size={18} color={COLORS.warning} />
            </View>
            <View>
              <Text style={styles.subStatLabel}>Pending</Text>
              <Text style={[styles.subStatAmount, { color: COLORS.warning }]}>{formatCurrency(pending)}</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    );
  }
);

// ============================================================
// COMPONENT: Quick Actions
// ============================================================
const QuickActionButton: React.FC<{ onPress: () => void; icon: React.ReactNode; label: string; bgColor: string; delay: number }> = React.memo(
  ({ onPress, icon, label, bgColor, delay }) => {
    const slideAnim = useRef(new Animated.Value(40)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const pressAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      const animation = Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, delay, useNativeDriver: true }),
      ]);
      animation.start();
      return () => animation.stop();
    }, [delay]);

    return (
      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: pressAnim }] }}>
        <TouchableOpacity style={styles.quickActionBtn} onPress={onPress}
          onPressIn={() => Animated.spring(pressAnim, { toValue: 0.93, useNativeDriver: true }).start()}
          onPressOut={() => Animated.spring(pressAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()} activeOpacity={1}>
          <View style={[styles.quickActionIcon, { backgroundColor: bgColor }]}>{icon}</View>
          <Text style={styles.quickActionLabel}>{label}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

const QuickActions: React.FC<{ onNewInvoice: () => void; onNewQuotation: () => void; onPaymentIn: () => void }> = React.memo(
  ({ onNewInvoice, onNewQuotation, onPaymentIn }) => (
    <View style={styles.quickActionsContainer}>
      <QuickActionButton onPress={onNewInvoice} icon={<Ionicons name="add" size={22} color="#FFFFFF" />} label="New Invoice" bgColor={COLORS.primary} delay={0} />
      <QuickActionButton onPress={onNewQuotation} icon={<MaterialCommunityIcons name="file-document-outline" size={20} color="#FFFFFF" />} label="Quotation" bgColor={COLORS.purple} delay={100} />
      <QuickActionButton onPress={onPaymentIn} icon={<Ionicons name="wallet" size={20} color="#FFFFFF" />} label="Payment In" bgColor={COLORS.success} delay={200} />
    </View>
  )
);

// ============================================================
// COMPONENT: Filter Tab
// ============================================================
const FilterTab: React.FC<{ filterKey: string; label: string; count: number; color: string; isActive: boolean; onPress: (key: string) => void }> = React.memo(
  ({ filterKey, label, count, color, isActive, onPress }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const handlePress = useCallback(() => {
      Animated.sequence([
        Animated.spring(scaleAnim, { toValue: 0.92, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }),
      ]).start();
      onPress(filterKey);
    }, [filterKey, onPress]);

    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity style={[styles.filterTab, isActive && { backgroundColor: color, borderColor: color }]} onPress={handlePress} activeOpacity={0.7}>
          <Text style={[styles.filterTabLabel, isActive && { color: '#FFFFFF' }]}>{label}</Text>
          <View style={[styles.filterTabBadge, isActive && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
            <Text style={[styles.filterTabCount, isActive && { color: '#FFFFFF' }]}>{count}</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

const StatusFilters: React.FC<{ activeFilter: string; counts: FilterCounts; onFilterChange: (filter: string) => void }> = React.memo(
  ({ activeFilter, counts, onFilterChange }) => {
    const filters = useMemo(() => [
      { key: 'all', label: 'All', count: counts.all, color: COLORS.primary },
      { key: 'pending', label: 'Pending', count: counts.pending, color: '#6366F1' },
      { key: 'partial', label: 'Partial', count: counts.partial, color: COLORS.warning },
      { key: 'paid', label: 'Paid', count: counts.paid, color: COLORS.success },
      { key: 'overdue', label: 'Overdue', count: counts.overdue, color: COLORS.danger },
    ], [counts]);

    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScrollContent}>
        {filters.map((f) => (
          <FilterTab key={f.key} filterKey={f.key} label={f.label} count={f.count} color={f.color} isActive={activeFilter === f.key} onPress={onFilterChange} />
        ))}
      </ScrollView>
    );
  }
);

// ============================================================
// COMPONENT: Invoice Card
// ============================================================
const InvoiceCard: React.FC<{
  invoice: Invoice; onPress: () => void; onCollectPayment: () => void;
  onShare: () => void; onDelete: () => void; index: number; isNew?: boolean;
}> = React.memo(
  ({ invoice, onPress, onCollectPayment, onShare, onDelete, index, isNew }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const pressAnim = useRef(new Animated.Value(1)).current;
    const highlightAnim = useRef(new Animated.Value(isNew ? 1 : 0)).current;

    useEffect(() => {
      const delay = Math.min(index * 80, 400);
      const animation = Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, delay, useNativeDriver: true }),
      ]);
      animation.start();

      // Fade out highlight for new invoices
      if (isNew) {
        setTimeout(() => {
          Animated.timing(highlightAnim, { toValue: 0, duration: 2000, useNativeDriver: false }).start();
        }, 1000);
      }

      return () => animation.stop();
    }, [index, isNew]);

    const status = STATUS_CONFIG[invoice.status] || STATUS_CONFIG.pending;
    const initials = getInitials(invoice.partyName);
    const avatarColor = getAvatarColor(invoice.partyName);
    const formattedDate = formatShortDate(invoice.date);
    const paidPercentage = invoice.grandTotal > 0 ? (invoice.amountPaid / invoice.grandTotal) * 100 : 0;
    const daysOverdue = invoice.status === 'overdue' ? getDaysOverdue(invoice.dueDate) : 0;

    const progressAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
      if (invoice.status === 'partial') {
        Animated.timing(progressAnim, { toValue: paidPercentage, duration: 1000, delay: 400, useNativeDriver: false }).start();
      }
    }, [paidPercentage, invoice.status]);
    const progressWidth = progressAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

    // Highlight background for newly created invoices
    const highlightBg = highlightAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [COLORS.card, COLORS.successLight],
    });

    return (
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: pressAnim }] }}>
        <TouchableOpacity onPress={onPress}
          onPressIn={() => Animated.spring(pressAnim, { toValue: 0.97, useNativeDriver: true }).start()}
          onPressOut={() => Animated.spring(pressAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
          activeOpacity={1}
        >
          <Animated.View style={[styles.invoiceCard, { backgroundColor: highlightBg }]}>
            {/* New Badge */}
            {isNew && (
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>NEW</Text>
              </View>
            )}

            {/* Header */}
            <View style={styles.invoiceHeader}>
              <View style={[styles.partyAvatar, { backgroundColor: avatarColor }]}>
                <Text style={styles.partyAvatarText}>{initials}</Text>
              </View>
              <View style={styles.partyInfo}>
                <Text style={styles.partyName} numberOfLines={1}>{invoice.partyName}</Text>
                <View style={styles.invoiceMeta}>
                  <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
                  <View style={styles.metaDot} />
                  <Text style={styles.invoiceDate}>{formattedDate}</Text>
                  <View style={styles.metaDot} />
                  <Text style={styles.itemCount}>{invoice.itemCount} items</Text>
                </View>
              </View>
            </View>

            {/* Status Row */}
            <View style={styles.statusRow}>
              <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                <Ionicons name={status.icon as any} size={14} color={status.color} />
                <Text style={[styles.statusLabel, { color: status.color }]}>{status.label}</Text>
              </View>
              {daysOverdue > 0 && (
                <View style={styles.overdueBadge}>
                  <Text style={styles.overdueText}>{daysOverdue} days overdue</Text>
                </View>
              )}
            </View>

            {/* Amount */}
            <View style={styles.amountSection}>
              <View style={styles.amountRow}>
                <View>
                  <Text style={styles.amountLabel}>Total Amount</Text>
                  <Text style={styles.totalAmount}>{formatCurrency(invoice.grandTotal)}</Text>
                </View>
                {invoice.balance > 0 && (
                  <View style={styles.balanceSection}>
                    <Text style={styles.balanceLabel}>Balance Due</Text>
                    <Text style={styles.balanceAmount}>{formatCurrency(invoice.balance)}</Text>
                  </View>
                )}
              </View>
              {invoice.status === 'partial' && (
                <View style={styles.progressSection}>
                  <View style={styles.progressBar}>
                    <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
                  </View>
                  <Text style={styles.progressText}>{Math.round(paidPercentage)}% received</Text>
                </View>
              )}
            </View>

            {/* Actions */}
            <View style={styles.cardActions}>
              <TouchableOpacity style={styles.shareBtn} onPress={onShare} activeOpacity={0.7}>
                <Ionicons name="share-outline" size={18} color={COLORS.textSecondary} />
                <Text style={styles.shareBtnText}>Share</Text>
              </TouchableOpacity>
              {invoice.balance > 0 ? (
                <TouchableOpacity style={styles.collectBtn} onPress={onCollectPayment} activeOpacity={0.8}>
                  <Ionicons name="wallet-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.collectBtnText}>Collect Payment</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.paidIndicator}>
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                  <Text style={styles.paidIndicatorText}>Fully Paid</Text>
                </View>
              )}
              <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} activeOpacity={0.7}>
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
    );
  },
  (prev, next) =>
    prev.invoice.id === next.invoice.id && prev.invoice.status === next.invoice.status &&
    prev.invoice.amountPaid === next.invoice.amountPaid && prev.invoice.balance === next.invoice.balance &&
    prev.index === next.index && prev.isNew === next.isNew
);

// ============================================================
// COMPONENT: Empty State
// ============================================================
const EmptyState: React.FC<{ onCreateInvoice: () => void; filterActive: boolean }> = React.memo(
  ({ onCreateInvoice, filterActive }) => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconBg}>
        {filterActive ? <Ionicons name="filter" size={48} color={COLORS.textTertiary} /> : <MaterialCommunityIcons name="file-document-outline" size={48} color={COLORS.textTertiary} />}
      </View>
      <Text style={styles.emptyTitle}>{filterActive ? 'No Matching Invoices' : 'No Invoices Yet'}</Text>
      <Text style={styles.emptyDesc}>{filterActive ? 'Try adjusting your filters' : 'Start creating invoices to track your sales'}</Text>
      {!filterActive && (
        <TouchableOpacity style={styles.emptyBtn} onPress={onCreateInvoice} activeOpacity={0.8}>
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.emptyBtnText}>Create First Invoice</Text>
        </TouchableOpacity>
      )}
    </View>
  )
);

// ============================================================
// COMPONENT: FAB
// ============================================================
const AnimatedFAB: React.FC<{ onPress: () => void; bottom: number }> = React.memo(({ onPress, bottom }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 5, delay: 600, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View style={[styles.fab, { bottom, transform: [{ scale: Animated.multiply(scaleAnim, pressAnim) }] }]}>
      <TouchableOpacity style={styles.fabTouchable} onPress={onPress}
        onPressIn={() => Animated.spring(pressAnim, { toValue: 0.88, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(pressAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()} activeOpacity={1}>
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </Animated.View>
  );
});

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function SalesScreen() {
  const navigation = useNavigation<RootStackNav>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  // ✅ Track invoices in state (simulates database)
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeSort, setActiveSort] = useState('date_desc');
  const [dateRange, setDateRange] = useState({ start: new Date(2024, 0, 1), end: new Date() });

  // ✅ Track newly created invoice for highlighting
  const [newInvoiceId, setNewInvoiceId] = useState<string | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [successInvoiceNumber, setSuccessInvoiceNumber] = useState('');

  // Modal states
  const [shareModalInvoice, setShareModalInvoice] = useState<Invoice | null>(null);
  const [deleteModalInvoice, setDeleteModalInvoice] = useState<Invoice | null>(null);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);

  const debouncedSearch = useDebouncedValue(searchQuery);
  const { stats, filterCounts } = useInvoiceStats(invoices);
  const filteredInvoices = useFilteredInvoices(invoices, activeFilter, debouncedSearch, activeSort, dateRange);
  const isFilterActive = activeFilter !== 'all' || searchQuery.trim().length > 0;

  // ✅ Load invoices + check for new invoice from navigation params
  useFocusEffect(
    useCallback(() => {
      const loadInvoices = async () => {
        setIsLoading(true);
        try {
          // Simulate API call
          await new Promise((resolve) => setTimeout(resolve, 500));

          // Check if a new invoice was passed via navigation params
          const params = route.params as any;
          if (params?.newInvoice) {
            const newInv = params.newInvoice as Invoice;

            setInvoices((prev) => {
              // Check if invoice already exists (avoid duplicates)
              const exists = prev.find((inv) => inv.id === newInv.id);
              if (exists) return prev;
              return [newInv, ...prev]; // Add new invoice at the top
            });

            // Highlight the new invoice
            setNewInvoiceId(newInv.id);
            setSuccessInvoiceNumber(newInv.invoiceNumber);
            setShowSuccessToast(true);

            // Clear the param to prevent re-adding on next focus
            navigation.setParams({ newInvoice: undefined } as any);

            // Remove highlight after 5 seconds
            setTimeout(() => setNewInvoiceId(null), 5000);
          }

          // Load existing invoices (merge with any new ones)
          setInvoices((prev) => {
            if (prev.length === 0) return [...INITIAL_INVOICES];
            // Merge: keep new ones + add mock ones that don't exist
            const existingIds = new Set(prev.map((inv) => inv.id));
            const newMockInvoices = INITIAL_INVOICES.filter((inv) => !existingIds.has(inv.id));
            return [...prev, ...newMockInvoices];
          });
        } catch (error) {
          Alert.alert('Error', 'Failed to load invoices.');
        } finally {
          setIsLoading(false);
        }
      };

      loadInvoices();
    }, [route.params])
  );

  // Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setRefreshing(false);
  }, []);

  // ✅ Navigate to New Invoice screen
  const handleNewInvoice = useCallback(() => {
    navigation.navigate('NewInvoice', {});
  }, [navigation]);

  const handleInvoicePress = useCallback((id: string) => {
    navigation.navigate('InvoiceDetails', { invoiceId: id });
  }, [navigation]);

  const handleFilterChange = useCallback((filter: string) => setActiveFilter(filter), []);

  const handleDeleteInvoice = useCallback((invoice: Invoice) => {
    setDeleteModalInvoice(invoice);
  }, []);

  const confirmDelete = useCallback(() => {
    if (deleteModalInvoice) {
      setInvoices((prev) => prev.filter((inv) => inv.id !== deleteModalInvoice.id));
      setDeleteModalInvoice(null);
    }
  }, [deleteModalInvoice]);

  const handleCollectPayment = useCallback((invoice: Invoice) => {
    setPaymentModalInvoice(invoice);
  }, []);

  const handleShareInvoice = useCallback((invoice: Invoice) => {
    setShareModalInvoice(invoice);
  }, []);

  const handlePaymentSubmit = useCallback((amount: number, method: string) => {
    if (paymentModalInvoice) {
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.id === paymentModalInvoice.id) {
            const newAmountPaid = inv.amountPaid + amount;
            const newBalance = Math.max(0, inv.grandTotal - newAmountPaid);
            return { ...inv, amountPaid: newAmountPaid, balance: newBalance, status: (newBalance <= 0 ? 'paid' : 'partial') as InvoiceStatus };
          }
          return inv;
        })
      );
      setPaymentModalInvoice(null);
      Alert.alert('✅ Success', `Payment of ${formatCurrency(amount)} recorded!`);
    }
  }, [paymentModalInvoice]);

  // Render helpers
  const renderInvoiceItem = useCallback(({ item, index }: { item: Invoice; index: number }) => (
    <InvoiceCard
      invoice={item}
      onPress={() => handleInvoicePress(item.id)}
      onCollectPayment={() => handleCollectPayment(item)}
      onShare={() => handleShareInvoice(item)}
      onDelete={() => handleDeleteInvoice(item)}
      index={index}
      isNew={item.id === newInvoiceId}
    />
  ), [handleInvoicePress, handleCollectPayment, handleShareInvoice, handleDeleteInvoice, newInvoiceId]);

  const keyExtractor = useCallback((item: Invoice) => item.id, []);
  const ItemSeparator = useCallback(() => <View style={{ height: 12 }} />, []);

  const renderHeader = useCallback(() => (
    <View>
      <View style={styles.pageTitleSection}>
        <View style={styles.pageTitleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Sales</Text>
            <Text style={styles.pageSubtitle}>{filteredInvoices.length} invoice{filteredInvoices.length !== 1 ? 's' : ''} • Track payments</Text>
          </View>
        </View>
      </View>
      <BigStatsCard totalSales={stats.totalSales} collected={stats.collected} pending={stats.pending} invoiceCount={stats.invoiceCount} />
      <QuickActions
        onNewInvoice={handleNewInvoice}
        onNewQuotation={() => Alert.alert('Coming Soon', 'Quotation feature coming soon!')}
        onPaymentIn={() => Alert.alert('Coming Soon', 'Payment In feature coming soon!')}
      />
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textTertiary} />
          <TextInput style={styles.searchInput} placeholder="Search by party name or invoice..." placeholderTextColor={COLORS.textTertiary} value={searchQuery} onChangeText={setSearchQuery} autoCorrect={false} returnKeyType="search" />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close-circle" size={20} color={COLORS.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <StatusFilters activeFilter={activeFilter} counts={filterCounts} onFilterChange={handleFilterChange} />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{activeFilter === 'all' ? 'All Invoices' : `${activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)} Invoices`}</Text>
        <View style={styles.sectionCountBadge}><Text style={styles.sectionCount}>{filteredInvoices.length}</Text></View>
      </View>
    </View>
  ), [filteredInvoices.length, stats, filterCounts, activeFilter, searchQuery, handleNewInvoice, handleFilterChange]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <Header onSearchPress={() => {}} onNotificationPress={() => {}} />
        <SkeletonList />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <Header onSearchPress={() => {}} onNotificationPress={() => {}} />

      {/* ✅ Success Toast for new invoice */}
      <SuccessToast visible={showSuccessToast} invoiceNumber={successInvoiceNumber} onHide={() => setShowSuccessToast(false)} />

      <FlatList
        data={filteredInvoices}
        keyExtractor={keyExtractor}
        renderItem={renderInvoiceItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<EmptyState onCreateInvoice={handleNewInvoice} filterActive={isFilterActive} />}
        ItemSeparatorComponent={ItemSeparator}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        initialNumToRender={5}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />}
      />

      <AnimatedFAB onPress={handleNewInvoice} bottom={insets.bottom + 80} />
    </View>
  );
}

// ============================================================
// STYLES
// ============================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { padding: 16, paddingBottom: 120 },

  pageTitleSection: { marginBottom: 20 },
  pageTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  pageTitle: { fontSize: 32, fontWeight: '800', color: COLORS.text, marginBottom: 4, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },

  bigStatsCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 16, ...SHADOWS.medium },
  mainAmountSection: { alignItems: 'center', paddingBottom: 16 },
  mainAmountLabel: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 4 },
  mainAmount: { fontSize: 36, fontWeight: '800', color: COLORS.text, letterSpacing: -1 },
  invoiceCountBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginTop: 12, gap: 6 },
  invoiceCountText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  badgeDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: COLORS.primary, opacity: 0.4 },
  statsDivider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: 16 },
  subStatsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  subStatItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subStatIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  subStatLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  subStatAmount: { fontSize: 18, fontWeight: '700' },
  subStatDivider: { width: 1, height: 40, backgroundColor: COLORS.borderLight },

  quickActionsContainer: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  quickActionBtn: { backgroundColor: COLORS.card, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', ...SHADOWS.small },
  quickActionIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  quickActionLabel: { fontSize: 12, fontWeight: '600', color: COLORS.text },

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

  invoiceCard: { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, ...SHADOWS.small, overflow: 'hidden' },
  newBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: COLORS.success, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, zIndex: 1 },
  newBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 1 },
  invoiceHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  partyAvatar: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  partyAvatarText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  partyInfo: { flex: 1, marginLeft: 12 },
  partyName: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  invoiceMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  invoiceNumber: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#D1D5DB', marginHorizontal: 6 },
  invoiceDate: { fontSize: 12, color: COLORS.textSecondary },
  itemCount: { fontSize: 12, color: COLORS.textSecondary },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, gap: 4 },
  statusLabel: { fontSize: 12, fontWeight: '600' },
  overdueBadge: { backgroundColor: COLORS.dangerLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  overdueText: { fontSize: 11, fontWeight: '600', color: COLORS.danger },
  amountSection: { backgroundColor: '#F9FAFB', borderRadius: 14, padding: 14, marginBottom: 12 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  amountLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 3 },
  totalAmount: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  balanceSection: { alignItems: 'flex-end' },
  balanceLabel: { fontSize: 12, color: COLORS.danger, marginBottom: 3 },
  balanceAmount: { fontSize: 18, fontWeight: '700', color: COLORS.danger },
  progressSection: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressBar: { flex: 1, height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.success, borderRadius: 4 },
  progressText: { fontSize: 12, fontWeight: '600', color: COLORS.success, minWidth: 85, textAlign: 'right' },
  cardActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  shareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.borderLight, paddingVertical: 11, paddingHorizontal: 16, borderRadius: 12, gap: 6 },
  shareBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  collectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.success, paddingVertical: 11, borderRadius: 12, gap: 6 },
  collectBtnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  paidIndicator: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.successLight, paddingVertical: 11, borderRadius: 12, gap: 6 },
  paidIndicatorText: { fontSize: 14, fontWeight: '600', color: COLORS.success },
  deleteBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center' },

  emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 40 },
  emptyIconBg: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  emptyDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, gap: 8 },
  emptyBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },

  fab: { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 18, backgroundColor: COLORS.primary, ...SHADOWS.large, shadowColor: COLORS.primary, shadowOpacity: 0.4 },
  fabTouchable: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
});