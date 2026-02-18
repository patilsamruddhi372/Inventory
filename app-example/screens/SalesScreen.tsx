// screens/SalesScreen.tsx
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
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
  PanResponder,
  FlatList,
} from 'react-native';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Header } from '../components/common/Header';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const INVOICES_STORAGE_KEY = '@invoices_list';

// ─── Types ────────────────────────────────────────────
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
  fromQuotation?: boolean;
  quotationNumber?: string;
  quotationId?: string;
  gstin?: string;
  address?: string;
  phone?: string;
  email?: string;
  items?: any[];
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  notes?: string;
  termsAndConditions?: string;
  createdAt?: string;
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

// ─── Sort Options ─────────────────────────────────────
type SortKey =
  | 'date_desc'
  | 'date_asc'
  | 'amount_desc'
  | 'amount_asc'
  | 'name_asc'
  | 'name_desc'
  | 'balance_desc';

const SORT_OPTIONS: { key: SortKey; label: string; icon: string }[] = [
  { key: 'date_desc',    label: 'Newest First',    icon: 'calendar' },
  { key: 'date_asc',     label: 'Oldest First',    icon: 'calendar-outline' },
  { key: 'amount_desc',  label: 'Amount ↓',        icon: 'trending-down' },
  { key: 'amount_asc',   label: 'Amount ↑',        icon: 'trending-up' },
  { key: 'name_asc',     label: 'Name A–Z',        icon: 'text' },
  { key: 'name_desc',    label: 'Name Z–A',        icon: 'text' },
  { key: 'balance_desc', label: 'Highest Balance', icon: 'wallet' },
];

// ─── Aging Badge ──────────────────────────────────────
const getAgingBadge = (daysOverdue: number) => {
  if (daysOverdue <= 0)  return null;
  if (daysOverdue <= 30) return { label: '30d',  color: '#F59E0B', bg: '#FFFBEB' };
  if (daysOverdue <= 60) return { label: '60d',  color: '#EF4444', bg: '#FEF2F2' };
  return                        { label: '90d+', color: '#7F1D1D', bg: '#FEE2E2' };
};

// ─── Colors ───────────────────────────────────────────
const COLORS = {
  primary:       '#4F46E5',
  primaryLight:  '#EEF2FF',
  success:       '#10B981',
  successLight:  '#ECFDF5',
  warning:       '#F59E0B',
  warningLight:  '#FFFBEB',
  danger:        '#EF4444',
  dangerLight:   '#FEF2F2',
  purple:        '#8B5CF6',
  purpleLight:   '#F5F3FF',
  background:    '#F1F5F9',
  card:          '#FFFFFF',
  text:          '#111827',
  textSecondary: '#6B7280',
  textTertiary:  '#9CA3AF',
  border:        '#E5E7EB',
  borderLight:   '#F3F4F6',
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
  '#4F46E5','#7C3AED','#EC4899','#EF4444','#F59E0B',
  '#10B981','#3B82F6','#6366F1','#8B5CF6','#14B8A6',
  '#F97316','#06B6D4',
];

const STATUS_CONFIG: Record<string, {
  color: string; bg: string; label: string; icon: string;
}> = {
  paid:      { color: COLORS.success,       bg: COLORS.successLight, label: 'Paid',      icon: 'checkmark-circle' },
  partial:   { color: COLORS.warning,       bg: COLORS.warningLight, label: 'Partial',   icon: 'pie-chart' },
  overdue:   { color: COLORS.danger,        bg: COLORS.dangerLight,  label: 'Overdue',   icon: 'alert-circle' },
  pending:   { color: '#6366F1',            bg: COLORS.primaryLight, label: 'Pending',   icon: 'time' },
  cancelled: { color: COLORS.textSecondary, bg: COLORS.borderLight,  label: 'Cancelled', icon: 'close-circle' },
};

