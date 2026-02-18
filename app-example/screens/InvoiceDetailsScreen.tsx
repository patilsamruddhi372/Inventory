// screens/InvoiceDetailsScreen.tsx
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  StatusBar,
  Animated,
  Modal,
  Pressable,
  Text,
  TextInput,
  Dimensions,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════
type InvoiceStatus = 'paid' | 'pending' | 'partial' | 'overdue' | 'draft' | 'cancelled';
type PaymentMode = 'cash' | 'upi' | 'bank_transfer' | 'card' | 'cheque' | 'other';

interface InvoiceItem {
  id: string;
  itemId: string;
  itemName: string;
  itemType: 'goods' | 'service';
  hsn?: string;
  quantity: number;
  unit: string;
  rate: number;
  discount: number;
  discountType: 'amount' | 'percentage';
  taxableAmount: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paymentMode: PaymentMode;
  paymentDate: string;
  referenceNumber?: string;
  notes?: string;
  createdAt: string;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  type: 'sale' | 'purchase';
  partyId: string;
  partyName: string;
  partyGstin?: string;
  partyPhone?: string;
  partyEmail?: string;
  partyAddress?: string;
  partyState?: string;
  date: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalTax: number;
  grandTotal: number;
  amountPaid: number;
  balance: number;
  status: InvoiceStatus;
  payments: Payment[];
  isInterState: boolean;
  notes?: string;
  termsAndConditions?: string;
  hasEWayBill?: boolean;
  eWayBillNumber?: string;
  eWayBillStatus?: 'active' | 'expired' | 'cancelled';
  eWayBillValidTo?: string;
  createdAt: string;
  updatedAt: string;
}

type NavigationProp = NativeStackNavigationProp<any>;

// ════════════════════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════════════════════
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
  info: '#3B82F6',
  infoLight: '#EFF6FF',
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  orange: '#F97316',
  orangeLight: '#FFF7ED',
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
  '#4F46E5',
  '#7C3AED',
  '#EC4899',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#6366F1',
];

const STATUS_CONFIG: Record<
  InvoiceStatus,
  { color: string; bg: string; label: string; icon: string }
> = {
  paid: {
    color: COLORS.success,
    bg: COLORS.successLight,
    label: 'Paid',
    icon: 'checkmark-circle',
  },
  partial: {
    color: COLORS.info,
    bg: COLORS.infoLight,
    label: 'Partial',
    icon: 'pie-chart',
  },
  pending: {
    color: COLORS.warning,
    bg: COLORS.warningLight,
    label: 'Pending',
    icon: 'time',
  },
  overdue: {
    color: COLORS.danger,
    bg: COLORS.dangerLight,
    label: 'Overdue',
    icon: 'alert-circle',
  },
  draft: {
    color: COLORS.textTertiary,
    bg: COLORS.borderLight,
    label: 'Draft',
    icon: 'create',
  },
  cancelled: {
    color: COLORS.textTertiary,
    bg: COLORS.borderLight,
    label: 'Cancelled',
    icon: 'close-circle',
  },
};

const PAYMENT_MODES: Record<
  PaymentMode,
  { label: string; icon: string; color: string }
> = {
  cash: { label: 'Cash', icon: 'cash-outline', color: COLORS.success },
  upi: {
    label: 'UPI',
    icon: 'phone-portrait-outline',
    color: COLORS.purple,
  },
  bank_transfer: {
    label: 'Bank Transfer',
    icon: 'business-outline',
    color: COLORS.info,
  },
  card: { label: 'Card', icon: 'card-outline', color: COLORS.orange },
  cheque: {
    label: 'Cheque',
    icon: 'document-text-outline',
    color: COLORS.primary,
  },
  other: {
    label: 'Other',
    icon: 'ellipsis-horizontal',
    color: COLORS.textSecondary,
  },
};

// ════════════════════════════════════════════════════════
// UTILITIES
// ════════════════════════════════════════════════════════
const formatCurrency = (amount: number): string => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (dateStr: string): string => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getInitials = (name: string): string =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const getAvatarColor = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getDaysInfo = (dueDate: string, balance: number) => {
  if (balance <= 0) return null;
  const due = new Date(dueDate);
  const today = new Date();
  const diff = Math.ceil(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  return { days: Math.abs(diff), isOverdue: diff < 0 };
};

// ════════════════════════════════════════════════════════
// MOCK DATA
// ════════════════════════════════════════════════════════
const getMockInvoice = (id: string): Invoice => ({
  id,
  invoiceNumber: 'INV-2024-001',
  type: 'sale',
  partyId: 'p1',
  partyName: 'ABC Traders',
  partyGstin: '27AABCT1234F1ZH',
  partyPhone: '9876543210',
  partyEmail: 'accounts@abctraders.com',
  partyAddress:
    '123, MG Road, Andheri West, Mumbai - 400001, Maharashtra',
  partyState: 'Maharashtra',
  date: '2024-01-15',
  dueDate: '2024-01-30',
  items: [
    {
      id: 'i1',
      itemId: 'item1',
      itemName: 'Laptop - Dell XPS 15',
      itemType: 'goods',
      hsn: '8471',
      quantity: 2,
      unit: 'Nos',
      rate: 85000,
      discount: 5000,
      discountType: 'amount',
      taxableAmount: 165000,
      gstRate: 18,
      cgst: 14850,
      sgst: 14850,
      igst: 0,
      total: 194700,
    },
    {
      id: 'i2',
      itemId: 'item2',
      itemName: 'Wireless Mouse',
      itemType: 'goods',
      hsn: '8471',
      quantity: 5,
      unit: 'Nos',
      rate: 1500,
      discount: 0,
      discountType: 'percentage',
      taxableAmount: 7500,
      gstRate: 18,
      cgst: 675,
      sgst: 675,
      igst: 0,
      total: 8850,
    },
  ],
  subtotal: 177500,
  totalDiscount: 5000,
  taxableAmount: 172500,
  totalCGST: 15525,
  totalSGST: 15525,
  totalIGST: 0,
  totalTax: 31050,
  grandTotal: 203550,
  amountPaid: 100000,
  balance: 103550,
  status: 'partial',
  payments: [
    {
      id: 'pay1',
      invoiceId: '1',
      amount: 100000,
      paymentMode: 'bank_transfer',
      paymentDate: '2024-01-16',
      referenceNumber: 'NEFT123456',
      notes: 'Advance payment received',
      createdAt: '2024-01-16T10:00:00Z',
    },
  ],
  isInterState: false,
  notes:
    'Delivery within 5 working days. Contact before delivery.',
  termsAndConditions:
    'Payment due within 15 days of invoice date. Late fees of 2% per month applicable.',
  hasEWayBill: false,
  createdAt: '2024-01-15T10:00:00Z',
  updatedAt: '2024-01-16T10:00:00Z',
});

// ════════════════════════════════════════════════════════
// COMPONENT: Bottom Sheet
// ════════════════════════════════════════════════════════
const BottomSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxHeight?: string;
  children: React.ReactNode;
}> = ({ visible, onClose, title, subtitle, maxHeight = '85%', children }) => {
  const slideAnim = useRef(new Animated.Value(600)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(overlayAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 65,
          friction: 11,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(overlayAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 600,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={bsStyles.container}>
        <Animated.View
          style={[bsStyles.overlay, { opacity: overlayAnim }]}
        >
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            bsStyles.content,
            { maxHeight, transform: [{ translateY: slideAnim }] },
          ]}
        >
          <View style={bsStyles.handleContainer}>
            <View style={bsStyles.handle} />
          </View>
          <View style={bsStyles.header}>
            <View style={{ flex: 1 }}>
              <Text style={bsStyles.title}>{title}</Text>
              {subtitle && (
                <Text style={bsStyles.subtitle}>{subtitle}</Text>
              )}
            </View>
            <TouchableOpacity
              style={bsStyles.closeBtn}
              onPress={onClose}
            >
              <Ionicons
                name="close"
                size={22}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};

const bsStyles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.overlay,
  },
  content: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 4,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 2,
  },
  subtitle: { fontSize: 14, color: COLORS.textSecondary },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Center Modal
