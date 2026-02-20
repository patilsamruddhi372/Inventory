// screens/StockDetailScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Text,
  TextInput,
  Modal,
  Animated,
  Alert,
  Platform,
  Dimensions,
  KeyboardAvoidingView,
  FlatList,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../types';

type RootStackNav = NativeStackNavigationProp<RootStackParamList>;
type StockDetailRouteProp = RouteProp<RootStackParamList, 'StockDetail'>;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════
// COLORS
// ═══════════════════════════════════════════════════════════
const COLORS = {
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
  primaryDark: '#4338CA',
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  success: '#10B981',
  successLight: '#ECFDF5',
  successDark: '#059669',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  warningDark: '#D97706',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  errorDark: '#DC2626',
  info: '#3B82F6',
  infoLight: '#EFF6FF',
  teal: '#14B8A6',
  tealLight: '#F0FDFA',
  orange: '#F97316',
  orangeLight: '#FFF7ED',
  text: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  surface: '#F9FAFB',
  overlay: 'rgba(0,0,0,0.5)',
} as const;

const SHADOWS = {
  small: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  medium: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 },
  large: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 8 },
};

// ═══════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════
type ValuationMethod = 'FIFO' | 'LIFO' | 'Average';
type MovementType = 'stock_in' | 'stock_out' | 'adjustment' | 'sale' | 'purchase' | 'return';

interface BatchInfo {
  batchNo: string;
  mfgDate?: string;
  expiryDate?: string;
  qty: number;
  purchasePrice: number;
}

interface StockMovement {
  id: string;
  date: string;
  type: MovementType;
  qty: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  batchNo?: string;
  partyName?: string;
  invoiceNo?: string;
  createdBy?: string;
}

export interface StockItem {
  id: string;
  name: string;
  type: 'goods' | 'service';
  sku?: string;
  barcode?: string;
  category: string;
  brand?: string;
  unit: string;
  salePrice: number;
  purchasePrice: number;
  mrpPrice: number;
  minSalePrice: number;
  selfValuedPrice: number;
  salesDiscount: number;
  purchaseDiscount: number;
  stock: number;
  lowStockAlert: number;
  reorderLevel?: number;
  gstRate: number;
  hsn?: string;
  sac?: string;
  taxInclusive: boolean;
  description?: string;
  location?: string;
  isActive: boolean;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
  lastSoldAt?: string;
  valuationMethod?: ValuationMethod;
  batches?: BatchInfo[];
  movements?: StockMovement[];
}

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════
const formatCurrency = (amount: number) => {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
  return `₹${amount.toLocaleString('en-IN')}`;
};

const formatCurrencyFull = (amount: number) =>
  `₹${amount.toLocaleString('en-IN')}`;

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const getDaysSince = (dateStr?: string): number => {
  if (!dateStr) return 999;
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
};

const isDeadStock = (item: StockItem): boolean => {
  if (item.type === 'service' || item.stock === 0) return false;
  return getDaysSince(item.lastSoldAt) >= 90;
};

const getExpiringBatches = (batches?: BatchInfo[]): BatchInfo[] => {
  if (!batches) return [];
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return batches.filter(b => b.expiryDate && new Date(b.expiryDate) <= in30Days);
};