// ─── Utilities ────────────────────────────────────────
const formatCurrency = (n: number): string => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000)   return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${n.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatShortDate = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const getInitials = (name: string) =>
  name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

const getAvatarColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getDaysOverdue = (dueDate: string) =>
  Math.max(
    0,
    Math.floor((Date.now() - new Date(dueDate).getTime()) / 86400000)
  );

// ─── Custom Hooks ─────────────────────────────────────
const useDebouncedValue = (value: string, delay = 300) => {
  const [dv, setDv] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDv(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return dv;
};

const useInvoiceStats = (invoices: Invoice[]) => {
  const stats = useMemo<InvoiceStats>(
    () =>
      invoices.reduce(
        (acc, inv) => ({
          totalSales:   acc.totalSales   + inv.grandTotal,
          collected:    acc.collected    + inv.amountPaid,
          pending:      acc.pending      + inv.balance,
          invoiceCount: acc.invoiceCount + 1,
        }),
        { totalSales: 0, collected: 0, pending: 0, invoiceCount: 0 }
      ),
    [invoices]
  );

  const filterCounts = useMemo<FilterCounts>(() => {
    const c: FilterCounts = {
      all: invoices.length, pending: 0, partial: 0, paid: 0, overdue: 0,
    };
    invoices.forEach(inv => {
      const k = inv.status as keyof Omit<FilterCounts, 'all'>;
      if (k in c) c[k]++;
    });
    return c;
  }, [invoices]);

  return { stats, filterCounts };
};

const useFilteredInvoices = (
  invoices: Invoice[],
  activeFilter: string,
  searchQuery: string,
  activeSort: SortKey,
  dateRange: { start: Date; end: Date }
) =>
  useMemo(() => {
    let r = [...invoices];

    r = r.filter(inv => {
      const d = new Date(inv.date);
      const s = new Date(dateRange.start); s.setHours(0, 0, 0, 0);
      const e = new Date(dateRange.end);   e.setHours(23, 59, 59, 999);
      return d >= s && d <= e;
    });

    if (activeFilter !== 'all')
      r = r.filter(inv => inv.status === activeFilter);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      r = r.filter(
        inv =>
          inv.partyName.toLowerCase().includes(q) ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          (inv.quotationNumber?.toLowerCase().includes(q))
      );
    }

    switch (activeSort) {
      case 'date_asc':
        r.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        break;
      case 'amount_desc':  r.sort((a, b) => b.grandTotal - a.grandTotal); break;
      case 'amount_asc':   r.sort((a, b) => a.grandTotal - b.grandTotal); break;
      case 'name_asc':     r.sort((a, b) => a.partyName.localeCompare(b.partyName)); break;
      case 'name_desc':    r.sort((a, b) => b.partyName.localeCompare(a.partyName)); break;
      case 'balance_desc': r.sort((a, b) => b.balance - a.balance); break;
      default:
        r.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    return r;
  }, [invoices, activeFilter, searchQuery, activeSort, dateRange]);

// ─── Mock Data ────────────────────────────────────────
const INITIAL_INVOICES: Invoice[] = [
  { id:'1', invoiceNumber:'INV-2024-001', partyName:'ABC Traders',       date:'2024-01-15', dueDate:'2024-01-30', grandTotal:203550, amountPaid:100000, balance:103550, status:'partial', itemCount:5 },
  { id:'2', invoiceNumber:'INV-2024-002', partyName:'XYZ Enterprises',   date:'2024-01-14', dueDate:'2024-01-29', grandTotal:90270,  amountPaid:90270,  balance:0,      status:'paid',    itemCount:3 },
  { id:'3', invoiceNumber:'INV-2024-003', partyName:'Global Industries',  date:'2024-01-10', dueDate:'2024-01-20', grandTotal:147500, amountPaid:0,      balance:147500, status:'overdue', itemCount:2 },
  { id:'4', invoiceNumber:'INV-2024-004', partyName:'Tech Solutions Ltd', date:'2024-01-18', dueDate:'2024-02-02', grandTotal:196175, amountPaid:0,      balance:196175, status:'pending', itemCount:8 },
  { id:'5', invoiceNumber:'INV-2024-005', partyName:'Sharma Electronics', date:'2024-01-12', dueDate:'2024-01-27', grandTotal:55000,  amountPaid:55000,  balance:0,      status:'paid',    itemCount:4 },
  { id:'6', invoiceNumber:'INV-2024-006', partyName:'Kumar Distributors', date:'2024-01-16', dueDate:'2024-01-31', grandTotal:125000, amountPaid:50000,  balance:75000,  status:'partial', itemCount:6 },
  { id:'7', invoiceNumber:'INV-2024-007', partyName:'Patel Trading Co',   date:'2024-01-17', dueDate:'2024-02-01', grandTotal:87500,  amountPaid:0,      balance:87500,  status:'pending', itemCount:3 },
  { id:'8', invoiceNumber:'INV-2024-008', partyName:'Singh Enterprises',  date:'2024-01-08', dueDate:'2024-01-18', grandTotal:165000, amountPaid:0,      balance:165000, status:'overdue', itemCount:7 },
];

// ─── Skeleton ─────────────────────────────────────────
const SkeletonPulse: React.FC<{
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: any;
}> = ({ width: w, height: h, borderRadius = 8, style }) => {
  const p = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(p, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View
      style={[{
        width: w as any, height: h, borderRadius,
        backgroundColor: '#E5E7EB', opacity: p,
      }, style]}
    />
  );
};

const SkeletonList: React.FC = () => (
  <View style={{ padding: 16 }}>
    <SkeletonPulse width="40%" height={32} style={{ marginBottom: 8 }} />
    <SkeletonPulse width="55%" height={16} style={{ marginBottom: 20 }} />
    <SkeletonPulse width="100%" height={160} borderRadius={20} style={{ marginBottom: 16 }} />
    <SkeletonPulse width="100%" height={56}  borderRadius={14} style={{ marginBottom: 16 }} />
    <SkeletonPulse width="100%" height={80}  borderRadius={18} style={{ marginBottom: 16 }} />
    {[1, 2, 3].map(i => (
      <View key={i} style={[ss.invoiceCard, { marginBottom: 12, padding: 16 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <SkeletonPulse width={48} height={48} borderRadius={14} />
          <View style={{ flex: 1, marginLeft: 12, gap: 8 }}>
            <SkeletonPulse width="65%" height={15} />
            <SkeletonPulse width="45%" height={11} />
          </View>
        </View>
        <SkeletonPulse width="100%" height={72} borderRadius={12} />
      </View>
    ))}
  </View>
);

// ─── Success Toast ────────────────────────────────────
const SuccessToast: React.FC<{
  visible: boolean;
  invoiceNumber: string;
  fromQuotation?: boolean;
  quotationNumber?: string;
  onHide: () => void;
}> = ({ visible, invoiceNumber, fromQuotation, quotationNumber, onHide }) => {
  const slide   = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slide,   { toValue: 0, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
      const t = setTimeout(() => {
        Animated.parallel([
          Animated.timing(slide,   { toValue: -120, duration: 300, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0,    duration: 300, useNativeDriver: true }),
        ]).start(() => onHide());
      }, 4000);
      return () => clearTimeout(t);
    }
  }, [visible]);

  if (!visible) return null;
  return (
    <Animated.View style={[tS.wrap, { transform: [{ translateY: slide }], opacity }]}>
      <View style={tS.icon}>
        <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={tS.title}>Invoice Created! 🎉</Text>
        <Text style={tS.sub}>
          {invoiceNumber} saved
          {fromQuotation && quotationNumber ? ` from ${quotationNumber}` : ''}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onHide}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close" size={20} color={COLORS.textTertiary} />
      </TouchableOpacity>
    </Animated.View>
  );
};

const tS = StyleSheet.create({
  wrap: {
    position: 'absolute', top: 10, left: 16, right: 16, zIndex: 999,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.card, borderRadius: 16, padding: 16,
    borderLeftWidth: 4, borderLeftColor: COLORS.success, ...SHADOWS.large,
  },
  icon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: COLORS.successLight,
    alignItems: 'center', justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sub:   { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
});

// ─── Sparkline (7-day bar chart) ──────────────────────
const SparklineChart: React.FC<{ invoices: Invoice[] }> = React.memo(
  ({ invoices }) => {
    const DAY_LABELS = ['6d', '5d', '4d', '3d', '2d', '1d', 'Today'];
    const H = 56;

    const points = useMemo(() => {
      const days: number[] = Array(7).fill(0);
      const now = Date.now();
      invoices.forEach(inv => {
        const diff = Math.floor(
          (now - new Date(inv.date).getTime()) / 86400000
        );
        if (diff >= 0 && diff < 7) days[6 - diff] += inv.grandTotal;
      });
      return days;
    }, [invoices]);

    const max = Math.max(...points, 1);

    const barAnims = useRef(
      points.map(() => new Animated.Value(0))
    ).current;

    useEffect(() => {
      Animated.stagger(
        80,
        barAnims.map((anim, i) =>
          Animated.spring(anim, {
            toValue: points[i] / max,
            tension: 60,
            friction: 8,
            useNativeDriver: false,
          })
        )
      ).start();
    }, []);

    return (
      <View style={spS.wrap}>
        <View style={spS.header}>
          <Text style={spS.title}>7-Day Sales Trend</Text>
          <View style={spS.badge}>
            <Ionicons name="trending-up" size={12} color={COLORS.success} />
            <Text style={spS.badgeText}>This Week</Text>
          </View>
        </View>
        <View style={spS.barsRow}>
          {points.map((v, i) => {
            const isToday = i === 6;
            const hasValue = v > 0;
            return (
              <View key={i} style={spS.barWrap}>
                <View style={spS.barContainer}>
                  <Animated.View
                    style={[
                      spS.bar,
                      {
                        height: barAnims[i].interpolate({
                          inputRange:  [0, 1],
                          outputRange: [4, H],
                        }),
                        backgroundColor: isToday
                          ? COLORS.primary
                          : hasValue
                          ? '#A5B4FC'
                          : COLORS.borderLight,
                      },
                    ]}
                  />
                </View>
                <Text style={[spS.barLabel, isToday && { color: COLORS.primary, fontWeight: '700' }]}>
                  {DAY_LABELS[i]}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  }
);

const spS = StyleSheet.create({
  wrap: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    ...SHADOWS.small,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  badgeText: { fontSize: 11, fontWeight: '600', color: COLORS.success },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 72,
  },
  barWrap:      { alignItems: 'center', flex: 1, gap: 5 },
  barContainer: { flex: 1, justifyContent: 'flex-end', width: '70%' },
  bar:          { width: '100%', borderRadius: 5, minHeight: 4 },
  barLabel:     { fontSize: 9, color: COLORS.textTertiary, fontWeight: '500' },
});

// ─── Pending Alert Banner ─────────────────────────────
const PendingBanner: React.FC<{
  pending: number;
  onRemind: () => void;
}> = React.memo(({ pending, onRemind }) => {
  if (pending <= 0) return null;

  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.025, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,     duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[pbS.wrap, { transform: [{ scale: pulse }] }]}>
      <View style={pbS.left}>
        <View style={pbS.iconWrap}>
          <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
        </View>
        <View>
          <Text style={pbS.label}>Total Pending</Text>
          <Text style={pbS.amount}>{formatCurrency(pending)}</Text>
        </View>
      </View>
      <TouchableOpacity style={pbS.btn} onPress={onRemind} activeOpacity={0.8}>
        <Ionicons name="notifications-outline" size={14} color="#FFF" />
        <Text style={pbS.btnText}>Remind All</Text>
      </TouchableOpacity>
    </Animated.View>
  );
});

const pbS = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.dangerLight,
    borderRadius: 14, padding: 14, marginBottom: 14,
    borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.2)',
  },
  left:    { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap:{
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center', justifyContent: 'center',
  },
  label:   { fontSize: 11, color: COLORS.danger, fontWeight: '600' },
  amount:  { fontSize: 18, fontWeight: '800', color: COLORS.danger, letterSpacing: -0.5 },
  btn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: COLORS.danger,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
  },
  btnText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
});

// ─── Sort Bottom Sheet ────────────────────────────────
const SortSheet: React.FC<{
  visible: boolean;
  activeSort: SortKey;
  onSelect: (k: SortKey) => void;
  onClose: () => void;
}> = ({ visible, activeSort, onSelect, onClose }) => {
  const translateY = useRef(new Animated.Value(500)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 500, duration: 260, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,   duration: 200, useNativeDriver: true }),
      ]).start(() => setMounted(false));
    }
  }, [visible]);

  if (!mounted) return null;

  return (
    <Animated.View style={[sortS.overlay, { opacity }]}>
      <TouchableOpacity style={{ flex: 1 }} onPress={onClose} activeOpacity={1} />
      <Animated.View style={[sortS.sheet, { transform: [{ translateY }] }]}>
        <View style={sortS.handle} />
        <Text style={sortS.title}>Sort Invoices</Text>
        {SORT_OPTIONS.map(opt => {
          const active = activeSort === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[sortS.row, active && sortS.rowActive]}
              onPress={() => { onSelect(opt.key); onClose(); }}
              activeOpacity={0.7}
            >
              <View style={[sortS.rowIcon, active && { backgroundColor: COLORS.primaryLight }]}>
                <Ionicons
                  name={opt.icon as any}
                  size={16}
                  color={active ? COLORS.primary : COLORS.textSecondary}
                />
              </View>
              <Text style={[sortS.rowLabel, active && { color: COLORS.primary, fontWeight: '700' }]}>
                {opt.label}
              </Text>
              {active && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
            </TouchableOpacity>
          );
        })}
      </Animated.View>
    </Animated.View>
  );
};