// ════════════════════════════════════════════════════════
const CenterModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ visible, onClose, children }) => {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(overlayAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 65,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(overlayAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={cmStyles.container}>
        <Animated.View
          style={[cmStyles.overlay, { opacity: overlayAnim }]}
        >
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            cmStyles.content,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};

const cmStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.overlay,
  },
  content: {
    backgroundColor: COLORS.card,
    borderRadius: 28,
    padding: 28,
    width: '100%',
    maxWidth: 400,
    ...SHADOWS.large,
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Section Card
// ════════════════════════════════════════════════════════
const SectionCard: React.FC<{
  icon: string;
  iconColor?: string;
  title: string;
  badge?: string;
  children: React.ReactNode;
  style?: any;
}> = ({
  icon,
  iconColor = COLORS.primary,
  title,
  badge,
  children,
  style,
}) => (
  <View style={[secStyles.card, style]}>
    <View style={secStyles.header}>
      <View
        style={[secStyles.iconBg, { backgroundColor: iconColor + '15' }]}
      >
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <Text style={secStyles.title}>{title}</Text>
      {badge && (
        <View style={secStyles.badge}>
          <Text style={secStyles.badgeText}>{badge}</Text>
        </View>
      )}
    </View>
    {children}
  </View>
);

const secStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    ...SHADOWS.small,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  iconBg: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
  },
  badge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: E-Way Bill Banner (TOP)
// ════════════════════════════════════════════════════════
const EWayBillBanner: React.FC<{
  invoice: Invoice;
  onGenerate: () => void;
}> = React.memo(({ invoice, onGenerate }) => {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        delay: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        delay: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Don't show if not applicable
  if (invoice.grandTotal < 50000 || invoice.status === 'cancelled') {
    return null;
  }

  // Already has E-Way Bill
  if (invoice.hasEWayBill) {
    return (
      <Animated.View
        style={[
          ewbStyles.container,
          ewbStyles.containerGenerated,
          {
            transform: [{ translateY: slideAnim }],
            opacity: opacityAnim,
          },
        ]}
      >
        <View style={ewbStyles.generatedIcon}>
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={COLORS.success}
          />
        </View>
        <View style={ewbStyles.content}>
          <View style={ewbStyles.titleRow}>
            <Text style={ewbStyles.titleGenerated}>
              E-Way Bill Generated
            </Text>
            <View
              style={[
                ewbStyles.statusPill,
                {
                  backgroundColor:
                    invoice.eWayBillStatus === 'active'
                      ? COLORS.successLight
                      : COLORS.dangerLight,
                },
              ]}
            >
              <Text
                style={[
                  ewbStyles.statusPillText,
                  {
                    color:
                      invoice.eWayBillStatus === 'active'
                        ? COLORS.success
                        : COLORS.danger,
                  },
                ]}
              >
                {invoice.eWayBillStatus === 'active'
                  ? 'Active'
                  : 'Expired'}
              </Text>
            </View>
          </View>
          <Text style={ewbStyles.ewayNumber}>
            {invoice.eWayBillNumber}
          </Text>
          {invoice.eWayBillValidTo && (
            <Text style={ewbStyles.validTo}>
              Valid until: {formatDate(invoice.eWayBillValidTo)}
            </Text>
          )}
        </View>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={COLORS.textTertiary}
        />
      </Animated.View>
    );
  }

  // Needs E-Way Bill
  return (
    <Animated.View
      style={[
        ewbStyles.container,
        ewbStyles.containerRequired,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={ewbStyles.warningIcon}>
        <MaterialCommunityIcons
          name="truck-fast-outline"
          size={22}
          color={COLORS.orange}
        />
      </View>
      <View style={ewbStyles.content}>
        <Text style={ewbStyles.titleRequired}>
          E-Way Bill Required
        </Text>
        <Text style={ewbStyles.subtitle}>
          Invoice ≥ ₹50,000 requires E-Way Bill for transport
        </Text>
      </View>
      <TouchableOpacity
        style={ewbStyles.generateBtn}
        onPress={onGenerate}
        activeOpacity={0.8}
      >
        <Ionicons name="add-circle" size={16} color="#FFF" />
        <Text style={ewbStyles.generateBtnText}>Generate</Text>
      </TouchableOpacity>
    </Animated.View>
  );
});

const ewbStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    gap: 12,
    ...SHADOWS.small,
  },
  containerRequired: {
    backgroundColor: COLORS.orangeLight,
    borderWidth: 1.5,
    borderColor: COLORS.orange + '40',
  },
  containerGenerated: {
    backgroundColor: COLORS.successLight,
    borderWidth: 1.5,
    borderColor: COLORS.success + '30',
  },
  warningIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  generatedIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  titleRequired: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.orange,
    marginBottom: 2,
  },
  titleGenerated: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.successDark,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  ewayNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  validTo: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.orange,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
  },
  generateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Status Header Card
