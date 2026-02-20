// screens/StockListScreen.tsx
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  Text,
  TextInput,
  ScrollView,
  Modal,
  Animated,
  Alert,
  Platform,
  Dimensions,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';
import type { RootStackParamList } from '../types';

type RootStackNav = NativeStackNavigationProp<RootStackParamList>;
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
// MOCK DATA
// ═══════════════════════════════════════════════════════════
const MOCK_MOVEMENTS: StockMovement[] = [
  { id: 'm1', date: '2024-02-20', type: 'purchase', qty: 50, previousStock: 10, newStock: 60, partyName: 'ABC Suppliers', invoiceNo: 'PUR-001' },
  { id: 'm2', date: '2024-02-22', type: 'sale', qty: 5, previousStock: 60, newStock: 55, partyName: 'XYZ Traders', invoiceNo: 'INV-045' },
  { id: 'm3', date: '2024-03-01', type: 'adjustment', qty: -3, previousStock: 55, newStock: 52, reason: 'Physical count mismatch' },
  { id: 'm4', date: '2024-03-05', type: 'stock_out', qty: 10, previousStock: 52, newStock: 42, reason: 'Internal use' },
  { id: 'm5', date: '2024-03-10', type: 'stock_in', qty: 20, previousStock: 42, newStock: 62, reason: 'Received from warehouse' },
];

const MOCK_BATCHES: BatchInfo[] = [
  { batchNo: 'B2401', mfgDate: '2024-01-01', expiryDate: '2024-04-01', qty: 20, purchasePrice: 45 },
  { batchNo: 'B2402', mfgDate: '2024-02-01', expiryDate: '2025-02-01', qty: 30, purchasePrice: 48 },
  { batchNo: 'B2403', mfgDate: '2024-03-01', expiryDate: '2025-09-01', qty: 12, purchasePrice: 50 },
];

const MOCK_ITEMS: StockItem[] = [
  {
    id: '1', name: 'Paracetamol 500mg', type: 'goods', sku: 'MED-001', barcode: '8901234567890',
    category: 'Medicine', brand: 'Cipla', unit: 'Strip', salePrice: 45, purchasePrice: 30,
    mrpPrice: 50, minSalePrice: 35, selfValuedPrice: 40, salesDiscount: 0, purchaseDiscount: 5,
    stock: 62, lowStockAlert: 20, reorderLevel: 25, gstRate: 12, hsn: '30049099',
    taxInclusive: false, location: 'Rack A-1', isActive: true, isFavorite: true,
    createdAt: '2024-01-01', updatedAt: '2024-03-10', lastSoldAt: '2024-03-10',
    valuationMethod: 'FIFO', batches: MOCK_BATCHES, movements: MOCK_MOVEMENTS,
  },
  {
    id: '2', name: 'Samsung Galaxy S24', type: 'goods', sku: 'ELEC-002', barcode: '8901234567891',
    category: 'Electronics', brand: 'Samsung', unit: 'Piece', salePrice: 79999, purchasePrice: 72000,
    mrpPrice: 79999, minSalePrice: 75000, selfValuedPrice: 77000, salesDiscount: 0, purchaseDiscount: 3,
    stock: 3, lowStockAlert: 5, reorderLevel: 8, gstRate: 18, hsn: '85171200',
    taxInclusive: true, isActive: true, isFavorite: false,
    createdAt: '2024-01-05', updatedAt: '2024-03-08', lastSoldAt: '2024-03-08',
    valuationMethod: 'Average', movements: MOCK_MOVEMENTS.slice(0, 3),
  },
  {
    id: '3', name: 'Cotton T-Shirt (L)', type: 'goods', sku: 'CLO-003', barcode: '8901234567892',
    category: 'Clothing', brand: 'Generic', unit: 'Piece', salePrice: 299, purchasePrice: 150,
    mrpPrice: 399, minSalePrice: 200, selfValuedPrice: 250, salesDiscount: 10, purchaseDiscount: 0,
    stock: 0, lowStockAlert: 10, reorderLevel: 15, gstRate: 5, hsn: '61091000',
    taxInclusive: false, isActive: true, isFavorite: false,
    createdAt: '2024-01-10', updatedAt: '2024-02-01', lastSoldAt: '2024-01-15',
    valuationMethod: 'LIFO', movements: MOCK_MOVEMENTS.slice(1, 4),
  },
  {
    id: '4', name: 'Engine Oil 5W-30', type: 'goods', sku: 'AUTO-004',
    category: 'Automotive', brand: 'Castrol', unit: 'Litre', salePrice: 650, purchasePrice: 500,
    mrpPrice: 700, minSalePrice: 580, selfValuedPrice: 600, salesDiscount: 5, purchaseDiscount: 8,
    stock: 25, lowStockAlert: 8, reorderLevel: 12, gstRate: 18, hsn: '27101990',
    taxInclusive: false, isActive: true, isFavorite: false,
    createdAt: '2024-01-15', updatedAt: '2024-01-20', lastSoldAt: '2023-11-20',
    valuationMethod: 'Average', movements: MOCK_MOVEMENTS.slice(2),
  },
  {
    id: '5', name: 'Web Design Service', type: 'service', sku: 'SRV-001',
    category: 'IT Services', unit: 'Hour', salePrice: 1500, purchasePrice: 0,
    mrpPrice: 0, minSalePrice: 1200, selfValuedPrice: 1500, salesDiscount: 0, purchaseDiscount: 0,
    stock: 0, lowStockAlert: 0, gstRate: 18, sac: '998313',
    taxInclusive: false, isActive: true, isFavorite: true,
    createdAt: '2024-01-20', updatedAt: '2024-03-01',
    valuationMethod: 'Average',
  },
  {
    id: '6', name: 'Notebook A4 200 Pages', type: 'goods', sku: 'STN-005',
    category: 'Stationery', unit: 'Piece', salePrice: 85, purchasePrice: 55,
    mrpPrice: 99, minSalePrice: 70, selfValuedPrice: 80, salesDiscount: 0, purchaseDiscount: 0,
    stock: 8, lowStockAlert: 10, reorderLevel: 15, gstRate: 12, hsn: '48202000',
    taxInclusive: false, isActive: true, isFavorite: false,
    createdAt: '2024-02-01', updatedAt: '2024-03-12', lastSoldAt: '2024-03-12',
    valuationMethod: 'FIFO', movements: MOCK_MOVEMENTS.slice(0, 2),
  },
];