const sortS = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject, zIndex: 200,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 40,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center', marginBottom: 18,
  },
  title:    { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 16 },
  row:      { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 10, borderRadius: 12, marginBottom: 4 },
  rowActive:{ backgroundColor: COLORS.primaryLight },
  rowIcon:  { width: 32, height: 32, borderRadius: 9, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.text },
});

// ─── Big Stats Card ───────────────────────────────────
const BigStatsCard: React.FC<{
  totalSales: number;
  collected:  number;
  pending:    number;
  invoiceCount: number;
}> = React.memo(({ totalSales, collected, pending, invoiceCount }) => {
  const scale = useRef(new Animated.Value(0.9)).current;
  const fade  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
      Animated.timing(fade,  { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  const rate     = totalSales > 0 ? Math.round((collected / totalSales) * 100) : 0;
  const barWidth = `${rate}%` as any;

  return (
    <Animated.View style={[ss.bigStatsCard, { opacity: fade, transform: [{ scale }] }]}>
      <View style={ss.statsCircle1} />
      <View style={ss.statsCircle2} />

      <View style={ss.mainAmountSection}>
        <View style={ss.statsLabelRow}>
          <View style={ss.statsLabelDot} />
          <Text style={ss.mainAmountLabel}>Total Sales</Text>
        </View>
        <Text style={ss.mainAmount}>{formatCurrency(totalSales)}</Text>

        {/* Collection progress */}
        <View style={ss.collectionBarWrap}>
          <View style={ss.collectionBar}>
            <View style={[ss.collectionFill, { width: barWidth }]} />
          </View>
          <Text style={ss.collectionPct}>{rate}%</Text>
        </View>

        <View style={ss.invoiceCountBadge}>
          <Ionicons name="receipt-outline" size={14} color={COLORS.primary} />
          <Text style={ss.invoiceCountText}>{invoiceCount} Invoices</Text>
          <View style={ss.badgeDot} />
          <Text style={ss.invoiceCountText}>{rate}% Collected</Text>
        </View>
      </View>

      <View style={ss.statsDivider} />

      <View style={ss.subStatsRow}>
        <View style={ss.subStatItem}>
          <View style={[ss.subStatIcon, { backgroundColor: COLORS.successLight }]}>
            <Ionicons name="trending-down" size={18} color={COLORS.success} />
          </View>
          <View>
            <Text style={ss.subStatLabel}>Collected</Text>
            <Text style={[ss.subStatAmount, { color: COLORS.success }]}>
              {formatCurrency(collected)}
            </Text>
          </View>
        </View>
        <View style={ss.subStatDivider} />
        <View style={ss.subStatItem}>
          <View style={[ss.subStatIcon, { backgroundColor: COLORS.warningLight }]}>
            <Ionicons name="trending-up" size={18} color={COLORS.warning} />
          </View>
          <View>
            <Text style={ss.subStatLabel}>Pending</Text>
            <Text style={[ss.subStatAmount, { color: COLORS.danger }]}>
              {formatCurrency(pending)}
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
});

// ─── Quick Action Button ──────────────────────────────
const QAButton: React.FC<{
  onPress: () => void;
  icon: React.ReactNode;
  label: string;
  bgColor: string;
  delay: number;
}> = React.memo(({ onPress, icon, label, bgColor, delay }) => {
  const slideY = useRef(new Animated.Value(40)).current;
  const fade   = useRef(new Animated.Value(0)).current;
  const press  = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 400, delay, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, tension: 50, friction: 7, delay, useNativeDriver: true }),
    ]).start();
  }, [delay]);

  return (
    <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateY: slideY }, { scale: press }] }}>
      <TouchableOpacity
        style={ss.quickActionBtn}
        onPress={onPress}
        onPressIn={() =>
          Animated.spring(press, { toValue: 0.93, useNativeDriver: true }).start()
        }
        onPressOut={() =>
          Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }).start()
        }
        activeOpacity={1}
      >
        <View style={[ss.quickActionIcon, { backgroundColor: bgColor }]}>{icon}</View>
        <Text style={ss.quickActionLabel}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
});