// ════════════════════════════════════════════════════════
const StatusHeaderCard: React.FC<{
  invoice: Invoice;
}> = React.memo(({ invoice }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const status = STATUS_CONFIG[invoice.status];
  const daysInfo = getDaysInfo(invoice.dueDate, invoice.balance);
  const paidPercent =
    invoice.grandTotal > 0
      ? Math.round((invoice.amountPaid / invoice.grandTotal) * 100)
      : 0;

  const progressAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: paidPercent,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [paidPercent]);
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={[
        shStyles.card,
        { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
      ]}
    >
      {/* Invoice Number + Status */}
      <View style={shStyles.topRow}>
        <View style={shStyles.invoiceInfo}>
          <View style={shStyles.invoiceIcon}>
            <Ionicons
              name="document-text"
              size={22}
              color={COLORS.primary}
            />
          </View>
          <View>
            <Text style={shStyles.invoiceNumber}>
              {invoice.invoiceNumber}
            </Text>
            <Text style={shStyles.invoiceType}>
              {invoice.type === 'sale'
                ? 'Sales Invoice'
                : 'Purchase Invoice'}
            </Text>
          </View>
        </View>
        <View
          style={[shStyles.statusBadge, { backgroundColor: status.bg }]}
        >
          <Ionicons
            name={status.icon as any}
            size={14}
            color={status.color}
          />
          <Text
            style={[shStyles.statusText, { color: status.color }]}
          >
            {status.label}
          </Text>
        </View>
      </View>

      {/* Grand Total */}
      <View style={shStyles.totalSection}>
        <Text style={shStyles.totalLabel}>Grand Total</Text>
        <Text style={shStyles.totalAmount}>
          {formatCurrency(invoice.grandTotal)}
        </Text>
      </View>

      {/* Payment Progress */}
      <View style={shStyles.progressSection}>
        <View style={shStyles.progressBar}>
          <Animated.View
            style={[
              shStyles.progressFill,
              {
                width: progressWidth,
                backgroundColor:
                  invoice.balance <= 0
                    ? COLORS.success
                    : invoice.amountPaid > 0
                    ? COLORS.info
                    : COLORS.warning,
              },
            ]}
          />
        </View>
        <View style={shStyles.progressLabels}>
          <Text style={shStyles.progressText}>
            {paidPercent}% Paid
          </Text>
          <Text style={shStyles.progressText}>
            {formatCurrency(invoice.amountPaid)} /{' '}
            {formatCurrency(invoice.grandTotal)}
          </Text>
        </View>
      </View>

      {/* Dates */}
      <View style={shStyles.datesRow}>
        <View style={shStyles.dateItem}>
          <Ionicons
            name="calendar-outline"
            size={16}
            color={COLORS.textTertiary}
          />
          <View>
            <Text style={shStyles.dateLabel}>Invoice Date</Text>
            <Text style={shStyles.dateValue}>
              {formatDate(invoice.date)}
            </Text>
          </View>
        </View>
        <View style={shStyles.dateSep} />
        <View style={shStyles.dateItem}>
          <Ionicons
            name="time-outline"
            size={16}
            color={
              daysInfo?.isOverdue
                ? COLORS.danger
                : COLORS.textTertiary
            }
          />
          <View>
            <Text
              style={[
                shStyles.dateLabel,
                daysInfo?.isOverdue && { color: COLORS.danger },
              ]}
            >
              Due Date
            </Text>
            <Text
              style={[
                shStyles.dateValue,
                daysInfo?.isOverdue && { color: COLORS.danger },
              ]}
            >
              {formatDate(invoice.dueDate)}
            </Text>
          </View>
          {daysInfo && (
            <View
              style={[
                shStyles.daysBadge,
                {
                  backgroundColor: daysInfo.isOverdue
                    ? COLORS.dangerLight
                    : COLORS.warningLight,
                },
              ]}
            >
              <Text
                style={[
                  shStyles.daysText,
                  {
                    color: daysInfo.isOverdue
                      ? COLORS.danger
                      : COLORS.warningDark,
                  },
                ]}
              >
                {daysInfo.isOverdue
                  ? `${daysInfo.days}d overdue`
                  : `${daysInfo.days}d left`}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
});

const shStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 20,
    marginBottom: 14,
    ...SHADOWS.medium,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  invoiceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  invoiceIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  invoiceNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  invoiceType: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusText: { fontSize: 13, fontWeight: '600' },
  totalSection: {
    alignItems: 'center',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -1,
  },
  progressSection: { marginBottom: 16 },
  progressBar: {
    height: 10,
    backgroundColor: COLORS.borderLight,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 5 },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  progressText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  datesRow: { flexDirection: 'row', alignItems: 'flex-start' },
  dateItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    flexWrap: 'wrap',
  },
  dateSep: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.borderLight,
    marginHorizontal: 12,
  },
  dateLabel: { fontSize: 11, color: COLORS.textTertiary },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  daysBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 4,
  },
  daysText: { fontSize: 11, fontWeight: '600' },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Customer Card