// ═══════════════════════════════════════════════════════════
// STOCK MOVEMENT LOG MODAL
// ═══════════════════════════════════════════════════════════
const MovementLogModal: React.FC<{
  visible: boolean;
  item: StockItem | null;
  onClose: () => void;
}> = ({ visible, item, onClose }) => {
  const insets = useSafeAreaInsets();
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

  if (!item) return null;

  const movements = item.movements || [];

  const getMovementColor = (type: MovementType) => {
    switch (type) {
      case 'stock_in': case 'purchase': case 'return': return COLORS.success;
      case 'stock_out': case 'sale': return COLORS.error;
      case 'adjustment': return COLORS.warning;
      default: return COLORS.textSecondary;
    }
  };

  const getMovementIcon = (type: MovementType) => {
    switch (type) {
      case 'stock_in': return 'arrow-down-circle';
      case 'stock_out': return 'arrow-up-circle';
      case 'purchase': return 'cart';
      case 'sale': return 'pricetag';
      case 'adjustment': return 'build';
      case 'return': return 'return-up-back';
      default: return 'swap-horizontal';
    }
  };

  const getMovementLabel = (type: MovementType) => {
    const labels: Record<MovementType, string> = {
      stock_in: 'Stock In', stock_out: 'Stock Out',
      purchase: 'Purchase', sale: 'Sale',
      adjustment: 'Adjustment', return: 'Return',
    };
    return labels[type] || type;
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.dragHandle} />
        <View style={styles.sheetHeader}>
          <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.sheetTitle}>Stock Movement Log</Text>
            <Text style={styles.sheetSubtitle}>{item.name}</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.movementSummaryRow}>
          <View style={styles.movementSummaryItem}>
            <Ionicons name="arrow-down-circle" size={16} color={COLORS.success} />
            <Text style={[styles.movementSummaryValue, { color: COLORS.success }]}>
              {movements.filter(m => ['stock_in', 'purchase', 'return'].includes(m.type)).reduce((s, m) => s + m.qty, 0)}
            </Text>
            <Text style={styles.movementSummaryLabel}>In</Text>
          </View>
          <View style={styles.movementSummaryDivider} />
          <View style={styles.movementSummaryItem}>
            <Ionicons name="arrow-up-circle" size={16} color={COLORS.error} />
            <Text style={[styles.movementSummaryValue, { color: COLORS.error }]}>
              {movements.filter(m => ['stock_out', 'sale'].includes(m.type)).reduce((s, m) => s + Math.abs(m.qty), 0)}
            </Text>
            <Text style={styles.movementSummaryLabel}>Out</Text>
          </View>
          <View style={styles.movementSummaryDivider} />
          <View style={styles.movementSummaryItem}>
            <Ionicons name="swap-horizontal" size={16} color={COLORS.warning} />
            <Text style={[styles.movementSummaryValue, { color: COLORS.warning }]}>
              {movements.filter(m => m.type === 'adjustment').length}
            </Text>
            <Text style={styles.movementSummaryLabel}>Adj.</Text>
          </View>
          <View style={styles.movementSummaryDivider} />
          <View style={styles.movementSummaryItem}>
            <MaterialCommunityIcons name="package-variant" size={16} color={COLORS.primary} />
            <Text style={[styles.movementSummaryValue, { color: COLORS.primary }]}>{item.stock}</Text>
            <Text style={styles.movementSummaryLabel}>Current</Text>
          </View>
        </View>

        {movements.length > 0 ? (
          <FlatList
            data={[...movements].reverse()}
            keyExtractor={m => m.id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item: mv, index }) => {
              const color = getMovementColor(mv.type);
              const isPositive = mv.qty > 0;
              return (
                <View style={styles.movementRow}>
                  <View style={styles.movementTimeline}>
                    <View style={[styles.movementDot, { backgroundColor: color }]}>
                      <Ionicons name={getMovementIcon(mv.type) as any} size={10} color="#FFF" />
                    </View>
                    {index < movements.length - 1 && <View style={styles.movementLine} />}
                  </View>
                  <View style={styles.movementContent}>
                    <View style={styles.movementContentHeader}>
                      <View style={[styles.movementTypeBadge, { backgroundColor: color + '18' }]}>
                        <Text style={[styles.movementTypeText, { color }]}>{getMovementLabel(mv.type)}</Text>
                      </View>
                      <Text style={[styles.movementQty, { color: isPositive ? COLORS.success : COLORS.error }]}>
                        {isPositive ? '+' : ''}{mv.qty} {item.unit}
                      </Text>
                    </View>
                    <View style={styles.movementContentBody}>
                      <Text style={styles.movementDate}>{formatDate(mv.date)}</Text>
                      {mv.partyName && <Text style={styles.movementMeta}> · {mv.partyName}</Text>}
                      {mv.invoiceNo && <Text style={styles.movementMeta}> · {mv.invoiceNo}</Text>}
                      {mv.reason && <Text style={styles.movementReason}>Reason: {mv.reason}</Text>}
                      {mv.batchNo && <Text style={styles.movementBatch}>Batch: {mv.batchNo}</Text>}
                    </View>
                    <View style={styles.movementStockChange}>
                      <Text style={styles.movementStockText}>{mv.previousStock}</Text>
                      <Ionicons name="arrow-forward" size={12} color={COLORS.textMuted} />
                      <Text style={[styles.movementStockText, { color: COLORS.primary, fontWeight: '700' }]}>{mv.newStock}</Text>
                      <Text style={styles.movementStockUnit}>{item.unit}</Text>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        ) : (
          <View style={styles.emptyMovements}>
            <Ionicons name="swap-horizontal-outline" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyMovementsText}>No movements recorded yet</Text>
          </View>
        )}
      </Animated.View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════