// ═══════════════════════════════════════════════════════════
// BARCODE SCANNER MODAL
// ═══════════════════════════════════════════════════════════
const BarcodeScannerModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}> = ({ visible, onClose, onScan }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (visible) {
      setManualCode('');
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanLineAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
          Animated.timing(scanLineAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
        ])
      ).start();
    } else {
      Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start();
      scanLineAnim.stopAnimation();
    }
  }, [visible]);

  const scanLineY = scanLineAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 200] });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.92)', opacity: fadeAnim }]}>
        <View style={styles.scannerContainer}>
          <View style={styles.scannerHeader}>
            <TouchableOpacity style={styles.scannerCloseBtn} onPress={onClose}>
              <Ionicons name="close" size={26} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.scannerTitle}>Scan Barcode</Text>
            <View style={{ width: 40 }} />
          </View>

          <View style={styles.scannerViewfinder}>
            <View style={styles.scannerFrame}>
              {[['top', 'left'], ['top', 'right'], ['bottom', 'left'], ['bottom', 'right']].map(([v, h]) => (
                <View key={`${v}-${h}`} style={[styles.scannerCorner, { [v]: 0, [h]: 0 }]} />
              ))}
              <Animated.View style={[styles.scanLine, { transform: [{ translateY: scanLineY }] }]} />
            </View>
            <Text style={styles.scannerHint}>Point camera at barcode to scan</Text>
          </View>

          <View style={styles.scannerQuickItems}>
            <Text style={styles.scannerQuickTitle}>Or tap to select item:</Text>
            {['8901234567890', '8901234567891', '8901234567892'].map(code => (
              <TouchableOpacity
                key={code}
                style={styles.scannerQuickItem}
                onPress={() => { onScan(code); onClose(); }}
              >
                <MaterialCommunityIcons name="barcode" size={18} color={COLORS.primary} />
                <Text style={styles.scannerQuickCode}>{code}</Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.scannerManual}>
            <TextInput
              style={styles.scannerManualInput}
              placeholder="Enter barcode manually..."
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={manualCode}
              onChangeText={setManualCode}
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={[styles.scannerManualBtn, !manualCode && { opacity: 0.5 }]}
              onPress={() => { if (manualCode) { onScan(manualCode); onClose(); } }}
              disabled={!manualCode}
            >
              <Text style={styles.scannerManualBtnText}>Search</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════
// EXPORT MODAL
// ═══════════════════════════════════════════════════════════
const ExportModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  itemCount: number;
  totalValue: number;
}> = ({ visible, onClose, itemCount, totalValue }) => {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [selectedFormat, setSelectedFormat] = useState<'pdf' | 'excel' | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedFormat(null); setExporting(false);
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

  const handleExport = () => {
    if (!selectedFormat) { Alert.alert('Select Format', 'Please select PDF or Excel format.'); return; }
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      onClose();
      Alert.alert('Export Successful', `Stock report exported as ${selectedFormat.toUpperCase()}!\n\n${itemCount} items · ${formatCurrencyFull(totalValue)} total value`);
    }, 1500);
  };

  const formats = [
    { key: 'pdf', label: 'PDF Report', desc: 'Formatted report for CA/audit', icon: 'file-text', color: COLORS.error },
    { key: 'excel', label: 'Excel Sheet', desc: 'Editable spreadsheet format', icon: 'grid', color: COLORS.success },
  ];

  const reportSections = [
    { label: 'Stock Summary', included: true },
    { label: 'Item-wise Stock', included: true },
    { label: 'Category-wise Breakup', included: true },
    { label: 'Low Stock / Out of Stock', included: true },
    { label: 'Dead Stock List', included: true },
    { label: 'Stock Valuation', included: true },
    { label: 'Batch Information', included: false },
  ];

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
          <Text style={styles.sheetTitle}>Export Stock Report</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
          <View style={styles.exportSummaryBanner}>
            <View style={styles.exportSummaryItem}>
              <Text style={styles.exportSummaryValue}>{itemCount}</Text>
              <Text style={styles.exportSummaryLabel}>Items</Text>
            </View>
            <View style={styles.exportSummaryDivider} />
            <View style={styles.exportSummaryItem}>
              <Text style={styles.exportSummaryValue}>{formatCurrency(totalValue)}</Text>
              <Text style={styles.exportSummaryLabel}>Total Value</Text>
            </View>
          </View>

          <Text style={styles.exportSectionLabel}>Select Format</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            {formats.map(f => (
              <TouchableOpacity
                key={f.key}
                style={[styles.formatCard, selectedFormat === f.key && { borderColor: f.color, backgroundColor: f.color + '10' }]}
                onPress={() => setSelectedFormat(f.key as 'pdf' | 'excel')}
                activeOpacity={0.7}
              >
                <View style={[styles.formatIcon, { backgroundColor: f.color + '20' }]}>
                  <Feather name={f.icon as any} size={22} color={f.color} />
                </View>
                <Text style={[styles.formatLabel, selectedFormat === f.key && { color: f.color }]}>{f.label}</Text>
                <Text style={styles.formatDesc}>{f.desc}</Text>
                {selectedFormat === f.key && (
                  <View style={[styles.formatCheckmark, { backgroundColor: f.color }]}>
                    <Ionicons name="checkmark" size={12} color="#FFF" />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.exportSectionLabel}>Report Includes</Text>
          <View style={styles.reportSectionsList}>
            {reportSections.map((s, i) => (
              <View key={i} style={[styles.reportSectionItem, i === reportSections.length - 1 && { borderBottomWidth: 0 }]}>
                <Ionicons
                  name={s.included ? 'checkmark-circle' : 'ellipse-outline'}
                  size={16}
                  color={s.included ? COLORS.success : COLORS.textMuted}
                />
                <Text style={[styles.reportSectionText, !s.included && { color: COLORS.textMuted }]}>{s.label}</Text>
                {!s.included && <Text style={styles.reportSectionTag}>Pro</Text>}
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.sheetFooter}>
          <TouchableOpacity style={styles.sheetCancelBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.sheetCancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sheetConfirmBtn, { backgroundColor: COLORS.primary, opacity: exporting ? 0.7 : 1 }]}
            onPress={handleExport} activeOpacity={0.8} disabled={exporting}
          >
            {exporting
              ? <Text style={styles.sheetConfirmText}>Generating...</Text>
              : <><Feather name="download" size={18} color="#FFF" /><Text style={styles.sheetConfirmText}>Export Report</Text></>
            }
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════
// VALUATION METHOD MODAL
// ═══════════════════════════════════════════════════════════
const ValuationModal: React.FC<{
  visible: boolean;
  currentMethod: ValuationMethod;
  onClose: () => void;
  onSelect: (method: ValuationMethod) => void;
}> = ({ visible, currentMethod, onClose, onSelect }) => {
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

  const methods: { key: ValuationMethod; title: string; desc: string; example: string }[] = [
    { key: 'FIFO', title: 'FIFO', desc: 'First In, First Out — Oldest stock sold first', example: 'Used in perishables, pharma' },
    { key: 'LIFO', title: 'LIFO', desc: 'Last In, First Out — Newest stock sold first', example: 'Used in raw materials' },
    { key: 'Average', title: 'Weighted Average', desc: 'Average cost of all stock', example: 'Most common in retail' },
  ];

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
            <Text style={styles.sheetTitle}>Stock Valuation Method</Text>
            <Text style={styles.sheetSubtitle}>Select accounting method</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>
        <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 10 }}>
          {methods.map(m => (
            <TouchableOpacity
              key={m.key}
              style={[styles.valuationCard, currentMethod === m.key && { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight }]}
              onPress={() => { onSelect(m.key); onClose(); }}
              activeOpacity={0.7}
            >
              <View style={styles.valuationCardLeft}>
                <View style={[styles.valuationBadge, { backgroundColor: currentMethod === m.key ? COLORS.primary : COLORS.borderLight }]}>
                  <Text style={[styles.valuationBadgeText, { color: currentMethod === m.key ? '#FFF' : COLORS.textSecondary }]}>
                    {m.key}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.valuationTitle, currentMethod === m.key && { color: COLORS.primary }]}>{m.title}</Text>
                  <Text style={styles.valuationDesc}>{m.desc}</Text>
                  <Text style={styles.valuationExample}>{m.example}</Text>
                </View>
              </View>
              {currentMethod === m.key && <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />}
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>
    </Modal>
  );
};

// ═══════════════════════════════════════════════════════════
// BIG STATS CARD
// ═══════════════════════════════════════════════════════════
const BigStatsCard: React.FC<{
  totalValue: number;
  totalItems: number;
  lowStock: number;
  outOfStock: number;
  deadStock: number;
  reorderNeeded: number;
  shouldAnimate: boolean;
}> = ({ totalValue, totalItems, lowStock, outOfStock, deadStock, reorderNeeded, shouldAnimate }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (shouldAnimate) {
      scaleAnim.setValue(0.9); fadeAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]).start();
    }
  }, [shouldAnimate]);

  return (
    <Animated.View style={[styles.bigStatsCard, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      <View style={styles.mainAmountSection}>
        <Text style={styles.mainAmountLabel}>Total Stock Value</Text>
        <Text style={styles.mainAmount}>{formatCurrencyFull(totalValue)}</Text>
        <View style={styles.itemCountBadge}>
          <MaterialCommunityIcons name="package-variant" size={14} color={COLORS.primary} />
          <Text style={styles.itemCountText}>{totalItems} Items</Text>
        </View>
      </View>
      <View style={styles.statsDivider} />
      <View style={styles.subStatsGrid}>
        <View style={styles.subStatGridItem}>
          <View style={[styles.subStatIcon, { backgroundColor: COLORS.warningLight }]}>
            <Ionicons name="alert-circle" size={16} color={COLORS.warning} />
          </View>
          <Text style={[styles.subStatAmount, { color: COLORS.warning }]}>{lowStock}</Text>
          <Text style={styles.subStatLabel}>Low Stock</Text>
        </View>
        <View style={styles.subStatGridDivider} />
        <View style={styles.subStatGridItem}>
          <View style={[styles.subStatIcon, { backgroundColor: COLORS.errorLight }]}>
            <Ionicons name="close-circle" size={16} color={COLORS.error} />
          </View>
          <Text style={[styles.subStatAmount, { color: COLORS.error }]}>{outOfStock}</Text>
          <Text style={styles.subStatLabel}>Out of Stock</Text>
        </View>
        <View style={styles.subStatGridDivider} />
        <View style={styles.subStatGridItem}>
          <View style={[styles.subStatIcon, { backgroundColor: COLORS.orangeLight }]}>
            <Ionicons name="time" size={16} color={COLORS.orange} />
          </View>
          <Text style={[styles.subStatAmount, { color: COLORS.orange }]}>{deadStock}</Text>
          <Text style={styles.subStatLabel}>Dead Stock</Text>
        </View>
        <View style={styles.subStatGridDivider} />
        <View style={styles.subStatGridItem}>
          <View style={[styles.subStatIcon, { backgroundColor: COLORS.infoLight }]}>
            <Ionicons name="refresh" size={16} color={COLORS.info} />
          </View>
          <Text style={[styles.subStatAmount, { color: COLORS.info }]}>{reorderNeeded}</Text>
          <Text style={styles.subStatLabel}>Reorder</Text>
        </View>
      </View>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════
// CATEGORY VIEW
// ═══════════════════════════════════════════════════════════
const CategoryView: React.FC<{
  items: StockItem[];
  onCategoryPress: (cat: string) => void;
}> = ({ items, onCategoryPress }) => {
  const categoryMap = useMemo(() => {
    const map: Record<string, { count: number; value: number; lowCount: number; items: StockItem[] }> = {};
    items.filter(i => i.type === 'goods').forEach(item => {
      if (!map[item.category]) map[item.category] = { count: 0, value: 0, lowCount: 0, items: [] };
      map[item.category].count++;
      map[item.category].value += item.stock * item.salePrice;
      map[item.category].items.push(item);
      if (item.stock <= item.lowStockAlert) map[item.category].lowCount++;
    });
    return map;
  }, [items]);

  const CATEGORY_COLORS: Record<string, string> = {
    'Medicine': '#EF4444', 'Electronics': '#3B82F6', 'Clothing': '#8B5CF6',
    'Automotive': '#F97316', 'Stationery': '#10B981', 'IT Services': '#4F46E5',
  };

  return (
    <View style={styles.categorySection}>
      <Text style={styles.categorySectionTitle}>Category-wise Stock</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
        {Object.entries(categoryMap).map(([cat, data]) => {
          const color = CATEGORY_COLORS[cat] || COLORS.primary;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryCard, { borderTopColor: color }]}
              onPress={() => onCategoryPress(cat)}
              activeOpacity={0.7}
            >
              <Text style={[styles.categoryCardName, { color }]}>{cat}</Text>
              <Text style={styles.categoryCardCount}>{data.count} items</Text>
              <Text style={styles.categoryCardValue}>{formatCurrency(data.value)}</Text>
              {data.lowCount > 0 && (
                <View style={styles.categoryCardAlert}>
                  <Ionicons name="alert-circle" size={10} color={COLORS.warning} />
                  <Text style={styles.categoryCardAlertText}>{data.lowCount} low</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════
// STATUS FILTERS
// ═══════════════════════════════════════════════════════════
const StatusFilters: React.FC<{
  activeFilter: string;
  counts: { all: number; inStock: number; lowStock: number; outOfStock: number; services: number; deadStock: number; reorder: number };
  onFilterChange: (filter: string) => void;
}> = ({ activeFilter, counts, onFilterChange }) => {
  const filters = [
    { key: 'all', label: 'All', count: counts.all, color: COLORS.primary, icon: 'grid' },
    { key: 'inStock', label: 'In Stock', count: counts.inStock, color: COLORS.success, icon: 'checkmark-circle' },
    { key: 'lowStock', label: 'Low', count: counts.lowStock, color: COLORS.warning, icon: 'alert-circle' },
    { key: 'outOfStock', label: 'Out', count: counts.outOfStock, color: COLORS.error, icon: 'close-circle' },
    { key: 'deadStock', label: 'Dead Stock', count: counts.deadStock, color: COLORS.orange, icon: 'time' },
    { key: 'reorder', label: 'Reorder', count: counts.reorder, color: COLORS.info, icon: 'refresh' },
    { key: 'services', label: 'Services', count: counts.services, color: COLORS.purple, icon: 'briefcase' },
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScrollContent}>
      {filters.map((filter) => {
        const isActive = activeFilter === filter.key;
        return (
          <TouchableOpacity
            key={filter.key}
            style={[styles.filterTab, isActive && { backgroundColor: filter.color, borderColor: filter.color }]}
            onPress={() => onFilterChange(filter.key)}
            activeOpacity={0.7}
          >
            <Ionicons name={filter.icon as any} size={13} color={isActive ? '#FFF' : COLORS.textSecondary} />
            <Text style={[styles.filterTabLabel, isActive && { color: '#FFF' }]}>{filter.label}</Text>
            <View style={[styles.filterTabBadge, isActive && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
              <Text style={[styles.filterTabCount, isActive && { color: '#FFF' }]}>{filter.count}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

// ═══════════════════════════════════════════════════════════
// REORDER ALERT BANNER
// ═══════════════════════════════════════════════════════════
const ReorderAlertBanner: React.FC<{ items: StockItem[]; onPress: () => void }> = ({ items, onPress }) => {
  const reorderItems = items.filter(i => i.type === 'goods' && i.reorderLevel && i.stock <= i.reorderLevel);
  if (reorderItems.length === 0) return null;

  return (
    <TouchableOpacity style={styles.reorderBanner} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.reorderBannerLeft}>
        <View style={styles.reorderBannerIcon}>
          <Ionicons name="notifications" size={18} color={COLORS.info} />
        </View>
        <View>
          <Text style={styles.reorderBannerTitle}>Reorder Alert</Text>
          <Text style={styles.reorderBannerDesc}>
            {reorderItems.length} item{reorderItems.length > 1 ? 's' : ''} need reordering: {reorderItems.map(i => i.name).slice(0, 2).join(', ')}{reorderItems.length > 2 ? '...' : ''}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.info} />
    </TouchableOpacity>
  );
};

// ═══════════════════════════════════════════════════════════
// DEAD STOCK BANNER
// ═══════════════════════════════════════════════════════════
const DeadStockBanner: React.FC<{ items: StockItem[]; onPress: () => void }> = ({ items, onPress }) => {
  const dead = items.filter(isDeadStock);
  if (dead.length === 0) return null;

  return (
    <TouchableOpacity style={styles.deadStockBanner} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.reorderBannerLeft}>
        <View style={[styles.reorderBannerIcon, { backgroundColor: COLORS.orangeLight }]}>
          <Ionicons name="time" size={18} color={COLORS.orange} />
        </View>
        <View>
          <Text style={[styles.reorderBannerTitle, { color: COLORS.orange }]}>Dead Stock Alert</Text>
          <Text style={styles.reorderBannerDesc}>
            {dead.length} item{dead.length > 1 ? 's' : ''} not sold in 90+ days
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.orange} />
    </TouchableOpacity>
  );
};

// ═══════════════════════════════════════════════════════════
// STOCK ITEM CARD (Simplified - NO QUICK ACTIONS)
// ═══════════════════════════════════════════════════════════
const StockItemCard: React.FC<{
  item: StockItem;
  onPress: () => void;
  index: number;
  animationKey: number;
}> = ({ item, onPress, index, animationKey }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: Math.min(index * 50, 400), useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, delay: Math.min(index * 50, 400), useNativeDriver: true }),
    ]).start();
  }, [animationKey]);

  const getStockStatus = () => {
    if (item.type === 'service') return { status: 'service' as const, label: 'Service', color: COLORS.purple, bg: COLORS.purpleLight, icon: 'briefcase' };
    if (item.stock === 0) return { status: 'out' as const, label: 'Out', color: COLORS.error, bg: COLORS.errorLight, icon: 'close-circle' };
    if (item.stock <= item.lowStockAlert) return { status: 'low' as const, label: 'Low', color: COLORS.warning, bg: COLORS.warningLight, icon: 'alert-circle' };
    return { status: 'ok' as const, label: 'In Stock', color: COLORS.success, bg: COLORS.successLight, icon: 'checkmark-circle' };
  };

  const status = getStockStatus();
  const stockValue = item.stock * item.salePrice;
  const initials = item.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  const dead = isDeadStock(item);
  const expiringBatches = getExpiringBatches(item.batches);
  const needsReorder = item.reorderLevel && item.stock <= item.reorderLevel;

  const cardBorderColor = item.type === 'goods'
    ? item.stock === 0 ? COLORS.error
    : item.stock <= item.lowStockAlert ? COLORS.warning
    : dead ? COLORS.orange
    : COLORS.success
    : COLORS.purple;

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.itemCard, { borderLeftWidth: 3, borderLeftColor: cardBorderColor }]}
        onPress={onPress}
        onPressIn={() => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
        activeOpacity={1}
      >
        <View style={styles.itemHeader}>
          <View style={[styles.itemAvatar, { backgroundColor: cardBorderColor }]}>
            <Text style={styles.itemAvatarText}>{initials}</Text>
          </View>
          <View style={styles.itemInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
              {dead && <Ionicons name="time" size={13} color={COLORS.orange} />}
              {expiringBatches.length > 0 && <Ionicons name="warning" size={13} color={COLORS.warning} />}
              {needsReorder && <Ionicons name="refresh" size={13} color={COLORS.info} />}
            </View>
            <View style={styles.itemMeta}>
              {item.sku && <><Text style={styles.itemSku}>{item.sku}</Text><View style={styles.metaDot} /></>}
              <Text style={styles.itemCategory}>{item.category}</Text>
              {item.barcode && <><View style={styles.metaDot} /><MaterialCommunityIcons name="barcode" size={12} color={COLORS.textMuted} /></>}
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Ionicons name={status.icon as any} size={13} color={status.color} />
            <Text style={[styles.statusLabel, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        {item.valuationMethod && item.type === 'goods' && (
          <View style={styles.valuationPill}>
            <Text style={styles.valuationPillText}>{item.valuationMethod}</Text>
          </View>
        )}

        {dead && (
          <View style={[styles.warningRow, { backgroundColor: COLORS.orangeLight }]}>
            <Ionicons name="time" size={13} color={COLORS.orange} />
            <Text style={[styles.warningRowText, { color: COLORS.orange }]}>
              Dead Stock — Not sold in {getDaysSince(item.lastSoldAt)} days
            </Text>
          </View>
        )}
        {needsReorder && !dead && (
          <View style={[styles.warningRow, { backgroundColor: COLORS.infoLight }]}>
            <Ionicons name="refresh" size={13} color={COLORS.info} />
            <Text style={[styles.warningRowText, { color: COLORS.info }]}>
              Reorder needed — Stock at {item.stock} (Level: {item.reorderLevel})
            </Text>
          </View>
        )}
        {expiringBatches.length > 0 && (
          <View style={[styles.warningRow, { backgroundColor: COLORS.warningLight }]}>
            <Ionicons name="warning" size={13} color={COLORS.warning} />
            <Text style={[styles.warningRowText, { color: COLORS.warning }]}>
              {expiringBatches.length} batch{expiringBatches.length > 1 ? 'es' : ''} expiring soon
            </Text>
          </View>
        )}

        {/* Stock section */}
        <View style={styles.stockSection}>
          <View style={styles.stockRow}>
            {item.type === 'goods' ? (
              <>
                <View style={styles.stockGroup}>
                  <Text style={styles.stockLabel}>Current Stock</Text>
                  <View style={styles.stockValueRow}>
                    <Text style={[styles.stockValue, {
                      color: item.stock === 0 ? COLORS.error : item.stock <= item.lowStockAlert ? COLORS.warning : COLORS.text
                    }]}>{item.stock}</Text>
                    <Text style={styles.stockUnit}>{item.unit}</Text>
                  </View>
                </View>
                <View style={styles.stockDivider} />
                <View style={styles.stockGroup}>
                  <Text style={styles.stockLabel}>Alert Level</Text>
                  <View style={styles.stockValueRow}>
                    <Text style={[styles.stockValue, { color: COLORS.textSecondary }]}>{item.lowStockAlert}</Text>
                    <Text style={styles.stockUnit}>{item.unit}</Text>
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.stockGroup}>
                <Text style={styles.stockLabel}>Service Rate</Text>
                <View style={styles.stockValueRow}>
                  <Text style={styles.stockValue}>{formatCurrency(item.salePrice)}</Text>
                  <Text style={styles.stockUnit}>/{item.unit}</Text>
                </View>
              </View>
            )}
            <View style={styles.valueSection}>
              <Text style={styles.valueLabel}>{item.type === 'goods' ? 'Value' : 'Rate'}</Text>
              <Text style={styles.valueAmount}>
                {item.type === 'goods' ? formatCurrency(stockValue) : formatCurrency(item.salePrice)}
              </Text>
            </View>
          </View>
        </View>

        {/* Tap to view - visual hint */}
        <View style={styles.tapToViewHint}>
          <Ionicons name="eye-outline" size={14} color={COLORS.primary} />
          <Text style={styles.tapToViewText}>Tap to view details</Text>
          <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════
// EMPTY STATE
// ═══════════════════════════════════════════════════════════
const EmptyState: React.FC<{ onAction: () => void; shouldAnimate: boolean }> = ({ onAction, shouldAnimate }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (shouldAnimate) {
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 40, friction: 7, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]).start();
    }
  }, [shouldAnimate]);
  return (
    <Animated.View style={[styles.emptyState, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      <View style={styles.emptyIconBg}>
        <MaterialCommunityIcons name="package-variant-closed" size={48} color={COLORS.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>No Items Yet</Text>
      <Text style={styles.emptyDesc}>Start adding items to track inventory and manage stock levels</Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={onAction} activeOpacity={0.8}>
        <Ionicons name="add" size={20} color="#FFF" />
        <Text style={styles.emptyBtnText}>Add First Item</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════
// FAB
// ═══════════════════════════════════════════════════════════
const AnimatedFAB: React.FC<{ onPress: () => void; bottom: number; shouldAnimate: boolean }> = ({ onPress, bottom, shouldAnimate }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (shouldAnimate) {
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 5, delay: 300, useNativeDriver: true }).start();
    }
  }, [shouldAnimate]);
  return (
    <Animated.View style={[styles.fab, { bottom, transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }} onPress={onPress} activeOpacity={0.9}>
        <Ionicons name="add" size={28} color="#FFF" />
      </TouchableOpacity>
    </Animated.View>
  );
};

// ═══════════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════════
export default function StockListScreen() {
  const navigation = useNavigation<RootStackNav>();
  const insets = useSafeAreaInsets();
  const searchInputRef = useRef<TextInput>(null);

  // ✅ ALL HOOKS FIRST
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [items, setItems] = useState<StockItem[]>(MOCK_ITEMS);
  const [animationKey, setAnimationKey] = useState(1);
  const [globalValuation, setGlobalValuation] = useState<ValuationMethod>('Average');
  const [scannerVisible, setScannerVisible] = useState(false);
  const [exportVisible, setExportVisible] = useState(false);
  const [valuationVisible, setValuationVisible] = useState(false);

  const loadItems = useCallback(() => {
    setItems(MOCK_ITEMS);
    setAnimationKey(prev => prev + 1);
  }, []);

  useFocusEffect(useCallback(() => { loadItems(); }, [loadItems]));

  const stats = useMemo(() => {
    const goods = items.filter(i => i.type === 'goods');
    const services = items.filter(i => i.type === 'service');
    return {
      totalItems: items.length,
      lowStock: goods.filter(i => i.stock <= i.lowStockAlert && i.stock > 0).length,
      outOfStock: goods.filter(i => i.stock === 0).length,
      inStock: goods.filter(i => i.stock > i.lowStockAlert).length,
      deadStock: goods.filter(isDeadStock).length,
      reorder: goods.filter(i => i.reorderLevel && i.stock <= i.reorderLevel).length,
      totalValue: goods.reduce((s, i) => s + i.stock * i.salePrice, 0),
      services: services.length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    let result = [...items];

    if (selectedCategory) result = result.filter(i => i.category === selectedCategory);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.sku?.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.barcode?.includes(q)
      );
    }

    if (activeFilter === 'inStock') result = result.filter(i => i.type === 'goods' && i.stock > i.lowStockAlert);
    else if (activeFilter === 'lowStock') result = result.filter(i => i.type === 'goods' && i.stock <= i.lowStockAlert && i.stock > 0);
    else if (activeFilter === 'outOfStock') result = result.filter(i => i.type === 'goods' && i.stock === 0);
    else if (activeFilter === 'deadStock') result = result.filter(isDeadStock);
    else if (activeFilter === 'reorder') result = result.filter(i => i.type === 'goods' && i.reorderLevel && i.stock <= i.reorderLevel);
    else if (activeFilter === 'services') result = result.filter(i => i.type === 'service');

    result.sort((a, b) => {
      if (a.type === 'service' && b.type === 'goods') return 1;
      if (a.type === 'goods' && b.type === 'service') return -1;
      if (a.type === 'goods' && b.type === 'goods') {
        if (a.stock === 0 && b.stock !== 0) return -1;
        if (b.stock === 0 && a.stock !== 0) return 1;
        if (a.stock <= a.lowStockAlert && b.stock > b.lowStockAlert) return -1;
        if (b.stock <= b.lowStockAlert && a.stock > a.lowStockAlert) return 1;
      }
      return a.name.localeCompare(b.name);
    });
    return result;
  }, [items, searchQuery, activeFilter, selectedCategory]);

  const handleBarcodeScan = useCallback((barcode: string) => {
    const found = items.find(i => i.barcode === barcode);
    if (found) {
      navigation.navigate('StockDetail' as never, { item: found } as never);
      Alert.alert('Item Found', `Found: ${found.name}`);
    } else {
      Alert.alert('Not Found', `No item with barcode ${barcode}. Add it as a new item?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add Item', onPress: () => navigation.navigate('AddItem' as never) },
      ]);
    }
  }, [items, navigation]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadItems();
    setTimeout(() => setRefreshing(false), 600);
  }, [loadItems]);

  const renderHeader = () => (
    <View>
      <View style={styles.pageTitleSection}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={styles.pageTitle}>Stock & Inventory</Text>
            <Text style={styles.pageSubtitle}>
              {stats.totalItems} items · {formatCurrency(stats.totalValue)} total value
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => setScannerVisible(true)} activeOpacity={0.7}>
              <MaterialCommunityIcons name="barcode-scan" size={20} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => setExportVisible(true)} activeOpacity={0.7}>
              <Feather name="download" size={18} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => setValuationVisible(true)} activeOpacity={0.7}>
              <Ionicons name="calculator-outline" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <BigStatsCard
        totalValue={stats.totalValue}
        totalItems={stats.totalItems}
        lowStock={stats.lowStock}
        outOfStock={stats.outOfStock}
        deadStock={stats.deadStock}
        reorderNeeded={stats.reorder}
        shouldAnimate={animationKey > 0}
      />

      <ReorderAlertBanner items={items} onPress={() => setActiveFilter('reorder')} />
      <DeadStockBanner items={items} onPress={() => setActiveFilter('deadStock')} />

      <CategoryView items={items} onCategoryPress={cat => {
        setSelectedCategory(prev => prev === cat ? null : cat);
        setActiveFilter('all');
      }} />
      {selectedCategory && (
        <TouchableOpacity style={styles.clearCategoryBtn} onPress={() => setSelectedCategory(null)}>
          <Ionicons name="close-circle" size={16} color={COLORS.primary} />
          <Text style={styles.clearCategoryText}>Clear: {selectedCategory}</Text>
        </TouchableOpacity>
      )}

      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textMuted} />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search name, SKU, barcode, category..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0
            ? <TouchableOpacity onPress={() => setSearchQuery('')}><Ionicons name="close-circle" size={20} color={COLORS.textMuted} /></TouchableOpacity>
            : <TouchableOpacity onPress={() => setScannerVisible(true)}><MaterialCommunityIcons name="barcode-scan" size={20} color={COLORS.textMuted} /></TouchableOpacity>
          }
        </View>
      </View>

      <StatusFilters
        activeFilter={activeFilter}
        counts={{ all: items.length, inStock: stats.inStock, lowStock: stats.lowStock, outOfStock: stats.outOfStock, services: stats.services, deadStock: stats.deadStock, reorder: stats.reorder }}
        onFilterChange={setActiveFilter}
      />

      <TouchableOpacity style={styles.valuationGlobalBadge} onPress={() => setValuationVisible(true)} activeOpacity={0.7}>
        <Ionicons name="calculator-outline" size={14} color={COLORS.primary} />
        <Text style={styles.valuationGlobalText}>Global Valuation: {globalValuation}</Text>
        <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
      </TouchableOpacity>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {activeFilter === 'all' ? 'All Items'
            : activeFilter === 'inStock' ? 'In Stock'
            : activeFilter === 'lowStock' ? 'Low Stock'
            : activeFilter === 'outOfStock' ? 'Out of Stock'
            : activeFilter === 'deadStock' ? 'Dead Stock'
            : activeFilter === 'reorder' ? 'Needs Reorder'
            : 'Services'}
        </Text>
        <Text style={styles.sectionCount}>{filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      <Header onSearchPress={() => searchInputRef.current?.focus()} onNotificationPress={() => { }} />

      <FlatList
        data={filteredItems}
        keyExtractor={item => item.id}
        renderItem={({ item, index }) => (
          <StockItemCard
            item={item}
            onPress={() => navigation.navigate('StockDetail' as never, { item } as never)}
            index={index}
            animationKey={animationKey}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<EmptyState onAction={() => navigation.navigate('AddItem' as never)} shouldAnimate={animationKey > 0} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />}
      />

      <AnimatedFAB onPress={() => navigation.navigate('AddItem' as never)} bottom={insets.bottom + 80} shouldAnimate={animationKey > 0} />

      <BarcodeScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScan={handleBarcodeScan}
      />

      <ExportModal
        visible={exportVisible}
        onClose={() => setExportVisible(false)}
        itemCount={filteredItems.length}
        totalValue={stats.totalValue}
      />

      <ValuationModal
        visible={valuationVisible}
        currentMethod={globalValuation}
        onClose={() => setValuationVisible(false)}
        onSelect={setGlobalValuation}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  listContent: { padding: 16, paddingBottom: 120 },

  pageTitleSection: { marginBottom: 20 },
  pageTitle: { fontSize: 32, fontWeight: '800', color: COLORS.text, marginBottom: 4, letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },

  headerIconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },

  bigStatsCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 12, ...SHADOWS.medium, borderWidth: 1, borderColor: COLORS.borderLight },
  mainAmountSection: { alignItems: 'center', paddingBottom: 16 },
  mainAmountLabel: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 6 },
  mainAmount: { fontSize: 32, fontWeight: '800', color: COLORS.text, letterSpacing: -0.5 },
  itemCountBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 10, gap: 6 },
  itemCountText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  statsDivider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: 16 },
  subStatsGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  subStatGridItem: { alignItems: 'center', gap: 6 },
  subStatGridDivider: { width: 1, backgroundColor: COLORS.borderLight },
  subStatIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  subStatAmount: { fontSize: 20, fontWeight: '800' },
  subStatLabel: { fontSize: 10, color: COLORS.textSecondary, textAlign: 'center' },

  reorderBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.infoLight, borderRadius: 14, padding: 14, marginBottom: 8, gap: 10 },
  deadStockBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.orangeLight, borderRadius: 14, padding: 14, marginBottom: 8, gap: 10 },
  reorderBannerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  reorderBannerIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.infoLight, alignItems: 'center', justifyContent: 'center' },
  reorderBannerTitle: { fontSize: 13, fontWeight: '700', color: COLORS.info, marginBottom: 2 },
  reorderBannerDesc: { fontSize: 12, color: COLORS.textSecondary },

  categorySection: { marginBottom: 16 },
  categorySectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  categoryCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 14, width: 120, borderTopWidth: 3, ...SHADOWS.small },
  categoryCardName: { fontSize: 13, fontWeight: '700', marginBottom: 4 },
  categoryCardCount: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 2 },
  categoryCardValue: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  categoryCardAlert: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  categoryCardAlertText: { fontSize: 10, color: COLORS.warning, fontWeight: '600' },

  clearCategoryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 12 },
  clearCategoryText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },

  valuationGlobalBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, marginBottom: 12 },
  valuationGlobalText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },

  searchSection: { marginBottom: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, paddingHorizontal: 14, height: 48, gap: 10, borderWidth: 1, borderColor: COLORS.border },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },

  filtersScrollContent: { paddingBottom: 8, gap: 8 },
  filterTab: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 22, backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.border, gap: 5 },
  filterTabLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  filterTabBadge: { backgroundColor: COLORS.borderLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  filterTabCount: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  sectionCount: { fontSize: 13, fontWeight: '500', color: COLORS.textMuted },

  // Item Card (NO quick actions)
  itemCard: { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, ...SHADOWS.small, borderWidth: 1, borderColor: COLORS.borderLight },
  itemHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  itemAvatar: { width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  itemAvatarText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  itemMeta: { flexDirection: 'row', alignItems: 'center' },
  itemSku: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: COLORS.border, marginHorizontal: 6 },
  itemCategory: { fontSize: 12, color: COLORS.textSecondary },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, gap: 4 },
  statusLabel: { fontSize: 11, fontWeight: '600' },

  valuationPill: { alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginBottom: 8 },
  valuationPillText: { fontSize: 10, fontWeight: '700', color: COLORS.primary },

  warningRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 8, marginBottom: 8, gap: 6 },
  warningRowText: { fontSize: 12, fontWeight: '600', flex: 1 },

  stockSection: { backgroundColor: COLORS.surface, borderRadius: 12, padding: 14, marginBottom: 10 },
  stockRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  stockGroup: { alignItems: 'flex-start' },
  stockLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 3 },
  stockValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  stockValue: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  stockUnit: { fontSize: 11, color: COLORS.textMuted },
  stockDivider: { width: 1, height: 36, backgroundColor: COLORS.border, marginHorizontal: 10 },
  valueSection: { alignItems: 'flex-end' },
  valueLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 3 },
  valueAmount: { fontSize: 15, fontWeight: '700', color: COLORS.text },

  // Tap to view hint
  tapToViewHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.borderLight, gap: 6 },
  tapToViewText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },

  emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 40 },
  emptyIconBg: { width: 100, height: 100, borderRadius: 30, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, gap: 8 },
  emptyBtnText: { fontSize: 16, fontWeight: '600', color: '#FFF' },

  fab: { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 18, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 10 },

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

  // Barcode Scanner
  scannerContainer: { flex: 1 },
  scannerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  scannerCloseBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  scannerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  scannerViewfinder: { alignItems: 'center', paddingVertical: 24 },
  scannerFrame: { width: 240, height: 240, position: 'relative', overflow: 'hidden' },
  scannerCorner: { position: 'absolute', width: 30, height: 30, borderColor: COLORS.primary, borderWidth: 3 },
  scanLine: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: COLORS.primary, opacity: 0.8 },
  scannerHint: { color: 'rgba(255,255,255,0.6)', fontSize: 14, marginTop: 16 },
  scannerQuickItems: { paddingHorizontal: 20 },
  scannerQuickTitle: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 10 },
  scannerQuickItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 14, marginBottom: 8, gap: 12 },
  scannerQuickCode: { flex: 1, color: '#FFF', fontSize: 14, fontWeight: '500' },
  scannerManual: { flexDirection: 'row', margin: 20, gap: 10 },
  scannerManualInput: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: '#FFF', fontSize: 14 },
  scannerManualBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' },
  scannerManualBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },

  // Export
  exportSummaryBanner: { flexDirection: 'row', backgroundColor: COLORS.primaryLight, borderRadius: 14, padding: 16, marginBottom: 20 },
  exportSummaryItem: { flex: 1, alignItems: 'center' },
  exportSummaryValue: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  exportSummaryLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  exportSummaryDivider: { width: 1, backgroundColor: COLORS.border, marginHorizontal: 10 },
  exportSectionLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  formatCard: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, borderWidth: 2, borderColor: COLORS.borderLight, alignItems: 'center', gap: 8, position: 'relative' },
  formatIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  formatLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  formatDesc: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
  formatCheckmark: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  reportSectionsList: { backgroundColor: COLORS.surface, borderRadius: 14, overflow: 'hidden' },
  reportSectionItem: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  reportSectionText: { flex: 1, fontSize: 14, fontWeight: '500', color: COLORS.text },
  reportSectionTag: { fontSize: 10, fontWeight: '700', color: COLORS.primary, backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },

  // Valuation Modal
  valuationCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, borderWidth: 2, borderColor: COLORS.borderLight },
  valuationCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  valuationBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  valuationBadgeText: { fontSize: 13, fontWeight: '700' },
  valuationTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  valuationDesc: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  valuationExample: { fontSize: 11, color: COLORS.textMuted, fontStyle: 'italic' },
});