// ════════════════════════════════════════════════════════
const CustomerCard: React.FC<{ invoice: Invoice }> = React.memo(
  ({ invoice }) => (
    <SectionCard icon="person" title="Customer Details">
      <View style={ccStyles.container}>
        <View
          style={[
            ccStyles.avatar,
            { backgroundColor: getAvatarColor(invoice.partyName) },
          ]}
        >
          <Text style={ccStyles.avatarText}>
            {getInitials(invoice.partyName)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ccStyles.name}>{invoice.partyName}</Text>
          {invoice.partyGstin && (
            <View style={ccStyles.gstinRow}>
              <Text style={ccStyles.gstinLabel}>GSTIN:</Text>
              <Text style={ccStyles.gstinValue}>
                {invoice.partyGstin}
              </Text>
            </View>
          )}
          {invoice.partyState && (
            <Text style={ccStyles.state}>{invoice.partyState}</Text>
          )}

          <View style={ccStyles.contactRow}>
            {invoice.partyPhone && (
              <TouchableOpacity
                style={ccStyles.contactBtn}
                onPress={() =>
                  Linking.openURL(`tel:${invoice.partyPhone}`)
                }
              >
                <Ionicons
                  name="call-outline"
                  size={16}
                  color={COLORS.success}
                />
                <Text style={ccStyles.contactText}>
                  {invoice.partyPhone}
                </Text>
              </TouchableOpacity>
            )}
            {invoice.partyEmail && (
              <TouchableOpacity
                style={ccStyles.contactBtn}
                onPress={() =>
                  Linking.openURL(`mailto:${invoice.partyEmail}`)
                }
              >
                <Ionicons
                  name="mail-outline"
                  size={16}
                  color={COLORS.info}
                />
                <Text style={ccStyles.contactText}>
                  {invoice.partyEmail}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {invoice.partyAddress && (
            <View style={ccStyles.addressRow}>
              <Ionicons
                name="location-outline"
                size={14}
                color={COLORS.textTertiary}
              />
              <Text style={ccStyles.addressText}>
                {invoice.partyAddress}
              </Text>
            </View>
          )}
        </View>
      </View>
    </SectionCard>
  )
);

const ccStyles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  gstinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  gstinLabel: { fontSize: 12, color: COLORS.textTertiary },
  gstinValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  state: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.borderLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  contactText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  addressRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  addressText: {
    fontSize: 12,
    color: COLORS.textTertiary,
    flex: 1,
    lineHeight: 18,
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Items Card
// ════════════════════════════════════════════════════════
const ItemsCard: React.FC<{ items: InvoiceItem[] }> = React.memo(
  ({ items }) => (
    <SectionCard icon="cube" title="Items" badge={`${items.length}`}>
      {items.map((item, index) => (
        <View key={item.id}>
          <View style={itStyles.row}>
            <View style={itStyles.indexBadge}>
              <Text style={itStyles.indexText}>{index + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={itStyles.name} numberOfLines={2}>
                {item.itemName}
              </Text>
              <View style={itStyles.metaRow}>
                {item.hsn && (
                  <Text style={itStyles.metaText}>
                    HSN: {item.hsn}
                  </Text>
                )}
                <Text style={itStyles.metaText}>
                  {item.quantity} {item.unit} ×{' '}
                  {formatCurrency(item.rate)}
                </Text>
              </View>
              {item.discount > 0 && (
                <Text style={itStyles.discountText}>
                  Disc:{' '}
                  {item.discountType === 'percentage'
                    ? `${item.discount}%`
                    : formatCurrency(item.discount)}
                </Text>
              )}
              <View style={itStyles.taxRow}>
                <Text style={itStyles.taxText}>
                  GST {item.gstRate}%
                </Text>
                {item.cgst > 0 && (
                  <Text style={itStyles.taxText}>
                    CGST: {formatCurrency(item.cgst)} + SGST:{' '}
                    {formatCurrency(item.sgst)}
                  </Text>
                )}
                {item.igst > 0 && (
                  <Text style={itStyles.taxText}>
                    IGST: {formatCurrency(item.igst)}
                  </Text>
                )}
              </View>
            </View>
            <Text style={itStyles.total}>
              {formatCurrency(item.total)}
            </Text>
          </View>
          {index < items.length - 1 && (
            <View style={itStyles.divider} />
          )}
        </View>
      ))}
    </SectionCard>
  )
);

const itStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, paddingVertical: 12 },
  indexBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  metaText: { fontSize: 12, color: COLORS.textSecondary },
  discountText: {
    fontSize: 12,
    color: COLORS.danger,
    marginBottom: 4,
  },
  taxRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  taxText: { fontSize: 11, color: COLORS.textTertiary },
  total: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    alignSelf: 'center',
  },
  divider: { height: 1, backgroundColor: COLORS.borderLight },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Amount Summary Card
// ════════════════════════════════════════════════════════
const AmountSummaryCard: React.FC<{ invoice: Invoice }> = React.memo(
  ({ invoice }) => (
    <SectionCard
      icon="calculator"
      iconColor={COLORS.success}
      title="Amount Summary"
    >
      <View style={asStyles.row}>
        <Text style={asStyles.label}>Subtotal</Text>
        <Text style={asStyles.value}>
          {formatCurrency(invoice.subtotal)}
        </Text>
      </View>
      {invoice.totalDiscount > 0 && (
        <View style={asStyles.row}>
          <Text style={asStyles.label}>Discount</Text>
          <Text style={[asStyles.value, { color: COLORS.success }]}>
            -{formatCurrency(invoice.totalDiscount)}
          </Text>
        </View>
      )}
      <View style={asStyles.row}>
        <Text style={asStyles.label}>Taxable Amount</Text>
        <Text style={asStyles.value}>
          {formatCurrency(invoice.taxableAmount)}
        </Text>
      </View>

      <View style={asStyles.taxCard}>
        <Text style={asStyles.taxTitle}>GST Breakdown</Text>
        {invoice.totalCGST > 0 && (
          <View style={asStyles.taxRow}>
            <Text style={asStyles.taxLabel}>CGST</Text>
            <Text style={asStyles.taxValue}>
              {formatCurrency(invoice.totalCGST)}
            </Text>
          </View>
        )}
        {invoice.totalSGST > 0 && (
          <View style={asStyles.taxRow}>
            <Text style={asStyles.taxLabel}>SGST</Text>
            <Text style={asStyles.taxValue}>
              {formatCurrency(invoice.totalSGST)}
            </Text>
          </View>
        )}
        {invoice.totalIGST > 0 && (
          <View style={asStyles.taxRow}>
            <Text style={asStyles.taxLabel}>IGST</Text>
            <Text style={asStyles.taxValue}>
              {formatCurrency(invoice.totalIGST)}
            </Text>
          </View>
        )}
      </View>

      <View style={asStyles.row}>
        <Text style={asStyles.label}>Total Tax</Text>
        <Text style={asStyles.value}>
          {formatCurrency(invoice.totalTax)}
        </Text>
      </View>
      <View style={asStyles.grandRow}>
        <Text style={asStyles.grandLabel}>Grand Total</Text>
        <Text style={asStyles.grandValue}>
          {formatCurrency(invoice.grandTotal)}
        </Text>
      </View>
    </SectionCard>
  )
);

const asStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },
  label: { fontSize: 14, color: COLORS.textSecondary },
  value: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  taxCard: {
    backgroundColor: COLORS.borderLight,
    borderRadius: 14,
    padding: 14,
    marginVertical: 8,
  },
  taxTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textTertiary,
    marginBottom: 8,
  },
  taxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  taxLabel: { fontSize: 13, color: COLORS.textSecondary },
  taxValue: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 14,
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
  },
  grandLabel: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  grandValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Payment Status Card