// STOCK IN/OUT MODAL
// ═══════════════════════════════════════════════════════════
const StockInOutModal: React.FC<{
  visible: boolean;
  item: StockItem | null;
  mode: 'in' | 'out' | 'adjust';
  onClose: () => void;
  onConfirm: (item: StockItem, qty: number, reason: string, batchInfo?: Partial<BatchInfo>) => void;
}> = ({ visible, item, mode, onClose, onConfirm }) => {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [showBatch, setShowBatch] = useState(false);

  const REASONS = {
    in: ['Purchased from supplier', 'Stock transfer received', 'Return from customer', 'Opening stock', 'Other'],
    out: ['Sold to customer', 'Stock transfer sent', 'Damaged/Expired', 'Internal use', 'Other'],
    adjust: ['Physical count mismatch', 'Damaged goods', 'Expiry write-off', 'Theft/Loss', 'System correction', 'Other'],
  };

  useEffect(() => {
    if (visible) {
      setQty(''); setReason(''); setBatchNo(''); setExpiryDate(''); setShowBatch(false);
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

  if (!item) return null;

  const modeConfig = {
    in: { title: 'Stock In', icon: 'arrow-down-circle', color: COLORS.success, label: 'Add to stock' },
    out: { title: 'Stock Out', icon: 'arrow-up-circle', color: COLORS.error, label: 'Remove from stock' },
    adjust: { title: 'Stock Adjustment', icon: 'build', color: COLORS.warning, label: 'Adjust quantity (+ or -)' },
  }[mode];

  const handleConfirm = () => {
    const q = parseFloat(qty);
    if (isNaN(q) || q === 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid quantity.');
      return;
    }
    if (!reason) {
      Alert.alert('Reason Required', 'Please select or enter a reason.');
      return;
    }
    if (mode === 'out' && q > item.stock) {
      Alert.alert('Insufficient Stock', `Only ${item.stock} ${item.unit} available.`);
      return;
    }
    const finalQty = mode === 'out' ? -q : q;
    const batchInfo = batchNo ? { batchNo, expiryDate, qty: q } : undefined;
    onConfirm(item, finalQty, reason, batchInfo);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.dragHandle} />
          <View style={styles.sheetHeader}>
            <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.sheetTitle}>{modeConfig.title}</Text>
              <Text style={styles.sheetSubtitle}>{item.name}</Text>
            </View>
            <View style={{ width: 36 }} />
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={[styles.currentStockBanner, { backgroundColor: modeConfig.color + '12', borderColor: modeConfig.color + '30' }]}>
              <View style={[styles.currentStockIcon, { backgroundColor: modeConfig.color + '20' }]}>
                <Ionicons name={modeConfig.icon as any} size={22} color={modeConfig.color} />
              </View>
              <View>
                <Text style={styles.currentStockLabel}>Current Stock</Text>
                <Text style={[styles.currentStockValue, { color: modeConfig.color }]}>
                  {item.stock} {item.unit}
                </Text>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Quantity ({modeConfig.label})
                <Text style={{ color: COLORS.error }}> *</Text>
              </Text>
              <View style={styles.qtyInputRow}>
                <TouchableOpacity
                  style={styles.qtyStepBtn}
                  onPress={() => setQty(v => Math.max(0, (parseFloat(v) || 0) - 1).toString())}
                >
                  <Ionicons name="remove" size={20} color={COLORS.text} />
                </TouchableOpacity>
                <TextInput
                  style={styles.qtyInput}
                  placeholder={mode === 'adjust' ? 'e.g. +10 or -5' : '0'}
                  placeholderTextColor={COLORS.textMuted}
                  value={qty}
                  onChangeText={setQty}
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  style={styles.qtyStepBtn}
                  onPress={() => setQty(v => ((parseFloat(v) || 0) + 1).toString())}
                >
                  <Ionicons name="add" size={20} color={COLORS.text} />
                </TouchableOpacity>
              </View>
              {qty && !isNaN(parseFloat(qty)) && (
                <View style={styles.newStockPreview}>
                  <Text style={styles.newStockPreviewLabel}>New stock will be: </Text>
                  <Text style={[styles.newStockPreviewValue, {
                    color: mode === 'out'
                      ? (item.stock - parseFloat(qty) <= 0 ? COLORS.error : COLORS.success)
                      : COLORS.success
                  }]}>
                    {mode === 'out'
                      ? item.stock - parseFloat(qty)
                      : item.stock + parseFloat(qty)
                    } {item.unit}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Reason <Text style={{ color: COLORS.error }}>*</Text></Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
                {REASONS[mode].map(r => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.reasonChip, reason === r && { backgroundColor: modeConfig.color, borderColor: modeConfig.color }]}
                    onPress={() => setReason(r)}
                  >
                    <Text style={[styles.reasonChipText, reason === r && { color: '#FFF' }]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TextInput
                style={styles.reasonInput}
                placeholder="Or type custom reason..."
                placeholderTextColor={COLORS.textMuted}
                value={reason}
                onChangeText={setReason}
              />
            </View>

            {mode === 'in' && (
              <View style={styles.inputGroup}>
                <TouchableOpacity style={styles.batchToggle} onPress={() => setShowBatch(!showBatch)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>Batch Details (Optional)</Text>
                    <Text style={styles.batchToggleDesc}>Add batch/expiry for pharma & FMCG</Text>
                  </View>
                  <View style={[styles.toggleSwitch, showBatch && { backgroundColor: modeConfig.color }]}>
                    <View style={[styles.toggleThumb, showBatch && { transform: [{ translateX: 18 }] }]} />
                  </View>
                </TouchableOpacity>

                {showBatch && (
                  <View style={styles.batchFields}>
                    <TextInput
                      style={styles.batchInput}
                      placeholder="Batch Number (e.g. B2401)"
                      placeholderTextColor={COLORS.textMuted}
                      value={batchNo}
                      onChangeText={setBatchNo}
                    />
                    <TextInput
                      style={styles.batchInput}
                      placeholder="Expiry Date (YYYY-MM-DD)"
                      placeholderTextColor={COLORS.textMuted}
                      value={expiryDate}
                      onChangeText={setExpiryDate}
                    />
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          <View style={styles.sheetFooter}>
            <TouchableOpacity style={styles.sheetCancelBtn} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sheetConfirmBtn, { backgroundColor: modeConfig.color }]}
              onPress={handleConfirm} activeOpacity={0.8}
            >
              <Ionicons name={modeConfig.icon as any} size={18} color="#FFF" />
              <Text style={styles.sheetConfirmText}>{modeConfig.title}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════
// BATCH TRACKING MODAL
// ═══════════════════════════════════════════════════════════
const BatchTrackingModal: React.FC<{
  visible: boolean;
  item: StockItem | null;
  onClose: () => void;
}> = ({ visible, item, onClose }) => {
  const insets = useSafeAreaInsets();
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

  if (!item) return null;
  const batches = item.batches || [];
  const expiring = getExpiringBatches(batches);

  const getBatchStatus = (batch: BatchInfo) => {
    if (!batch.expiryDate) return { color: COLORS.textMuted, label: 'No expiry' };
    const daysLeft = Math.ceil((new Date(batch.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return { color: COLORS.error, label: 'Expired' };
    if (daysLeft <= 30) return { color: COLORS.warning, label: `${daysLeft}d left` };
    if (daysLeft <= 90) return { color: COLORS.orange, label: `${daysLeft}d left` };
    return { color: COLORS.success, label: `${daysLeft}d left` };
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.dragHandle} />
        <View style={styles.sheetHeader}>
          <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.sheetTitle}>Batch Tracking</Text>
            <Text style={styles.sheetSubtitle}>{item.name} · {batches.length} batches</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        {expiring.length > 0 && (
          <View style={styles.expiryWarningBanner}>
            <Ionicons name="warning" size={16} color={COLORS.warning} />
            <Text style={styles.expiryWarningText}>
              {expiring.length} batch{expiring.length > 1 ? 'es' : ''} expiring within 30 days!
            </Text>
          </View>
        )}

        {batches.length > 0 ? (
          <FlatList
            data={batches}
            keyExtractor={b => b.batchNo}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            renderItem={({ item: batch }) => {
              const status = getBatchStatus(batch);
              return (
                <View style={[styles.batchCard, { borderLeftColor: status.color, borderLeftWidth: 3 }]}>
                  <View style={styles.batchCardHeader}>
                    <View style={styles.batchCardLeft}>
                      <Text style={styles.batchNo}>#{batch.batchNo}</Text>
                      <Text style={styles.batchQty}>{batch.qty} {item.unit}</Text>
                    </View>
                    <View style={[styles.batchStatusBadge, { backgroundColor: status.color + '18' }]}>
                      <Text style={[styles.batchStatusText, { color: status.color }]}>{status.label}</Text>
                    </View>
                  </View>
                  <View style={styles.batchCardBody}>
                    {batch.mfgDate && (
                      <View style={styles.batchInfoItem}>
                        <Feather name="calendar" size={12} color={COLORS.textMuted} />
                        <Text style={styles.batchInfoText}>Mfg: {formatDate(batch.mfgDate)}</Text>
                      </View>
                    )}
                    {batch.expiryDate && (
                      <View style={styles.batchInfoItem}>
                        <Ionicons name="time-outline" size={12} color={status.color} />
                        <Text style={[styles.batchInfoText, { color: status.color }]}>
                          Exp: {formatDate(batch.expiryDate)}
                        </Text>
                      </View>
                    )}
                    <View style={styles.batchInfoItem}>
                      <Ionicons name="pricetag-outline" size={12} color={COLORS.textMuted} />
                      <Text style={styles.batchInfoText}>
                        Cost: {formatCurrencyFull(batch.purchasePrice)}/{item.unit}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        ) : (
          <View style={styles.emptyMovements}>
            <MaterialCommunityIcons name="package-variant-closed" size={48} color={COLORS.textMuted} />
            <Text style={styles.emptyMovementsText}>No batch information available</Text>
          </View>
        )}
      </Animated.View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════
// MAIN DETAIL SCREEN
// ═══════════════════════════════════════════════════════════
export default function StockDetailScreen() {
  const navigation = useNavigation<RootStackNav>();
  const route = useRoute<StockDetailRouteProp>();
  const insets = useSafeAreaInsets();

  // ✅ ALL HOOKS FIRST
  const [item, setItem] = useState<StockItem>(route.params?.item || {} as StockItem);
  const [movementModal, setMovementModal] = useState(false);
  const [stockInOutModal, setStockInOutModal] = useState<{ visible: boolean; mode: 'in' | 'out' | 'adjust' }>({ visible: false, mode: 'in' });
  const [batchModal, setBatchModal] = useState(false);

  const slideAnim = useRef(new Animated.Value(600)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const stockValue = item.stock * item.salePrice;
  const profit = item.salePrice - item.purchasePrice;
  const profitPercent = item.purchasePrice > 0 ? ((profit / item.purchasePrice) * 100).toFixed(1) : '0';
  const dead = isDeadStock(item);
  const daysSinceLastSale = getDaysSince(item.lastSoldAt);
  const expiringBatches = getExpiringBatches(item.batches);

  const getStockStatus = () => {
    if (item.type === 'service') return { label: 'Service', color: COLORS.purple, bg: COLORS.purpleLight, icon: 'briefcase' };
    if (item.stock === 0) return { label: 'Out of Stock', color: COLORS.error, bg: COLORS.errorLight, icon: 'close-circle' };
    if (item.stock <= item.lowStockAlert) return { label: 'Low Stock', color: COLORS.warning, bg: COLORS.warningLight, icon: 'alert-circle' };
    return { label: 'In Stock', color: COLORS.success, bg: COLORS.successLight, icon: 'checkmark-circle' };
  };

  const status = getStockStatus();
  const initials = item.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'NA';

  const handleStockInOut = (updatedItem: StockItem, qty: number, reason: string, batchInfo?: Partial<BatchInfo>) => {
    const newStock = Math.max(0, item.stock + qty);
    const newMovement: StockMovement = {
      id: `m${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: qty > 0 ? 'stock_in' : qty < 0 ? 'stock_out' : 'adjustment',
      qty, previousStock: item.stock, newStock, reason,
      batchNo: batchInfo?.batchNo,
    };
    const updatedBatches = batchInfo?.batchNo
      ? [...(item.batches || []), { batchNo: batchInfo.batchNo!, expiryDate: batchInfo.expiryDate, qty: Math.abs(qty), purchasePrice: item.purchasePrice }]
      : item.batches;

    setItem({
      ...item,
      stock: newStock,
      updatedAt: new Date().toISOString(),
      movements: [...(item.movements || []), newMovement],
      batches: updatedBatches,
    });

    Alert.alert('Success', `Stock ${qty > 0 ? 'added' : 'removed'} successfully!\nNew stock: ${newStock} ${item.unit}`);
  };

  const handleDelete = () => {
    Alert.alert('Delete Item', `Delete "${item.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: () => {
          navigation.goBack();
          Alert.alert('Deleted', `${item.name} has been deleted.`);
        },
      },
    ]);
  };

  const handleEdit = () => {
    navigation.navigate('AddItem' as never, { editItem: item } as never);
  };

  // ✅ NO EARLY RETURNS BEFORE THIS POINT

  if (!item.id) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, color: COLORS.textMuted }}>Item not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      {/* Header */}
      <Animated.View style={[styles.header, { paddingTop: insets.top + 12, opacity: fadeAnim }]}>
        <TouchableOpacity style={styles.headerBackBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Item Details</Text>
        <TouchableOpacity style={styles.headerDeleteBtn} onPress={handleDelete}>
          <Feather name="trash-2" size={20} color={COLORS.error} />
        </TouchableOpacity>
      </Animated.View>

      <Animated.View style={{ flex: 1, transform: [{ translateY: slideAnim }] }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Profile */}
          <View style={styles.detailProfile}>
            <View style={[styles.detailAvatar, item.type === 'service' && { backgroundColor: COLORS.purple }]}>
              <Text style={styles.detailAvatarText}>{initials}</Text>
            </View>
            <Text style={styles.detailName}>{item.name}</Text>
            <View style={styles.detailMetaRow}>
              {item.sku && <Text style={styles.detailSku}>{item.sku}</Text>}
              {item.sku && <View style={styles.detailMetaDot} />}
              <Text style={styles.detailCategory}>{item.category}</Text>
              {item.barcode && (
                <>
                  <View style={styles.detailMetaDot} />
                  <MaterialCommunityIcons name="barcode" size={14} color={COLORS.textSecondary} />
                </>
              )}
            </View>
            {item.brand && <Text style={styles.detailBrand}>Brand: {item.brand}</Text>}
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', marginTop: 10 }}>
              <View style={[styles.detailStatusBadge, { backgroundColor: status.bg }]}>
                <Ionicons name={status.icon as any} size={14} color={status.color} />
                <Text style={[styles.detailStatusText, { color: status.color }]}>{status.label}</Text>
              </View>
              {dead && (
                <View style={[styles.detailStatusBadge, { backgroundColor: COLORS.orangeLight }]}>
                  <Ionicons name="time" size={14} color={COLORS.orange} />
                  <Text style={[styles.detailStatusText, { color: COLORS.orange }]}>Dead Stock ({daysSinceLastSale}d)</Text>
                </View>
              )}
              {expiringBatches.length > 0 && (
                <View style={[styles.detailStatusBadge, { backgroundColor: COLORS.warningLight }]}>
                  <Ionicons name="warning" size={14} color={COLORS.warning} />
                  <Text style={[styles.detailStatusText, { color: COLORS.warning }]}>{expiringBatches.length} Batch Expiring</Text>
                </View>
              )}
            </View>
          </View>

          {/* Valuation Method */}
          <View style={styles.valuationMethodRow}>
            <View style={styles.valuationMethodLeft}>
              <View style={[styles.valuationMethodIcon, { backgroundColor: COLORS.primaryLight }]}>
                <Ionicons name="calculator-outline" size={16} color={COLORS.primary} />
              </View>
              <View>
                <Text style={styles.valuationMethodLabel}>Valuation Method</Text>
                <Text style={styles.valuationMethodValue}>{item.valuationMethod || 'Average'}</Text>
              </View>
            </View>
          </View>

          {/* Stock In/Out Quick Buttons */}
          {item.type === 'goods' && (
            <View style={styles.quickStockActions}>
              <TouchableOpacity
                style={[styles.quickStockBtn, { backgroundColor: COLORS.successLight, borderColor: COLORS.success + '30' }]}
                onPress={() => setStockInOutModal({ visible: true, mode: 'in' })}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-down-circle" size={20} color={COLORS.success} />
                <Text style={[styles.quickStockBtnText, { color: COLORS.success }]}>Stock In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickStockBtn, { backgroundColor: COLORS.errorLight, borderColor: COLORS.error + '30' }]}
                onPress={() => setStockInOutModal({ visible: true, mode: 'out' })}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-up-circle" size={20} color={COLORS.error} />
                <Text style={[styles.quickStockBtnText, { color: COLORS.error }]}>Stock Out</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickStockBtn, { backgroundColor: COLORS.warningLight, borderColor: COLORS.warning + '30' }]}
                onPress={() => setStockInOutModal({ visible: true, mode: 'adjust' })}
                activeOpacity={0.7}
              >
                <Ionicons name="build-outline" size={20} color={COLORS.warning} />
                <Text style={[styles.quickStockBtnText, { color: COLORS.warning }]}>Adjust</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Stock Overview */}
          {item.type === 'goods' && (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Stock Overview</Text>
              <View style={styles.stockOverviewGrid}>
                <View style={styles.stockOverviewCard}>
                  <View style={[styles.stockOverviewIcon, { backgroundColor: COLORS.primaryLight }]}>
                    <MaterialCommunityIcons name="package-variant" size={20} color={COLORS.primary} />
                  </View>
                  <Text style={styles.stockOverviewLabel}>Current Stock</Text>
                  <Text style={styles.stockOverviewValue}>{item.stock} {item.unit}</Text>
                </View>
                <View style={styles.stockOverviewCard}>
                  <View style={[styles.stockOverviewIcon, { backgroundColor: COLORS.warningLight }]}>
                    <Ionicons name="alert-circle" size={20} color={COLORS.warning} />
                  </View>
                  <Text style={styles.stockOverviewLabel}>Low Stock Alert</Text>
                  <Text style={styles.stockOverviewValue}>{item.lowStockAlert} {item.unit}</Text>
                </View>
                {item.reorderLevel && (
                  <View style={styles.stockOverviewCard}>
                    <View style={[styles.stockOverviewIcon, { backgroundColor: COLORS.infoLight }]}>
                      <Ionicons name="refresh" size={20} color={COLORS.info} />
                    </View>
                    <Text style={styles.stockOverviewLabel}>Reorder Level</Text>
                    <Text style={styles.stockOverviewValue}>{item.reorderLevel} {item.unit}</Text>
                  </View>
                )}
                {item.lastSoldAt && (
                  <View style={styles.stockOverviewCard}>
                    <View style={[styles.stockOverviewIcon, { backgroundColor: dead ? COLORS.orangeLight : COLORS.tealLight }]}>
                      <Ionicons name="time-outline" size={20} color={dead ? COLORS.orange : COLORS.teal} />
                    </View>
                    <Text style={styles.stockOverviewLabel}>Last Sold</Text>
                    <Text style={[styles.stockOverviewValue, { color: dead ? COLORS.orange : COLORS.text, fontSize: 12 }]}>
                      {daysSinceLastSale}d ago
                    </Text>
                  </View>
                )}
              </View>

              {item.stock > 0 && (
                <View style={styles.stockLevelBar}>
                  <View style={styles.stockLevelBarBg}>
                    <View style={[styles.stockLevelBarFill, {
                      width: `${Math.min((item.stock / Math.max(item.stock, item.lowStockAlert * 3)) * 100, 100)}%` as any,
                      backgroundColor: item.stock <= item.lowStockAlert ? COLORS.error : item.stock <= item.lowStockAlert * 1.5 ? COLORS.warning : COLORS.success,
                    }]} />
                    <View style={[styles.stockLevelMarker, {
                      left: `${Math.min((item.lowStockAlert / Math.max(item.stock, item.lowStockAlert * 3)) * 100, 100)}%` as any,
                    }]} />
                  </View>
                  <View style={styles.stockLevelBarLabels}>
                    <Text style={styles.stockLevelBarLabel}>0</Text>
                    <Text style={[styles.stockLevelBarLabel, { color: COLORS.warning }]}>Alert: {item.lowStockAlert}</Text>
                    <Text style={styles.stockLevelBarLabel}>{item.stock}</Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Action Rows */}
          {item.type === 'goods' && (
            <View style={styles.detailActionRows}>
              <TouchableOpacity style={styles.detailActionRow} onPress={() => setMovementModal(true)} activeOpacity={0.7}>
                <View style={[styles.detailActionRowIcon, { backgroundColor: COLORS.primaryLight }]}>
                  <Ionicons name="swap-horizontal" size={18} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailActionRowTitle}>Stock Movement Log</Text>
                  <Text style={styles.detailActionRowDesc}>{(item.movements || []).length} entries recorded</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>

              {item.batches && item.batches.length > 0 && (
                <TouchableOpacity style={styles.detailActionRow} onPress={() => setBatchModal(true)} activeOpacity={0.7}>
                  <View style={[styles.detailActionRowIcon, { backgroundColor: COLORS.tealLight }]}>
                    <MaterialCommunityIcons name="package-variant" size={18} color={COLORS.teal} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailActionRowTitle}>Batch Tracking</Text>
                    <Text style={styles.detailActionRowDesc}>
                      {item.batches.length} batches · {expiringBatches.length > 0 ? `${expiringBatches.length} expiring soon` : 'All OK'}
                    </Text>
                  </View>
                  {expiringBatches.length > 0 && <Ionicons name="warning" size={16} color={COLORS.warning} />}
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Pricing */}
          <View style={styles.detailSection}>
            <Text style={styles.detailSectionTitle}>Pricing Details</Text>
            <View style={styles.detailPricingGrid}>
              {item.type === 'goods' && (
                <View style={styles.pricingCard}>
                  <Text style={styles.pricingLabel}>Stock Value</Text>
                  <Text style={[styles.pricingValue, { color: COLORS.primary }]}>{formatCurrencyFull(stockValue)}</Text>
                  <Text style={styles.pricingSubtext}>{item.stock} × {formatCurrency(item.salePrice)}</Text>
                </View>
              )}
              <View style={styles.pricingCard}>
                <Text style={styles.pricingLabel}>Sale Price</Text>
                <Text style={[styles.pricingValue, { color: COLORS.success }]}>{formatCurrencyFull(item.salePrice)}</Text>
                <Text style={styles.pricingSubtext}>per {item.unit}</Text>
              </View>
              <View style={styles.pricingCard}>
                <Text style={styles.pricingLabel}>Purchase Price</Text>
                <Text style={styles.pricingValue}>{formatCurrencyFull(item.purchasePrice)}</Text>
                <Text style={styles.pricingSubtext}>per {item.unit}</Text>
              </View>
              {item.mrpPrice > 0 && (
                <View style={styles.pricingCard}>
                  <Text style={styles.pricingLabel}>MRP</Text>
                  <Text style={styles.pricingValue}>{formatCurrencyFull(item.mrpPrice)}</Text>
                  <Text style={styles.pricingSubtext}>per {item.unit}</Text>
                </View>
              )}
              <View style={styles.pricingCard}>
                <Text style={styles.pricingLabel}>Profit Margin</Text>
                <Text style={[styles.pricingValue, { color: COLORS.success }]}>{profitPercent}%</Text>
                <Text style={styles.pricingSubtext}>{formatCurrency(profit)} per {item.unit}</Text>
              </View>
            </View>

            <View style={styles.gstInfo}>
              <Ionicons name="shield-checkmark" size={16} color={COLORS.primary} />
              <Text style={styles.gstInfoText}>
                GST {item.gstRate}% {item.taxInclusive ? '(Inclusive)' : '(Exclusive)'}
                {(item.hsn || item.sac) ? ` · ${item.type === 'service' ? 'SAC' : 'HSN'}: ${item.hsn || item.sac}` : ''}
              </Text>
            </View>
          </View>

          {/* Additional Info */}
          {(item.description || item.location) && (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Additional Information</Text>
              {item.location && (
                <View style={styles.infoRow}>
                  <Ionicons name="location" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.infoText}>{item.location}</Text>
                </View>
              )}
              {item.description && (
                <View style={styles.descriptionBox}>
                  <Text style={styles.descriptionText}>{item.description}</Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.lastUpdatedSection}>
            <Ionicons name="time-outline" size={14} color={COLORS.textMuted} />
            <Text style={styles.lastUpdatedText}>Last updated on {formatDate(item.updatedAt)}</Text>
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>
      </Animated.View>

      {/* Footer Actions */}
      <Animated.View style={[styles.footer, { paddingBottom: insets.bottom + 16, opacity: fadeAnim }]}>
        <TouchableOpacity style={[styles.footerBtn, { backgroundColor: COLORS.error, flex: 1 }]} onPress={handleDelete} activeOpacity={0.8}>
          <Feather name="trash-2" size={16} color="#FFF" />
          <Text style={styles.footerBtnText}>Delete</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.footerBtn, { backgroundColor: COLORS.primary, flex: 2 }]} onPress={handleEdit} activeOpacity={0.8}>
          <Feather name="edit-2" size={16} color="#FFF" />
          <Text style={styles.footerBtnText}>Edit Item</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Modals */}
      <MovementLogModal visible={movementModal} item={item} onClose={() => setMovementModal(false)} />
      <StockInOutModal
        visible={stockInOutModal.visible}
        item={item}
        mode={stockInOutModal.mode}
        onClose={() => setStockInOutModal({ visible: false, mode: 'in' })}
        onConfirm={handleStockInOut}
      />
      <BatchTrackingModal visible={batchModal} item={item} onClose={() => setBatchModal(false)} />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  header: { backgroundColor: COLORS.card, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight, ...SHADOWS.small },
  headerBackBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, flex: 1, textAlign: 'center' },
  headerDeleteBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.errorLight, alignItems: 'center', justifyContent: 'center' },

  detailProfile: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20, backgroundColor: COLORS.card, marginBottom: 2 },
  detailAvatar: { width: 80, height: 80, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  detailAvatarText: { fontSize: 28, fontWeight: '700', color: '#FFF' },
  detailName: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginBottom: 6, textAlign: 'center' },
  detailMetaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  detailSku: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
  detailMetaDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: COLORS.border, marginHorizontal: 8 },
  detailCategory: { fontSize: 14, color: COLORS.textSecondary },
  detailBrand: { fontSize: 13, color: COLORS.textMuted, marginBottom: 8 },
  detailStatusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 5 },
  detailStatusText: { fontSize: 12, fontWeight: '600' },

  valuationMethodRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, padding: 16, marginBottom: 2, gap: 12 },
  valuationMethodLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  valuationMethodIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  valuationMethodLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  valuationMethodValue: { fontSize: 15, fontWeight: '700', color: COLORS.primary },

  quickStockActions: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: COLORS.card, marginBottom: 2 },
  quickStockBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 14, gap: 6, borderWidth: 1 },
  quickStockBtnText: { fontSize: 13, fontWeight: '700' },

  detailSection: { backgroundColor: COLORS.card, padding: 16, marginBottom: 2 },
  detailSectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 14 },

  stockOverviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  stockOverviewCard: { flex: 1, minWidth: '45%', backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.borderLight },
  stockOverviewIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  stockOverviewLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 4, textAlign: 'center' },
  stockOverviewValue: { fontSize: 14, fontWeight: '700', color: COLORS.text },

  stockLevelBar: { marginTop: 4 },
  stockLevelBarBg: { height: 8, backgroundColor: COLORS.borderLight, borderRadius: 4, overflow: 'hidden', position: 'relative' },
  stockLevelBarFill: { height: 8, borderRadius: 4 },
  stockLevelMarker: { position: 'absolute', top: 0, width: 2, height: 8, backgroundColor: COLORS.warning },
  stockLevelBarLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  stockLevelBarLabel: { fontSize: 10, color: COLORS.textMuted },

  detailActionRows: { gap: 8, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: COLORS.card, marginBottom: 2 },
  detailActionRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, gap: 12 },
  detailActionRowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  detailActionRowTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  detailActionRowDesc: { fontSize: 12, color: COLORS.textSecondary },

  detailPricingGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  pricingCard: { flex: 1, minWidth: '47%', backgroundColor: COLORS.surface, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.borderLight },
  pricingLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 6, fontWeight: '500' },
  pricingValue: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  pricingSubtext: { fontSize: 11, color: COLORS.textMuted },
  gstInfo: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, gap: 6 },
  gstInfoText: { fontSize: 13, fontWeight: '600', color: COLORS.primary, flex: 1 },

  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  infoText: { fontSize: 14, color: COLORS.text, flex: 1 },
  descriptionBox: { backgroundColor: COLORS.surface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: COLORS.borderLight },
  descriptionText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },

  lastUpdatedSection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 6, backgroundColor: COLORS.card },
  lastUpdatedText: { fontSize: 12, color: COLORS.textMuted },

  footer: { backgroundColor: COLORS.card, flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.borderLight, ...SHADOWS.large },
  footerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, gap: 6 },
  footerBtnText: { fontSize: 14, fontWeight: '700', color: '#FFF' },

  backButton: { marginTop: 20, backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  backButtonText: { color: '#FFF', fontSize: 14, fontWeight: '600' },

  // Modals
  modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: COLORS.overlay },
  bottomSheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: SCREEN_HEIGHT * 0.88, ...SHADOWS.large },
  dragHandle: { width: 36, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 8 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  sheetCloseBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, flex: 1, textAlign: 'center' },
  sheetSubtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  sheetFooter: { flexDirection: 'row', padding: 16, paddingBottom: 8, borderTopWidth: 1, borderTopColor: COLORS.borderLight, gap: 12 },
  sheetCancelBtn: { flex: 1, paddingVertical: 15, borderRadius: 14, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  sheetCancelText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  sheetConfirmBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: 14, gap: 8 },
  sheetConfirmText: { fontSize: 15, fontWeight: '700', color: '#FFF' },

  // Movement Log
  movementSummaryRow: { flexDirection: 'row', backgroundColor: COLORS.surface, marginHorizontal: 16, borderRadius: 14, padding: 14, marginBottom: 12 },
  movementSummaryItem: { flex: 1, alignItems: 'center', gap: 4 },
  movementSummaryValue: { fontSize: 18, fontWeight: '800' },
  movementSummaryLabel: { fontSize: 11, color: COLORS.textSecondary },
  movementSummaryDivider: { width: 1, backgroundColor: COLORS.border },
  movementRow: { flexDirection: 'row', paddingBottom: 12 },
  movementTimeline: { alignItems: 'center', marginRight: 12, paddingTop: 2 },
  movementDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  movementLine: { width: 2, flex: 1, backgroundColor: COLORS.borderLight, borderRadius: 1 },
  movementContent: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 14, padding: 12 },
  movementContentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  movementTypeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  movementTypeText: { fontSize: 11, fontWeight: '700' },
  movementQty: { fontSize: 15, fontWeight: '800' },
  movementContentBody: { marginBottom: 6 },
  movementDate: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  movementMeta: { fontSize: 12, color: COLORS.textSecondary },
  movementReason: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 2 },
  movementBatch: { fontSize: 11, color: COLORS.primary, marginTop: 2 },
  movementStockChange: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  movementStockText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  movementStockUnit: { fontSize: 11, color: COLORS.textMuted },
  emptyMovements: { alignItems: 'center', padding: 40 },
  emptyMovementsText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12, fontWeight: '500' },

  // Stock In/Out
  currentStockBanner: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginBottom: 16, gap: 12, borderWidth: 1 },
  currentStockIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  currentStockLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  currentStockValue: { fontSize: 20, fontWeight: '800' },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  qtyInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyStepBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
  qtyInput: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 13, fontSize: 18, fontWeight: '700', color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border, textAlign: 'center' },
  newStockPreview: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 4 },
  newStockPreviewLabel: { fontSize: 13, color: COLORS.textSecondary },
  newStockPreviewValue: { fontSize: 15, fontWeight: '700' },
  reasonChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border },
  reasonChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  reasonInput: { backgroundColor: COLORS.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border, marginTop: 8 },
  batchToggle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  batchToggleDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  toggleSwitch: { width: 44, height: 26, borderRadius: 13, backgroundColor: COLORS.border, justifyContent: 'center', paddingHorizontal: 2 },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFF', ...SHADOWS.small },
  batchFields: { gap: 8, marginTop: 12 },
  batchInput: { backgroundColor: COLORS.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border },

  // Batch Tracking
  expiryWarningBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.warningLight, marginHorizontal: 16, borderRadius: 12, padding: 12, marginBottom: 8, gap: 8 },
  expiryWarningText: { fontSize: 13, fontWeight: '600', color: COLORS.warning, flex: 1 },
  batchCard: { backgroundColor: COLORS.surface, borderRadius: 14, padding: 14 },
  batchCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  batchCardLeft: {},
  batchNo: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  batchQty: { fontSize: 13, color: COLORS.textSecondary },
  batchStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  batchStatusText: { fontSize: 12, fontWeight: '700' },
  batchCardBody: { gap: 6 },
  batchInfoItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  batchInfoText: { fontSize: 12, color: COLORS.textSecondary },
});