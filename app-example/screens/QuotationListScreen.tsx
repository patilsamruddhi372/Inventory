// screens/QuotationListScreen.tsx
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StatusBar,
  RefreshControl,
  Animated,
  Platform,
  Alert,
  Dimensions,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Types
type QuotationStatus = 'approved' | 'pending' | 'expired' | 'rejected';

interface QuotationItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  rate: number;
  gst: number;
  amount: number;
  unit?: string;
  hsnCode?: string;
}

interface Quotation {
  id: string;
  quotationNumber: string;
  customerName: string;
  date: string;
  validUntil: string;
  totalAmount: number;
  status: QuotationStatus;
  itemCount: number;
  items: QuotationItem[];
  notes?: string;
  gstin?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  termsAndConditions?: string;
}

// Navigation Types
type RootStackParamList = {
  QuotationList: undefined;
  QuotationDetails: { quotation: Quotation };
  NewQuotation: { isNew?: boolean; fromInvoice?: boolean };
  NewInvoice: any;
  InvoiceListForQuotation: undefined;
};

type RootStackNav = NativeStackNavigationProp<RootStackParamList>;

// ─── Colors ───────────────────────────────────────────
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

// ─── Mock Data ────────────────────────────────────────
const MOCK_QUOTATIONS: Quotation[] = [
  {
    id: '1',
    quotationNumber: 'QT-2024-001',
    customerName: 'ABC Traders',
    date: '2024-01-20',
    validUntil: '2024-02-04',
    totalAmount: 147500,
    status: 'approved',
    itemCount: 3,
    gstin: '27ABCDE1234F1Z5',
    customerAddress: '123, Business Park, Andheri East, Mumbai, Maharashtra - 400069',
    customerPhone: '+91 9876543210',
    customerEmail: 'contact@abctraders.com',
    subtotal: 125000,
    taxAmount: 22500,
    discountAmount: 0,
    notes: 'Payment within 30 days. Delivery charges extra as applicable.',
    termsAndConditions:
      '1. Goods once sold will not be taken back\n2. Payment within 30 days\n3. Subject to Mumbai Jurisdiction',
    items: [
      {
        id: '1',
        name: 'Laptop Dell Inspiron 15',
        description: '15.6" Display, 8GB RAM, 512GB SSD',
        quantity: 2,
        unit: 'Nos',
        rate: 45000,
        gst: 18,
        amount: 106200,
        hsnCode: '8471',
      },
      {
        id: '2',
        name: 'Wireless Mouse',
        description: 'Logitech M235',
        quantity: 5,
        unit: 'Nos',
        rate: 800,
        gst: 18,
        amount: 4720,
        hsnCode: '8471',
      },
      {
        id: '3',
        name: 'USB Keyboard',
        description: 'Mechanical Gaming Keyboard',
        quantity: 3,
        unit: 'Nos',
        rate: 2500,
        gst: 18,
        amount: 8850,
        hsnCode: '8471',
      },
    ],
  },
  {
    id: '2',
    quotationNumber: 'QT-2024-002',
    customerName: 'XYZ Enterprises',
    date: '2024-01-19',
    validUntil: '2024-02-03',
    totalAmount: 103250,
    status: 'pending',
    itemCount: 2,
    gstin: '27PQRST5678G2H6',
    customerAddress: 'Tower B, Hinjewadi IT Park, Pune, Maharashtra - 411057',
    customerPhone: '+91 9988776655',
    customerEmail: 'info@xyzenterprises.com',
    subtotal: 87500,
    taxAmount: 15750,
    notes: 'Delivery in 7 business days',
    termsAndConditions: '1. Payment within 15 days\n2. FOB destination',
    items: [
      {
        id: '1',
        name: 'Wireless Mouse Logitech M235',
        description: 'Ergonomic wireless mouse',
        quantity: 100,
        unit: 'Nos',
        rate: 875,
        gst: 18,
        amount: 103250,
        hsnCode: '8471',
      },
    ],
  },
  {
    id: '3',
    quotationNumber: 'QT-2024-003',
    customerName: 'Global Industries',
    date: '2024-01-18',
    validUntil: '2024-02-02',
    totalAmount: 289100,
    status: 'approved',
    itemCount: 4,
    gstin: '33MNOPQ9012R3S7',
    customerAddress: 'Guindy Industrial Estate, Chennai, Tamil Nadu - 600032',
    customerPhone: '+91 9123456789',
    customerEmail: 'purchase@globalind.com',
    subtotal: 245000,
    taxAmount: 44100,
    notes: 'Bulk order - special pricing applied',
    termsAndConditions:
      '1. 50% advance payment\n2. Balance on delivery\n3. Warranty 1 year',
    items: [
      {
        id: '1',
        name: 'Desktop Computer i5',
        description: 'i5-12400, 16GB RAM, 512GB SSD',
        quantity: 10,
        unit: 'Nos',
        rate: 24500,
        gst: 18,
        amount: 289100,
        hsnCode: '8471',
      },
    ],
  },
  {
    id: '4',
    quotationNumber: 'QT-2024-004',
    customerName: 'Tech Solutions Ltd',
    date: '2024-01-17',
    validUntil: '2024-02-01',
    totalAmount: 184080,
    status: 'pending',
    itemCount: 5,
    gstin: '29KLMNO3456P4Q7',
    customerAddress: 'Electronic City Phase 2, Bangalore, Karnataka - 560100',
    customerPhone: '+91 8877665544',
    customerEmail: 'orders@techsolutions.in',
    subtotal: 156000,
    taxAmount: 28080,
    notes: 'Installation included',
    items: [
      {
        id: '1',
        name: 'Monitor 24" Full HD LED',
        description: 'Samsung 24" IPS Panel',
        quantity: 20,
        unit: 'Nos',
        rate: 7800,
        gst: 18,
        amount: 184080,
        hsnCode: '8528',
      },
    ],
  },
  {
    id: '5',
    quotationNumber: 'QT-2024-005',
    customerName: 'Kumar Distributors',
    date: '2024-01-15',
    validUntil: '2024-01-25',
    totalAmount: 76700,
    status: 'expired',
    itemCount: 2,
    gstin: '27DEFGH5678I6J8',
    customerAddress: 'MIDC Area, Nashik, Maharashtra - 422010',
    customerPhone: '+91 7766554433',
    subtotal: 65000,
    taxAmount: 11700,
    items: [
      {
        id: '1',
        name: 'Mechanical Gaming Keyboard',
        description: 'RGB Backlit, Cherry MX switches',
        quantity: 100,
        unit: 'Nos',
        rate: 650,
        gst: 18,
        amount: 76700,
        hsnCode: '8471',
      },
    ],
  },
  {
    id: '6',
    quotationNumber: 'QT-2024-006',
    customerName: 'Sharma Electronics',
    date: '2024-01-16',
    validUntil: '2024-01-31',
    totalAmount: 230100,
    status: 'approved',
    itemCount: 6,
    gstin: '09ABCDE1234F1Z5',
    customerAddress: 'Nehru Place, New Delhi - 110019',
    customerPhone: '+91 9999888877',
    customerEmail: 'buy@sharmaelectronics.com',
    subtotal: 195000,
    taxAmount: 35100,
    notes: 'Priority delivery requested',
    termsAndConditions:
      '1. Payment net 30\n2. Free shipping on orders above 1L',
    items: [
      {
        id: '1',
        name: 'HP LaserJet Color Printer',
        description: 'Wireless, Duplex, ADF',
        quantity: 15,
        unit: 'Nos',
        rate: 13000,
        gst: 18,
        amount: 230100,
        hsnCode: '8443',
      },
    ],
  },
];

