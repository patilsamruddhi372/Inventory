import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Text,
  Alert,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  TextInput,
  Vibration,
  Modal as RNModal,
  SafeAreaView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  Feather,
  MaterialCommunityIcons,
  Ionicons,
  MaterialIcons,
} from '@expo/vector-icons';
import { Modal } from '../components/common/Modal';
import type { InvoiceItem, Party, Item } from '../types';
import { addPurchase } from './PurchaseListScreen';
import type { Purchase } from './PurchaseListScreen';
import MLKitInvoiceScanner, {
  ScannedPOData,
  ScannedLineItem,
} from '../utils/mlKitInvoiceScanner';

const { width: SW, height: SH } = Dimensions.get('window');

const C = {
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
  primaryDark: '#3730A3',
  success: '#059669',
  successLight: '#ECFDF5',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textTertiary: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  divider: '#F1F5F9',
  overlay: 'rgba(15, 23, 42, 0.55)',
};

const R = { sm: 8, md: 12, lg: 16, xl: 20 };

const getImageMediaTypes = (): any => {
  const p: any = ImagePicker;
  if (p?.MediaType?.Image) return [p.MediaType.Image];
  if (p?.MediaType?.Images) return [p.MediaType.Images];
  return p.MediaTypeOptions.Images;
};

const fmt = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const genPurchaseNo = () => {
  const r = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `PUR-${new Date().getFullYear()}-${r}`;
};

const today = () => new Date().toISOString().split('T')[0];

const fmtDate = (s: string) => {
  try {
    return new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return s;
  }
};

const nGstin = (g: string) => (g || '').replace(/\s+/g, '').toUpperCase();
const nName = (s: string) =>
  (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();

const pickCamera = async (): Promise<string | null> => {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') { Alert.alert('Permission Required', 'Camera access is needed.'); return null; }
  const r = await ImagePicker.launchCameraAsync({ mediaTypes: getImageMediaTypes(), allowsEditing: false, quality: 1 });
  return r.canceled || !r.assets?.[0] ? null : r.assets[0].uri;
};

const pickGallery = async (): Promise<string | null> => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') { Alert.alert('Permission Required', 'Gallery access is needed.'); return null; }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: getImageMediaTypes(), allowsEditing: false, quality: 1 });
  return r.canceled || !r.assets?.[0] ? null : r.assets[0].uri;
};

const SUPPLIERS: Party[] = [
  { id: '1', name: 'Global Suppliers', type: 'supplier', gstin: '24AABCU9603R1ZO', balance: 15200, createdAt: '' },
  { id: '2', name: 'Prime Distributors', type: 'supplier', gstin: '27AABCU9603R1ZP', balance: 8500, createdAt: '' },
  { id: '3', name: 'Metro Wholesale', type: 'supplier', gstin: '29AABCU9603R1ZQ', balance: 0, createdAt: '' },
  { id: '4', name: 'Star Enterprises', type: 'supplier', gstin: '07AABCU9603R1ZR', balance: 32000, createdAt: '' },
  { id: '5', name: 'Apex Trading Co.', type: 'supplier', gstin: '33AABCU9603R1ZS', balance: 4500, createdAt: '' },
];

const ITEMS: Item[] = [
  { id: '1', name: 'Product A', unit: 'Pcs', salePrice: 1000, purchasePrice: 800, gstRate: 18, stock: 50, createdAt: '' },
  { id: '2', name: 'Product B', unit: 'Kg', salePrice: 500, purchasePrice: 400, gstRate: 12, stock: 100, createdAt: '' },
  { id: '3', name: 'Product C', unit: 'Box', salePrice: 1500, purchasePrice: 1200, gstRate: 18, stock: 25, createdAt: '' },
  { id: '4', name: 'Product D', unit: 'Ltr', salePrice: 250, purchasePrice: 200, gstRate: 5, stock: 200, createdAt: '' },
  { id: '5', name: 'Product E', unit: 'Pcs', salePrice: 3000, purchasePrice: 2400, gstRate: 18, stock: 15, createdAt: '' },
  { id: '6', name: 'Product F', unit: 'Kg', salePrice: 800, purchasePrice: 650, gstRate: 12, stock: 80, createdAt: '' },
];

function matchSupplier(d: ScannedPOData): Party | null {
  if (d.gstin) {
    const g = nGstin(d.gstin);
    const m = SUPPLIERS.find((s) => nGstin(s.gstin || '') === g);
    if (m) return m;
  }
  if (d.supplierName) {
    const q = nName(d.supplierName);
    let best: { s: Party; sc: number } | null = null;
    for (const s of SUPPLIERS) {
      const A = new Set(nName(s.name).split(' ').filter(Boolean));
      const B = new Set(q.split(' ').filter(Boolean));
      if (!A.size || !B.size) continue;
      let inter = 0;
      A.forEach((t) => B.has(t) && inter++);
      const sc = inter / Math.max(A.size, B.size);
      if (!best || sc > best.sc) best = { s, sc };
    }
    if (best && best.sc >= 0.45) return best.s;
  }
  return null;
}

function toInvoiceItems(items: ScannedLineItem[], inter: boolean): InvoiceItem[] {
  return items.map((si, i) => {
    const base = si.matchedItem;
    const gst = base?.gstRate ?? 18;
    const unit = si.unit || base?.unit || 'Pcs';
    const qty = Number(si.quantity) || 1;
    const rate = Number(si.rate) || 0;
    const total = Number(si.amount) > 0 ? Number(si.amount) : qty * rate;
    return {
      id: `scan-${Date.now()}-${i}`,
      itemId: base?.id || `new-${Date.now()}-${i}`,
      itemName: base?.name || si.name,
      quantity: qty, unit, rate,
      discount: 0, discountType: 'amount',
      gstRate: gst,
      cgst: inter ? 0 : (total * gst) / 200,
      sgst: inter ? 0 : (total * gst) / 200,
      igst: inter ? (total * gst) / 100 : 0,
      total, taxableAmount: total,
    };
  });
}

// ═══════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════

const Badge: React.FC<{ label: string; color: string; bg: string; icon?: string }> = ({ label, color, bg, icon }) => (
  <View style={[styles.badge, { backgroundColor: bg }]}>
    {icon === 'check' && <Feather name="check-circle" size={11} color={color} style={{ marginRight: 4 }} />}
    {icon === 'scan' && <MaterialCommunityIcons name="line-scan" size={11} color={color} style={{ marginRight: 4 }} />}
    <Text style={[styles.badgeText, { color }]}>{label}</Text>
  </View>
);

const SectionHead: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: { label: string; icon?: React.ReactNode; onPress: () => void };
}> = ({ icon, title, subtitle, action }) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionHeaderLeft}>
      <View style={styles.sectionIconWrap}>{icon}</View>
      <View>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
    {action && (
      <TouchableOpacity onPress={action.onPress} style={styles.sectionAction} activeOpacity={0.7}>
        {action.icon}
        <Text style={styles.sectionActionText}>{action.label}</Text>
      </TouchableOpacity>
    )}
  </View>
);

