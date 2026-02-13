// app-example/screens/EWayBillScreen.tsx

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Dimensions,
  Platform,
  Alert,
  Text,
  Animated,
  Modal,
  KeyboardAvoidingView,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { Header } from '../components/common/Header';
import { Card } from '../components/common/Card';
import { Typography } from '../components/common/Typography';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { BottomNavigation } from '../components/common/BottomNavigation';
import { CountdownTimer } from '../components/eway/CountdownTimer';
import { ValidationWarning } from '../components/eway/ValidationWarning';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import {
  isInvoiceEligible,
  validateEWayBillForm,
  validateVehicleNumber,
  calculateValidity,
  calculateExpiryDate,
  canBeCancelled,
  generateEWayBillNumber,
  GST_RULES,
  isExpired,
  getEligibilityMessage,
} from '../utils/eWayBillUtils';
import type { RootStackParamList } from '../types/navigation';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - spacing.base * 2 - spacing.sm) / 2;

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// ─── Types ───────────────────────────────────────────────────────────
interface EWayBill {
  id: string;
  billNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  partyName: string;
  transporterName: string;
  vehicleNumber: string;
  distance: number;
  validFrom: string;
  validTo: string;
  amount: number;
  status: 'active' | 'expired' | 'cancelled';
  transportMode: string;
  createdAt: string;
}

interface Invoice {
  id: string;
  number: string;
  party: string;
  amount: number;
}

// ─── Mock Data ───────────────────────────────────────────────────────
const mockEWayBills: EWayBill[] = [
  {
    id: '1',
    billNumber: 'EWB-24001234567890',
    invoiceId: 'inv1',
    invoiceNumber: 'INV-2024-001',
    partyName: 'ABC Traders',
    transporterName: 'Fast Logistics',
    vehicleNumber: 'MH12AB1234',
    distance: 450,
    validFrom: '2024-01-15',
    validTo: '2024-01-17',
    amount: 125000,
    status: 'active',
    transportMode: 'road',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: '2',
    billNumber: 'EWB-24001234567891',
    invoiceId: 'inv2',
    invoiceNumber: 'INV-2024-002',
    partyName: 'XYZ Enterprises',
    transporterName: 'Quick Transport',
    vehicleNumber: 'KA01CD5678',
    distance: 280,
    validFrom: '2024-01-10',
    validTo: '2024-01-12',
    amount: 85000,
    status: 'expired',
    transportMode: 'road',
    createdAt: '2024-01-10T10:00:00Z',
  },
  {
    id: '3',
    billNumber: 'EWB-24001234567892',
    invoiceId: 'inv3',
    invoiceNumber: 'INV-2024-003',
    partyName: 'Global Industries',
    transporterName: 'Swift Movers',
    vehicleNumber: 'GJ05EF9012',
    distance: 180,
    validFrom: '2024-01-08',
    validTo: '2024-01-09',
    amount: 45000,
    status: 'cancelled',
    transportMode: 'road',
    createdAt: '2024-01-08T10:00:00Z',
  },
  {
    id: '4',
    billNumber: 'EWB-24001234567893',
    invoiceId: 'inv4',
    invoiceNumber: 'INV-2024-004',
    partyName: 'Metro Supplies',
    transporterName: 'Express Cargo',
    vehicleNumber: 'DL08GH3456',
    distance: 320,
    validFrom: '2024-01-16',
    validTo: '2024-01-18',
    amount: 92000,
    status: 'active',
    transportMode: 'road',
    createdAt: '2024-01-16T10:00:00Z',
  },
];

const mockInvoices: Invoice[] = [
  { id: '1', number: 'INV-2024-005', party: 'New Customer Ltd', amount: 75000 },
  { id: '2', number: 'INV-2024-006', party: 'Best Traders', amount: 120000 },
  { id: '3', number: 'INV-2024-007', party: 'Prime Enterprises', amount: 45000 },
  { id: '4', number: 'INV-2024-008', party: 'Elite Solutions', amount: 95000 },
];

const transportModes = [
  { key: 'road', label: 'Road', icon: 'truck-delivery', lib: 'mci' },
  { key: 'rail', label: 'Rail', icon: 'train', lib: 'mci' },
  { key: 'air', label: 'Air', icon: 'airplane', lib: 'ion' },
  { key: 'ship', label: 'Ship', icon: 'ferry', lib: 'mci' },
];

const vehicleTypes = [
  { key: 'regular', label: 'Regular' },
  { key: 'over_dimensional', label: 'Over Dimensional' },
];

// ─── Reusable Sub-Components ─────────────────────────────────────────

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

/** Pill-shaped filter chip */
const FilterChip: React.FC<{
  label: string;
  count: number;
  active: boolean;
  color: string;
  onPress: () => void;
}> = ({ label, count, active, color, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.94, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  return (
    <AnimatedTouchable
      activeOpacity={0.8}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.filterChip,
        active && { backgroundColor: color + '18', borderColor: color },
        { transform: [{ scale }] },
      ]}
    >
      <Text
        style={[
          styles.filterChipLabel,
          { color: active ? color : colors.textSecondary },
          active && { fontWeight: '600' },
        ]}
      >
        {label}
      </Text>
      <View
        style={[
          styles.filterChipBadge,
          { backgroundColor: active ? color : colors.surfaceLight },
        ]}
      >
        <Text
          style={[
            styles.filterChipBadgeText,
            { color: active ? '#fff' : colors.textTertiary },
          ]}
        >
          {count}
        </Text>
      </View>
    </AnimatedTouchable>
  );
};