// ════════════════════════════════════════════════════════
const PaymentStatusCard: React.FC<{
  invoice: Invoice;
  onAddPayment: () => void;
}> = React.memo(({ invoice, onAddPayment }) => (
  <SectionCard
    icon="wallet"
    iconColor={COLORS.purple}
    title="Payment Status"
  >
    <View style={pcStyles.summaryRow}>
      <View style={pcStyles.summaryItem}>
        <View
          style={[pcStyles.dot, { backgroundColor: COLORS.success }]}
        />
        <Text style={pcStyles.summaryLabel}>Paid</Text>
        <Text
          style={[
            pcStyles.summaryValue,
            { color: COLORS.success },
          ]}
        >
          {formatCurrency(invoice.amountPaid)}
        </Text>
      </View>
      <View style={pcStyles.summarySep} />
      <View style={pcStyles.summaryItem}>
        <View
          style={[
            pcStyles.dot,
            {
              backgroundColor:
                invoice.balance > 0
                  ? COLORS.danger
                  : COLORS.success,
            },
          ]}
        />
        <Text style={pcStyles.summaryLabel}>Balance</Text>
        <Text
          style={[
            pcStyles.summaryValue,
            {
              color:
                invoice.balance > 0
                  ? COLORS.danger
                  : COLORS.success,
            },
          ]}
        >
          {formatCurrency(invoice.balance)}
        </Text>
      </View>
    </View>

    {invoice.payments.length > 0 && (
      <View style={pcStyles.history}>
        <Text style={pcStyles.historyTitle}>Payment History</Text>
        {invoice.payments.map((payment) => {
          const mode =
            PAYMENT_MODES[payment.paymentMode] ||
            PAYMENT_MODES.other;
          return (
            <View key={payment.id} style={pcStyles.paymentRow}>
              <View
                style={[
                  pcStyles.paymentIcon,
                  { backgroundColor: mode.color + '15' },
                ]}
              >
                <Ionicons
                  name={mode.icon as any}
                  size={18}
                  color={mode.color}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={pcStyles.paymentMode}>{mode.label}</Text>
                <Text style={pcStyles.paymentMeta}>
                  {formatDate(payment.paymentDate)}
                  {payment.referenceNumber
                    ? ` • Ref: ${payment.referenceNumber}`
                    : ''}
                </Text>
                {payment.notes && (
                  <Text style={pcStyles.paymentNotes}>
                    {payment.notes}
                  </Text>
                )}
              </View>
              <Text style={pcStyles.paymentAmount}>
                +{formatCurrency(payment.amount)}
              </Text>
            </View>
          );
        })}
      </View>
    )}

    {invoice.balance > 0 && invoice.status !== 'cancelled' && (
      <TouchableOpacity
        style={pcStyles.addBtn}
        onPress={onAddPayment}
        activeOpacity={0.7}
      >
        <Ionicons
          name="add-circle"
          size={20}
          color={COLORS.primary}
        />
        <Text style={pcStyles.addBtnText}>Record Payment</Text>
      </TouchableOpacity>
    )}
  </SectionCard>
));

const pcStyles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', marginBottom: 16 },
  summaryItem: { flex: 1, alignItems: 'center', gap: 4 },
  summarySep: {
    width: 1,
    height: 50,
    backgroundColor: COLORS.borderLight,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  summaryLabel: { fontSize: 13, color: COLORS.textSecondary },
  summaryValue: { fontSize: 18, fontWeight: '700' },
  history: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: 14,
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textTertiary,
    marginBottom: 12,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentMode: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  paymentMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  paymentNotes: {
    fontSize: 12,
    color: COLORS.textTertiary,
    marginTop: 2,
    fontStyle: 'italic',
  },
  paymentAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.success,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginTop: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: 14,
  },
  addBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Payment Modal