// ─── Utilities ────────────────────────────────────────
const formatCurrency = (amount: number): string => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getDaysRemaining = (validUntil: string): number => {
  const today = new Date();
  const valid = new Date(validUntil);
  return Math.ceil(
    (valid.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
};

const getStatusConfig = (status: QuotationStatus) => {
  switch (status) {
    case 'approved':
      return {
        color: COLORS.success,
        bg: COLORS.successLight,
        label: 'Approved',
        icon: 'checkmark-circle',
      };
    case 'pending':
      return {
        color: COLORS.warning,
        bg: COLORS.warningLight,
        label: 'Pending',
        icon: 'time',
      };
    case 'expired':
      return {
        color: COLORS.danger,
        bg: COLORS.dangerLight,
        label: 'Expired',
        icon: 'close-circle',
      };
    case 'rejected':
      return {
        color: COLORS.textSecondary,
        bg: COLORS.borderLight,
        label: 'Rejected',
        icon: 'close-circle',
      };
    default:
      return {
        color: COLORS.textSecondary,
        bg: COLORS.borderLight,
        label: status,
        icon: 'help-circle',
      };
  }
};

// ─── FAB Component ────────────────────────────────────
const AnimatedFAB: React.FC<{
  onPress: () => void;
  bottom: number;
}> = React.memo(({ onPress, bottom }) => {
  const scale = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      tension: 50,
      friction: 5,
      delay: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.fab,
        {
          bottom,
          transform: [{ scale: Animated.multiply(scale, press) }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.fabTouchable}
        onPress={onPress}
        onPressIn={() =>
          Animated.spring(press, {
            toValue: 0.88,
            useNativeDriver: true,
          }).start()
        }
        onPressOut={() =>
          Animated.spring(press, {
            toValue: 1,
            friction: 3,
            useNativeDriver: true,
          }).start()
        }
        activeOpacity={1}
      >
        <Ionicons name="add" size={28} color="#FFF" />
      </TouchableOpacity>
    </Animated.View>
  );
});

// ─── Creation Method Modal ────────────────────────────
const CreationMethodModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onNewQuotation: () => void;
  onFromInvoice: () => void;
}> = ({ visible, onClose, onNewQuotation, onFromInvoice }) => {
  const slideY = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY, {
          toValue: 300,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View
        style={[styles.methodModalOverlay, { opacity: fadeAnim }]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFillObject}
          activeOpacity={1}
          onPress={onClose}
        />

        <Animated.View
          style={[
            styles.methodModalContent,
            { transform: [{ translateY: slideY }] },
          ]}
        >
          <View style={styles.methodModalHandle} />

          <Text style={styles.methodModalTitle}>Create Quotation</Text>
          <Text style={styles.methodModalSubtitle}>
            Choose how you want to create your quotation
          </Text>

          <TouchableOpacity
            style={[styles.methodOption, styles.methodOptionRecommended]}
            onPress={onNewQuotation}
            activeOpacity={0.8}
          >
            <View style={styles.methodOptionIcon}>
              <Ionicons
                name="add-circle"
                size={24}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.methodOptionContent}>
              <View style={styles.methodOptionHeader}>
                <Text style={styles.methodOptionTitle}>
                  New Quotation
                </Text>
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>Recommended</Text>
                </View>
              </View>
              <Text style={styles.methodOptionDesc}>
                Create a fresh quotation with all new details
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.methodOption}
            onPress={onFromInvoice}
            activeOpacity={0.8}
          >
            <View style={styles.methodOptionIcon}>
              <MaterialCommunityIcons
                name="file-import"
                size={24}
                color={COLORS.textSecondary}
              />
            </View>
            <View style={styles.methodOptionContent}>
              <View style={styles.methodOptionHeader}>
                <Text style={styles.methodOptionTitle}>From Invoice</Text>
                <View style={styles.optionalBadge}>
                  <Text style={styles.optionalText}>Optional</Text>
                </View>
              </View>
              <Text style={styles.methodOptionDesc}>
                Copy details from an existing invoice
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.methodCancelButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.methodCancelText}>Cancel</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// ─── Quotation Card ───────────────────────────────────
const QuotationCard: React.FC<{
  quotation: Quotation;
  onPress: () => void;
  onCreateInvoice: () => void;
  index: number;
}> = React.memo(({ quotation, onPress, onCreateInvoice, index }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const delay = Math.min(index * 80, 400);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(slideY, {
        toValue: 0,
        tension: 50,
        friction: 7,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const statusConfig = getStatusConfig(quotation.status);
  const daysRemaining = getDaysRemaining(quotation.validUntil);
  const isExpired = daysRemaining < 0;
  const canConvert =
    quotation.status === 'approved' || quotation.status === 'pending';

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideY }, { scale: scaleAnim }],
      }}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={styles.quotationCard}>
          {/* Header */}
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <View style={styles.quotationNumber}>
                <MaterialCommunityIcons
                  name="file-document-outline"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.quotationNumberText}>
                  {quotation.quotationNumber}
                </Text>
              </View>
              <Text style={styles.customerName} numberOfLines={1}>
                {quotation.customerName}
              </Text>
              {quotation.customerAddress && (
                <Text style={styles.customerAddress} numberOfLines={1}>
                  <Ionicons
                    name="location-outline"
                    size={10}
                    color={COLORS.textTertiary}
                  />{' '}
                  {quotation.customerAddress}
                </Text>
              )}
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: statusConfig.bg },
              ]}
            >
              <Ionicons
                name={statusConfig.icon as any}
                size={14}
                color={statusConfig.color}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: statusConfig.color },
                ]}
              >
                {statusConfig.label}
              </Text>
            </View>
          </View>

          {/* Details Grid */}
          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Ionicons
                name="calendar-outline"
                size={14}
                color={COLORS.textTertiary}
              />
              <View>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailValue}>
                  {formatDate(quotation.date)}
                </Text>
              </View>
            </View>

            <View style={styles.detailItem}>
              <Ionicons
                name="time-outline"
                size={14}
                color={COLORS.textTertiary}
              />
              <View>
                <Text style={styles.detailLabel}>Valid Until</Text>
                <Text
                  style={[
                    styles.detailValue,
                    isExpired && { color: COLORS.danger },
                  ]}
                >
                  {formatDate(quotation.validUntil)}
                </Text>
                {!isExpired && daysRemaining <= 5 && (
                  <Text style={styles.expiryWarning}>
                    {daysRemaining} day
                    {daysRemaining !== 1 ? 's' : ''} left
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.detailItem}>
              <Ionicons
                name="cube-outline"
                size={14}
                color={COLORS.textTertiary}
              />
              <View>
                <Text style={styles.detailLabel}>Items</Text>
                <Text style={styles.detailValue}>
                  {quotation.itemCount}
                </Text>
              </View>
            </View>

            <View style={styles.detailItem}>
              <Ionicons
                name="pricetag-outline"
                size={14}
                color={COLORS.textTertiary}
              />
              <View>
                <Text style={styles.detailLabel}>Total</Text>
                <Text style={[styles.detailValue, styles.amountValue]}>
                  {formatCurrency(quotation.totalAmount)}
                </Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.cardFooter}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onPress}
              activeOpacity={0.7}
            >
              <Feather
                name="eye"
                size={14}
                color={COLORS.textSecondary}
              />
              <Text style={styles.actionButtonText}>View</Text>
            </TouchableOpacity>

            {canConvert && (
              <TouchableOpacity
                style={styles.convertButton}
                onPress={onCreateInvoice}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name="file-export"
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.convertButtonText}>
                  Create Invoice
                </Text>
              </TouchableOpacity>
            )}

            {quotation.status === 'expired' && (
              <View style={styles.expiredTag}>
                <Ionicons
                  name="information-circle"
                  size={14}
                  color={COLORS.danger}
                />
                <Text style={styles.expiredTagText}>Expired</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

// ─── Filter Pills ─────────────────────────────────────
const FilterPills: React.FC<{
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  counts: Record<string, number>;
}> = React.memo(({ activeFilter, onFilterChange, counts }) => {
  const filters = [
    { key: 'all', label: 'All', color: COLORS.primary },
    { key: 'approved', label: 'Approved', color: COLORS.success },
    { key: 'pending', label: 'Pending', color: COLORS.warning },
    { key: 'expired', label: 'Expired', color: COLORS.danger },
  ];

  return (
    <View style={styles.filtersContainer}>
      {filters.map((filter) => {
        const isActive = activeFilter === filter.key;
        const count = counts[filter.key] || 0;
        return (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterPill,
              isActive && {
                backgroundColor: filter.color,
                borderColor: filter.color,
              },
            ]}
            onPress={() => onFilterChange(filter.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterPillText,
                isActive && { color: '#FFF' },
              ]}
            >
              {filter.label}
            </Text>
            <View
              style={[
                styles.filterPillCount,
                isActive && {
                  backgroundColor: 'rgba(255,255,255,0.25)',
                },
              ]}
            >
              <Text
                style={[
                  styles.filterPillCountText,
                  isActive && { color: '#FFF' },
                ]}
              >
                {count}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});

// ─── Stats Strip ──────────────────────────────────────
const StatsStrip: React.FC<{
  quotations: Quotation[];
}> = React.memo(({ quotations }) => {
  const totalValue = quotations.reduce((sum, q) => sum + q.totalAmount, 0);
  const approvedValue = quotations
    .filter((q) => q.status === 'approved')
    .reduce((sum, q) => sum + q.totalAmount, 0);
  const pendingValue = quotations
    .filter((q) => q.status === 'pending')
    .reduce((sum, q) => sum + q.totalAmount, 0);

  return (
    <View style={styles.statsStrip}>
      <View style={styles.statsItem}>
        <Text style={styles.statsLabel}>Total Value</Text>
        <Text style={styles.statsValue}>{formatCurrency(totalValue)}</Text>
      </View>
      <View style={styles.statsDivider} />
      <View style={styles.statsItem}>
        <Text style={styles.statsLabel}>Approved</Text>
        <Text style={[styles.statsValue, { color: COLORS.success }]}>
          {formatCurrency(approvedValue)}
        </Text>
      </View>
      <View style={styles.statsDivider} />
      <View style={styles.statsItem}>
        <Text style={styles.statsLabel}>Pending</Text>
        <Text style={[styles.statsValue, { color: COLORS.warning }]}>
          {formatCurrency(pendingValue)}
        </Text>
      </View>
    </View>
  );
});

// ─── Empty State ──────────────────────────────────────
const EmptyState: React.FC<{
  filterActive: boolean;
  onCreateQuotation: () => void;
}> = React.memo(({ filterActive, onCreateQuotation }) => (
  <View style={styles.emptyState}>
    <View style={styles.emptyIconBg}>
      {filterActive ? (
        <Ionicons name="filter" size={48} color={COLORS.textTertiary} />
      ) : (
        <MaterialCommunityIcons
          name="file-document-outline"
          size={48}
          color={COLORS.textTertiary}
        />
      )}
    </View>
    <Text style={styles.emptyTitle}>
      {filterActive ? 'No Matching Quotations' : 'No Quotations Yet'}
    </Text>
    <Text style={styles.emptyDesc}>
      {filterActive
        ? 'Try adjusting your filters or search'
        : 'Create your first quotation to get started'}
    </Text>
    {!filterActive && (
      <TouchableOpacity
        style={styles.emptyBtn}
        onPress={onCreateQuotation}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={20} color="#FFF" />
        <Text style={styles.emptyBtnText}>Create Quotation</Text>
      </TouchableOpacity>
    )}
  </View>
));

// ═══════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════
export default function QuotationListScreen() {
  const navigation = useNavigation<RootStackNav>();
  const insets = useSafeAreaInsets();

  const [quotations, setQuotations] =
    useState<Quotation[]>(MOCK_QUOTATIONS);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [showCreationModal, setShowCreationModal] = useState(false);

  // ✅ Filter counts
  const filterCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: quotations.length,
      approved: 0,
      pending: 0,
      expired: 0,
      rejected: 0,
    };
    quotations.forEach((q) => {
      if (counts[q.status] !== undefined) counts[q.status]++;
    });
    return counts;
  }, [quotations]);

  // ✅ Filter quotations
  const filteredQuotations = useMemo(() => {
    let filtered = [...quotations];

    if (activeFilter !== 'all') {
      filtered = filtered.filter((q) => q.status === activeFilter);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (q) =>
          q.quotationNumber.toLowerCase().includes(query) ||
          q.customerName.toLowerCase().includes(query)
      );
    }

    filtered.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return filtered;
  }, [quotations, activeFilter, searchQuery]);

  const isFilterActive =
    activeFilter !== 'all' || searchQuery.trim().length > 0;

  const handleBack = useCallback(() => {
  if (navigation.canGoBack()) {
    navigation.goBack();
  } else {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' as any }],
    });
  }
}, [navigation]);
  // ✅ View quotation details
  const handleSelectQuotation = useCallback(
    (quotation: Quotation) => {
      navigation.navigate('QuotationDetails', {
        quotation: quotation,
      });
    },
    [navigation]
  );

  // ✅ Create Invoice directly from quotation card
  const handleCreateInvoiceFromCard = useCallback(
    (quotation: Quotation) => {
      const canConvert =
        quotation.status === 'approved' || quotation.status === 'pending';

      if (!canConvert) {
        Alert.alert(
          'Cannot Convert',
          'Only approved or pending quotations can be converted to invoices.'
        );
        return;
      }

      // Calculate amounts
      const calculatedSubtotal = quotation.items.reduce(
        (sum, item) => sum + item.quantity * item.rate,
        0
      );
      const calculatedTax = quotation.items.reduce(
        (sum, item) => sum + (item.amount - item.quantity * item.rate),
        0
      );

      // Generate Invoice Number
      const now = new Date();
      const invoiceNumber = `INV-${now.getFullYear()}-${String(
        now.getMonth() + 1
      ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(
        Math.random() * 1000
      )
        .toString()
        .padStart(3, '0')}`;

      // ✅ Navigate to NewInvoice with ALL quotation data pre-filled
      navigation.navigate('NewInvoice', {
        fromQuotation: true,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        invoiceNumber: invoiceNumber,
        partyName: quotation.customerName,
        gstin: quotation.gstin || '',
        address: quotation.customerAddress || '',
        phone: quotation.customerPhone || '',
        email: quotation.customerEmail || '',
        items: quotation.items.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description || '',
          quantity: item.quantity,
          unit: item.unit || 'Nos',
          rate: item.rate,
          gst: item.gst,
          amount: item.amount,
          hsnCode: item.hsnCode || '',
        })),
        subtotal: quotation.subtotal || calculatedSubtotal,
        taxAmount: quotation.taxAmount || calculatedTax,
        totalAmount: quotation.totalAmount,
        discountAmount: quotation.discountAmount || 0,
        notes: quotation.notes || '',
        termsAndConditions: quotation.termsAndConditions || '',
        invoiceDate: now.toISOString().split('T')[0],
        dueDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0],
      });
    },
    [navigation]
  );

  // ✅ Navigate to NewQuotation (New)
  const handleNewQuotation = useCallback(() => {
    setShowCreationModal(false);
    navigation.navigate('NewQuotation', { isNew: true });
  }, [navigation]);

  // ✅ Navigate to InvoiceListForQuotation (From Invoice)
  const handleFromInvoice = useCallback(() => {
    setShowCreationModal(false);
    navigation.navigate('InvoiceListForQuotation');
  }, [navigation]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setRefreshing(false);
  }, []);

  // ✅ Render item with both onPress and onCreateInvoice
  const renderItem = useCallback(
    ({ item, index }: { item: Quotation; index: number }) => (
      <QuotationCard
        quotation={item}
        onPress={() => handleSelectQuotation(item)}
        onCreateInvoice={() => handleCreateInvoiceFromCard(item)}
        index={index}
      />
    ),
    [handleSelectQuotation, handleCreateInvoiceFromCard]
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      <Header showBackButton onBackPress={handleBack} />

      <FlatList
        data={filteredQuotations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            filterActive={isFilterActive}
            onCreateQuotation={() => setShowCreationModal(true)}
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={
          <View>
            {/* Page Title */}
            <View style={styles.pageTitleSection}>
              <Text style={styles.pageTitle}>Quotations</Text>
              <Text style={styles.pageSubtitle}>
                {filteredQuotations.length} quotation
                {filteredQuotations.length !== 1 ? 's' : ''} • Manage
                & convert to invoices
              </Text>
            </View>

            {/* Stats Strip */}
            <StatsStrip quotations={quotations} />

            {/* Search Bar */}
            <View style={styles.searchSection}>
              <View style={styles.searchBar}>
                <Ionicons
                  name="search"
                  size={20}
                  color={COLORS.textTertiary}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search quotation or customer..."
                  placeholderTextColor={COLORS.textTertiary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCorrect={false}
                  returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setSearchQuery('')}
                  >
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={COLORS.textTertiary}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Filter Pills */}
            <FilterPills
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              counts={filterCounts}
            />

            {/* Results Header */}
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>
                {activeFilter === 'all'
                  ? 'All Quotations'
                  : `${activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)} Quotations`}
              </Text>
              <View style={styles.resultsCount}>
                <Text style={styles.resultsCountText}>
                  {filteredQuotations.length}
                </Text>
              </View>
            </View>
          </View>
        }
      />

      {/* FAB */}
      <AnimatedFAB
        onPress={() => setShowCreationModal(true)}
        bottom={insets.bottom + 80}
      />

      {/* Creation Method Modal */}
      <CreationMethodModal
        visible={showCreationModal}
        onClose={() => setShowCreationModal(false)}
        onNewQuotation={handleNewQuotation}
        onFromInvoice={handleFromInvoice}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pageTitleSection: {
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    ...SHADOWS.small,
  },
  statsItem: {
    flex: 1,
    alignItems: 'center',
  },
  statsLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    fontWeight: '500',
    marginBottom: 4,
  },
  statsValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  statsDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.borderLight,
  },
  searchSection: {
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 0,
  },
  filtersContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 6,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  filterPillCount: {
    backgroundColor: COLORS.borderLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  filterPillCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  resultsCount: {
    backgroundColor: COLORS.borderLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  resultsCountText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  quotationCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    ...SHADOWS.small,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 8,
  },
  quotationNumber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  quotationNumberText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  customerAddress: {
    fontSize: 12,
    color: COLORS.textTertiary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '45%',
    gap: 8,
  },
  detailLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  amountValue: {
    color: COLORS.success,
  },
  expiryWarning: {
    fontSize: 10,
    color: COLORS.warning,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    gap: 6,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  convertButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  convertButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  expiredTag: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  expiredTagText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  emptyBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFF',
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    ...SHADOWS.large,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.4,
  },
  fabTouchable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  methodModalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  methodModalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  methodModalHandle: {
    width: 36,
    height: 4,
    backgroundColor: COLORS.borderLight,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  methodModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  methodModalSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
  },
  methodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  methodOptionRecommended: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight + '30',
  },
  methodOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodOptionContent: {
    flex: 1,
    marginLeft: 12,
  },
  methodOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  methodOptionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  methodOptionDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  recommendedBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  recommendedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFF',
  },
  optionalBadge: {
    backgroundColor: COLORS.borderLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  optionalText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  methodCancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  methodCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});