const QuickActions: React.FC<{
  onNewInvoice: () => void;
  onQuotations: () => void;
  onPaymentIn:  () => void;
}> = React.memo(({ onNewInvoice, onQuotations, onPaymentIn }) => (
  <View style={ss.quickActionsContainer}>
    <QAButton
      onPress={onNewInvoice}
      icon={<Ionicons name="add" size={22} color="#FFF" />}
      label="New Invoice"
      bgColor={COLORS.primary}
      delay={0}
    />
    <QAButton
      onPress={onQuotations}
      icon={<MaterialCommunityIcons name="file-document-edit-outline" size={20} color="#FFF" />}
      label="Quotation"
      bgColor={COLORS.purple}
      delay={80}
    />
    <QAButton
      onPress={onPaymentIn}
      icon={<Ionicons name="wallet" size={20} color="#FFF" />}
      label="Payment In"
      bgColor={COLORS.success}
      delay={160}
    />
  </View>
));

// ─── Filter Tabs ──────────────────────────────────────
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
        style={[ss.filterTab, isActive && { backgroundColor: color, borderColor: color }]}
        onPress={handle}
        activeOpacity={0.7}
      >
        <Text style={[ss.filterTabLabel, isActive && { color: '#FFF' }]}>{label}</Text>
        <View style={[ss.filterTabBadge, isActive && { backgroundColor: 'rgba(255,255,255,0.28)' }]}>
          <Text style={[ss.filterTabCount, isActive && { color: '#FFF' }]}>{count}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const StatusFilters: React.FC<{
  activeFilter: string;
  counts: FilterCounts;
  onFilterChange: (f: string) => void;
}> = React.memo(({ activeFilter, counts, onFilterChange }) => {
  const filters = useMemo(() => [
    { key: 'all',     label: 'All',     count: counts.all,     color: COLORS.primary },
    { key: 'pending', label: 'Pending', count: counts.pending, color: '#6366F1' },
    { key: 'partial', label: 'Partial', count: counts.partial, color: COLORS.warning },
    { key: 'paid',    label: 'Paid',    count: counts.paid,    color: COLORS.success },
    { key: 'overdue', label: 'Overdue', count: counts.overdue, color: COLORS.danger },
  ], [counts]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={ss.filtersScrollContent}
    >
      {filters.map(f => (
        <FilterTab
          key={f.key}
          filterKey={f.key}
          label={f.label}
          count={f.count}
          color={f.color}
          isActive={activeFilter === f.key}
          onPress={onFilterChange}
        />
      ))}
    </ScrollView>
  );
});

// ─── Swipeable Invoice Card ────────────────────────────
const SWIPE_THRESHOLD = 65;