const ScanOption: React.FC<{
  icon: React.ReactNode; title: string; subtitle: string; onPress: () => void; disabled?: boolean;
}> = ({ icon, title, subtitle, onPress, disabled }) => {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.scanCard, disabled && { opacity: 0.5 }]}
        onPress={onPress}
        onPressIn={() => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
        activeOpacity={0.9} disabled={disabled}
      >
        <View style={styles.scanCardIcon}>{icon}</View>
        <View style={styles.scanCardBody}>
          <Text style={styles.scanCardTitle}>{title}</Text>
          <Text style={styles.scanCardSub}>{subtitle}</Text>
        </View>
        <View style={styles.scanCardArrow}>
          <Feather name="chevron-right" size={18} color={C.textTertiary} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ItemRow: React.FC<{
  item: InvoiceItem; index: number;
  onUpdate: (id: string, u: Partial<InvoiceItem>) => void;
  onDelete: (id: string) => void;
  editing: boolean; onEditToggle: (id: string | null) => void;
}> = ({ item, index, onUpdate, onDelete, editing, onEditToggle }) => {
  const slide = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slide, { toValue: 1, duration: 300, delay: index * 60, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 350, delay: index * 60, useNativeDriver: true }),
    ]).start();
  }, []);

  const confirmDelete = () => {
    Vibration.vibrate(50);
    Alert.alert('Remove Item', `Remove "${item.itemName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => onDelete(item.id) },
    ]);
  };

  return (
    <Animated.View style={{
      opacity: fade,
      transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
    }}>
      <View style={styles.itemRow}>
        <View style={styles.itemRowHeader}>
          <View style={styles.itemIndex}>
            <Text style={styles.itemIndexText}>{index + 1}</Text>
          </View>
          <View style={styles.itemNameWrap}>
            <Text style={styles.itemName} numberOfLines={1}>{item.itemName}</Text>
            <Text style={styles.itemMeta}>GST {item.gstRate}% · {item.unit}</Text>
          </View>
          <View style={styles.itemActions}>
            <TouchableOpacity
              onPress={() => onEditToggle(editing ? null : item.id)}
              style={[styles.itemBtn, editing && styles.itemBtnActive]} activeOpacity={0.7}
            >
              <Feather name={editing ? 'check' : 'edit-2'} size={14} color={editing ? C.primary : C.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={confirmDelete} style={styles.itemDeleteBtn} activeOpacity={0.7}>
              <Feather name="trash-2" size={14} color={C.danger} />
            </TouchableOpacity>
          </View>
        </View>

        {editing ? (
          <View style={styles.editArea}>
            <View style={styles.editRow}>
              <View style={styles.editField}>
                <Text style={styles.editLabel}>QTY</Text>
                <TextInput style={styles.editInput} value={String(item.quantity)}
                  onChangeText={(v) => { const q = parseFloat(v) || 0; onUpdate(item.id, { quantity: q, total: q * item.rate, taxableAmount: q * item.rate }); }}
                  keyboardType="numeric" selectTextOnFocus />
              </View>
              <View style={styles.editField}>
                <Text style={styles.editLabel}>RATE</Text>
                <TextInput style={styles.editInput} value={String(item.rate)}
                  onChangeText={(v) => { const r = parseFloat(v) || 0; onUpdate(item.id, { rate: r, total: item.quantity * r, taxableAmount: item.quantity * r }); }}
                  keyboardType="numeric" selectTextOnFocus />
              </View>
              <View style={styles.editField}>
                <Text style={styles.editLabel}>AMOUNT</Text>
                <View style={styles.editTotal}>
                  <Text style={styles.editTotalText}>{fmt(item.quantity * item.rate)}</Text>
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.itemSummary}>
            <Text style={styles.itemQtyRate}>{item.quantity} {item.unit} × {fmt(item.rate)}</Text>
            <Text style={styles.itemTotal}>{fmt(item.total)}</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const EmptyItems: React.FC<{ onScan: () => void; onAdd: () => void }> = ({ onScan, onAdd }) => (
  <View style={styles.emptyState}>
    <View style={styles.emptyIconWrap}>
      <Feather name="package" size={36} color={C.primary} />
    </View>
    <Text style={styles.emptyTitle}>No items added</Text>
    <Text style={styles.emptySub}>Scan a purchase order to auto-fill or add items manually</Text>
    <View style={styles.emptyBtns}>
      <TouchableOpacity style={styles.emptyPrimaryBtn} onPress={onScan} activeOpacity={0.85}>
        <Feather name="camera" size={16} color="#fff" />
        <Text style={styles.emptyPrimaryBtnText}>Scan PO</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.emptySecondaryBtn} onPress={onAdd} activeOpacity={0.85}>
        <Feather name="plus" size={16} color={C.textPrimary} />
        <Text style={styles.emptySecondaryBtnText}>Add Item</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const Totals: React.FC<{ items: InvoiceItem[] }> = ({ items }) => {
  const t = useMemo(() => {
    const sub = items.reduce((s, i) => s + i.total, 0);
    const cgst = items.reduce((s, i) => s + (i.cgst || 0), 0);
    const sgst = items.reduce((s, i) => s + (i.sgst || 0), 0);
    const igst = items.reduce((s, i) => s + (i.igst || 0), 0);
    const tax = cgst + sgst + igst;
    return { sub, cgst, sgst, igst, tax, grand: sub + tax };
  }, [items]);

  if (!items.length) return null;

  const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
    <View style={styles.totalsRow}>
      <Text style={[styles.totalsLabel, bold && styles.totalsGrandLabel]}>{label}</Text>
      <Text style={[styles.totalsValue, bold && styles.totalsGrandValue]}>{value}</Text>
    </View>
  );

  return (
    <View style={styles.totalsCard}>
      <Row label="Subtotal" value={fmt(t.sub)} />
      {t.cgst > 0 && <Row label="CGST" value={fmt(t.cgst)} />}
      {t.sgst > 0 && <Row label="SGST" value={fmt(t.sgst)} />}
      {t.igst > 0 && <Row label="IGST" value={fmt(t.igst)} />}
      <View style={styles.totalsDivider} />
      <Row label="Grand Total" value={fmt(t.grand)} bold />
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════════
// FULL SCREEN SELECTION MODAL
// ═══════════════════════════════════════════════════════════════════
interface FullScreenSelectProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (v: string) => void;
  children: React.ReactNode;
  emptyText?: string;
  isEmpty?: boolean;
  onCreateNew?: () => void;
  createNewLabel?: string;
}

const FullScreenSelect: React.FC<FullScreenSelectProps> = ({
  visible, onClose, title, searchPlaceholder, searchValue, onSearchChange,
  children, emptyText, isEmpty, onCreateNew, createNewLabel,
}) => {
  const slideAnim = useRef(new Animated.Value(SH)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, { toValue: 0, damping: 20, stiffness: 200, useNativeDriver: true }).start();
    } else {
      slideAnim.setValue(SH);
    }
  }, [visible]);

  const handleClose = () => {
    Animated.timing(slideAnim, { toValue: SH, duration: 250, useNativeDriver: true }).start(() => onClose());
  };

  return (
    <RNModal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={handleClose}>
      <View style={fsS.overlay}>
        <TouchableOpacity style={fsS.overlayBg} activeOpacity={1} onPress={handleClose} />
        <Animated.View style={[fsS.container, { transform: [{ translateY: slideAnim }] }]}>
          <SafeAreaView style={fsS.safeArea}>
            <View style={fsS.handleWrap}>
              <View style={fsS.handle} />
            </View>

            <View style={fsS.header}>
              <View style={fsS.headerLeft}>
                <TouchableOpacity onPress={handleClose} style={fsS.closeBtn} activeOpacity={0.7}>
                  <Feather name="x" size={20} color={C.textPrimary} />
                </TouchableOpacity>
                <Text style={fsS.headerTitle}>{title}</Text>
              </View>
              {onCreateNew && (
                <TouchableOpacity onPress={onCreateNew} style={fsS.createNewHeaderBtn} activeOpacity={0.7}>
                  <Feather name="plus" size={15} color="#fff" />
                  <Text style={fsS.createNewHeaderBtnText}>{createNewLabel || 'Create New'}</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={fsS.searchContainer}>
              <View style={fsS.searchBar}>
                <Feather name="search" size={18} color={C.textTertiary} />
                <TextInput
                  style={fsS.searchInput}
                  value={searchValue}
                  onChangeText={onSearchChange}
                  placeholder={searchPlaceholder}
                  placeholderTextColor={C.textTertiary}
                  autoCorrect={false}
                  returnKeyType="search"
                />
                {searchValue.length > 0 && (
                  <TouchableOpacity onPress={() => onSearchChange('')} style={fsS.clearBtn} activeOpacity={0.7}>
                    <Feather name="x-circle" size={16} color={C.textTertiary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <ScrollView
              style={fsS.list}
              contentContainerStyle={fsS.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {isEmpty ? (
                <View style={fsS.emptyWrap}>
                  <View style={fsS.emptyIcon}>
                    <Feather name="search" size={28} color={C.textTertiary} />
                  </View>
                  <Text style={fsS.emptyTitle}>No results found</Text>
                  <Text style={fsS.emptySub}>{emptyText || 'Try a different search term'}</Text>
                  {onCreateNew && (
                    <TouchableOpacity onPress={onCreateNew} style={fsS.emptyCreateBtn} activeOpacity={0.7}>
                      <Feather name="plus" size={16} color="#fff" />
                      <Text style={fsS.emptyCreateBtnText}>{createNewLabel || 'Create New'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                children
              )}
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </RNModal>
  );
};

const fsS = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  overlayBg: { ...StyleSheet.absoluteFillObject, backgroundColor: C.overlay },
  container: {
    backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: SH * 0.88, minHeight: SH * 0.6,
    shadowColor: '#000', shadowOffset: { width: 0, height: -8 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 20,
  },
  safeArea: { flex: 1 },
  handleWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.border },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.divider,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  closeBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: C.textPrimary, letterSpacing: -0.3 },
  createNewHeaderBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.md,
  },
  createNewHeaderBtnText: { fontSize: 13, fontWeight: '600', color: '#fff' },
  searchContainer: { paddingHorizontal: 20, paddingVertical: 12 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderRadius: R.md,
    paddingHorizontal: 14, height: 48, borderWidth: 1, borderColor: C.borderLight, gap: 10,
  },
  searchInput: { flex: 1, fontSize: 15, color: C.textPrimary, height: '100%' },
  clearBtn: { padding: 4 },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingBottom: 40 },
  emptyWrap: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { width: 64, height: 64, borderRadius: 18, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: C.textPrimary, marginBottom: 4 },
  emptySub: { fontSize: 13, color: C.textTertiary, textAlign: 'center', marginBottom: 20 },
  emptyCreateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: R.md,
  },
  emptyCreateBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});

// ═══════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════════════════
export const PurchaseEntryScreen: React.FC<{
  navigation: any;
  route?: { params?: { purchaseId?: string; selectedSupplier?: Party; selectedItem?: Item } };
}> = ({ navigation, route }) => {
  const [purchaseNo, setPurchaseNo] = useState(genPurchaseNo);
  const [date, setDate] = useState(today);
  const [invoiceNo, setInvoiceNo] = useState('');
  const [supplier, setSupplier] = useState<Party | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [notes, setNotes] = useState('');
  const [isInter] = useState(false);

  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showItemModal, setShowItemModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState('');
  const [scanStep, setScanStep] = useState(0);
  const [image, setImage] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const [supplierQ, setSupplierQ] = useState('');
  const [itemQ, setItemQ] = useState('');

  const headerFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(headerFade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  // ── Handle data coming back from PartiesScreen / AddItemScreen ──
  useEffect(() => {
    if (route?.params?.selectedSupplier) {
      const newSup = route.params.selectedSupplier;
      setSupplier(newSup);
      setShowSupplierModal(false);
      // Clear param so it doesn't re-trigger
      navigation.setParams({ selectedSupplier: undefined });
    }
  }, [route?.params?.selectedSupplier]);

  useEffect(() => {
    if (route?.params?.selectedItem) {
      const newIt = route.params.selectedItem;
      // Check if already added
      const alreadyExists = items.some((pi) => pi.itemId === newIt.id);
      if (!alreadyExists) {
        const invoiceItem: InvoiceItem = {
          id: `m-${Date.now()}`,
          itemId: newIt.id,
          itemName: newIt.name,
          quantity: 1,
          unit: newIt.unit,
          rate: newIt.purchasePrice,
          discount: 0,
          discountType: 'amount',
          gstRate: newIt.gstRate,
          cgst: isInter ? 0 : (newIt.purchasePrice * newIt.gstRate) / 200,
          sgst: isInter ? 0 : (newIt.purchasePrice * newIt.gstRate) / 200,
          igst: isInter ? (newIt.purchasePrice * newIt.gstRate) / 100 : 0,
          total: newIt.purchasePrice,
          taxableAmount: newIt.purchasePrice,
        };
        setItems((prev) => [...prev, invoiceItem]);
        setEditId(invoiceItem.id);
      }
      setShowItemModal(false);
      navigation.setParams({ selectedItem: undefined });
    }
  }, [route?.params?.selectedItem]);

  // ── Scan ────────────────────────────────────────────────────
  const processPO = useCallback(async (uri: string) => {
    setImage(uri);
    setScanStep(1); setScanMsg('Analyzing document…');
    const parsed = await MLKitInvoiceScanner.scanPO(uri);
    if (!parsed.rawText?.trim()) {
      Alert.alert('Scan Failed', 'No text detected. Try better lighting.', [
        { text: 'Retry', onPress: () => setShowScanModal(true) }, { text: 'Cancel' },
      ]);
      return;
    }
    setScanStep(2); setScanMsg('Extracting details…');
    const docNo = (parsed.poNumber || parsed.invoiceNumber || '').trim();
    if (docNo) setInvoiceNo(docNo);
    if (parsed.date) setDate(parsed.date);
    const sup = matchSupplier(parsed);
    if (sup) setSupplier(sup);
    else if (parsed.supplierName || parsed.gstin) setTimeout(() => setShowSupplierModal(true), 400);
    setScanStep(3); setScanMsg('Processing line items…');
    const si = parsed.items || [];
    if (si.length) {
      const matched = MLKitInvoiceScanner.matchWithDatabase(si, ITEMS);
      setItems(toInvoiceItems(matched, isInter));
      Vibration.vibrate(80);
    }
  }, [isInter]);

  const doScan = useCallback(async (picker: () => Promise<string | null>, msg: string) => {
    try {
      setShowScanModal(false); setScanning(true); setScanStep(0); setScanMsg(msg);
      const uri = await picker();
      if (!uri) return;
      await processPO(uri);
      setScanMsg('Complete');
      await new Promise((r) => setTimeout(r, 400));
    } catch { Alert.alert('Error', 'Something went wrong.'); }
    finally { setScanning(false); setScanMsg(''); setScanStep(0); }
  }, [processPO]);

  // ── Item Mgmt ───────────────────────────────────────────────
  const updateItem = useCallback((id: string, u: Partial<InvoiceItem>) =>
    setItems((p) => p.map((i) => (i.id === id ? { ...i, ...u } : i))), []);

  const deleteItem = useCallback((id: string) =>
    setItems((p) => p.filter((i) => i.id !== id)), []);

  const addItem = useCallback((it: Item) => {
    const alreadyAdded = items.some((pi) => pi.itemId === it.id);
    if (alreadyAdded) {
      Alert.alert('Already Added', `"${it.name}" is already in the list.`);
      return;
    }
    const n: InvoiceItem = {
      id: `m-${Date.now()}`, itemId: it.id, itemName: it.name,
      quantity: 1, unit: it.unit, rate: it.purchasePrice,
      discount: 0, discountType: 'amount', gstRate: it.gstRate,
      cgst: isInter ? 0 : (it.purchasePrice * it.gstRate) / 200,
      sgst: isInter ? 0 : (it.purchasePrice * it.gstRate) / 200,
      igst: isInter ? (it.purchasePrice * it.gstRate) / 100 : 0,
      total: it.purchasePrice, taxableAmount: it.purchasePrice,
    };
    setItems((p) => [...p, n]);
    setShowItemModal(false);
    setEditId(n.id);
  }, [isInter, items]);

  // ── Navigate to existing screens for creating new ───────────
  const handleCreateNewSupplier = useCallback(() => {
    setShowSupplierModal(false);
    setSupplierQ('');
    // Navigate to your existing PartiesScreen
    // Pass returnTo so PartiesScreen knows to send data back
    navigation.navigate('Parties', {
      returnTo: 'PurchaseEntry',
      mode: 'select',
    });
  }, [navigation]);

  const handleCreateNewItem = useCallback(() => {
    setShowItemModal(false);
    setItemQ('');
    // Navigate to your existing AddItemScreen
    // Pass returnTo so AddItemScreen knows to send data back
    navigation.navigate('AddItem', {
      returnTo: 'PurchaseEntry',
      mode: 'select',
    });
  }, [navigation]);

  // ── Save ────────────────────────────────────────────────────
  const save = useCallback(() => {
    const errs: string[] = [];
    if (!supplier) errs.push('Select a supplier');
    if (!items.length) errs.push('Add at least one item');
    if (errs.length) { Alert.alert('Incomplete', errs.join('\n')); return; }

    const sub = items.reduce((s, i) => s + i.total, 0);
    const cg = items.reduce((s, i) => s + (i.cgst || 0), 0);
    const sg = items.reduce((s, i) => s + (i.sgst || 0), 0);
    const ig = items.reduce((s, i) => s + (i.igst || 0), 0);

    addPurchase({
      id: Date.now().toString(), purchaseNumber: purchaseNo, purchaseDate: date,
      supplierInvoiceNo: invoiceNo, supplier: supplier!,
      items: items.map((i) => ({ id: i.id, itemName: i.itemName, quantity: i.quantity, unit: i.unit, rate: i.rate, total: i.total, gstRate: i.gstRate })),
      subtotal: sub, totalDiscount: 0, totalCGST: cg, totalSGST: sg, totalIGST: ig,
      totalTax: cg + sg + ig, grandTotal: sub + cg + sg + ig,
      notes, createdAt: new Date().toISOString(), status: 'completed',
    });
    Vibration.vibrate(80);
    Alert.alert('Purchase Saved', `${purchaseNo} saved successfully.`, [
      { text: 'View List', onPress: () => navigation.navigate('PurchaseList' as never) },
      { text: 'New Purchase', onPress: reset },
    ]);
  }, [supplier, items, purchaseNo, date, invoiceNo, notes, navigation]);

  const reset = () => {
    setPurchaseNo(genPurchaseNo()); setDate(today()); setInvoiceNo('');
    setSupplier(null); setItems([]); setNotes(''); setImage(null); setEditId(null);
  };

  // ── Derived ─────────────────────────────────────────────────
  const filteredSuppliers = useMemo(() => {
    if (!supplierQ.trim()) return SUPPLIERS;
    const q = nName(supplierQ);
    return SUPPLIERS.filter((s) =>
      nName(s.name).includes(q) || nGstin(s.gstin || '').includes(supplierQ.toUpperCase()));
  }, [supplierQ]);

  const filteredItems = useMemo(() => {
    if (!itemQ.trim()) return ITEMS;
    const q = nName(itemQ);
    return ITEMS.filter((i) => nName(i.name).includes(q));
  }, [itemQ]);

  const completion = useMemo(() => {
    let n = 0;
    if (supplier) n++;
    if (items.length) n++;
    if (invoiceNo) n++;
    return Math.round((n / 3) * 100);
  }, [supplier, items, invoiceNo]);

  const ScanStepDot = ({ step, label, current }: { step: number; label: string; current: number }) => {
    const done = current > step;
    const active = current === step;
    return (
      <View style={styles.stepItem}>
        <View style={[styles.stepDot, done && styles.stepDotDone, active && styles.stepDotActive]}>
          {done ? <Feather name="check" size={10} color="#fff" />
            : <Text style={{ color: active ? '#fff' : C.textTertiary, fontSize: 10, fontWeight: '700' }}>{step}</Text>}
        </View>
        <Text style={[styles.stepLabel, (done || active) && { color: C.primary }]}>{label}</Text>
      </View>
    );
  };

  // ═══════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.surface} />

      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerFade }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
            <Feather name="arrow-left" size={20} color={C.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>New Purchase</Text>
            <Text style={styles.headerSub}>{purchaseNo}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => setShowScanModal(true)} style={styles.hdrScanBtn} activeOpacity={0.7} disabled={scanning}>
              <MaterialCommunityIcons name="line-scan" size={20} color={C.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={save} style={styles.hdrSaveBtn} activeOpacity={0.85}>
              <Feather name="check" size={16} color="#fff" style={{ marginRight: 4 }} />
              <Text style={styles.hdrSaveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.progressWrap}>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${completion}%` }]} />
          </View>
          <Text style={styles.progressLabel}>{completion}%</Text>
        </View>
      </Animated.View>

      {/* Scanning Overlay */}
      {scanning && (
        <View style={styles.overlay}>
          <View style={styles.overlayCard}>
            <ActivityIndicator size="large" color={C.primary} style={{ marginBottom: 16 }} />
            <Text style={styles.overlayTitle}>Processing Document</Text>
            <Text style={styles.overlaySub}>{scanMsg}</Text>
            <View style={styles.stepsRow}>
              <ScanStepDot step={1} label="Capture" current={scanStep} />
              <View style={styles.stepLine} />
              <ScanStepDot step={2} label="Analyze" current={scanStep} />
              <View style={styles.stepLine} />
              <ScanStepDot step={3} label="Extract" current={scanStep} />
            </View>
          </View>
        </View>
      )}

      {/* Content */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {image && (
            <View style={styles.imgCard}>
              <View style={styles.imgHeader}>
                <View style={styles.imgHeaderLeft}>
                  <Ionicons name="document-text-outline" size={18} color={C.textPrimary} />
                  <Text style={styles.imgTitle}>Scanned Document</Text>
                </View>
                <TouchableOpacity onPress={() => setShowScanModal(true)} activeOpacity={0.7} style={styles.rescanBtn}>
                  <Feather name="refresh-cw" size={13} color={C.primary} />
                  <Text style={styles.rescanText}>Re-scan</Text>
                </TouchableOpacity>
              </View>
              <Image source={{ uri: image }} style={styles.imgPreview} resizeMode="contain" />
            </View>
          )}

          {/* Purchase Details */}
          <View style={styles.card}>
            <SectionHead icon={<Feather name="file-text" size={16} color={C.primary} />} title="Purchase Details" />
            <View style={styles.cardBody}>
              <View style={styles.fieldRow}>
                <View style={styles.fieldHalf}>
                  <Text style={styles.label}>Purchase No.</Text>
                  <TextInput style={styles.input} value={purchaseNo} onChangeText={setPurchaseNo} placeholderTextColor={C.textTertiary} />
                </View>
                <View style={styles.fieldHalf}>
                  <Text style={styles.label}>Date</Text>
                  <TouchableOpacity style={styles.input}>
                    <View style={styles.dateInner}>
                      <Feather name="calendar" size={14} color={C.textSecondary} />
                      <Text style={styles.dateText}>{fmtDate(date)}</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={{ marginTop: 12 }}>
                <Text style={styles.label}>Supplier Invoice / PO No.</Text>
                <TextInput style={styles.input} value={invoiceNo} onChangeText={setInvoiceNo} placeholder="Auto-filled from scan" placeholderTextColor={C.textTertiary} />
                {invoiceNo ? <Badge label="Auto-detected" color={C.success} bg={C.successLight} icon="scan" /> : null}
              </View>
            </View>
          </View>

          {/* Supplier */}
          <View style={styles.card}>
            <SectionHead
              icon={<MaterialIcons name="business" size={16} color={C.primary} />}
              title="Supplier" subtitle={supplier ? undefined : 'Required'}
              action={{
                label: supplier ? 'Change' : 'Select',
                icon: <Feather name={supplier ? 'repeat' : 'plus'} size={12} color={C.primary} style={{ marginRight: 4 }} />,
                onPress: () => setShowSupplierModal(true),
              }}
            />
            <View style={styles.cardBody}>
              {supplier ? (
                <View style={styles.supplierCard}>
                  <View style={styles.supplierAvatar}>
                    <Text style={styles.supplierAvatarText}>{supplier.name.charAt(0)}</Text>
                  </View>
                  <View style={styles.supplierInfo}>
                    <Text style={styles.supplierName}>{supplier.name}</Text>
                    {supplier.gstin && (
                      <View style={styles.gstinRow}>
                        <MaterialCommunityIcons name="card-account-details-outline" size={12} color={C.textSecondary} />
                        <Text style={styles.supplierGstin}>{supplier.gstin}</Text>
                      </View>
                    )}
                  </View>
                  <Badge label="Verified" color={C.success} bg={C.successLight} icon="check" />
                </View>
              ) : (
                <TouchableOpacity style={styles.supplierEmpty} onPress={() => setShowSupplierModal(true)} activeOpacity={0.7}>
                  <View style={styles.supplierEmptyIcon}>
                    <Feather name="user-plus" size={20} color={C.textTertiary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.supplierEmptyTitle}>Select a Supplier</Text>
                    <Text style={styles.supplierEmptySub}>Tap to choose from your supplier list</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={C.textTertiary} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Items */}
          <View style={styles.card}>
            <SectionHead
              icon={<Feather name="package" size={16} color={C.primary} />}
              title={`Items${items.length ? ` (${items.length})` : ''}`}
              action={items.length ? {
                label: 'Add',
                icon: <Feather name="plus" size={12} color={C.primary} style={{ marginRight: 3 }} />,
                onPress: () => setShowItemModal(true),
              } : undefined}
            />
            <View style={styles.cardBody}>
              {!items.length ? (
                <EmptyItems onScan={() => setShowScanModal(true)} onAdd={() => setShowItemModal(true)} />
              ) : (
                <>
                  {items.map((it, i) => (
                    <ItemRow key={it.id} item={it} index={i} onUpdate={updateItem} onDelete={deleteItem} editing={editId === it.id} onEditToggle={setEditId} />
                  ))}
                  <Totals items={items} />
                </>
              )}
            </View>
          </View>

          {/* Notes */}
          <View style={styles.card}>
            <SectionHead icon={<MaterialCommunityIcons name="note-text-outline" size={16} color={C.primary} />} title="Notes" subtitle="Optional" />
            <View style={styles.cardBody}>
              <TextInput style={styles.notesInput} value={notes} onChangeText={setNotes} placeholder="Add remarks or instructions…" placeholderTextColor={C.textTertiary} multiline numberOfLines={3} textAlignVertical="top" />
            </View>
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Floating Bar */}
      {items.length > 0 && (
        <View style={styles.floatBar}>
          <View style={styles.floatInfo}>
            <View style={styles.floatCountWrap}>
              <Feather name="shopping-bag" size={14} color={C.textSecondary} />
              <Text style={styles.floatCount}>{items.length} item{items.length > 1 ? 's' : ''}</Text>
            </View>
            <Text style={styles.floatTotal}>{fmt(items.reduce((s, i) => s + i.total, 0))}</Text>
          </View>
          <TouchableOpacity style={styles.floatBtn} onPress={save} activeOpacity={0.85}>
            <Feather name="check" size={18} color="#fff" />
            <Text style={styles.floatBtnText}>Save Purchase</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ═══════════════════════════════════════════════════════
          MODALS
          ═══════════════════════════════════════════════════════ */}

      {/* Scan Options */}
      <Modal visible={showScanModal} onClose={() => setShowScanModal(false)} title="">
        <View style={styles.modalInner}>
          <View style={styles.modalHead}>
            <View style={styles.modalHeadIcon}>
              <MaterialCommunityIcons name="file-document-edit-outline" size={32} color={C.primary} />
            </View>
            <Text style={styles.modalHeadTitle}>Upload Purchase Order</Text>
            <Text style={styles.modalHeadSub}>Capture or select an image to auto-fill purchase details</Text>
          </View>
          <View style={styles.scanOptions}>
            <ScanOption icon={<Feather name="camera" size={22} color="#3B82F6" />} title="Take Photo" subtitle="Capture document with camera" onPress={() => doScan(pickCamera, 'Opening camera…')} />
            <ScanOption icon={<Feather name="image" size={22} color="#8B5CF6" />} title="Choose from Gallery" subtitle="Select an existing image" onPress={() => doScan(pickGallery, 'Selecting image…')} />
          </View>
          <TouchableOpacity style={styles.modalCancel} onPress={() => setShowScanModal(false)} activeOpacity={0.7}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* ── SUPPLIER SELECTION ─────────────────────────────── */}
      <FullScreenSelect
        visible={showSupplierModal}
        onClose={() => { setShowSupplierModal(false); setSupplierQ(''); }}
        title="Select Supplier"
        searchPlaceholder="Search by name or GSTIN…"
        searchValue={supplierQ}
        onSearchChange={setSupplierQ}
        isEmpty={filteredSuppliers.length === 0}
        emptyText="No suppliers match your search"
        onCreateNew={handleCreateNewSupplier}
        createNewLabel="New Supplier"
      >
        {/* Create New Supplier - navigates to PartiesScreen */}
        <TouchableOpacity
          style={sls.createNewRow}
          onPress={handleCreateNewSupplier}
          activeOpacity={0.7}
        >
          <View style={sls.createNewIcon}>
            <Feather name="plus" size={20} color={C.primary} />
          </View>
          <View style={sls.createNewInfo}>
            <Text style={sls.createNewTitle}>Create New Supplier</Text>
            <Text style={sls.createNewSub}>Go to Parties screen to add new</Text>
          </View>
          <View style={sls.createNewArrow}>
            <Feather name="external-link" size={16} color={C.primary} />
          </View>
        </TouchableOpacity>

        {/* Divider */}
        <View style={sls.divider}>
          <View style={sls.dividerLine} />
          <Text style={sls.dividerText}>OR SELECT EXISTING</Text>
          <View style={sls.dividerLine} />
        </View>

        {filteredSuppliers.map((s) => {
          const selected = supplier?.id === s.id;
          return (
            <TouchableOpacity
              key={s.id}
              style={[sls.row, selected && sls.rowActive]}
              onPress={() => { setSupplier(s); setShowSupplierModal(false); setSupplierQ(''); }}
              activeOpacity={0.7}
            >
              <View style={[sls.avatar, selected && { backgroundColor: C.primary }]}>
                <Text style={[sls.avatarText, selected && { color: '#fff' }]}>
                  {s.name.charAt(0)}
                </Text>
              </View>
              <View style={sls.info}>
                <Text style={sls.name}>{s.name}</Text>
                <View style={sls.metaRow}>
                  {s.gstin ? (
                    <>
                      <MaterialCommunityIcons name="card-account-details-outline" size={12} color={C.textTertiary} />
                      <Text style={sls.gstin}>{s.gstin}</Text>
                    </>
                  ) : (
                    <Text style={sls.gstin}>No GSTIN registered</Text>
                  )}
                </View>
                {(s.balance ?? 0) > 0 && (
                  <View style={sls.balanceRow}>
                    <Text style={sls.balanceLabel}>Balance:</Text>
                    <Text style={sls.balanceValue}>{fmt(s.balance ?? 0)}</Text>
                  </View>
                )}
              </View>
              {selected ? (
                <View style={sls.checkWrap}>
                  <Feather name="check-circle" size={22} color={C.primary} />
                </View>
              ) : (
                <View style={sls.radioOuter}>
                  <View style={sls.radioInner} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </FullScreenSelect>

      {/* ── ITEM SELECTION ─────────────────────────────────── */}
      <FullScreenSelect
        visible={showItemModal}
        onClose={() => { setShowItemModal(false); setItemQ(''); }}
        title="Add Item"
        searchPlaceholder="Search items by name…"
        searchValue={itemQ}
        onSearchChange={setItemQ}
        isEmpty={filteredItems.length === 0}
        emptyText="No items match your search"
        onCreateNew={handleCreateNewItem}
        createNewLabel="New Item"
      >
        {/* Create New Item - navigates to AddItemScreen */}
        <TouchableOpacity
          style={ils.createNewRow}
          onPress={handleCreateNewItem}
          activeOpacity={0.7}
        >
          <View style={ils.createNewIcon}>
            <Feather name="plus" size={20} color={C.primary} />
          </View>
          <View style={ils.createNewInfo}>
            <Text style={ils.createNewTitle}>Add New Item</Text>
            <Text style={ils.createNewSub}>Go to Add Item screen to create new</Text>
          </View>
          <View style={ils.createNewArrow}>
            <Feather name="external-link" size={16} color={C.primary} />
          </View>
        </TouchableOpacity>

        {/* Divider */}
        <View style={ils.divider}>
          <View style={ils.dividerLine} />
          <Text style={ils.dividerText}>OR SELECT EXISTING</Text>
          <View style={ils.dividerLine} />
        </View>

        {filteredItems.map((it) => {
          const added = items.some((pi) => pi.itemId === it.id);
          return (
            <TouchableOpacity
              key={it.id}
              style={[ils.row, added && ils.rowAdded]}
              onPress={() => !added && addItem(it)}
              activeOpacity={added ? 1 : 0.7}
              disabled={added}
            >
              <View style={[ils.iconWrap, added && { backgroundColor: C.successLight, borderColor: C.successLight }]}>
                {added ? (
                  <Feather name="check" size={18} color={C.success} />
                ) : (
                  <Feather name="box" size={18} color={C.textSecondary} />
                )}
              </View>
              <View style={ils.info}>
                <Text style={[ils.name, added && { color: C.textTertiary }]}>{it.name}</Text>
                <View style={ils.metaRow}>
                  <View style={ils.metaChip}>
                    <Text style={ils.metaChipText}>{it.unit}</Text>
                  </View>
                  <View style={ils.metaChip}>
                    <Text style={ils.metaChipText}>GST {it.gstRate}%</Text>
                  </View>
                  <View style={[ils.metaChip, { backgroundColor: it.stock > 0 ? C.successLight : C.dangerLight }]}>
                    <Text style={[ils.metaChipText, { color: it.stock > 0 ? C.success : C.danger }]}>
                      Stock: {it.stock}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={ils.priceWrap}>
                <Text style={[ils.price, added && { color: C.textTertiary }]}>{fmt(it.purchasePrice)}</Text>
                <Text style={ils.priceLabel}>per {it.unit}</Text>
                {added && (
                  <View style={ils.addedBadge}>
                    <Text style={ils.addedText}>Added</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </FullScreenSelect>
    </View>
  );
};

// ─── Supplier List Styles ───────────────────────────────────────────
const sls = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14,
    paddingHorizontal: 16, marginBottom: 8, borderRadius: R.lg,
    backgroundColor: C.bg, borderWidth: 1.5, borderColor: 'transparent',
  },
  rowActive: { backgroundColor: C.primaryLight, borderColor: C.primary },
  avatar: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: C.borderLight,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: C.textPrimary },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: C.textPrimary, marginBottom: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  gstin: { fontSize: 12, color: C.textTertiary },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  balanceLabel: { fontSize: 11, color: C.textTertiary },
  balanceValue: { fontSize: 12, fontWeight: '600', color: C.warning },
  checkWrap: { marginLeft: 8 },
  radioOuter: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 2,
    borderColor: C.border, justifyContent: 'center', alignItems: 'center', marginLeft: 8,
  },
  radioInner: { width: 0, height: 0, borderRadius: 5, backgroundColor: C.primary },
  // Create New Supplier row
  createNewRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 16,
    paddingHorizontal: 16, marginBottom: 8, borderRadius: R.lg,
    backgroundColor: C.primaryLight, borderWidth: 1.5, borderColor: C.primary, borderStyle: 'dashed',
  },
  createNewIcon: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: C.surface,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
    borderWidth: 1, borderColor: C.primary,
  },
  createNewInfo: { flex: 1 },
  createNewTitle: { fontSize: 15, fontWeight: '600', color: C.primary, marginBottom: 2 },
  createNewSub: { fontSize: 12, color: C.textSecondary },
  createNewArrow: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: C.surface,
    justifyContent: 'center', alignItems: 'center',
  },
  // Divider
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { fontSize: 11, fontWeight: '600', color: C.textTertiary, letterSpacing: 0.5 },
});

// ─── Item List Styles ───────────────────────────────────────────────
const ils = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14,
    paddingHorizontal: 14, marginBottom: 8, borderRadius: R.lg,
    backgroundColor: C.bg, borderWidth: 1, borderColor: C.borderLight,
  },
  rowAdded: { backgroundColor: C.divider, borderColor: C.borderLight, opacity: 0.7 },
  iconWrap: {
    width: 46, height: 46, borderRadius: 13, backgroundColor: C.surface,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
    borderWidth: 1, borderColor: C.borderLight,
  },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: C.textPrimary, marginBottom: 6 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: C.borderLight },
  metaChipText: { fontSize: 11, fontWeight: '500', color: C.textSecondary },
  priceWrap: { alignItems: 'flex-end', marginLeft: 10 },
  price: { fontSize: 15, fontWeight: '700', color: C.primary },
  priceLabel: { fontSize: 10, color: C.textTertiary, marginTop: 2 },
  addedBadge: { marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: C.successLight },
  addedText: { fontSize: 10, fontWeight: '600', color: C.success },
  // Create New Item row
  createNewRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 16,
    paddingHorizontal: 14, marginBottom: 8, borderRadius: R.lg,
    backgroundColor: C.primaryLight, borderWidth: 1.5, borderColor: C.primary, borderStyle: 'dashed',
  },
  createNewIcon: {
    width: 46, height: 46, borderRadius: 13, backgroundColor: C.surface,
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
    borderWidth: 1, borderColor: C.primary,
  },
  createNewInfo: { flex: 1 },
  createNewTitle: { fontSize: 15, fontWeight: '600', color: C.primary, marginBottom: 2 },
  createNewSub: { fontSize: 12, color: C.textSecondary },
  createNewArrow: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: C.surface,
    justifyContent: 'center', alignItems: 'center',
  },
  // Divider
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { fontSize: 11, fontWeight: '600', color: C.textTertiary, letterSpacing: 0.5 },
});