// ════════════════════════════════════════════════════════
const AddPaymentModal: React.FC<{
  visible: boolean;
  invoice: Invoice | null;
  onClose: () => void;
  onSubmit: (payment: Omit<Payment, 'id' | 'createdAt'>) => void;
}> = ({ visible, invoice, onClose, onSubmit }) => {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMode>('cash');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (visible && invoice) {
      setAmount(invoice.balance.toString());
      setMethod('cash');
      setReference('');
      setNotes('');
    }
  }, [visible, invoice]);

  if (!invoice) return null;

  const parsedAmount = parseFloat(amount) || 0;
  const isValid = parsedAmount > 0 && parsedAmount <= invoice.balance;

  const quickAmounts = [
    { label: 'Full', value: invoice.balance },
    { label: '75%', value: Math.round(invoice.balance * 0.75) },
    { label: '50%', value: Math.round(invoice.balance * 0.5) },
    { label: '25%', value: Math.round(invoice.balance * 0.25) },
  ];

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Record Payment"
      subtitle={`${invoice.invoiceNumber} • ${invoice.partyName}`}
      maxHeight="92%"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 20,
        }}
      >
        {/* Balance Info */}
        <View style={pmStyles.balanceCard}>
          <View style={pmStyles.balanceItem}>
            <Text style={pmStyles.balanceLabel}>Invoice Total</Text>
            <Text style={pmStyles.balanceValue}>
              {formatCurrency(invoice.grandTotal)}
            </Text>
          </View>
          <View style={pmStyles.balanceSep} />
          <View style={pmStyles.balanceItem}>
            <Text style={pmStyles.balanceLabel}>Already Paid</Text>
            <Text
              style={[
                pmStyles.balanceValue,
                { color: COLORS.success },
              ]}
            >
              {formatCurrency(invoice.amountPaid)}
            </Text>
          </View>
          <View style={pmStyles.balanceSep} />
          <View style={pmStyles.balanceItem}>
            <Text style={pmStyles.balanceLabel}>Balance Due</Text>
            <Text
              style={[
                pmStyles.balanceValue,
                { color: COLORS.danger },
              ]}
            >
              {formatCurrency(invoice.balance)}
            </Text>
          </View>
        </View>

        {/* Amount */}
        <Text style={pmStyles.sectionLabel}>Payment Amount</Text>
        <View style={pmStyles.amountInput}>
          <Text style={pmStyles.currencySymbol}>₹</Text>
          <TextInput
            style={pmStyles.amountField}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={COLORS.textTertiary}
            selectTextOnFocus
          />
        </View>
        <View style={pmStyles.quickRow}>
          {quickAmounts.map((qa) => (
            <TouchableOpacity
              key={qa.label}
              style={[
                pmStyles.quickBtn,
                parsedAmount === qa.value &&
                  pmStyles.quickBtnActive,
              ]}
              onPress={() => setAmount(qa.value.toString())}
            >
              <Text
                style={[
                  pmStyles.quickText,
                  parsedAmount === qa.value &&
                    pmStyles.quickTextActive,
                ]}
              >
                {qa.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {parsedAmount > invoice.balance && (
          <View style={pmStyles.errorRow}>
            <Ionicons
              name="alert-circle"
              size={14}
              color={COLORS.danger}
            />
            <Text style={pmStyles.errorText}>
              Exceeds balance of {formatCurrency(invoice.balance)}
            </Text>
          </View>
        )}

        {/* Method */}
        <Text style={pmStyles.sectionLabel}>Payment Method</Text>
        <View style={pmStyles.methodGrid}>
          {(Object.keys(PAYMENT_MODES) as PaymentMode[]).map(
            (key) => {
              const mode = PAYMENT_MODES[key];
              const isActive = method === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[
                    pmStyles.methodItem,
                    isActive && pmStyles.methodItemActive,
                  ]}
                  onPress={() => setMethod(key)}
                >
                  <Ionicons
                    name={mode.icon as any}
                    size={20}
                    color={
                      isActive
                        ? COLORS.primary
                        : COLORS.textSecondary
                    }
                  />
                  <Text
                    style={[
                      pmStyles.methodLabel,
                      isActive && pmStyles.methodLabelActive,
                    ]}
                  >
                    {mode.label}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>

        {/* Reference */}
        <Text style={pmStyles.sectionLabel}>
          Reference Number (Optional)
        </Text>
        <TextInput
          style={pmStyles.textInput}
          value={reference}
          onChangeText={setReference}
          placeholder="e.g. NEFT123456, UPI Ref"
          placeholderTextColor={COLORS.textTertiary}
        />

        {/* Notes */}
        <Text style={pmStyles.sectionLabel}>Notes (Optional)</Text>
        <TextInput
          style={[pmStyles.textInput, { minHeight: 70 }]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Add payment notes..."
          placeholderTextColor={COLORS.textTertiary}
          multiline
          textAlignVertical="top"
        />

        {/* Submit */}
        <TouchableOpacity
          style={[
            pmStyles.submitBtn,
            !isValid && pmStyles.submitBtnDisabled,
          ]}
          disabled={!isValid}
          onPress={() => {
            if (isValid) {
              onSubmit({
                invoiceId: invoice.id,
                amount: parsedAmount,
                paymentMode: method,
                paymentDate: new Date()
                  .toISOString()
                  .split('T')[0],
                referenceNumber: reference || undefined,
                notes: notes || undefined,
              });
              onClose();
            }
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name="checkmark-circle"
            size={22}
            color="#FFFFFF"
          />
          <Text style={pmStyles.submitText}>
            Record {formatCurrency(parsedAmount)}
          </Text>
        </TouchableOpacity>
        <View style={{ height: 30 }} />
      </ScrollView>
    </BottomSheet>
  );
};

const pmStyles = StyleSheet.create({
  balanceCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.borderLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  balanceItem: { flex: 1, alignItems: 'center' },
  balanceSep: { width: 1, backgroundColor: COLORS.border },
  balanceLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  balanceValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.borderLight,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.primary,
    paddingHorizontal: 18,
    height: 64,
  },
  currencySymbol: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.primary,
    marginRight: 8,
  },
  amountField: {
    flex: 1,
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
    paddingVertical: 0,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    marginBottom: 20,
  },
  quickBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  quickBtnActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  quickText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  quickTextActive: { color: COLORS.primary },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  errorText: { fontSize: 13, color: COLORS.danger },
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  methodItem: {
    width: (SCREEN_WIDTH - 48 - 20) / 3,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    gap: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  methodItemActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  methodLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  methodLabelActive: { color: COLORS.primary },
  textInput: {
    backgroundColor: COLORS.borderLight,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.success,
    paddingVertical: 16,
    borderRadius: 16,
    ...SHADOWS.medium,
    shadowColor: COLORS.success,
  },
  submitBtnDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
  },
  submitText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Share Modal
// ════════════════════════════════════════════════════════
const ShareModal: React.FC<{
  visible: boolean;
  invoice: Invoice | null;
  onClose: () => void;
}> = ({ visible, invoice, onClose }) => {
  if (!invoice) return null;

  const shareOptions = [
    {
      icon: 'logo-whatsapp',
      label: 'WhatsApp',
      color: '#25D366',
      bg: '#E8FBF0',
    },
    {
      icon: 'mail-outline',
      label: 'Email',
      color: COLORS.info,
      bg: COLORS.infoLight,
    },
    {
      icon: 'document-text-outline',
      label: 'PDF',
      color: COLORS.danger,
      bg: COLORS.dangerLight,
    },
    {
      icon: 'print-outline',
      label: 'Print',
      color: COLORS.textSecondary,
      bg: COLORS.borderLight,
    },
    {
      icon: 'copy-outline',
      label: 'Copy Link',
      color: COLORS.purple,
      bg: COLORS.purpleLight,
    },
  ];

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Share Invoice"
      subtitle={`${invoice.invoiceNumber} • ${formatCurrency(invoice.grandTotal)}`}
      maxHeight="60%"
    >
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 30,
        }}
      >
        {shareOptions.map((opt) => (
          <TouchableOpacity
            key={opt.label}
            style={smStyles.optionRow}
            onPress={() => {
              onClose();
              Alert.alert('Share', `Sharing via ${opt.label}...`);
            }}
            activeOpacity={0.7}
          >
            <View
              style={[
                smStyles.optionIcon,
                { backgroundColor: opt.bg },
              ]}
            >
              <Ionicons
                name={opt.icon as any}
                size={22}
                color={opt.color}
              />
            </View>
            <Text style={smStyles.optionLabel}>{opt.label}</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textTertiary}
            />
          </TouchableOpacity>
        ))}
      </View>
    </BottomSheet>
  );
};

const smStyles = StyleSheet.create({
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    marginVertical: 2,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Actions Modal
// ════════════════════════════════════════════════════════
const ActionsModal: React.FC<{
  visible: boolean;
  invoice: Invoice | null;
  onClose: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onShare: () => void;
}> = ({ visible, invoice, onClose, onEdit, onCancel, onShare }) => {
  if (!invoice) return null;

  const actions = [
    {
      icon: 'create-outline',
      label: 'Edit Invoice',
      color: COLORS.text,
      onPress: onEdit,
      show: invoice.status !== 'cancelled',
    },
    {
      icon: 'share-outline',
      label: 'Share Invoice',
      color: COLORS.text,
      onPress: onShare,
      show: true,
    },
    {
      icon: 'download-outline',
      label: 'Download PDF',
      color: COLORS.text,
      onPress: () => {
        onClose();
        Alert.alert('Download', 'PDF coming soon!');
      },
      show: true,
    },
    {
      icon: 'copy-outline',
      label: 'Duplicate Invoice',
      color: COLORS.text,
      onPress: () => {
        onClose();
        Alert.alert('Duplicate', 'Coming soon!');
      },
      show: true,
    },
    {
      icon: 'close-circle-outline',
      label: 'Cancel Invoice',
      color: COLORS.danger,
      onPress: onCancel,
      show:
        invoice.status !== 'cancelled' &&
        invoice.status !== 'paid',
    },
  ];

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Invoice Actions"
      maxHeight="55%"
    >
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 30,
        }}
      >
        {actions
          .filter((a) => a.show)
          .map((action) => (
            <TouchableOpacity
              key={action.label}
              style={amStyles.actionRow}
              onPress={action.onPress}
              activeOpacity={0.7}
            >
              <View
                style={[
                  amStyles.actionIcon,
                  {
                    backgroundColor:
                      action.color === COLORS.danger
                        ? COLORS.dangerLight
                        : COLORS.borderLight,
                  },
                ]}
              >
                <Ionicons
                  name={action.icon as any}
                  size={20}
                  color={action.color}
                />
              </View>
              <Text
                style={[
                  amStyles.actionLabel,
                  { color: action.color },
                ]}
              >
                {action.label}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textTertiary}
              />
            </TouchableOpacity>
          ))}
      </View>
    </BottomSheet>
  );
};

const amStyles = StyleSheet.create({
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    marginVertical: 2,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
});

// ════════════════════════════════════════════════════════
// COMPONENT: Cancel Confirmation
// ════════════════════════════════════════════════════════
const CancelConfirmModal: React.FC<{
  visible: boolean;
  invoice: Invoice | null;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ visible, invoice, onConfirm, onClose }) => (
  <CenterModal visible={visible} onClose={onClose}>
    <View style={{ alignItems: 'center' }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: COLORS.dangerLight,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <Ionicons
          name="close-circle"
          size={32}
          color={COLORS.danger}
        />
      </View>
      <Text
        style={{
          fontSize: 20,
          fontWeight: '800',
          color: COLORS.text,
          marginBottom: 8,
        }}
      >
        Cancel Invoice?
      </Text>
      <Text
        style={{
          fontSize: 15,
          color: COLORS.textSecondary,
          textAlign: 'center',
          lineHeight: 22,
          marginBottom: 8,
        }}
      >
        This will cancel{' '}
        <Text style={{ fontWeight: '700', color: COLORS.text }}>
          {invoice?.invoiceNumber}
        </Text>
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: COLORS.warningLight,
          padding: 12,
          borderRadius: 12,
          marginBottom: 24,
          width: '100%',
        }}
      >
        <Ionicons
          name="warning"
          size={16}
          color={COLORS.warningDark}
        />
        <Text
          style={{
            fontSize: 13,
            color: COLORS.warningDark,
            flex: 1,
          }}
        >
          This action cannot be undone. Stock and reports will be
          affected.
        </Text>
      </View>
      <View
        style={{ flexDirection: 'row', gap: 12, width: '100%' }}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            paddingVertical: 14,
            borderRadius: 14,
            backgroundColor: COLORS.borderLight,
            alignItems: 'center',
          }}
          onPress={onClose}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '600',
              color: COLORS.textSecondary,
            }}
          >
            Keep
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            flex: 1.3,
            flexDirection: 'row',
            paddingVertical: 14,
            borderRadius: 14,
            backgroundColor: COLORS.danger,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
          onPress={onConfirm}
        >
          <Ionicons
            name="close-circle"
            size={18}
            color="#FFFFFF"
          />
          <Text
            style={{
              fontSize: 16,
              fontWeight: '600',
              color: '#FFFFFF',
            }}
          >
            Cancel Invoice
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  </CenterModal>
);