/** Stat card in the header */
const StatCard: React.FC<{
  icon: string;
  iconColor: string;
  bgColor: string;
  value: string;
  label: string;
}> = ({ icon, iconColor, bgColor, value, label }) => (
  <View style={[styles.statCard, { backgroundColor: bgColor }]}>
    <View style={[styles.statIconWrap, { backgroundColor: iconColor + '22' }]}>
      <Ionicons name={icon as any} size={18} color={iconColor} />
    </View>
    <Text style={[styles.statValue, { color: iconColor }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

/** Floating search bar */
const FloatingSearchBar: React.FC<{
  value: string;
  onChangeText: (t: string) => void;
  onClear: () => void;
}> = ({ value, onChangeText, onClear }) => (
  <View style={styles.searchContainer}>
    <Feather name="search" size={18} color={colors.textTertiary} />
    <TextInput
      style={styles.searchInput}
      placeholder="Search by bill no, party, vehicle…"
      placeholderTextColor={colors.textTertiary}
      value={value}
      onChangeText={onChangeText}
      returnKeyType="search"
    />
    {value.length > 0 && (
      <TouchableOpacity onPress={onClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
      </TouchableOpacity>
    )}
  </View>
);

/** Section divider with label */
const SectionHeader: React.FC<{ title: string; right?: string }> = ({ title, right }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionHeaderTitle}>{title}</Text>
    {right && <Text style={styles.sectionHeaderRight}>{right}</Text>}
  </View>
);

/** Form field wrapper */
const FormField: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}> = ({ label, required, children, hint }) => (
  <View style={styles.formField}>
    <View style={styles.formLabelRow}>
      <Text style={styles.formLabel}>{label}</Text>
      {required && <Text style={styles.formRequired}>*</Text>}
    </View>
    {children}
    {hint && <Text style={styles.formHint}>{hint}</Text>}
  </View>
);

/** Stepped progress indicator for the generate modal */
const StepIndicator: React.FC<{ current: number; total: number }> = ({ current, total }) => (
  <View style={styles.stepRow}>
    {Array.from({ length: total }).map((_, i) => (
      <View key={i} style={styles.stepItemWrap}>
        <View
          style={[
            styles.stepDot,
            i < current
              ? styles.stepDotCompleted
              : i === current
              ? styles.stepDotActive
              : styles.stepDotInactive,
          ]}
        >
          {i < current ? (
            <Ionicons name="checkmark" size={12} color="#fff" />
          ) : (
            <Text
              style={[
                styles.stepDotText,
                i === current && { color: '#fff' },
              ]}
            >
              {i + 1}
            </Text>
          )}
        </View>
        {i < total - 1 && (
          <View
            style={[
              styles.stepLine,
              i < current && { backgroundColor: colors.primary },
            ]}
          />
        )}
      </View>
    ))}
  </View>
);

// ─── Main Component ──────────────────────────────────────────────────

export default function EWayBillScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const params = route.params as any;

  // ── State ────────────────────────────────────────────
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('EWayBill');
  const [generating, setGenerating] = useState(false);

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showBillDetails, setShowBillDetails] = useState(false);
  const [selectedBill, setSelectedBill] = useState<EWayBill | null>(null);
  const [showInvoiceSelector, setShowInvoiceSelector] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Generate form
  const [formStep, setFormStep] = useState(0); // 0: invoice, 1: transport, 2: review
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [transporterName, setTransporterName] = useState('');
  const [transporterId, setTransporterId] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [selectedTransportMode, setSelectedTransportMode] = useState('road');
  const [selectedVehicleType, setSelectedVehicleType] = useState('regular');
  const [distance, setDistance] = useState('');
  const [calculatedValidity, setCalculatedValidity] = useState(0);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Animations
  const fabScale = useRef(new Animated.Value(1)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(headerOpacity, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  // Auto-calculate validity
  useEffect(() => {
    const dist = parseFloat(distance);
    if (!isNaN(dist) && dist > 0) {
      setCalculatedValidity(calculateValidity(dist));
    } else {
      setCalculatedValidity(0);
    }
  }, [distance]);

  // Pre-fill from navigation params
  useEffect(() => {
    if (params?.invoiceId) {
      const inv = mockInvoices.find((i) => i.id === params.invoiceId);
      if (inv) {
        setSelectedInvoice(inv);
        setShowGenerateModal(true);
      }
    }
    if (params?.billNumber) {
      const bill = mockEWayBills.find((b) => b.billNumber === params.billNumber);
      if (bill) {
        setSelectedBill(bill);
        setShowBillDetails(true);
      }
    }
  }, [params?.invoiceId, params?.billNumber]);

  // ── Helpers ──────────────────────────────────────────
  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const formatCurrency = (n: number) => `₹${n.toLocaleString('en-IN')}`;

  const statusMeta = (s: string) => {
    switch (s) {
      case 'active':
        return { label: 'Active', color: colors.success, icon: 'checkmark-circle' };
      case 'expired':
        return { label: 'Expired', color: colors.error, icon: 'time-outline' };
      case 'cancelled':
        return { label: 'Cancelled', color: colors.textTertiary, icon: 'close-circle' };
      default:
        return { label: s, color: colors.textTertiary, icon: 'help-circle' };
    }
  };

  // ── Derived ──────────────────────────────────────────
  const counts = useMemo(() => {
    const c = { all: 0, active: 0, expired: 0, cancelled: 0, totalValue: 0 };
    mockEWayBills.forEach((b) => {
      c.all++;
      c[b.status]++;
      c.totalValue += b.amount;
    });
    return c;
  }, []);

  const filteredBills = useMemo(() => {
    return mockEWayBills.filter((b) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        b.billNumber.toLowerCase().includes(q) ||
        b.invoiceNumber.toLowerCase().includes(q) ||
        b.partyName.toLowerCase().includes(q) ||
        b.vehicleNumber.toLowerCase().includes(q);
      const matchFilter = activeFilter === 'all' || b.status === activeFilter;
      return matchSearch && matchFilter;
    });
  }, [searchQuery, activeFilter]);

  const shouldHideFab =
    showGenerateModal || showBillDetails || showInvoiceSelector || !!params?.invoiceId;

  // ── Handlers ─────────────────────────────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  }, []);

  const resetForm = () => {
    setSelectedInvoice(null);
    setTransporterName('');
    setTransporterId('');
    setVehicleNumber('');
    setSelectedTransportMode('road');
    setSelectedVehicleType('regular');
    setDistance('');
    setValidationErrors([]);
    setCalculatedValidity(0);
    setFormStep(0);
  };

  const openGenerate = () => {
    resetForm();
    setShowGenerateModal(true);
  };

  const handleViewBill = (bill: EWayBill) => {
    setSelectedBill(bill);
    setShowBillDetails(true);
  };

  const handleCancelBill = (bill: EWayBill) => {
    if (!canBeCancelled(bill.createdAt)) {
      Alert.alert(
        'Cannot Cancel',
        `E-Way Bills can only be cancelled within ${GST_RULES.CANCELLATION_HOURS} hours of generation.`
      );
      return;
    }
    Alert.alert('Cancel E-Way Bill', `Cancel ${bill.billNumber}?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: () => {
          Alert.alert('Cancelled', 'E-Way Bill cancelled successfully.');
          setShowBillDetails(false);
        },
      },
    ]);
  };

  const handleVehicleNumberChange = (t: string) => {
    setVehicleNumber(t.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  };

  const canProceedStep = (): boolean => {
    if (formStep === 0) return !!selectedInvoice && isInvoiceEligible(selectedInvoice.amount);
    if (formStep === 1) {
      const hasDistance = !!distance && parseFloat(distance) > 0;
      const hasVehicle = selectedTransportMode !== 'road' || (!!vehicleNumber && vehicleNumber.length >= 6);
      return hasDistance && hasVehicle;
    }
    return true;
  };

  const handleGenerateBill = () => {
    const validation = validateEWayBillForm({
      invoiceId: selectedInvoice?.id,
      invoiceAmount: selectedInvoice?.amount,
      transportMode: selectedTransportMode,
      vehicleNumber,
      transporterName,
      transporterId,
      distance,
    });

    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }

    setGenerating(true);
    // Simulate API call
    setTimeout(() => {
      const startDate = new Date();
      const expiryDate = calculateExpiryDate(startDate, parseFloat(distance));
      const billNumber = generateEWayBillNumber();

      setGenerating(false);
      setShowGenerateModal(false);
      resetForm();

      Alert.alert(
        '✅ E-Way Bill Generated',
        `Bill: ${billNumber}\nValidity: ${calculatedValidity} day(s)\nExpires: ${expiryDate.toLocaleDateString('en-IN')}`,
        [{ text: 'Great!' }]
      );
    }, 1500);
  };

  const handleTabPress = (key: string) => {
    if (key === 'More') {
      setShowMoreMenu(true);
      return;
    }
    switch (key) {
      case 'Dashboard':
      case 'Sales':
      case 'Stock':
      case 'Reports':
        navigation.navigate('Main');
        break;
      case 'Parties':
        navigation.navigate('Parties');
        break;
      case 'Settings':
        navigation.navigate('Settings');
        break;
      case 'PurchaseEntry':
        navigation.navigate('PurchaseEntry', {});
        break;
    }
  };

  // ─── Render helpers ────────────────────────────────────

  const renderStatsRow = () => (
    <Animated.View style={[styles.statsRow, { opacity: headerOpacity }]}>
      <StatCard
        icon="checkmark-circle"
        iconColor={colors.success}
        bgColor={colors.success + '0D'}
        value={String(counts.active)}
        label="Active"
      />
      <StatCard
        icon="time-outline"
        iconColor={colors.error}
        bgColor={colors.error + '0D'}
        value={String(counts.expired)}
        label="Expired"
      />
      <StatCard
        icon="documents-outline"
        iconColor={colors.primary}
        bgColor={colors.primary + '0D'}
        value={String(counts.all)}
        label="Total"
      />
      <StatCard
        icon="wallet-outline"
        iconColor="#E67E22"
        bgColor="#E67E2210"
        value={`${(counts.totalValue / 100000).toFixed(1)}L`}
        label="Value"
      />
    </Animated.View>
  );

  const renderFilters = () => {
    const filters = [
      { key: 'all', label: 'All', count: counts.all, color: colors.primary },
      { key: 'active', label: 'Active', count: counts.active, color: colors.success },
      { key: 'expired', label: 'Expired', count: counts.expired, color: colors.error },
      { key: 'cancelled', label: 'Cancelled', count: counts.cancelled, color: colors.textTertiary },
    ];
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {filters.map((f) => (
          <FilterChip
            key={f.key}
            label={f.label}
            count={f.count}
            active={activeFilter === f.key}
            color={f.color}
            onPress={() => setActiveFilter(f.key)}
          />
        ))}
      </ScrollView>
    );
  };

  const renderBillCard = ({ item, index }: { item: EWayBill; index: number }) => {
    const meta = statusMeta(item.status);
    const billExpired = isExpired(item.validTo);
    const cancelable = canBeCancelled(item.createdAt) && item.status === 'active';

    return (
      <Animated.View
        style={{
          opacity: headerOpacity,
          transform: [
            {
              translateY: headerOpacity.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        }}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => handleViewBill(item)}
          style={styles.billCard}
        >
          {/* Status strip */}
          <View style={[styles.billStatusStrip, { backgroundColor: meta.color }]} />

          <View style={styles.billCardInner}>
            {/* Top row */}
            <View style={styles.billTopRow}>
              <View style={styles.billIconWrap}>
                <MaterialCommunityIcons
                  name="file-document-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={styles.billNumber} numberOfLines={1}>
                  {item.billNumber}
                </Text>
                <Text style={styles.billInvoice}>
                  {item.invoiceNumber} • {item.partyName}
                </Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: meta.color + '18' }]}>
                <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
                <Text style={[styles.statusPillText, { color: meta.color }]}>
                  {meta.label}
                </Text>
              </View>
            </View>

            {/* Countdown for active bills */}
            {item.status === 'active' && !billExpired && (
              <View style={styles.countdownWrap}>
                <CountdownTimer expiryDate={item.validTo} />
              </View>
            )}

            {/* Info chips */}
            <View style={styles.infoChipsRow}>
              <View style={styles.infoChip}>
                <Ionicons name="car-outline" size={13} color={colors.textSecondary} />
                <Text style={styles.infoChipText}>{item.vehicleNumber}</Text>
              </View>
              <View style={styles.infoChip}>
                <Ionicons name="navigate-outline" size={13} color={colors.textSecondary} />
                <Text style={styles.infoChipText}>{item.distance} km</Text>
              </View>
              <View style={styles.infoChip}>
                <Ionicons name="cash-outline" size={13} color={colors.textSecondary} />
                <Text style={styles.infoChipText}>{formatCurrency(item.amount)}</Text>
              </View>
            </View>

            {/* Footer */}
            <View style={styles.billFooter}>
              <View style={styles.billDateRow}>
                <Ionicons name="calendar-outline" size={13} color={colors.textTertiary} />
                <Text style={styles.billDateText}>
                  {formatDate(item.validFrom)} → {formatDate(item.validTo)}
                </Text>
              </View>

              {item.status === 'active' && (
                <View style={styles.billActions}>
                  <TouchableOpacity style={styles.billActionBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                    <Feather name="printer" size={15} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.billActionBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                    <Feather name="share-2" size={15} color={colors.primary} />
                  </TouchableOpacity>
                  {cancelable && (
                    <TouchableOpacity
                      style={[styles.billActionBtn, { backgroundColor: colors.error + '12' }]}
                      onPress={() => handleCancelBill(item)}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Feather name="x" size={15} color={colors.error} />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>

            {/* Cancellation hint */}
            {cancelable && (
              <View style={styles.cancelHint}>
                <Ionicons name="information-circle" size={13} color={colors.info} />
                <Text style={styles.cancelHintText}>Cancellable within 24 hrs</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconWrap}>
        <MaterialCommunityIcons name="file-document-remove-outline" size={56} color={colors.textTertiary} />
      </View>
      <Text style={styles.emptyTitle}>No E-Way Bills Found</Text>
      <Text style={styles.emptyDesc}>
        {searchQuery
          ? 'Try adjusting your search or filter.'
          : 'Tap the button below to generate your first E-Way Bill.'}
      </Text>
      {!searchQuery && (
        <TouchableOpacity style={styles.emptyBtn} onPress={openGenerate}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.emptyBtnText}>Generate E-Way Bill</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // ─── Generate Modal (multi-step) ───────────────────────

  const renderGenerateStep0 = () => (
    <View>
      <ValidationWarning
        type="info"
        message={`E-Way Bill is required for goods worth ≥ ₹${GST_RULES.MIN_INVOICE_VALUE.toLocaleString('en-IN')}`}
      />

      <FormField label="Select Invoice" required>
        <TouchableOpacity
          style={styles.selectBox}
          onPress={() => setShowInvoiceSelector(true)}
          activeOpacity={0.7}
        >
          {selectedInvoice ? (
            <View style={styles.selectBoxContent}>
              <View style={[styles.invoiceIconSmall, { backgroundColor: colors.primary + '15' }]}>
                <Ionicons name="document-text" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={styles.selectBoxTitle}>{selectedInvoice.number}</Text>
                <Text style={styles.selectBoxSub}>
                  {selectedInvoice.party} • {formatCurrency(selectedInvoice.amount)}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textTertiary} />
            </View>
          ) : (
            <View style={styles.selectBoxContent}>
              <View style={[styles.invoiceIconSmall, { backgroundColor: colors.surfaceLight }]}>
                <Ionicons name="document-text-outline" size={18} color={colors.textTertiary} />
              </View>
              <Text style={[styles.selectBoxTitle, { color: colors.textTertiary, flex: 1, marginLeft: spacing.sm }]}>
                Choose an invoice
              </Text>
              <Feather name="chevron-right" size={18} color={colors.textTertiary} />
            </View>
          )}
        </TouchableOpacity>
      </FormField>

      {selectedInvoice && !isInvoiceEligible(selectedInvoice.amount) && (
        <ValidationWarning type="error" message={getEligibilityMessage(selectedInvoice.amount)} />
      )}
    </View>
  );

  const renderGenerateStep1 = () => (
    <View>
      <FormField label="Transport Mode" required>
        <View style={styles.transportGrid}>
          {transportModes.map((m) => {
            const active = selectedTransportMode === m.key;
            return (
              <TouchableOpacity
                key={m.key}
                style={[styles.transportOption, active && styles.transportOptionActive]}
                onPress={() => setSelectedTransportMode(m.key)}
                activeOpacity={0.7}
              >
                {m.lib === 'mci' ? (
                  <MaterialCommunityIcons
                    name={m.icon as any}
                    size={22}
                    color={active ? colors.primary : colors.textTertiary}
                  />
                ) : (
                  <Ionicons
                    name={m.icon as any}
                    size={22}
                    color={active ? colors.primary : colors.textTertiary}
                  />
                )}
                <Text
                  style={[
                    styles.transportOptionLabel,
                    { color: active ? colors.primary : colors.textTertiary },
                  ]}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </FormField>

      {selectedTransportMode === 'road' && (
        <>
          <FormField label="Vehicle Number" required>
            <View style={styles.inputRow}>
              <Ionicons name="car-outline" size={18} color={colors.textTertiary} />
              <TextInput
                style={styles.input}
                placeholder="e.g. MH12AB1234"
                placeholderTextColor={colors.textTertiary}
                value={vehicleNumber}
                onChangeText={handleVehicleNumberChange}
                autoCapitalize="characters"
                maxLength={15}
              />
              {vehicleNumber.length >= 6 && validateVehicleNumber(vehicleNumber) && (
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              )}
            </View>
          </FormField>

          <FormField label="Vehicle Type">
            <View style={styles.radioRow}>
              {vehicleTypes.map((vt) => {
                const active = selectedVehicleType === vt.key;
                return (
                  <TouchableOpacity
                    key={vt.key}
                    style={[styles.radioOption, active && styles.radioOptionActive]}
                    onPress={() => setSelectedVehicleType(vt.key)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.radioCircle, active && styles.radioCircleActive]}>
                      {active && <View style={styles.radioCircleInner} />}
                    </View>
                    <Text
                      style={[
                        styles.radioLabel,
                        active && { color: colors.primary, fontWeight: '500' },
                      ]}
                    >
                      {vt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </FormField>
        </>
      )}

      <FormField label="Transporter Name">
        <View style={styles.inputRow}>
          <Ionicons name="business-outline" size={18} color={colors.textTertiary} />
          <TextInput
            style={styles.input}
            placeholder="Enter transporter name"
            placeholderTextColor={colors.textTertiary}
            value={transporterName}
            onChangeText={setTransporterName}
          />
        </View>
      </FormField>

      <FormField label="Transporter GSTIN" hint="15-character alphanumeric">
        <View style={styles.inputRow}>
          <Ionicons name="key-outline" size={18} color={colors.textTertiary} />
          <TextInput
            style={styles.input}
            placeholder="Enter 15-digit GSTIN"
            placeholderTextColor={colors.textTertiary}
            value={transporterId}
            onChangeText={setTransporterId}
            autoCapitalize="characters"
            maxLength={15}
          />
        </View>
      </FormField>

      <FormField label="Distance (km)" required>
        <View style={styles.inputRow}>
          <Ionicons name="navigate-outline" size={18} color={colors.textTertiary} />
          <TextInput
            style={styles.input}
            placeholder="e.g. 350"
            placeholderTextColor={colors.textTertiary}
            value={distance}
            onChangeText={setDistance}
            keyboardType="numeric"
          />
          <Text style={styles.inputSuffix}>km</Text>
        </View>
      </FormField>

      {calculatedValidity > 0 && (
        <View style={styles.validityBanner}>
          <Ionicons name="shield-checkmark" size={16} color={colors.success} />
          <Text style={styles.validityBannerText}>
            Auto-calculated validity: {calculatedValidity} day{calculatedValidity > 1 ? 's' : ''}
          </Text>
        </View>
      )}
    </View>
  );

  const renderGenerateStep2 = () => (
    <View>
      <Text style={styles.reviewTitle}>Review & Confirm</Text>

      <View style={styles.reviewCard}>
        <Text style={styles.reviewSectionLabel}>Invoice</Text>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewKey}>Number</Text>
          <Text style={styles.reviewVal}>{selectedInvoice?.number}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewKey}>Party</Text>
          <Text style={styles.reviewVal}>{selectedInvoice?.party}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewKey}>Amount</Text>
          <Text style={[styles.reviewVal, { fontWeight: '700' }]}>
            {selectedInvoice ? formatCurrency(selectedInvoice.amount) : ''}
          </Text>
        </View>
      </View>

      <View style={styles.reviewCard}>
        <Text style={styles.reviewSectionLabel}>Transport</Text>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewKey}>Mode</Text>
          <Text style={styles.reviewVal}>
            {transportModes.find((m) => m.key === selectedTransportMode)?.label}
          </Text>
        </View>
        {selectedTransportMode === 'road' && (
          <View style={styles.reviewRow}>
            <Text style={styles.reviewKey}>Vehicle</Text>
            <Text style={styles.reviewVal}>{vehicleNumber || '—'}</Text>
          </View>
        )}
        {transporterName ? (
          <View style={styles.reviewRow}>
            <Text style={styles.reviewKey}>Transporter</Text>
            <Text style={styles.reviewVal}>{transporterName}</Text>
          </View>
        ) : null}
        <View style={styles.reviewRow}>
          <Text style={styles.reviewKey}>Distance</Text>
          <Text style={styles.reviewVal}>{distance} km</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewKey}>Validity</Text>
          <Text style={[styles.reviewVal, { color: colors.success }]}>
            {calculatedValidity} day{calculatedValidity > 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {validationErrors.length > 0 && (
        <View style={{ marginTop: spacing.md }}>
          {validationErrors.map((e, i) => (
            <ValidationWarning key={i} type="error" message={e} />
          ))}
        </View>
      )}
    </View>
  );

  const renderGenerateModal = () => (
    <Modal visible={showGenerateModal} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              {/* Drag handle */}
              <View style={styles.dragHandle} />

              {/* Header */}
              <View style={styles.modalSheetHeader}>
                <TouchableOpacity
                  onPress={() => {
                    setShowGenerateModal(false);
                    resetForm();
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
                <Text style={styles.modalSheetTitle}>Generate E-Way Bill</Text>
                <View style={{ width: 22 }} />
              </View>

              {/* Step Indicator */}
              <StepIndicator current={formStep} total={3} />

              <Text style={styles.stepLabel}>
                {formStep === 0 ? 'Invoice Details' : formStep === 1 ? 'Transport Info' : 'Review'}
              </Text>

              {/* Content */}
              <ScrollView
                style={styles.modalBody}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {formStep === 0 && renderGenerateStep0()}
                {formStep === 1 && renderGenerateStep1()}
                {formStep === 2 && renderGenerateStep2()}
                <View style={{ height: 40 }} />
              </ScrollView>

              {/* Footer */}
              <View style={styles.modalSheetFooter}>
                {formStep > 0 && (
                  <TouchableOpacity
                    style={styles.backBtn}
                    onPress={() => {
                      setValidationErrors([]);
                      setFormStep(formStep - 1);
                    }}
                  >
                    <Ionicons name="arrow-back" size={18} color={colors.primary} />
                    <Text style={styles.backBtnText}>Back</Text>
                  </TouchableOpacity>
                )}
                <View style={{ flex: 1 }} />
                {formStep < 2 ? (
                  <TouchableOpacity
                    style={[styles.nextBtn, !canProceedStep() && styles.nextBtnDisabled]}
                    onPress={() => canProceedStep() && setFormStep(formStep + 1)}
                    disabled={!canProceedStep()}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.nextBtnText}>Next</Text>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.generateBtn, generating && { opacity: 0.7 }]}
                    onPress={handleGenerateBill}
                    disabled={generating}
                    activeOpacity={0.8}
                  >
                    {generating ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="document-text-outline" size={18} color="#fff" />
                        <Text style={styles.generateBtnText}>Generate</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );

  // ─── Invoice Selector Modal ────────────────────────────

  const renderInvoiceSelector = () => (
    <Modal visible={showInvoiceSelector} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { maxHeight: '70%' }]}>
          <View style={styles.dragHandle} />
          <View style={styles.modalSheetHeader}>
            <TouchableOpacity onPress={() => setShowInvoiceSelector(false)}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.modalSheetTitle}>Select Invoice</Text>
            <View style={{ width: 22 }} />
          </View>

          <FlatList
            data={mockInvoices}
            keyExtractor={(i) => i.id}
            contentContainerStyle={{ paddingHorizontal: spacing.base, paddingBottom: 20 }}
            renderItem={({ item }) => {
              const eligible = isInvoiceEligible(item.amount);
              const selected = selectedInvoice?.id === item.id;
              return (
                <TouchableOpacity
                  style={[
                    styles.invoiceListItem,
                    selected && styles.invoiceListItemSelected,
                    !eligible && { opacity: 0.45 },
                  ]}
                  onPress={() => {
                    if (eligible) {
                      setSelectedInvoice(item);
                      setShowInvoiceSelector(false);
                    }
                  }}
                  disabled={!eligible}
                  activeOpacity={0.7}
                >
                  <View style={[styles.invoiceIconSmall, { backgroundColor: eligible ? colors.primary + '15' : colors.surfaceLight }]}>
                    <Ionicons
                      name="document-text"
                      size={18}
                      color={eligible ? colors.primary : colors.textTertiary}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={styles.invoiceListTitle}>{item.number}</Text>
                    <Text style={styles.invoiceListSub}>
                      {item.party} • {formatCurrency(item.amount)}
                    </Text>
                    {!eligible && (
                      <Text style={styles.invoiceIneligible}>
                        {getEligibilityMessage(item.amount)}
                      </Text>
                    )}
                  </View>
                  {selected && eligible && (
                    <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );

  // ─── Bill Details Modal ────────────────────────────────

  const renderBillDetails = () => {
    if (!selectedBill) return null;
    const meta = statusMeta(selectedBill.status);
    const cancelable = canBeCancelled(selectedBill.createdAt) && selectedBill.status === 'active';

    return (
      <Modal visible={showBillDetails} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.dragHandle} />
            <View style={styles.modalSheetHeader}>
              <TouchableOpacity onPress={() => setShowBillDetails(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.modalSheetTitle}>Bill Details</Text>
              <View style={{ width: 22 }} />
            </View>

            <ScrollView
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 30 }}
            >
              {/* Status banner */}
              <View style={[styles.detailStatusBanner, { backgroundColor: meta.color + '12' }]}>
                <Ionicons name={meta.icon as any} size={22} color={meta.color} />
                <Text style={[styles.detailStatusText, { color: meta.color }]}>
                  {meta.label}
                </Text>
              </View>

              {/* Bill number */}
              <View style={styles.detailFieldWrap}>
                <Text style={styles.detailFieldLabel}>E-Way Bill Number</Text>
                <View style={styles.copyField}>
                  <Text style={styles.copyFieldText}>{selectedBill.billNumber}</Text>
                  <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Feather name="copy" size={16} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Invoice card */}
              <View style={styles.detailFieldWrap}>
                <Text style={styles.detailFieldLabel}>Invoice</Text>
                <View style={styles.detailCard}>
                  <DetailRow label="Number" value={selectedBill.invoiceNumber} />
                  <DetailRow label="Party" value={selectedBill.partyName} />
                  <DetailRow label="Value" value={formatCurrency(selectedBill.amount)} bold />
                </View>
              </View>

              {/* Transport card */}
              <View style={styles.detailFieldWrap}>
                <Text style={styles.detailFieldLabel}>Transport</Text>
                <View style={styles.detailCard}>
                  <DetailRow label="Transporter" value={selectedBill.transporterName} />
                  <DetailRow label="Vehicle" value={selectedBill.vehicleNumber} />
                  <DetailRow label="Distance" value={`${selectedBill.distance} km`} />
                </View>
              </View>

              {/* Validity */}
              <View style={styles.detailFieldWrap}>
                <Text style={styles.detailFieldLabel}>Validity</Text>
                <View style={styles.validityTimeline}>
                  <View style={styles.validityPoint}>
                    <View style={[styles.validityDot, { backgroundColor: colors.success }]} />
                    <Text style={styles.validityPointText}>{formatDate(selectedBill.validFrom)}</Text>
                  </View>
                  <View style={styles.validityLineH} />
                  <View style={styles.validityPoint}>
                    <View style={[styles.validityDot, { backgroundColor: colors.error }]} />
                    <Text style={styles.validityPointText}>{formatDate(selectedBill.validTo)}</Text>
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Actions */}
            <View style={styles.detailActionsRow}>
              <DetailActionButton icon="printer" label="Print" onPress={() => {}} />
              <DetailActionButton icon="share-2" label="Share" onPress={() => {}} />
              <DetailActionButton icon="download" label="PDF" onPress={() => {}} />
              {cancelable && (
                <DetailActionButton
                  icon="x-circle"
                  label="Cancel"
                  color={colors.error}
                  onPress={() => handleCancelBill(selectedBill)}
                />
              )}
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // ─── More Menu ─────────────────────────────────────────

  const renderMoreMenu = () => (
    <Modal visible={showMoreMenu} transparent animationType="fade">
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowMoreMenu(false)}
      >
        <View style={styles.moreMenuSheet}>
          {[
            { icon: 'people-outline', label: 'Parties', nav: 'Parties' },
            { icon: 'document-text-outline', label: 'E-Way Bills', nav: null, active: true },
            { icon: 'settings-outline', label: 'Settings', nav: 'Settings' },
            { icon: 'cart-outline', label: 'Purchase', nav: 'PurchaseEntry' },
          ].map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.moreMenuItem, item.active && styles.moreMenuItemActive]}
              onPress={() => {
                setShowMoreMenu(false);
                if (item.nav) {
                  if (item.nav === 'PurchaseEntry') {
                    navigation.navigate('PurchaseEntry', {});
                  } else {
                    navigation.navigate(item.nav as any);
                  }
                }
              }}
            >
              <Ionicons
                name={item.icon as any}
                size={22}
                color={item.active ? colors.primary : colors.textPrimary}
              />
              <Text
                style={[
                  styles.moreMenuLabel,
                  item.active && { color: colors.primary, fontWeight: '600' },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // ─── Main Render ───────────────────────────────────────

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.cardBackground} />

      <View style={styles.container}>
        <Header showBackButton onBackPress={() => navigation.goBack()} />

        <FlatList
          data={filteredBills}
          renderItem={renderBillCard}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <>
              {/* Title */}
              <View style={styles.titleSection}>
                <View>
                  <Text style={styles.pageTitle}>E-Way Bills</Text>
                  <Text style={styles.pageSubtitle}>Generate & manage your E-Way Bills</Text>
                </View>
                <TouchableOpacity style={styles.generateHeaderBtn} onPress={openGenerate} activeOpacity={0.8}>
                  <Ionicons name="add" size={18} color="#fff" />
                  <Text style={styles.generateHeaderBtnText}>Generate</Text>
                </TouchableOpacity>
              </View>

              {renderStatsRow()}

              <FloatingSearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                onClear={() => setSearchQuery('')}
              />

              {renderFilters()}

              <SectionHeader
                title={
                  activeFilter === 'all'
                    ? 'All Bills'
                    : `${activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)} Bills`
                }
                right={`${filteredBills.length} bill${filteredBills.length !== 1 ? 's' : ''}`}
              />
            </>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={<View style={{ height: 120 }} />}
        />

        <BottomNavigation
          activeTab={activeTab}
          onTabPress={handleTabPress}
          onFabPress={shouldHideFab ? undefined : openGenerate}
          hideFab={shouldHideFab}
        />

        {renderGenerateModal()}
        {renderInvoiceSelector()}
        {renderBillDetails()}
        {renderMoreMenu()}
      </View>
    </SafeAreaView>
  );
}

// ─── Small detail helpers ────────────────────────────────

const DetailRow: React.FC<{ label: string; value: string; bold?: boolean }> = ({
  label,
  value,
  bold,
}) => (
  <View style={styles.detailRowInline}>
    <Text style={styles.detailRowLabel}>{label}</Text>
    <Text style={[styles.detailRowValue, bold && { fontWeight: '700' }]}>{value}</Text>
  </View>
);

const DetailActionButton: React.FC<{
  icon: string;
  label: string;
  color?: string;
  onPress: () => void;
}> = ({ icon, label, color = colors.primary, onPress }) => (
  <TouchableOpacity style={styles.detailActionBtn} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.detailActionCircle, { backgroundColor: color + '12' }]}>
      <Feather name={icon as any} size={18} color={color} />
    </View>
    <Text style={[styles.detailActionLabel, { color }]}>{label}</Text>
  </TouchableOpacity>
);

// ─── Styles ──────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.cardBackground,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.base,
  },

  // Title
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  generateHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  generateHeaderBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: spacing.sm,
    alignItems: 'center',
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: colors.textPrimary,
  },

  // Filter chips
  filterRow: {
    paddingBottom: spacing.md,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.cardBackground,
  },
  filterChipLabel: {
    fontSize: 13,
    marginRight: 6,
  },
  filterChipBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  filterChipBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  sectionHeaderRight: {
    fontSize: 13,
    color: colors.textTertiary,
  },

  // Bill Card
  billCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    marginBottom: spacing.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    flexDirection: 'row',
  },
  billStatusStrip: {
    width: 4,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  billCardInner: {
    flex: 1,
    padding: spacing.base,
  },
  billTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  billIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primary + '10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  billNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  billInvoice: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  countdownWrap: {
    marginTop: spacing.sm,
  },
  infoChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.md,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  infoChipText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  billFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
  },
  billDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  billDateText: {
    fontSize: 11,
    color: colors.textTertiary,
  },
  billActions: {
    flexDirection: 'row',
    gap: 6,
  },
  billActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primary + '10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: 4,
    backgroundColor: colors.info + '0A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  cancelHintText: {
    fontSize: 11,
    color: colors.info,
  },

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 14,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  emptyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Modal shared
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.92,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 6,
  },
  modalSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm,
  },
  modalSheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalBody: {
    paddingHorizontal: spacing.base,
  },
  modalSheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
  },

  // Steps
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: spacing.sm,
  },
  stepItemWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: colors.primary,
  },
  stepDotCompleted: {
    backgroundColor: colors.success,
  },
  stepDotInactive: {
    backgroundColor: colors.surfaceLight,
  },
  stepDotText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.borderLight,
    marginHorizontal: 4,
  },
  stepLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },

  // Footer buttons
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  backBtnText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  nextBtnDisabled: {
    opacity: 0.4,
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.success,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  generateBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },

  // Form
  formField: {
    marginTop: spacing.lg,
  },
  formLabelRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  formRequired: {
    fontSize: 13,
    color: colors.error,
    marginLeft: 2,
  },
  formHint: {
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 4,
  },
  selectBox: {
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  selectBoxContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectBoxTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  selectBoxSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  invoiceIconSmall: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transportGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  transportOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.background,
  },
  transportOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '0A',
  },
  transportOptionLabel: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    marginLeft: 8,
    fontSize: 15,
    color: colors.textPrimary,
  },
  inputSuffix: {
    fontSize: 13,
    color: colors.textTertiary,
    marginLeft: 4,
  },
  radioRow: {
    flexDirection: 'row',
    gap: 10,
  },
  radioOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.background,
    gap: 8,
  },
  radioOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '08',
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: colors.primary,
  },
  radioCircleInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.primary,
  },
  radioLabel: {
    fontSize: 13,
    color: colors.textPrimary,
  },
  validityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success + '10',
    padding: 12,
    borderRadius: 12,
    marginTop: spacing.md,
    gap: 8,
  },
  validityBannerText: {
    fontSize: 13,
    color: colors.success,
    fontWeight: '500',
  },

  // Review
  reviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  reviewCard: {
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 14,
    marginBottom: spacing.md,
  },
  reviewSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  reviewKey: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  reviewVal: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '500',
  },

  // Invoice selector
  invoiceListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
  },
  invoiceListItemSelected: {
    backgroundColor: colors.primary + '08',
    marginHorizontal: -spacing.base,
    paddingHorizontal: spacing.base,
    borderRadius: 12,
  },
  invoiceListTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  invoiceListSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  invoiceIneligible: {
    fontSize: 11,
    color: colors.error,
    marginTop: 2,
  },

  // Bill details
  detailStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: spacing.sm,
    gap: 8,
  },
  detailStatusText: {
    fontSize: 15,
    fontWeight: '600',
  },
  detailFieldWrap: {
    marginTop: spacing.lg,
  },
  detailFieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  copyField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 12,
  },
  copyFieldText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  detailCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
  },
  detailRowInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  detailRowLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  detailRowValue: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  validityTimeline: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 12,
  },
  validityPoint: {
    alignItems: 'center',
    gap: 4,
  },
  validityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  validityPointText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  validityLineH: {
    flex: 1,
    height: 2,
    backgroundColor: colors.borderLight,
    marginHorizontal: 12,
  },
  detailActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
  },
  detailActionBtn: {
    alignItems: 'center',
    gap: 4,
  },
  detailActionCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailActionLabel: {
    fontSize: 11,
    fontWeight: '600',
  },

  // More menu
  moreMenuSheet: {
    position: 'absolute',
    bottom: 100,
    right: spacing.base,
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 10,
    minWidth: 200,
  },
  moreMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
    borderRadius: 10,
  },
  moreMenuItemActive: {
    backgroundColor: colors.primary + '10',
  },
  moreMenuLabel: {
    fontSize: 14,
    color: colors.textPrimary,
  },
});