const SwipeableInvoiceCard: React.FC<{
  invoice: Invoice;
  onPress: () => void;
  onCollectPayment: () => void;
  onShare: () => void;
  onDelete: () => void;
  index: number;
  isNew?: boolean;
  isSelected: boolean;
  isBulkMode: boolean;
  onToggleSelect: () => void;
}> = React.memo(({
  invoice, onPress, onCollectPayment, onShare, onDelete,
  index, isNew, isSelected, isBulkMode, onToggleSelect,
}) => {
  const fade      = useRef(new Animated.Value(0)).current;
  const slideY    = useRef(new Animated.Value(28)).current;
  const press     = useRef(new Animated.Value(1)).current;
  const swipeX    = useRef(new Animated.Value(0)).current;
  const highlight = useRef(new Animated.Value(isNew ? 1 : 0)).current;
  const progAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const delay = Math.min(index * 65, 320);
    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 360, delay, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, tension: 55, friction: 8, delay, useNativeDriver: true }),
    ]).start();
    if (isNew) {
      setTimeout(() =>
        Animated.timing(highlight, { toValue: 0, duration: 2000, useNativeDriver: false }).start(),
        1000
      );
    }
  }, [index, isNew]);

  useEffect(() => {
    if (invoice.status === 'partial') {
      const pct =
        invoice.grandTotal > 0
          ? (invoice.amountPaid / invoice.grandTotal) * 100
          : 0;
      Animated.timing(progAnim, {
        toValue: pct, duration: 1000, delay: 400, useNativeDriver: false,
      }).start();
    }
  }, [invoice]);

  // PanResponder for swipe left/right
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        !isBulkMode && Math.abs(g.dx) > 10 && Math.abs(g.dy) < 12,
      onPanResponderMove: (_, g) => {
        swipeX.setValue(Math.max(-115, Math.min(95, g.dx)));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -SWIPE_THRESHOLD) {
          Animated.spring(swipeX, { toValue: 0, useNativeDriver: true }).start();
          onDelete();
        } else if (g.dx > SWIPE_THRESHOLD) {
          Animated.spring(swipeX, { toValue: 0, useNativeDriver: true }).start();
          onShare();
        } else {
          Animated.spring(swipeX, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  const status      = STATUS_CONFIG[invoice.status] || STATUS_CONFIG.pending;
  const initials    = getInitials(invoice.partyName);
  const avatarColor = getAvatarColor(invoice.partyName);
  const paidPct     =
    invoice.grandTotal > 0
      ? (invoice.amountPaid / invoice.grandTotal) * 100
      : 0;
  const daysOver    =
    invoice.status === 'overdue' ? getDaysOverdue(invoice.dueDate) : 0;
  const agingBadge  = getAgingBadge(daysOver);

  const highlightBg = highlight.interpolate({
    inputRange: [0, 1], outputRange: [COLORS.card, '#ECFDF5'],
  });
  const deleteOpacity = swipeX.interpolate({
    inputRange: [-110, -40, 0], outputRange: [1, 0.4, 0], extrapolate: 'clamp',
  });
  const shareOpacity = swipeX.interpolate({
    inputRange: [0, 40, 110], outputRange: [0, 0.4, 1], extrapolate: 'clamp',
  });

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }], marginBottom: 12 }}>
      {/* Swipe background layers */}
      <Animated.View style={[swS.deleteBg, { opacity: deleteOpacity }]}>
        <Ionicons name="trash" size={22} color="#FFF" />
        <Text style={swS.swipeHintText}>Delete</Text>
      </Animated.View>
      <Animated.View style={[swS.shareBg, { opacity: shareOpacity }]}>
        <Ionicons name="share-social" size={22} color="#FFF" />
        <Text style={swS.swipeHintText}>Share</Text>
      </Animated.View>

      {/* Card */}
      <Animated.View
        {...panResponder.panHandlers}
        style={{ transform: [{ translateX: swipeX }, { scale: press }] }}
      >
        <TouchableOpacity
          onPress={() => (isBulkMode ? onToggleSelect() : onPress())}
          onPressIn={() =>
            Animated.spring(press, { toValue: 0.97, useNativeDriver: true }).start()
          }
          onPressOut={() =>
            Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }).start()
          }
          activeOpacity={1}
        >
          <Animated.View
            style={[
              ss.invoiceCard,
              { backgroundColor: highlightBg },
              isSelected && { borderWidth: 2, borderColor: COLORS.primary },
            ]}
          >
            {/* Bulk checkbox */}
            {isBulkMode && (
              <View style={[swS.checkbox, isSelected && swS.checkboxActive]}>
                {isSelected && <Ionicons name="checkmark" size={13} color="#FFF" />}
              </View>
            )}

            {/* NEW badge */}
            {isNew && !isBulkMode && (
              <View style={ss.newBadge}>
                <Text style={ss.newBadgeText}>NEW</Text>
              </View>
            )}

            {/* Header */}
            <View style={ss.invoiceHeader}>
              <View style={[ss.partyAvatar, { backgroundColor: avatarColor }]}>
                <Text style={ss.partyAvatarText}>{initials}</Text>
              </View>
              <View style={ss.partyInfo}>
                <Text style={ss.partyName} numberOfLines={1}>
                  {invoice.partyName}
                </Text>
                <View style={ss.invoiceMeta}>
                  <Text style={ss.invoiceNumber}>{invoice.invoiceNumber}</Text>
                  <View style={ss.metaDot} />
                  <Text style={ss.invoiceDate}>{formatShortDate(invoice.date)}</Text>
                  <View style={ss.metaDot} />
                  <Text style={ss.itemCount}>{invoice.itemCount} items</Text>
                </View>
              </View>
            </View>

            {/* Status row + aging + quotation tag */}
            <View style={ss.statusRow}>
              <View style={[ss.statusBadge, { backgroundColor: status.bg }]}>
                <Ionicons name={status.icon as any} size={13} color={status.color} />
                <Text style={[ss.statusLabel, { color: status.color }]}>
                  {status.label}
                </Text>
              </View>

              {agingBadge && (
                <View style={[swS.agingBadge, { backgroundColor: agingBadge.bg }]}>
                  <Ionicons name="time" size={10} color={agingBadge.color} />
                  <Text style={[swS.agingText, { color: agingBadge.color }]}>
                    {agingBadge.label} overdue
                  </Text>
                </View>
              )}

              {invoice.fromQuotation && invoice.quotationNumber && (
                <View style={ss.quotationSourceTag}>
                  <Ionicons name="link" size={10} color={COLORS.purple} />
                  <Text style={ss.quotationSourceText}>
                    {invoice.quotationNumber}
                  </Text>
                </View>
              )}
            </View>

            {/* Amount section */}
            <View style={ss.amountSection}>
              <View style={ss.amountRow}>
                <View>
                  <Text style={ss.amountLabel}>Total Amount</Text>
                  <Text style={ss.totalAmount}>
                    {formatCurrency(invoice.grandTotal)}
                  </Text>
                </View>
                {invoice.balance > 0 && (
                  <View style={ss.balanceSection}>
                    <Text style={ss.balanceLabel}>Balance Due</Text>
                    <Text style={ss.balanceAmount}>
                      {formatCurrency(invoice.balance)}
                    </Text>
                  </View>
                )}
              </View>

              {invoice.status === 'partial' && (
                <View style={ss.progressSection}>
                  <View style={ss.progressBar}>
                    <Animated.View
                      style={[
                        ss.progressFill,
                        {
                          width: progAnim.interpolate({
                            inputRange:  [0, 100],
                            outputRange: ['0%', '100%'],
                          }),
                        },
                      ]}
                    />
                  </View>
                  <Text style={ss.progressText}>
                    {Math.round(paidPct)}% received
                  </Text>
                </View>
              )}
            </View>

            {/* Card actions */}
            {!isBulkMode && (
              <View style={ss.cardActions}>
                <TouchableOpacity
                  style={ss.shareBtn}
                  onPress={onShare}
                  activeOpacity={0.7}
                >
                  <Ionicons name="share-outline" size={17} color={COLORS.textSecondary} />
                  <Text style={ss.shareBtnText}>Share</Text>
                </TouchableOpacity>

                {invoice.balance > 0 ? (
                  <TouchableOpacity
                    style={ss.collectBtn}
                    onPress={onCollectPayment}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="wallet-outline" size={17} color="#FFF" />
                    <Text style={ss.collectBtnText}>Collect Payment</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={ss.paidIndicator}>
                    <Ionicons name="checkmark-circle" size={17} color={COLORS.success} />
                    <Text style={ss.paidIndicatorText}>Fully Paid</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={ss.deleteBtn}
                  onPress={onDelete}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}, (p, n) =>
  p.invoice.id        === n.invoice.id        &&
  p.invoice.status    === n.invoice.status    &&
  p.invoice.amountPaid=== n.invoice.amountPaid&&
  p.index             === n.index             &&
  p.isNew             === n.isNew             &&
  p.isSelected        === n.isSelected        &&
  p.isBulkMode        === n.isBulkMode
);

const swS = StyleSheet.create({
  deleteBg: {
    position: 'absolute', right: 0, top: 0, bottom: 12,
    width: 105, borderRadius: 18,
    backgroundColor: COLORS.danger,
    alignItems: 'center', justifyContent: 'center', gap: 5,
  },
  shareBg: {
    position: 'absolute', left: 0, top: 0, bottom: 12,
    width: 105, borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', gap: 5,
  },
  swipeHintText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  agingBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  agingText: { fontSize: 10, fontWeight: '700' },
  checkbox: {
    position: 'absolute', top: 14, left: 14, zIndex: 10,
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: COLORS.border,
    backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center',
  },
  checkboxActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
});

// ─── Bulk Action Bar ──────────────────────────────────
const BulkActionBar: React.FC<{
  count: number;
  onDelete: () => void;
  onShare: () => void;
  onExport: () => void;
  onCancel: () => void;
}> = ({ count, onDelete, onShare, onExport, onCancel }) => {
  const slideY = useRef(new Animated.Value(100)).current;
  useEffect(() => {
    Animated.spring(slideY, {
      toValue: 0, tension: 60, friction: 10, useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={[bulkS.bar, { transform: [{ translateY: slideY }] }]}>
      <View style={bulkS.left}>
        <View style={bulkS.countBadge}>
          <Text style={bulkS.countText}>{count}</Text>
        </View>
        <Text style={bulkS.label}>selected</Text>
      </View>
      <View style={bulkS.actions}>
        <TouchableOpacity style={bulkS.actionBtn} onPress={onShare} activeOpacity={0.8}>
          <Ionicons name="share-outline" size={18} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={bulkS.actionBtn} onPress={onExport} activeOpacity={0.8}>
          <Ionicons name="download-outline" size={18} color={COLORS.success} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[bulkS.actionBtn, { backgroundColor: COLORS.dangerLight }]}
          onPress={onDelete}
          activeOpacity={0.8}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
        </TouchableOpacity>
        <TouchableOpacity style={bulkS.cancelBtn} onPress={onCancel} activeOpacity={0.8}>
          <Text style={bulkS.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const bulkS = StyleSheet.create({
  bar: {
    position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 100,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingHorizontal: 20, paddingVertical: 14, paddingBottom: 30,
    borderTopWidth: 1, borderTopColor: COLORS.borderLight,
    ...SHADOWS.large,
  },
  left:       { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  countText:  { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  label:      { fontSize: 14, fontWeight: '600', color: COLORS.text },
  actions:    { flexDirection: 'row', gap: 8, alignItems: 'center' },
  actionBtn:  { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  cancelBtn:  { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: COLORS.borderLight },
  cancelText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
});

// ─── Empty State ──────────────────────────────────────
const EmptyState: React.FC<{
  onCreateInvoice: () => void;
  filterActive: boolean;
}> = React.memo(({ onCreateInvoice, filterActive }) => (
  <View style={ss.emptyState}>
    <View style={ss.emptyIconBg}>
      {filterActive
        ? <Ionicons name="filter" size={48} color={COLORS.textTertiary} />
        : <MaterialCommunityIcons name="file-document-outline" size={48} color={COLORS.textTertiary} />
      }
    </View>
    <Text style={ss.emptyTitle}>
      {filterActive ? 'No Matching Invoices' : 'No Invoices Yet'}
    </Text>
    <Text style={ss.emptyDesc}>
      {filterActive
        ? 'Try adjusting your filters or search query'
        : 'Start creating invoices to track your sales'}
    </Text>
    {!filterActive && (
      <TouchableOpacity style={ss.emptyBtn} onPress={onCreateInvoice} activeOpacity={0.8}>
        <Ionicons name="add" size={20} color="#FFF" />
        <Text style={ss.emptyBtnText}>Create First Invoice</Text>
      </TouchableOpacity>
    )}
  </View>
));

// ─── FAB ──────────────────────────────────────────────
const AnimatedFAB: React.FC<{
  onPress: () => void;
  bottom: number;
}> = React.memo(({ onPress, bottom }) => {
  const scale = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1, tension: 50, friction: 5, delay: 600, useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[
        ss.fab,
        { bottom, transform: [{ scale: Animated.multiply(scale, press) }] },
      ]}
    >
      <TouchableOpacity
        style={ss.fabTouchable}
        onPress={onPress}
        onPressIn={() =>
          Animated.spring(press, { toValue: 0.88, useNativeDriver: true }).start()
        }
        onPressOut={() =>
          Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }).start()
        }
        activeOpacity={1}
      >
        <Ionicons name="add" size={28} color="#FFF" />
      </TouchableOpacity>
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════
export default function SalesScreen() {
  const navigation = useNavigation<RootStackNav>();
  const route      = useRoute<any>();
  const insets     = useSafeAreaInsets();

  const [invoices,               setInvoices]               = useState<Invoice[]>([]);
  const [isLoading,              setIsLoading]              = useState(true);
  const [refreshing,             setRefreshing]             = useState(false);
  const [searchQuery,            setSearchQuery]            = useState('');
  const [activeFilter,           setActiveFilter]           = useState('all');
  const [activeSort,             setActiveSort]             = useState<SortKey>('date_desc');
  const [showSortSheet,          setShowSortSheet]          = useState(false);
  const [dateRange]                                         = useState({
    start: new Date(2024, 0, 1), end: new Date(),
  });
  const [newInvoiceId,           setNewInvoiceId]           = useState<string | null>(null);
  const [showSuccessToast,       setShowSuccessToast]       = useState(false);
  const [successInvoiceNumber,   setSuccessInvoiceNumber]   = useState('');
  const [successFromQuotation,   setSuccessFromQuotation]   = useState(false);
  const [successQuotationNumber, setSuccessQuotationNumber] = useState('');
  const [isBulkMode,             setIsBulkMode]             = useState(false);
  const [selectedIds,            setSelectedIds]            = useState<Set<string>>(new Set());

  const debouncedSearch  = useDebouncedValue(searchQuery);
  const { stats, filterCounts } = useInvoiceStats(invoices);
  const filteredInvoices = useFilteredInvoices(
    invoices, activeFilter, debouncedSearch, activeSort, dateRange
  );
  const isFilterActive   =
    activeFilter !== 'all' || searchQuery.trim().length > 0;

  // ── Load ──
  const loadInvoices = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(INVOICES_STORAGE_KEY);
      const storedInvoices: Invoice[] = stored ? JSON.parse(stored) : [];
      const existingIds = new Set(storedInvoices.map(i => i.id));
      const merged = [
        ...storedInvoices,
        ...INITIAL_INVOICES.filter(i => !existingIds.has(i.id)),
      ].sort(
        (a, b) =>
          new Date(b.createdAt || b.date).getTime() -
          new Date(a.createdAt || a.date).getTime()
      );
      setInvoices(merged);
    } catch {
      setInvoices([...INITIAL_INVOICES]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        setIsLoading(true);
        try {
          await loadInvoices();
          const params = route.params as any;

          if (params?.newInvoice) {
            const newInv = params.newInvoice as Invoice;
            setInvoices(prev =>
              prev.find(i => i.id === newInv.id) ? prev : [newInv, ...prev]
            );
            const stored = await AsyncStorage.getItem(INVOICES_STORAGE_KEY);
            const existing: Invoice[] = stored ? JSON.parse(stored) : [];
            if (!existing.find(i => i.id === newInv.id)) {
              await AsyncStorage.setItem(
                INVOICES_STORAGE_KEY,
                JSON.stringify([newInv, ...existing])
              );
            }
            setNewInvoiceId(newInv.id);
            setSuccessInvoiceNumber(newInv.invoiceNumber);
            setSuccessFromQuotation(newInv.fromQuotation || false);
            setSuccessQuotationNumber(newInv.quotationNumber || '');
            setShowSuccessToast(true);
            navigation.setParams({ newInvoice: undefined } as any);
            setTimeout(() => setNewInvoiceId(null), 5000);
          }
          if (params?.refreshList) {
            await loadInvoices();
            navigation.setParams({ refreshList: undefined } as any);
          }
        } finally {
          setIsLoading(false);
        }
      };
      load();
    }, [route.params])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadInvoices();
    setRefreshing(false);
  }, [loadInvoices]);

  // ── Handlers ──
  const handleNewInvoice  = useCallback(() => navigation.navigate('NewInvoice', {}), [navigation]);
  const handleQuotations  = useCallback(() => navigation.navigate('QuotationList'), [navigation]);
  const handlePaymentIn   = useCallback(() => Alert.alert('Coming Soon', 'Payment In coming soon!'), []);
  const handleRemindAll   = useCallback(() =>
    Alert.alert('Reminders Sent', 'Payment reminders sent to all pending parties'), []);
  const handleFilterChange = useCallback((f: string) => setActiveFilter(f), []);

  const handleInvoicePress = useCallback((id: string) => {
    const inv = invoices.find(i => i.id === id);
    if (inv) navigation.navigate('InvoiceDetails', { invoiceId: id, invoice: inv });
  }, [navigation, invoices]);

  const handleDeleteInvoice = useCallback((inv: Invoice) => {
    Alert.alert('Delete Invoice', `Delete ${inv.invoiceNumber}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const updated = invoices.filter(i => i.id !== inv.id);
          setInvoices(updated);
          const stored = await AsyncStorage.getItem(INVOICES_STORAGE_KEY);
          if (stored) {
            await AsyncStorage.setItem(
              INVOICES_STORAGE_KEY,
              JSON.stringify(
                (JSON.parse(stored) as Invoice[]).filter(i => i.id !== inv.id)
              )
            );
          }
        },
      },
    ]);
  }, [invoices]);

  const handleCollectPayment = useCallback((inv: Invoice) => {
    Alert.alert(
      'Collect Payment',
      `Record payment for ${inv.invoiceNumber}\nBalance: ${formatCurrency(inv.balance)}`,
      [{ text: 'OK' }]
    );
  }, []);

  const handleShareInvoice = useCallback((inv: Invoice) => {
    Alert.alert('Share', `Share ${inv.invoiceNumber}`, [{ text: 'OK' }]);
  }, []);

  // ── Bulk ──
  const toggleBulkMode = useCallback(() => {
    setIsBulkMode(v => !v);
    setSelectedIds(new Set());
  }, []);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const handleBulkDelete = useCallback(() => {
    Alert.alert('Delete Selected', `Delete ${selectedIds.size} invoices?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const updated = invoices.filter(i => !selectedIds.has(i.id));
          setInvoices(updated);
          await AsyncStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(updated));
          setIsBulkMode(false);
          setSelectedIds(new Set());
        },
      },
    ]);
  }, [invoices, selectedIds]);

  const handleBulkShare  = useCallback(() =>
    Alert.alert('Share', `Sharing ${selectedIds.size} invoices`), [selectedIds]);
  const handleBulkExport = useCallback(() =>
    Alert.alert('Export', `Exporting ${selectedIds.size} invoices`), [selectedIds]);

  // ── Render item ──
  const renderItem = useCallback(
    ({ item, index }: { item: Invoice; index: number }) => (
      <SwipeableInvoiceCard
        invoice={item}
        onPress={() => handleInvoicePress(item.id)}
        onCollectPayment={() => handleCollectPayment(item)}
        onShare={() => handleShareInvoice(item)}
        onDelete={() => handleDeleteInvoice(item)}
        index={index}
        isNew={item.id === newInvoiceId}
        isSelected={selectedIds.has(item.id)}
        isBulkMode={isBulkMode}
        onToggleSelect={() => toggleSelect(item.id)}
      />
    ),
    [
      handleInvoicePress, handleCollectPayment,
      handleShareInvoice, handleDeleteInvoice,
      newInvoiceId, selectedIds, isBulkMode, toggleSelect,
    ]
  );

  const keyExtractor = useCallback((item: Invoice) => item.id, []);

  const activeSortLabel =
    SORT_OPTIONS.find(o => o.key === activeSort)?.label ?? 'Sort';

  // ── List Header ──
  const ListHeader = useMemo(() => (
    <View>
      {/* Page title + bulk toggle */}
      <View style={ss.pageTitleSection}>
        <View style={ss.pageTitleRow}>
          <View>
            <Text style={ss.pageTitle}>Sales</Text>
            <Text style={ss.pageSubtitle}>
              {filteredInvoices.length} invoice
              {filteredInvoices.length !== 1 ? 's' : ''} • Track payments
            </Text>
          </View>
          <TouchableOpacity
            style={[ss.bulkToggleBtn, isBulkMode && { backgroundColor: COLORS.primaryLight }]}
            onPress={toggleBulkMode}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isBulkMode ? 'close' : 'checkbox-outline'}
              size={17}
              color={COLORS.primary}
            />
            <Text style={ss.bulkToggleText}>
              {isBulkMode ? 'Cancel' : 'Select'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <BigStatsCard
        totalSales={stats.totalSales}
        collected={stats.collected}
        pending={stats.pending}
        invoiceCount={stats.invoiceCount}
      />

      <PendingBanner pending={stats.pending} onRemind={handleRemindAll} />

      <SparklineChart invoices={invoices} />

      <QuickActions
        onNewInvoice={handleNewInvoice}
        onQuotations={handleQuotations}
        onPaymentIn={handlePaymentIn}
      />

      {/* Search + Sort */}
      <View style={ss.searchSortRow}>
        <View style={ss.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.textTertiary} />
          <TextInput
            style={ss.searchInput}
            placeholder="Search invoice, party..."
            placeholderTextColor={COLORS.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={ss.sortBtn}
          onPress={() => setShowSortSheet(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="funnel-outline" size={17} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Active sort chip */}
      {activeSort !== 'date_desc' && (
        <View style={ss.activeSortChip}>
          <Ionicons name="swap-vertical" size={12} color={COLORS.primary} />
          <Text style={ss.activeSortChipText}>{activeSortLabel}</Text>
          <TouchableOpacity onPress={() => setActiveSort('date_desc')}>
            <Ionicons name="close-circle" size={15} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      )}

      <StatusFilters
        activeFilter={activeFilter}
        counts={filterCounts}
        onFilterChange={handleFilterChange}
      />

      {/* Section header */}
      <View style={ss.sectionHeader}>
        <Text style={ss.sectionTitle}>
          {activeFilter === 'all'
            ? 'All Invoices'
            : `${activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)} Invoices`}
        </Text>
        <View style={ss.sectionCountBadge}>
          <Text style={ss.sectionCount}>{filteredInvoices.length}</Text>
        </View>
      </View>
    </View>
  ), [
    filteredInvoices.length, stats, filterCounts,
    activeFilter, searchQuery, isBulkMode,
    activeSort, activeSortLabel, invoices,
  ]);

  // ── Loading ──
  if (isLoading) {
    return (
      <View style={ss.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
        <Header onSearchPress={() => {}} onNotificationPress={() => {}} />
        <SkeletonList />
      </View>
    );
  }

  return (
    <View style={ss.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      <Header onSearchPress={() => {}} onNotificationPress={() => {}} />

      <SuccessToast
        visible={showSuccessToast}
        invoiceNumber={successInvoiceNumber}
        fromQuotation={successFromQuotation}
        quotationNumber={successQuotationNumber}
        onHide={() => setShowSuccessToast(false)}
      />

      {/* ── Optimised FlatList (replaces FlashList) ── */}
      <FlatList
        data={filteredInvoices}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={ss.listContent}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <EmptyState
            onCreateInvoice={handleNewInvoice}
            filterActive={isFilterActive}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        // Performance tuning (replaces FlashList gains)
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={30}
        windowSize={7}
        initialNumToRender={6}
        removeClippedSubviews={Platform.OS === 'android'}
        getItemLayout={undefined}
      />

      {/* FAB */}
      {!isBulkMode && (
        <AnimatedFAB onPress={handleNewInvoice} bottom={insets.bottom + 80} />
      )}

      {/* Bulk bar */}
      {isBulkMode && selectedIds.size > 0 && (
        <BulkActionBar
          count={selectedIds.size}
          onDelete={handleBulkDelete}
          onShare={handleBulkShare}
          onExport={handleBulkExport}
          onCancel={toggleBulkMode}
        />
      )}

      {/* Sort sheet */}
      <SortSheet
        visible={showSortSheet}
        activeSort={activeSort}
        onSelect={setActiveSort}
        onClose={() => setShowSortSheet(false)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────
const ss = StyleSheet.create({
  container:   { flex: 1, backgroundColor: COLORS.background },
  listContent: { padding: 16, paddingBottom: 130 },

  // Title
  pageTitleSection: { marginBottom: 18 },
  pageTitleRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  pageTitle:        { fontSize: 32, fontWeight: '800', color: COLORS.text, letterSpacing: -0.8 },
  pageSubtitle:     { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500', marginTop: 2 },

  bulkToggleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
  },
  bulkToggleText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },

  // Stats card
  bigStatsCard:      { backgroundColor: COLORS.card, borderRadius: 22, padding: 20, marginBottom: 14, ...SHADOWS.medium, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(79,70,229,0.07)' },
  statsCircle1:      { position: 'absolute', top: -50, right: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(238,242,255,0.8)' },
  statsCircle2:      { position: 'absolute', bottom: -30, left: -20, width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(236,253,245,0.6)' },
  mainAmountSection: { alignItems: 'center', paddingBottom: 16 },
  statsLabelRow:     { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  statsLabelDot:     { width: 7, height: 7, borderRadius: 3.5, backgroundColor: COLORS.primary },
  mainAmountLabel:   { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  mainAmount:        { fontSize: 36, fontWeight: '800', color: COLORS.text, letterSpacing: -1, marginTop: 4, marginBottom: 12 },
  collectionBarWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '80%', marginBottom: 10 },
  collectionBar:     { flex: 1, height: 6, backgroundColor: COLORS.borderLight, borderRadius: 3, overflow: 'hidden' },
  collectionFill:    { height: 6, backgroundColor: COLORS.success, borderRadius: 3 },
  collectionPct:     { fontSize: 12, fontWeight: '700', color: COLORS.success },
  invoiceCountBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, gap: 6 },
  invoiceCountText:  { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  badgeDot:          { width: 4, height: 4, borderRadius: 2, backgroundColor: COLORS.primary, opacity: 0.4 },
  statsDivider:      { height: 1, backgroundColor: COLORS.borderLight, marginVertical: 16 },
  subStatsRow:       { flexDirection: 'row', justifyContent: 'space-around' },
  subStatItem:       { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subStatIcon:       { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  subStatLabel:      { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  subStatAmount:     { fontSize: 18, fontWeight: '700' },
  subStatDivider:    { width: 1, height: 40, backgroundColor: COLORS.borderLight },

  // Quick actions
  quickActionsContainer: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  quickActionBtn: {
    backgroundColor: COLORS.card, borderRadius: 16,
    paddingVertical: 14, paddingHorizontal: 8,
    alignItems: 'center', ...SHADOWS.small,
    borderWidth: 1, borderColor: COLORS.borderLight,
  },
  quickActionIcon:  { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 8, ...SHADOWS.small },
  quickActionLabel: { fontSize: 11, fontWeight: '700', color: COLORS.text, textAlign: 'center' },

  // Search + sort
  searchSortRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 14,
    paddingHorizontal: 13, height: 48, gap: 9,
    borderWidth: 1.5, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  sortBtn: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(79,70,229,0.15)',
  },

  // Sort chip
  activeSortChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, marginBottom: 10,
  },
  activeSortChipText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },

  // Filters
  filtersScrollContent: { paddingBottom: 8, gap: 8 },
  filterTab: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 9,
    borderRadius: 25, backgroundColor: COLORS.card,
    borderWidth: 1.5, borderColor: COLORS.border, gap: 6,
  },
  filterTabLabel:  { fontSize: 13, fontWeight: '700', color: COLORS.text },
  filterTabBadge:  { backgroundColor: COLORS.borderLight, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
  filterTabCount:  { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },

  // Section header
  sectionHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 12 },
  sectionTitle:      { fontSize: 17, fontWeight: '800', color: COLORS.text, letterSpacing: -0.3 },
  sectionCountBadge: { backgroundColor: COLORS.borderLight, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
  sectionCount:      { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },

  // Invoice card
  invoiceCard:         { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, ...SHADOWS.small, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.borderLight },
  newBadge:            { position: 'absolute', top: 12, right: 12, backgroundColor: COLORS.success, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, zIndex: 1 },
  newBadgeText:        { fontSize: 10, fontWeight: '800', color: '#FFF', letterSpacing: 1 },
  invoiceHeader:       { flexDirection: 'row', alignItems: 'center', marginBottom: 11 },
  partyAvatar:         { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  partyAvatarText:     { fontSize: 16, fontWeight: '800', color: '#FFF' },
  partyInfo:           { flex: 1, marginLeft: 12 },
  partyName:           { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  invoiceMeta:         { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  invoiceNumber:       { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  metaDot:             { width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#D1D5DB', marginHorizontal: 5 },
  invoiceDate:         { fontSize: 12, color: COLORS.textSecondary },
  itemCount:           { fontSize: 12, color: COLORS.textSecondary },
  statusRow:           { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 11, flexWrap: 'wrap' },
  statusBadge:         { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, gap: 4 },
  statusLabel:         { fontSize: 12, fontWeight: '600' },
  quotationSourceTag:  { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.purpleLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 4 },
  quotationSourceText: { fontSize: 10, fontWeight: '600', color: COLORS.purple },
  amountSection:       { backgroundColor: '#F9FAFB', borderRadius: 13, padding: 13, marginBottom: 11 },
  amountRow:           { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  amountLabel:         { fontSize: 12, color: COLORS.textSecondary, marginBottom: 3 },
  totalAmount:         { fontSize: 22, fontWeight: '800', color: COLORS.text },
  balanceSection:      { alignItems: 'flex-end' },
  balanceLabel:        { fontSize: 12, color: COLORS.danger, marginBottom: 3 },
  balanceAmount:       { fontSize: 18, fontWeight: '700', color: COLORS.danger },
  progressSection:     { marginTop: 13, flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressBar:         { flex: 1, height: 7, backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' },
  progressFill:        { height: '100%', backgroundColor: COLORS.success, borderRadius: 4 },
  progressText:        { fontSize: 12, fontWeight: '600', color: COLORS.success, minWidth: 85, textAlign: 'right' },
  cardActions:         { flexDirection: 'row', gap: 8, alignItems: 'center' },
  shareBtn:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.borderLight, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 11, gap: 5 },
  shareBtnText:        { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  collectBtn:          { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.success, paddingVertical: 10, borderRadius: 11, gap: 5 },
  collectBtnText:      { fontSize: 13, fontWeight: '700', color: '#FFF' },
  paidIndicator:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.successLight, paddingVertical: 10, borderRadius: 11, gap: 5 },
  paidIndicatorText:   { fontSize: 13, fontWeight: '600', color: COLORS.success },
  deleteBtn:           { width: 40, height: 40, borderRadius: 11, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center' },

  // Empty
  emptyState:   { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 40 },
  emptyIconBg:  { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle:   { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  emptyDesc:    { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  emptyBtn:     { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, gap: 8 },
  emptyBtnText: { fontSize: 15, fontWeight: '700', color: '#FFF' },

  // FAB
  fab:          { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 18, backgroundColor: COLORS.primary, ...SHADOWS.large, shadowColor: COLORS.primary, shadowOpacity: 0.4 },
  fabTouchable: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
});