// ════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════
export default function InvoiceDetailsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { invoiceId } = route.params;

  const [invoice, setInvoice] = useState<Invoice>(
    getMockInvoice(invoiceId)
  );

  // Modal states
  const [showPayment, setShowPayment] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [showCancel, setShowCancel] = useState(false);

  // ✅ Handle Generate E-Way Bill with invoice data pre-filled
  const handleGenerateEWayBill = useCallback(() => {
    navigation.navigate('EWayBill', {
      // Source info
      fromInvoice: true,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,

      // Supplier (self) details - you can customize
      supplierGstin: '27AABCU9603R1ZM', // Your GSTIN
      supplierName: 'Your Business Name',
      supplierAddress: 'Your Business Address',
      supplierState: 'Maharashtra',
      supplierStateCode: '27',

      // Recipient details from invoice
      recipientGstin: invoice.partyGstin || '',
      recipientName: invoice.partyName,
      recipientAddress: invoice.partyAddress || '',
      recipientState: invoice.partyState || '',
      recipientStateCode: invoice.partyState === 'Maharashtra' ? '27' : '',
      recipientPhone: invoice.partyPhone || '',

      // Document details
      documentType: 'Invoice',
      documentNumber: invoice.invoiceNumber,
      documentDate: invoice.date,

      // Transaction details
      transactionType: invoice.isInterState ? 'Inter-State' : 'Intra-State',
      supplyType: invoice.type === 'sale' ? 'Outward' : 'Inward',

      // Items for E-Way Bill
      items: invoice.items.map((item) => ({
        id: item.id,
        name: item.itemName,
        description: item.itemName,
        hsnCode: item.hsn || '',
        quantity: item.quantity,
        unit: item.unit,
        rate: item.rate,
        taxableAmount: item.taxableAmount,
        gstRate: item.gstRate,
        cgst: item.cgst,
        sgst: item.sgst,
        igst: item.igst,
        total: item.total,
      })),

      // Amount details
      totalInvoiceValue: invoice.grandTotal,
      taxableAmount: invoice.taxableAmount,
      totalCGST: invoice.totalCGST,
      totalSGST: invoice.totalSGST,
      totalIGST: invoice.totalIGST,
      totalTax: invoice.totalTax,

      // Transport details (to be filled by user)
      transportMode: '',
      transporterName: '',
      transporterId: '',
      vehicleNumber: '',
      vehicleType: '',
      transDistance: '',
    });
  }, [invoice, navigation]);

  const handleAddPayment = useCallback(
    (payment: Omit<Payment, 'id' | 'createdAt'>) => {
      const newPayment: Payment = {
        ...payment,
        id: `pay_${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const newAmountPaid = invoice.amountPaid + payment.amount;
      const newBalance = invoice.grandTotal - newAmountPaid;
      const newStatus: InvoiceStatus =
        newBalance <= 0
          ? 'paid'
          : newAmountPaid > 0
          ? 'partial'
          : invoice.status;

      setInvoice((prev) => ({
        ...prev,
        payments: [...prev.payments, newPayment],
        amountPaid: newAmountPaid,
        balance: Math.max(0, newBalance),
        status: newStatus,
        updatedAt: new Date().toISOString(),
      }));
      setShowPayment(false);
      Alert.alert(
        '✅ Payment Recorded',
        `${formatCurrency(payment.amount)} recorded successfully!`
      );
    },
    [invoice]
  );

  const handleEdit = useCallback(() => {
    setShowActions(false);
    if (invoice.hasEWayBill) {
      Alert.alert(
        'E-Way Bill Active',
        'Editing may require cancelling the E-Way Bill.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            onPress: () =>
              navigation.navigate('NewInvoice', {
                invoiceId: invoice.id,
              }),
          },
        ]
      );
    } else {
      navigation.navigate('NewInvoice', {
        invoiceId: invoice.id,
      });
    }
  }, [invoice, navigation]);

  const handleCancel = useCallback(() => {
    setShowActions(false);
    if (
      invoice.hasEWayBill &&
      invoice.eWayBillStatus === 'active'
    ) {
      Alert.alert(
        'Cannot Cancel',
        'Cancel the E-Way Bill first.'
      );
      return;
    }
    setShowCancel(true);
  }, [invoice]);

  const confirmCancel = useCallback(() => {
    setInvoice((prev) => ({
      ...prev,
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    }));
    setShowCancel(false);
    Alert.alert(
      'Invoice Cancelled',
      `${invoice.invoiceNumber} has been cancelled.`
    );
  }, [invoice.invoiceNumber]);

  const handleShareAction = useCallback(() => {
    setShowActions(false);
    setShowShare(true);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.card}
      />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={COLORS.text}
          />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Invoice Details</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => setShowShare(true)}
          >
            <Ionicons
              name="share-outline"
              size={22}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => setShowActions(true)}
          >
            <Ionicons
              name="ellipsis-vertical"
              size={22}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ✅ E-Way Bill Banner - AT THE TOP */}
        <EWayBillBanner
          invoice={invoice}
          onGenerate={handleGenerateEWayBill}
        />

        <StatusHeaderCard invoice={invoice} />
        <CustomerCard invoice={invoice} />
        <ItemsCard items={invoice.items} />
        <AmountSummaryCard invoice={invoice} />
        <PaymentStatusCard
          invoice={invoice}
          onAddPayment={() => setShowPayment(true)}
        />

        {/* Notes & Terms */}
        {(invoice.notes || invoice.termsAndConditions) && (
          <SectionCard
            icon="document-text"
            iconColor={COLORS.purple}
            title="Notes & Terms"
          >
            {invoice.notes && (
              <View style={styles.notesBlock}>
                <Text style={styles.notesLabel}>Notes</Text>
                <Text style={styles.notesText}>
                  {invoice.notes}
                </Text>
              </View>
            )}
            {invoice.termsAndConditions && (
              <View
                style={[
                  styles.notesBlock,
                  invoice.notes && {
                    borderTopWidth: 1,
                    borderTopColor: COLORS.borderLight,
                    paddingTop: 12,
                    marginTop: 12,
                  },
                ]}
              >
                <Text style={styles.notesLabel}>
                  Terms & Conditions
                </Text>
                <Text style={styles.termsText}>
                  {invoice.termsAndConditions}
                </Text>
              </View>
            )}
          </SectionCard>
        )}

        {/* Meta */}
        <View style={styles.metaSection}>
          <Text style={styles.metaText}>
            Created: {formatDateTime(invoice.createdAt)}
          </Text>
          {invoice.updatedAt !== invoice.createdAt && (
            <Text style={styles.metaText}>
              Updated: {formatDateTime(invoice.updatedAt)}
            </Text>
          )}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom Bar */}
      {invoice.status !== 'cancelled' && invoice.balance > 0 && (
        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom:
                Platform.OS === 'ios' ? insets.bottom : 16,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.bottomLabel}>Balance Due</Text>
            <Text style={styles.bottomAmount}>
              {formatCurrency(invoice.balance)}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.payBtn}
            onPress={() => setShowPayment(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="wallet" size={20} color="#FFFFFF" />
            <Text style={styles.payBtnText}>Add Payment</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modals */}
      <AddPaymentModal
        visible={showPayment}
        invoice={invoice}
        onClose={() => setShowPayment(false)}
        onSubmit={handleAddPayment}
      />
      <ShareModal
        visible={showShare}
        invoice={invoice}
        onClose={() => setShowShare(false)}
      />
      <ActionsModal
        visible={showActions}
        invoice={invoice}
        onClose={() => setShowActions(false)}
        onEdit={handleEdit}
        onCancel={handleCancel}
        onShare={handleShareAction}
      />
      <CancelConfirmModal
        visible={showCancel}
        invoice={invoice}
        onConfirm={confirmCancel}
        onClose={() => setShowCancel(false)}
      />
    </View>
  );
}

// ════════════════════════════════════════════════════════
// STYLES
// ════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingBottom: 12,
    ...SHADOWS.small,
  },
  headerBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerRight: { flexDirection: 'row', gap: 4 },
  scrollContent: { padding: 16 },
  notesBlock: {},
  notesLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  notesText: {
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 21,
  },
  termsText: {
    fontSize: 13,
    color: COLORS.textTertiary,
    lineHeight: 20,
  },
  metaSection: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 4,
  },
  metaText: { fontSize: 12, color: COLORS.textTertiary },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingTop: 16,
    ...SHADOWS.large,
  },
  bottomLabel: { fontSize: 12, color: COLORS.textSecondary },
  bottomAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.danger,
    marginTop: 2,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.success,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    ...SHADOWS.medium,
    shadowColor: COLORS.success,
  },
  payBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});