// ─── Main Styles ────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 12 },

  header: {
    backgroundColor: C.surface,
    paddingTop: Platform.OS === 'ios' ? 56 : (StatusBar.currentHeight ?? 24) + 12,
    paddingBottom: 14, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: C.borderLight,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 40, height: 40, borderRadius: R.md, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  headerCenter: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: C.textPrimary, letterSpacing: -0.3 },
  headerSub: { fontSize: 12, color: C.textTertiary, marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hdrScanBtn: { width: 40, height: 40, borderRadius: R.md, backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center' },
  hdrSaveBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: R.md, backgroundColor: C.primary },
  hdrSaveBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  progressWrap: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 10 },
  progressBg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.borderLight, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2, backgroundColor: C.primary },
  progressLabel: { fontSize: 11, color: C.textTertiary, fontWeight: '600', minWidth: 28, textAlign: 'right' },

  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: C.overlay, justifyContent: 'center', alignItems: 'center', zIndex: 9999 },
  overlayCard: { backgroundColor: C.surface, borderRadius: R.xl, padding: 32, alignItems: 'center', width: SW - 64, maxWidth: 340 },
  overlayTitle: { fontSize: 17, fontWeight: '700', color: C.textPrimary, marginBottom: 4 },
  overlaySub: { fontSize: 14, color: C.textSecondary, marginBottom: 24 },
  stepsRow: { flexDirection: 'row', alignItems: 'center' },
  stepItem: { alignItems: 'center', gap: 6 },
  stepDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.borderLight, justifyContent: 'center', alignItems: 'center' },
  stepDotActive: { backgroundColor: C.primary },
  stepDotDone: { backgroundColor: C.success },
  stepLabel: { fontSize: 11, color: C.textTertiary, fontWeight: '500' },
  stepLine: { width: 32, height: 2, backgroundColor: C.borderLight, marginHorizontal: 4, marginBottom: 18 },

  imgCard: { backgroundColor: C.surface, borderRadius: R.lg, overflow: 'hidden', marginBottom: 12, borderWidth: 1, borderColor: C.borderLight },
  imgHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.borderLight },
  imgHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  imgTitle: { fontSize: 14, fontWeight: '600', color: C.textPrimary },
  rescanBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8, backgroundColor: C.primaryLight },
  rescanText: { fontSize: 12, color: C.primary, fontWeight: '600' },
  imgPreview: { width: '100%', height: 180, backgroundColor: C.bg },

  card: { backgroundColor: C.surface, borderRadius: R.lg, marginBottom: 12, borderWidth: 1, borderColor: C.borderLight, overflow: 'hidden' },
  cardBody: { padding: 16 },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.divider },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionIconWrap: { width: 32, height: 32, borderRadius: 8, backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: C.textPrimary, letterSpacing: -0.1 },
  sectionSubtitle: { fontSize: 11, color: C.textTertiary, marginTop: 1 },
  sectionAction: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, paddingHorizontal: 12, borderRadius: 8, backgroundColor: C.primaryLight },
  sectionActionText: { fontSize: 13, color: C.primary, fontWeight: '600' },

  fieldRow: { flexDirection: 'row', gap: 12 },
  fieldHalf: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', color: C.textSecondary, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.6 },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 10, fontSize: 14, color: C.textPrimary, backgroundColor: C.bg },
  dateInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateText: { fontSize: 14, color: C.textPrimary },

  badge: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginTop: 8 },
  badgeText: { fontSize: 11, fontWeight: '600' },

  supplierCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.successLight, borderRadius: R.md, padding: 14, gap: 12 },
  supplierAvatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center' },
  supplierAvatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  supplierInfo: { flex: 1 },
  supplierName: { fontSize: 15, fontWeight: '600', color: C.textPrimary },
  gstinRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  supplierGstin: { fontSize: 12, color: C.textSecondary },
  supplierEmpty: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.border, borderStyle: 'dashed', borderRadius: R.md, padding: 16, gap: 14 },
  supplierEmptyIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  supplierEmptyTitle: { fontSize: 14, fontWeight: '600', color: C.textPrimary },
  supplierEmptySub: { fontSize: 12, color: C.textTertiary, marginTop: 2 },

  itemRow: { backgroundColor: C.bg, borderRadius: R.md, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: C.borderLight },
  itemRowHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemIndex: { width: 26, height: 26, borderRadius: 7, backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center' },
  itemIndexText: { fontSize: 11, fontWeight: '700', color: C.primary },
  itemNameWrap: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: C.textPrimary, letterSpacing: -0.1 },
  itemMeta: { fontSize: 11, color: C.textTertiary, marginTop: 1 },
  itemActions: { flexDirection: 'row', gap: 6 },
  itemBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: C.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: C.border },
  itemBtnActive: { backgroundColor: C.primaryLight, borderColor: C.primary },
  itemDeleteBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: C.dangerLight, justifyContent: 'center', alignItems: 'center' },
  itemSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.divider },
  itemQtyRate: { fontSize: 13, color: C.textSecondary },
  itemTotal: { fontSize: 14, fontWeight: '700', color: C.textPrimary },

  editArea: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.divider },
  editRow: { flexDirection: 'row', gap: 8 },
  editField: { flex: 1 },
  editLabel: { fontSize: 10, fontWeight: '700', color: C.textTertiary, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  editInput: { borderWidth: 1.5, borderColor: C.primary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: C.textPrimary, backgroundColor: C.surface, textAlign: 'center', fontWeight: '600' },
  editTotal: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 10, backgroundColor: C.primaryLight, alignItems: 'center' },
  editTotalText: { fontSize: 13, fontWeight: '700', color: C.primary },

  emptyState: { alignItems: 'center', paddingVertical: 32 },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 20, backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.textPrimary, marginBottom: 4 },
  emptySub: { fontSize: 13, color: C.textTertiary, textAlign: 'center', maxWidth: 260, lineHeight: 18 },
  emptyBtns: { flexDirection: 'row', gap: 12, marginTop: 20 },
  emptyPrimaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: R.md },
  emptyPrimaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  emptySecondaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.surface, paddingHorizontal: 20, paddingVertical: 12, borderRadius: R.md, borderWidth: 1, borderColor: C.border },
  emptySecondaryBtnText: { color: C.textPrimary, fontSize: 14, fontWeight: '600' },

  totalsCard: { marginTop: 12, backgroundColor: C.surface, borderRadius: R.md, padding: 16, borderWidth: 1, borderColor: C.borderLight },
  totalsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
  totalsLabel: { fontSize: 13, color: C.textSecondary },
  totalsValue: { fontSize: 13, color: C.textPrimary, fontWeight: '500' },
  totalsDivider: { height: 1, backgroundColor: C.border, marginVertical: 8 },
  totalsGrandLabel: { fontSize: 15, fontWeight: '700', color: C.textPrimary },
  totalsGrandValue: { fontSize: 17, fontWeight: '800', color: C.primary },

  notesInput: { borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14, color: C.textPrimary, backgroundColor: C.bg, minHeight: 80, lineHeight: 20 },

  floatBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface,
    paddingHorizontal: 16, paddingVertical: 12, paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    borderTopWidth: 1, borderTopColor: C.borderLight,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 12,
  },
  floatInfo: { flex: 1 },
  floatCountWrap: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 2 },
  floatCount: { fontSize: 12, color: C.textSecondary },
  floatTotal: { fontSize: 20, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.5 },
  floatBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.primary,
    paddingHorizontal: 22, paddingVertical: 14, borderRadius: 14,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  floatBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  modalInner: { paddingVertical: 8 },
  modalHead: { alignItems: 'center', marginBottom: 24, paddingHorizontal: 16 },
  modalHeadIcon: { width: 64, height: 64, borderRadius: 18, backgroundColor: C.primaryLight, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  modalHeadTitle: { fontSize: 19, fontWeight: '700', color: C.textPrimary, marginBottom: 4, letterSpacing: -0.3 },
  modalHeadSub: { fontSize: 14, color: C.textSecondary, textAlign: 'center', lineHeight: 20 },
  scanOptions: { gap: 10, paddingHorizontal: 16 },
  scanCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderRadius: R.lg, padding: 16, borderWidth: 1, borderColor: C.borderLight },
  scanCardIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.surface, justifyContent: 'center', alignItems: 'center', marginRight: 14, borderWidth: 1, borderColor: C.borderLight },
  scanCardBody: { flex: 1 },
  scanCardTitle: { fontSize: 15, fontWeight: '600', color: C.textPrimary },
  scanCardSub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  scanCardArrow: { width: 32, height: 32, borderRadius: 8, backgroundColor: C.surface, justifyContent: 'center', alignItems: 'center' },
  modalCancel: { alignItems: 'center', paddingVertical: 16, marginTop: 8 },
  modalCancelText: { fontSize: 15, color: C.textSecondary, fontWeight: '600' },
});

export default PurchaseEntryScreen;