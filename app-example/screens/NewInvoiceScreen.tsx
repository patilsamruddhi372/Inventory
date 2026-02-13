// screens/NewInvoiceScreen.tsx
// Complete New Invoice Screen - All-in-One File
// Save redirects to Sales Screen with new invoice data

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  TouchableOpacity,
  TextInput,
  Switch,
  Animated,
  Modal,
  Pressable,
  Alert,
  Dimensions,
  Text,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ============================================================
// TYPES
// ============================================================
interface Party {
  id: string;
  name: string;
  gstin: string;
  phone: string;
  address?: string;
  state?: string;
}

interface ItemMaster {
  id: string;
  name: string;
  type: 'goods' | 'service';
  unit: string;
  salePrice: number;
  gstRate: number;
  hsnCode?: string;
  stock?: number;
}

interface InvoiceItem {
  id: string;
  itemId: string;
  name: string;
  itemType: 'goods' | 'service';
  quantity: number;
  unit: string;
  rate: number;
  discount: number;
  discountType: 'amount' | 'percent';
  gstRate: number;
  hsnCode?: string;
  total: number;
}

interface InvoiceTotals {
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalTax: number;
  grandTotal: number;
  totalItems: number;
  totalQuantity: number;
}

type NavigationProp = NativeStackNavigationProp<any>;

// ============================================================
// CONSTANTS
// ============================================================
const COLORS = {
  primary: '#4F46E5',
  primaryDark: '#4338CA',
  primaryLight: '#EEF2FF',
  success: '#10B981',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  warningDark: '#D97706',
  danger: '#EF4444',
  dangerLight: '#FEF2F2',
  purple: '#8B5CF6',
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

const AVATAR_COLORS = [
  '#4F46E5', '#7C3AED', '#EC4899', '#EF4444',
  '#F59E0B', '#10B981', '#3B82F6', '#6366F1',
  '#8B5CF6', '#14B8A6', '#F97316', '#06B6D4',
];

// ============================================================
// UTILITY FUNCTIONS
// ============================================================
const formatCurrency = (amount: number): string => {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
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

const generateInvoiceNumber = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const seq = String(Math.floor(Math.random() * 999) + 1).padStart(3, '0');
  return `INV-${year}${month}-${seq}`;
};

const generateDueDate = (days: number = 30): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getTodayFormatted = (): string =>
  new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const getTodayISO = (): string => new Date().toISOString().split('T')[0];

const getDueDateISO = (days: number = 30): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

// ============================================================
// MOCK DATA
// ============================================================
const mockParties: Party[] = [
  { id: '1', name: 'ABC Traders', gstin: '27AABCU9603R1ZM', phone: '9876543210', state: 'Maharashtra' },
  { id: '2', name: 'XYZ Enterprises', gstin: '29AABCU9603R1ZN', phone: '9876543211', state: 'Karnataka' },
  { id: '3', name: 'Global Industries', gstin: '27AABCU9603R1ZO', phone: '9876543212', state: 'Maharashtra' },
  { id: '4', name: 'Tech Solutions Ltd', gstin: '07AABCU9603R1ZP', phone: '9876543213', state: 'Delhi' },
  { id: '5', name: 'Sharma Electronics', gstin: '27AABCU9603R1ZQ', phone: '9876543214', state: 'Maharashtra' },
];

const mockItems: ItemMaster[] = [
  { id: '1', name: 'Laptop - Dell XPS 15', type: 'goods', unit: 'Pcs', salePrice: 85000, gstRate: 18, hsnCode: '8471', stock: 25 },
  { id: '2', name: 'Wireless Mouse', type: 'goods', unit: 'Pcs', salePrice: 1500, gstRate: 18, hsnCode: '8471', stock: 50 },
  { id: '3', name: 'USB-C Hub', type: 'goods', unit: 'Pcs', salePrice: 2500, gstRate: 18, hsnCode: '8473', stock: 45 },
  { id: '4', name: 'Mechanical Keyboard', type: 'goods', unit: 'Pcs', salePrice: 4500, gstRate: 18, hsnCode: '8471', stock: 30 },
  { id: '5', name: 'Monitor 27" 4K', type: 'goods', unit: 'Pcs', salePrice: 32000, gstRate: 18, hsnCode: '8528', stock: 15 },
  { id: '6', name: 'IT Support Service', type: 'service', unit: 'Hour', salePrice: 2000, gstRate: 18, hsnCode: '9983' },
  { id: '7', name: 'Software License', type: 'service', unit: 'Pcs', salePrice: 12000, gstRate: 18, hsnCode: '9984' },
];

// ============================================================
// COMPONENT: Bottom Sheet Modal
// ============================================================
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
        Animated.timing(overlayAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(overlayAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 600, duration: 250, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <View style={bsStyles.container}>
        <Animated.View style={[bsStyles.overlay, { opacity: overlayAnim }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[bsStyles.content, { maxHeight, transform: [{ translateY: slideAnim }] }]}>
          <View style={bsStyles.handleContainer}>
            <View style={bsStyles.handle} />
          </View>
          <View style={bsStyles.header}>
            <View style={{ flex: 1 }}>
              <Text style={bsStyles.title}>{title}</Text>
              {subtitle && <Text style={bsStyles.subtitle}>{subtitle}</Text>}
            </View>
            <TouchableOpacity style={bsStyles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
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
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.overlay },
  content: { backgroundColor: COLORS.card, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  handleContainer: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#D1D5DB' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 24, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginBottom: 2 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary },
  closeBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center',
  },
});

// ============================================================
// COMPONENT: Center Modal
// ============================================================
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
        Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, tension: 65, friction: 8, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(overlayAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 0.8, duration: 200, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <View style={cmStyles.container}>
        <Animated.View style={[cmStyles.overlay, { opacity: overlayAnim }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[cmStyles.content, { transform: [{ scale: scaleAnim }] }]}>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};

const cmStyles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: COLORS.overlay },
  content: {
    backgroundColor: COLORS.card, borderRadius: 28, padding: 28,
    width: '100%', maxWidth: 400, ...SHADOWS.large,
  },
});

// ============================================================
// COMPONENT: Section Header
// ============================================================
const SectionHeader: React.FC<{
  icon: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
}> = ({ icon, iconColor = COLORS.primary, title, subtitle, rightElement }) => (
  <View style={secStyles.container}>
    <View style={[secStyles.iconBg, { backgroundColor: iconColor + '15' }]}>
      <Ionicons name={icon as any} size={18} color={iconColor} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={secStyles.title}>{title}</Text>
      {subtitle && <Text style={secStyles.subtitle}>{subtitle}</Text>}
    </View>
    {rightElement}
  </View>
);

const secStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10, paddingHorizontal: 4 },
  iconBg: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
});

// ============================================================
// COMPONENT: Quantity Stepper
// ============================================================
const QuantityStepper: React.FC<{
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  unit?: string;
}> = ({ value, onChange, min = 1, max = 9999, unit = 'Pcs' }) => {
  const pressAnim = useRef(new Animated.Value(1)).current;

  const handleChange = (delta: number) => {
    const newVal = Math.max(min, Math.min(max, value + delta));
    onChange(newVal);
    Animated.sequence([
      Animated.spring(pressAnim, { toValue: 0.95, useNativeDriver: true }),
      Animated.spring(pressAnim, { toValue: 1, friction: 3, useNativeDriver: true }),
    ]).start();
  };

  return (
    <Animated.View style={[qsStyles.container, { transform: [{ scale: pressAnim }] }]}>
      <TouchableOpacity
        style={[qsStyles.btn, value <= min && qsStyles.btnDisabled]}
        onPress={() => handleChange(-1)}
        disabled={value <= min}
        activeOpacity={0.7}
      >
        <Ionicons name="remove" size={22} color={value <= min ? COLORS.textTertiary : COLORS.primary} />
      </TouchableOpacity>
      <View style={qsStyles.valueContainer}>
        <Text style={qsStyles.value}>{value}</Text>
        <Text style={qsStyles.unit}>{unit}</Text>
      </View>
      <TouchableOpacity
        style={[qsStyles.btn, value >= max && qsStyles.btnDisabled]}
        onPress={() => handleChange(1)}
        disabled={value >= max}
        activeOpacity={0.7}
      >
        <Ionicons name="add" size={22} color={value >= max ? COLORS.textTertiary : COLORS.primary} />
      </TouchableOpacity>
    </Animated.View>
  );
};

const qsStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  btn: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  btnDisabled: { backgroundColor: COLORS.borderLight },
  valueContainer: { alignItems: 'center', minWidth: 70, paddingHorizontal: 8 },
  value: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  unit: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});

// ============================================================
// COMPONENT: Party Selector Modal
// ============================================================
const PartySelectorModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelect: (party: Party) => void;
  onAddNew: () => void;
}> = React.memo(({ visible, onClose, onSelect, onAddNew }) => {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return mockParties;
    const q = search.toLowerCase();
    return mockParties.filter(
      (p) => p.name.toLowerCase().includes(q) || p.gstin.toLowerCase().includes(q) || p.phone.includes(q)
    );
  }, [search]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Select Customer" subtitle={`${mockParties.length} customers available`}>
      <View style={psStyles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.textTertiary} />
        <TextInput style={psStyles.searchInput} placeholder="Search by name, GSTIN, or phone..." placeholderTextColor={COLORS.textTertiary} value={search} onChangeText={setSearch} autoCorrect={false} />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textTertiary} />
          </TouchableOpacity>
        )}
      </View>
      <ScrollView style={psStyles.list} showsVerticalScrollIndicator={false} bounces={false}>
        {filtered.length === 0 ? (
          <View style={psStyles.emptyContainer}>
            <Ionicons name="search" size={40} color={COLORS.textTertiary} />
            <Text style={psStyles.emptyText}>No customers found</Text>
          </View>
        ) : (
          filtered.map((party) => (
            <TouchableOpacity key={party.id} style={psStyles.partyItem} onPress={() => { onSelect(party); setSearch(''); }} activeOpacity={0.7}>
              <View style={[psStyles.avatar, { backgroundColor: getAvatarColor(party.name) }]}>
                <Text style={psStyles.avatarText}>{getInitials(party.name)}</Text>
              </View>
              <View style={psStyles.info}>
                <Text style={psStyles.name}>{party.name}</Text>
                <Text style={psStyles.detail}>{party.gstin}</Text>
                {party.state && <Text style={psStyles.state}>{party.state}</Text>}
              </View>
              <View style={psStyles.phoneBadge}>
                <Ionicons name="call-outline" size={12} color={COLORS.textSecondary} />
                <Text style={psStyles.phoneText}>{party.phone.slice(-4)}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
      <TouchableOpacity style={psStyles.addNewBtn} onPress={onAddNew} activeOpacity={0.7}>
        <View style={psStyles.addNewIcon}><Ionicons name="add" size={22} color={COLORS.primary} /></View>
        <Text style={psStyles.addNewText}>Add New Customer</Text>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
      </TouchableOpacity>
    </BottomSheet>
  );
});

const psStyles = StyleSheet.create({
  searchContainer: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.borderLight, borderRadius: 14, paddingHorizontal: 14, marginHorizontal: 24, marginTop: 16, marginBottom: 8, height: 50 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text, paddingVertical: 0 },
  list: { maxHeight: 400, paddingHorizontal: 16 },
  emptyContainer: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary },
  partyItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, marginVertical: 3, gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 },
  detail: { fontSize: 12, color: COLORS.textSecondary },
  state: { fontSize: 11, color: COLORS.textTertiary, marginTop: 2 },
  phoneBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.borderLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  phoneText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  addNewBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingVertical: 18, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  addNewIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  addNewText: { flex: 1, fontSize: 16, fontWeight: '600', color: COLORS.primary },
});

// ============================================================
// COMPONENT: Item Selector Modal
// ============================================================
const ItemSelectorModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelect: (item: ItemMaster) => void;
  onAddNew: () => void;
  existingItemIds: string[];
}> = React.memo(({ visible, onClose, onSelect, onAddNew, existingItemIds }) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'goods' | 'service'>('all');

  const filtered = useMemo(() => {
    let result = [...mockItems];
    if (filterType !== 'all') result = result.filter((i) => i.type === filterType);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((i) => i.name.toLowerCase().includes(q) || (i.hsnCode && i.hsnCode.includes(q)));
    }
    return result;
  }, [search, filterType]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Select Item" subtitle={`${mockItems.length} items in catalog`}>
      <View style={isStyles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.textTertiary} />
        <TextInput style={isStyles.searchInput} placeholder="Search items or HSN code..." placeholderTextColor={COLORS.textTertiary} value={search} onChangeText={setSearch} autoCorrect={false} />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textTertiary} />
          </TouchableOpacity>
        )}
      </View>
      <View style={isStyles.filterRow}>
        {(['all', 'goods', 'service'] as const).map((type) => (
          <TouchableOpacity key={type} style={[isStyles.filterChip, filterType === type && isStyles.filterChipActive]} onPress={() => setFilterType(type)} activeOpacity={0.7}>
            <Text style={[isStyles.filterChipText, filterType === type && isStyles.filterChipTextActive]}>
              {type === 'all' ? 'All' : type === 'goods' ? '📦 Goods' : '🔧 Services'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView style={isStyles.list} showsVerticalScrollIndicator={false} bounces={false}>
        {filtered.length === 0 ? (
          <View style={isStyles.emptyContainer}>
            <MaterialCommunityIcons name="package-variant" size={40} color={COLORS.textTertiary} />
            <Text style={isStyles.emptyText}>No items found</Text>
          </View>
        ) : (
          filtered.map((item) => {
            const isAdded = existingItemIds.includes(item.id);
            return (
              <TouchableOpacity key={item.id} style={[isStyles.itemRow, isAdded && isStyles.itemRowAdded]} onPress={() => { onSelect(item); setSearch(''); }} activeOpacity={0.7}>
                <View style={[isStyles.itemIcon, { backgroundColor: item.type === 'goods' ? COLORS.primaryLight : COLORS.purpleLight }]}>
                  <Ionicons name={item.type === 'goods' ? 'cube' : 'construct'} size={20} color={item.type === 'goods' ? COLORS.primary : COLORS.purple} />
                </View>
                <View style={isStyles.itemInfo}>
                  <Text style={isStyles.itemName} numberOfLines={1}>{item.name}</Text>
                  <View style={isStyles.itemMeta}>
                    {item.hsnCode && <Text style={isStyles.itemMetaText}>HSN: {item.hsnCode}</Text>}
                    <Text style={isStyles.itemMetaText}>GST: {item.gstRate}%</Text>
                    {item.type === 'goods' && item.stock !== undefined && (
                      <Text style={[isStyles.itemMetaText, item.stock <= 5 && { color: COLORS.danger }]}>Stock: {item.stock}</Text>
                    )}
                  </View>
                </View>
                <View style={isStyles.priceCol}>
                  <Text style={isStyles.itemPrice}>{formatCurrency(item.salePrice)}</Text>
                  {isAdded && <View style={isStyles.addedBadge}><Text style={isStyles.addedBadgeText}>Added</Text></View>}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
      <TouchableOpacity style={isStyles.addNewBtn} onPress={onAddNew} activeOpacity={0.7}>
        <View style={isStyles.addNewIcon}><Ionicons name="add" size={22} color={COLORS.primary} /></View>
        <Text style={isStyles.addNewText}>Create New Item</Text>
        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
      </TouchableOpacity>
    </BottomSheet>
  );
});

const isStyles = StyleSheet.create({
  searchContainer: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.borderLight, borderRadius: 14, paddingHorizontal: 14, marginHorizontal: 24, marginTop: 16, marginBottom: 8, height: 50 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text, paddingVertical: 0 },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 24, paddingBottom: 12 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.borderLight, borderWidth: 1.5, borderColor: 'transparent' },
  filterChipActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  filterChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  filterChipTextActive: { color: COLORS.primary },
  list: { maxHeight: 380, paddingHorizontal: 16 },
  emptyContainer: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary },
  itemRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, marginVertical: 3, gap: 12 },
  itemRowAdded: { backgroundColor: COLORS.successLight },
  itemIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  itemMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  itemMetaText: { fontSize: 12, color: COLORS.textSecondary },
  priceCol: { alignItems: 'flex-end', gap: 4 },
  itemPrice: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  addedBadge: { backgroundColor: COLORS.success, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  addedBadgeText: { fontSize: 10, fontWeight: '600', color: '#FFFFFF' },
  addNewBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingVertical: 18, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  addNewIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  addNewText: { flex: 1, fontSize: 16, fontWeight: '600', color: COLORS.primary },
});

// ============================================================
// COMPONENT: Item Editor Modal
// ============================================================
const ItemEditorModal: React.FC<{
  visible: boolean;
  item: ItemMaster | null;
  onClose: () => void;
  onAdd: (item: InvoiceItem) => void;
}> = ({ visible, item, onClose, onAdd }) => {
  const [quantity, setQuantity] = useState(1);
  const [rate, setRate] = useState('');
  const [discount, setDiscount] = useState('');
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');

  useEffect(() => {
    if (item && visible) {
      setQuantity(1);
      setRate(item.salePrice.toString());
      setDiscount('');
      setDiscountType('amount');
    }
  }, [item, visible]);

  if (!item) return null;

  const rateNum = parseFloat(rate) || 0;
  const discountNum = parseFloat(discount) || 0;
  const lineBase = quantity * rateNum;
  const discountAmt = discountType === 'percent' ? (lineBase * discountNum) / 100 : discountNum;
  const taxable = Math.max(0, lineBase - discountAmt);
  const gstAmount = (taxable * item.gstRate) / 100;
  const lineTotal = taxable + gstAmount;
  const isValid = quantity > 0 && rateNum > 0;

  const handleAdd = () => {
    if (!isValid) return;
    onAdd({
      id: Date.now().toString(),
      itemId: item.id,
      name: item.name,
      itemType: item.type,
      quantity,
      unit: item.unit,
      rate: rateNum,
      discount: discountAmt,
      discountType,
      gstRate: item.gstRate,
      hsnCode: item.hsnCode,
      total: taxable,
    });
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Add Item Details" subtitle={item.name} maxHeight="92%">
      <ScrollView showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20 }}>
        {/* Item Preview */}
        <View style={ieStyles.previewCard}>
          <View style={[ieStyles.previewIcon, { backgroundColor: item.type === 'goods' ? COLORS.primaryLight : COLORS.purpleLight }]}>
            <Ionicons name={item.type === 'goods' ? 'cube' : 'construct'} size={24} color={item.type === 'goods' ? COLORS.primary : COLORS.purple} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={ieStyles.previewName}>{item.name}</Text>
            <View style={ieStyles.previewMeta}>
              <Text style={ieStyles.previewMetaText}>{item.unit}</Text>
              {item.hsnCode && <Text style={ieStyles.previewMetaText}>HSN: {item.hsnCode}</Text>}
              <Text style={ieStyles.previewMetaText}>GST: {item.gstRate}%</Text>
              {item.type === 'goods' && item.stock !== undefined && (
                <Text style={[ieStyles.previewMetaText, { color: item.stock <= 5 ? COLORS.danger : COLORS.success }]}>Stock: {item.stock}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Quantity */}
        <View style={ieStyles.section}>
          <Text style={ieStyles.sectionLabel}>Quantity</Text>
          <QuantityStepper value={quantity} onChange={setQuantity} unit={item.unit} max={item.type === 'goods' && item.stock ? item.stock : 9999} />
          {item.type === 'goods' && item.stock !== undefined && quantity > item.stock && (
            <View style={ieStyles.warningRow}>
              <Ionicons name="warning" size={14} color={COLORS.warningDark} />
              <Text style={ieStyles.warningText}>Exceeds available stock ({item.stock})</Text>
            </View>
          )}
        </View>

        {/* Rate */}
        <View style={ieStyles.section}>
          <Text style={ieStyles.sectionLabel}>Rate per {item.unit}</Text>
          <View style={ieStyles.inputWrapper}>
            <Text style={ieStyles.inputPrefix}>₹</Text>
            <TextInput style={ieStyles.inputField} value={rate} onChangeText={setRate} placeholder="0.00" placeholderTextColor={COLORS.textTertiary} keyboardType="numeric" />
          </View>
          <Text style={ieStyles.infoText}>Default: {formatCurrency(item.salePrice)}</Text>
        </View>

        {/* Discount */}
        <View style={ieStyles.section}>
          <Text style={ieStyles.sectionLabel}>Discount</Text>
          <View style={ieStyles.discountRow}>
            <View style={ieStyles.discountInputContainer}>
              {discountType === 'amount' && <Text style={ieStyles.inputPrefix}>₹</Text>}
              <TextInput style={ieStyles.discountInput} value={discount} onChangeText={setDiscount} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textTertiary} />
              {discountType === 'percent' && <Text style={ieStyles.inputSuffix}>%</Text>}
            </View>
            <View style={ieStyles.discountToggle}>
              <TouchableOpacity style={[ieStyles.toggleBtn, discountType === 'amount' && ieStyles.toggleBtnActive]} onPress={() => setDiscountType('amount')}>
                <Text style={[ieStyles.toggleBtnText, discountType === 'amount' && ieStyles.toggleBtnTextActive]}>₹</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[ieStyles.toggleBtn, discountType === 'percent' && ieStyles.toggleBtnActive]} onPress={() => setDiscountType('percent')}>
                <Text style={[ieStyles.toggleBtnText, discountType === 'percent' && ieStyles.toggleBtnTextActive]}>%</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Breakdown */}
        <View style={ieStyles.breakdownCard}>
          <View style={ieStyles.breakdownRow}><Text style={ieStyles.breakdownLabel}>Base ({quantity} × {formatCurrency(rateNum)})</Text><Text style={ieStyles.breakdownValue}>{formatCurrency(lineBase)}</Text></View>
          {discountAmt > 0 && <View style={ieStyles.breakdownRow}><Text style={ieStyles.breakdownLabel}>Discount</Text><Text style={[ieStyles.breakdownValue, { color: COLORS.success }]}>-{formatCurrency(discountAmt)}</Text></View>}
          <View style={ieStyles.breakdownRow}><Text style={ieStyles.breakdownLabel}>Taxable</Text><Text style={ieStyles.breakdownValue}>{formatCurrency(taxable)}</Text></View>
          <View style={ieStyles.breakdownRow}><Text style={ieStyles.breakdownLabel}>GST ({item.gstRate}%)</Text><Text style={ieStyles.breakdownValue}>{formatCurrency(gstAmount)}</Text></View>
          <View style={ieStyles.breakdownDivider} />
          <View style={ieStyles.breakdownRow}><Text style={ieStyles.breakdownTotal}>Line Total</Text><Text style={ieStyles.breakdownTotalValue}>{formatCurrency(lineTotal)}</Text></View>
        </View>

        <TouchableOpacity style={[ieStyles.addBtn, !isValid && ieStyles.addBtnDisabled]} onPress={handleAdd} disabled={!isValid} activeOpacity={0.8}>
          <Ionicons name="add-circle" size={22} color="#FFFFFF" />
          <Text style={ieStyles.addBtnText}>Add to Invoice</Text>
        </TouchableOpacity>
        <View style={{ height: 30 }} />
      </ScrollView>
    </BottomSheet>
  );
};

const ieStyles = StyleSheet.create({
  previewCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORS.borderLight, borderRadius: 16, padding: 16, marginBottom: 24 },
  previewIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  previewName: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  previewMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  previewMetaText: { fontSize: 12, color: COLORS.textSecondary },
  section: { marginBottom: 20 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 12 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.borderLight, borderRadius: 14, paddingHorizontal: 14, height: 50 },
  inputPrefix: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary, marginRight: 6 },
  inputSuffix: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary, marginLeft: 6 },
  inputField: { flex: 1, fontSize: 18, fontWeight: '600', color: COLORS.text, paddingVertical: 0 },
  infoText: { fontSize: 12, color: COLORS.textTertiary, marginTop: 6, paddingHorizontal: 4 },
  warningRow: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.warningLight, padding: 10, borderRadius: 10, marginTop: 10 },
  warningText: { fontSize: 13, color: COLORS.warningDark },
  discountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  discountInputContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.borderLight, borderRadius: 14, paddingHorizontal: 14, height: 50 },
  discountInput: { flex: 1, fontSize: 18, fontWeight: '600', color: COLORS.text, paddingVertical: 0 },
  discountToggle: { flexDirection: 'row', backgroundColor: COLORS.borderLight, borderRadius: 12, padding: 4 },
  toggleBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  toggleBtnActive: { backgroundColor: COLORS.primary },
  toggleBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.textSecondary },
  toggleBtnTextActive: { color: '#FFFFFF' },
  breakdownCard: { backgroundColor: COLORS.borderLight, borderRadius: 16, padding: 16, marginBottom: 24 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  breakdownLabel: { fontSize: 14, color: COLORS.textSecondary },
  breakdownValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  breakdownDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 8 },
  breakdownTotal: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  breakdownTotalValue: { fontSize: 18, fontWeight: '800', color: COLORS.primary },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 16, ...SHADOWS.medium, shadowColor: COLORS.primary },
  addBtnDisabled: { backgroundColor: '#D1D5DB', shadowOpacity: 0 },
  addBtnText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
});

// ============================================================
// COMPONENT: Invoice Item Card
// ============================================================
const InvoiceItemCard: React.FC<{
  item: InvoiceItem;
  isInterState: boolean;
  onUpdateQuantity: (delta: number) => void;
  onDelete: () => void;
  index: number;
}> = React.memo(({ item, isInterState, onUpdateQuantity, onDelete, index }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const delay = Math.min(index * 60, 300);
    const animation = Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, delay, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, delay, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [index]);

  const lineBase = item.quantity * item.rate;
  const taxable = lineBase - item.discount;
  const gstAmount = (taxable * item.gstRate) / 100;
  const lineTotal = taxable + gstAmount;

  return (
    <Animated.View style={[icStyles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={icStyles.header}>
        <View style={[icStyles.typeBadge, { backgroundColor: item.itemType === 'goods' ? COLORS.primaryLight : COLORS.purpleLight }]}>
          <Ionicons name={item.itemType === 'goods' ? 'cube' : 'construct'} size={14} color={item.itemType === 'goods' ? COLORS.primary : COLORS.purple} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={icStyles.itemName} numberOfLines={1}>{item.name}</Text>
          <Text style={icStyles.itemMeta}>
            {formatCurrency(item.rate)} × {item.quantity} {item.unit}
            {item.discount > 0 ? ` • Disc: ${formatCurrency(item.discount)}` : ''}
          </Text>
        </View>
        <TouchableOpacity style={icStyles.deleteBtn} onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
        </TouchableOpacity>
      </View>
      <View style={icStyles.amountRow}>
        <Text style={icStyles.gstText}>GST {item.gstRate}%: {formatCurrency(gstAmount)}</Text>
        <Text style={icStyles.lineTotal}>{formatCurrency(lineTotal)}</Text>
      </View>
      <View style={icStyles.qtyRow}>
        <TouchableOpacity style={[icStyles.qtyBtn, item.quantity <= 1 && icStyles.qtyBtnDisabled]} onPress={() => onUpdateQuantity(-1)} disabled={item.quantity <= 1}>
          <Ionicons name="remove" size={16} color={item.quantity <= 1 ? COLORS.textTertiary : COLORS.primary} />
        </TouchableOpacity>
        <Text style={icStyles.qtyValue}>{item.quantity}</Text>
        <TouchableOpacity style={icStyles.qtyBtn} onPress={() => onUpdateQuantity(1)}>
          <Ionicons name="add" size={16} color={COLORS.primary} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
});

const icStyles = StyleSheet.create({
  container: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 10, ...SHADOWS.small },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  typeBadge: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  itemName: { fontSize: 15, fontWeight: '600', color: COLORS.text, marginBottom: 2 },
  itemMeta: { fontSize: 12, color: COLORS.textSecondary },
  deleteBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center' },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  gstText: { fontSize: 11, color: COLORS.textTertiary },
  lineTotal: { fontSize: 17, fontWeight: '700', color: COLORS.primary },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  qtyBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  qtyBtnDisabled: { backgroundColor: COLORS.borderLight },
  qtyValue: { fontSize: 16, fontWeight: '700', color: COLORS.text, minWidth: 30, textAlign: 'center' },
});

// ============================================================
// COMPONENT: Summary Card
// ============================================================
const SummaryCard: React.FC<{
  totals: InvoiceTotals;
  isInterState: boolean;
  onToggleInterState: (v: boolean) => void;
}> = React.memo(({ totals, isInterState, onToggleInterState }) => (
  <View style={scStyles.card}>
    <View style={scStyles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={scStyles.toggleTitle}>Inter-state supply</Text>
        <Text style={scStyles.toggleSubtitle}>{isInterState ? 'IGST applicable' : 'CGST + SGST applicable'}</Text>
      </View>
      <Switch value={isInterState} onValueChange={onToggleInterState} thumbColor={isInterState ? COLORS.primary : '#E5E7EB'} trackColor={{ true: COLORS.primaryLight, false: COLORS.borderLight }} />
    </View>
    <View style={scStyles.divider} />
    <View style={scStyles.row}><Text style={scStyles.label}>Subtotal ({totals.totalItems} items, {totals.totalQuantity} qty)</Text><Text style={scStyles.value}>{formatCurrency(totals.subtotal)}</Text></View>
    {totals.totalDiscount > 0 && <View style={scStyles.row}><Text style={scStyles.label}>Discount</Text><Text style={[scStyles.value, { color: COLORS.success }]}>-{formatCurrency(totals.totalDiscount)}</Text></View>}
    <View style={scStyles.row}><Text style={scStyles.label}>Taxable Amount</Text><Text style={scStyles.value}>{formatCurrency(totals.taxableAmount)}</Text></View>
    {!isInterState ? (
      <>
        <View style={scStyles.row}><Text style={scStyles.label}>CGST</Text><Text style={scStyles.value}>{formatCurrency(totals.totalCGST)}</Text></View>
        <View style={scStyles.row}><Text style={scStyles.label}>SGST</Text><Text style={scStyles.value}>{formatCurrency(totals.totalSGST)}</Text></View>
      </>
    ) : (
      <View style={scStyles.row}><Text style={scStyles.label}>IGST</Text><Text style={scStyles.value}>{formatCurrency(totals.totalIGST)}</Text></View>
    )}
    <View style={scStyles.totalDivider} />
    <View style={scStyles.row}><Text style={scStyles.grandLabel}>Grand Total</Text><Text style={scStyles.grandValue}>{formatCurrency(totals.grandTotal)}</Text></View>
  </View>
));

const scStyles = StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 16, ...SHADOWS.medium },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  toggleTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  toggleSubtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  label: { fontSize: 14, color: COLORS.textSecondary },
  value: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  totalDivider: { height: 1.5, backgroundColor: COLORS.border, marginVertical: 10 },
  grandLabel: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  grandValue: { fontSize: 22, fontWeight: '800', color: COLORS.primary },
});

// ============================================================
// COMPONENT: Delete Item Modal
// ============================================================
const DeleteItemModal: React.FC<{
  visible: boolean;
  itemName: string;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ visible, itemName, onConfirm, onClose }) => (
  <CenterModal visible={visible} onClose={onClose}>
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.dangerLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <Ionicons name="trash" size={28} color={COLORS.danger} />
      </View>
      <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 8 }}>Remove Item?</Text>
      <Text style={{ fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 24 }}>
        Remove <Text style={{ fontWeight: '700', color: COLORS.text }}>{itemName}</Text> from invoice?
      </Text>
      <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
        <TouchableOpacity style={{ flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: COLORS.borderLight, alignItems: 'center' }} onPress={onClose} activeOpacity={0.7}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.textSecondary }}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 1.3, flexDirection: 'row', paddingVertical: 14, borderRadius: 14, backgroundColor: COLORS.danger, alignItems: 'center', justifyContent: 'center', gap: 6 }} onPress={onConfirm} activeOpacity={0.8}>
          <Ionicons name="trash" size={18} color="#FFFFFF" />
          <Text style={{ fontSize: 16, fontWeight: '600', color: '#FFFFFF' }}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  </CenterModal>
);

// ============================================================
// COMPONENT: Save Success Modal
// ============================================================
const SaveSuccessModal: React.FC<{
  visible: boolean;
  invoiceNumber: string;
  partyName: string;
  grandTotal: number;
  onViewInvoice: () => void;
  onGoToSales: () => void;
}> = ({ visible, invoiceNumber, partyName, grandTotal, onViewInvoice, onGoToSales }) => (
  <CenterModal visible={visible} onClose={onGoToSales}>
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.successLight, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
        <Ionicons name="checkmark-circle" size={48} color={COLORS.success} />
      </View>
      <Text style={{ fontSize: 22, fontWeight: '800', color: COLORS.text, marginBottom: 6 }}>Invoice Created! 🎉</Text>
      <Text style={{ fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 16 }}>
        Your invoice has been saved successfully
      </Text>
      <View style={{ width: '100%', backgroundColor: COLORS.borderLight, borderRadius: 16, padding: 16, marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>Invoice No.</Text>
          <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.text }}>{invoiceNumber}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>Customer</Text>
          <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.text }}>{partyName}</Text>
        </View>
        <View style={{ height: 1, backgroundColor: COLORS.border, marginVertical: 4 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.textSecondary }}>Grand Total</Text>
          <Text style={{ fontSize: 18, fontWeight: '800', color: COLORS.primary }}>{formatCurrency(grandTotal)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
        <TouchableOpacity
          style={{ flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: COLORS.borderLight, alignItems: 'center' }}
          onPress={onViewInvoice} activeOpacity={0.7}
        >
          <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.textSecondary }}>View Invoice</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={{ flex: 1.3, flexDirection: 'row', paddingVertical: 14, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', gap: 6 }}
          onPress={onGoToSales} activeOpacity={0.8}
        >
          <Ionicons name="list" size={18} color="#FFFFFF" />
          <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF' }}>Go to Sales</Text>
        </TouchableOpacity>
      </View>
    </View>
  </CenterModal>
);

// ============================================================
// MAIN COMPONENT
// ============================================================
const NewInvoiceScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const insets = useSafeAreaInsets();

  // Basic fields
  const [invoiceNumber] = useState(generateInvoiceNumber);
  const [autoInvoiceNumber, setAutoInvoiceNumber] = useState(true);
  const [manualInvoiceNumber, setManualInvoiceNumber] = useState('');
  const [invoiceDate] = useState(getTodayFormatted);
  const [dueDate] = useState(() => generateDueDate(30));

  // Party & Items
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([]);
  const [notes, setNotes] = useState('');
  const [isInterState, setIsInterState] = useState(false);

  // Modal states
  const [showPartySelector, setShowPartySelector] = useState(false);
  const [showItemSelector, setShowItemSelector] = useState(false);
  const [showItemEditor, setShowItemEditor] = useState(false);
  const [editorItem, setEditorItem] = useState<ItemMaster | null>(null);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Saved invoice reference for success modal
  const [savedInvoice, setSavedInvoice] = useState<any>(null);

  // Handle returned item from create screen
  useEffect(() => {
    const params = route.params as any;
    if (params?.newItem) {
      setEditorItem(params.newItem);
      setShowItemEditor(true);
    }
  }, [route.params]);

  // Current invoice number
  const currentInvoiceNumber = autoInvoiceNumber ? invoiceNumber : (manualInvoiceNumber || invoiceNumber);

  // Totals
  const totals = useMemo<InvoiceTotals>(() => {
    let subtotal = 0, totalDiscount = 0, totalCGST = 0, totalSGST = 0, totalIGST = 0, totalQuantity = 0;
    invoiceItems.forEach((item) => {
      const lineBase = item.quantity * item.rate;
      const taxable = lineBase - item.discount;
      subtotal += lineBase;
      totalDiscount += item.discount;
      totalQuantity += item.quantity;
      if (isInterState) {
        totalIGST += (taxable * item.gstRate) / 100;
      } else {
        totalCGST += (taxable * item.gstRate) / 200;
        totalSGST += (taxable * item.gstRate) / 200;
      }
    });
    const totalTax = totalCGST + totalSGST + totalIGST;
    const taxableAmount = subtotal - totalDiscount;
    const grandTotal = taxableAmount + totalTax;
    return { subtotal, totalDiscount, taxableAmount, totalCGST, totalSGST, totalIGST, totalTax, grandTotal, totalItems: invoiceItems.length, totalQuantity };
  }, [invoiceItems, isInterState]);

  const existingItemIds = useMemo(() => invoiceItems.map((i) => i.itemId), [invoiceItems]);

  // Callbacks
  const handleSelectParty = useCallback((party: Party) => {
    setSelectedParty(party);
    setShowPartySelector(false);
  }, []);

  const handleSelectItem = useCallback((item: ItemMaster) => {
    setEditorItem(item);
    setShowItemSelector(false);
    setShowItemEditor(true);
  }, []);

  const handleAddItemToInvoice = useCallback((item: InvoiceItem) => {
    setInvoiceItems((prev) => [...prev, item]);
  }, []);

  const handleUpdateQuantity = useCallback((itemId: string, delta: number) => {
    setInvoiceItems((prev) => prev.map((item) => {
      if (item.id === itemId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty, total: newQty * item.rate - item.discount };
      }
      return item;
    }));
  }, []);

  const handleRemoveItem = useCallback(() => {
    if (deleteItemId) {
      setInvoiceItems((prev) => prev.filter((i) => i.id !== deleteItemId));
      setDeleteItemId(null);
    }
  }, [deleteItemId]);

  // ✅ SAVE INVOICE - Navigate to Sales screen with invoice data
  const handleSave = useCallback(() => {
    if (!selectedParty) {
      Alert.alert('Missing Customer', 'Please select a customer before saving.');
      return;
    }
    if (invoiceItems.length === 0) {
      Alert.alert('No Items', 'Please add at least one item to the invoice.');
      return;
    }

    setIsSaving(true);

    // Simulate save delay
    setTimeout(() => {
      const newInvoice = {
        id: Date.now().toString(),
        invoiceNumber: currentInvoiceNumber,
        partyName: selectedParty.name,
        date: getTodayISO(),
        dueDate: getDueDateISO(30),
        grandTotal: totals.grandTotal,
        amountPaid: 0,
        balance: totals.grandTotal,
        status: 'pending' as const,
        itemCount: invoiceItems.length,
      };

      setSavedInvoice(newInvoice);
      setIsSaving(false);
      setShowSaveSuccess(true);
    }, 800);
  }, [selectedParty, invoiceItems, currentInvoiceNumber, totals]);

  // ✅ Navigate to Sales with new invoice
  const handleGoToSales = useCallback(() => {
    setShowSaveSuccess(false);
    if (savedInvoice) {
      navigation.navigate('Sales', { newInvoice: savedInvoice });
    }
  }, [savedInvoice, navigation]);

  // ✅ View the saved invoice details
  const handleViewInvoice = useCallback(() => {
    setShowSaveSuccess(false);
    if (savedInvoice) {
      navigation.navigate('InvoiceDetails', { invoiceId: savedInvoice.id });
    }
  }, [savedInvoice, navigation]);

  const handleBack = useCallback(() => {
    if (invoiceItems.length > 0 || selectedParty) {
      setShowDiscardModal(true);
    } else {
      navigation.goBack();
    }
  }, [invoiceItems.length, selectedParty, navigation]);

  const deleteItemName = useMemo(() => {
    const item = invoiceItems.find((i) => i.id === deleteItemId);
    return item?.name || '';
  }, [deleteItemId, invoiceItems]);

  // ============ RENDER ============
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.card} />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleBack}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>New Invoice</Text>
            <Text style={styles.headerSubtitle}>{currentInvoiceNumber}</Text>
          </View>
          <TouchableOpacity style={styles.headerBtn}>
            <Feather name="more-vertical" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Invoice Info Card */}
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <View style={[styles.infoIcon, { backgroundColor: COLORS.primaryLight }]}>
                    <Ionicons name="document-text" size={18} color={COLORS.primary} />
                  </View>
                  <View>
                    <Text style={styles.infoLabel}>Invoice No.</Text>
                    <View style={styles.invoiceNoRow}>
                      {autoInvoiceNumber ? (
                        <Text style={styles.infoValue}>{invoiceNumber}</Text>
                      ) : (
                        <TextInput style={styles.invoiceNoInput} value={manualInvoiceNumber} onChangeText={setManualInvoiceNumber} placeholder={invoiceNumber} placeholderTextColor={COLORS.textTertiary} />
                      )}
                      <TouchableOpacity onPress={() => setAutoInvoiceNumber((p) => !p)} style={styles.editIcon}>
                        <Feather name={autoInvoiceNumber ? 'edit-2' : 'lock'} size={14} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.infoCaption}>{autoInvoiceNumber ? 'Auto' : 'Manual'}</Text>
                  </View>
                </View>
                <View style={styles.infoSep} />
                <View style={styles.infoItem}>
                  <View style={[styles.infoIcon, { backgroundColor: COLORS.successLight }]}>
                    <Ionicons name="calendar" size={18} color={COLORS.success} />
                  </View>
                  <View>
                    <Text style={styles.infoLabel}>Date</Text>
                    <Text style={styles.infoValue}>{invoiceDate}</Text>
                    <Text style={styles.infoCaption}>Due: {dueDate}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Customer */}
            <SectionHeader icon="person" title="Customer" subtitle={selectedParty ? 'Selected' : 'Required'} />
            <TouchableOpacity style={[styles.selectionCard, selectedParty && styles.selectionCardSelected]} onPress={() => setShowPartySelector(true)} activeOpacity={0.7}>
              {selectedParty ? (
                <View style={styles.selectedRow}>
                  <View style={[styles.selectedAvatar, { backgroundColor: getAvatarColor(selectedParty.name) }]}>
                    <Text style={styles.selectedAvatarText}>{getInitials(selectedParty.name)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.selectedName}>{selectedParty.name}</Text>
                    <Text style={styles.selectedDetail}>{selectedParty.gstin}</Text>
                    {selectedParty.state && <Text style={styles.selectedState}>{selectedParty.state}</Text>}
                  </View>
                  <TouchableOpacity style={styles.clearBtn} onPress={() => setSelectedParty(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={22} color={COLORS.textTertiary} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.placeholderRow}>
                  <View style={styles.placeholderIcon}><Ionicons name="person-add" size={20} color={COLORS.primary} /></View>
                  <Text style={styles.placeholderText}>Select or Add Customer</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                </View>
              )}
            </TouchableOpacity>

            {/* Items */}
            <SectionHeader icon="cube" title="Items" subtitle={`${invoiceItems.length} item${invoiceItems.length !== 1 ? 's' : ''} added`}
              rightElement={invoiceItems.length > 0 ? <Text style={styles.itemsTotalBadge}>{formatCurrency(totals.subtotal)}</Text> : undefined} />
            {invoiceItems.length > 0 ? (
              invoiceItems.map((item, index) => (
                <InvoiceItemCard key={item.id} item={item} isInterState={isInterState} onUpdateQuantity={(d) => handleUpdateQuantity(item.id, d)} onDelete={() => setDeleteItemId(item.id)} index={index} />
              ))
            ) : (
              <View style={styles.emptyItems}>
                <View style={styles.emptyIconBg}><MaterialCommunityIcons name="package-variant" size={36} color={COLORS.textTertiary} /></View>
                <Text style={styles.emptyTitle}>No items added</Text>
                <Text style={styles.emptySubtitle}>Tap below to add products or services</Text>
              </View>
            )}
            <TouchableOpacity style={styles.addItemBtn} onPress={() => setShowItemSelector(true)} activeOpacity={0.7}>
              <Ionicons name="add-circle" size={22} color={COLORS.primary} />
              <Text style={styles.addItemBtnText}>Add Item</Text>
            </TouchableOpacity>

            {/* Summary */}
            {invoiceItems.length > 0 && (
              <>
                <SectionHeader icon="calculator" iconColor={COLORS.success} title="Summary" />
                <SummaryCard totals={totals} isInterState={isInterState} onToggleInterState={setIsInterState} />
              </>
            )}

            {/* Notes */}
            <SectionHeader icon="create" iconColor={COLORS.purple} title="Notes" subtitle="Optional" />
            <View style={styles.notesContainer}>
              <TextInput style={styles.notesInput} value={notes} onChangeText={setNotes} placeholder="Add any notes for this invoice..." placeholderTextColor={COLORS.textTertiary} multiline numberOfLines={3} textAlignVertical="top" />
            </View>

            <View style={{ height: 120 }} />
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Bottom Bar */}
        <View style={[styles.bottomBar, { paddingBottom: Platform.OS === 'ios' ? insets.bottom : 16 }]}>
          <View style={styles.bottomLeft}>
            <Text style={styles.bottomLabel}>Total Amount</Text>
            <Text style={styles.bottomTotal}>{formatCurrency(totals.grandTotal)}</Text>
            {invoiceItems.length > 0 && <Text style={styles.bottomMeta}>{totals.totalItems} items • Tax: {formatCurrency(totals.totalTax)}</Text>}
          </View>
          <View style={styles.bottomRight}>
            <TouchableOpacity style={styles.bottomIconBtn} onPress={() => Alert.alert('Print', 'Coming soon!')}>
              <Ionicons name="print-outline" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.bottomIconBtn} onPress={() => Alert.alert('Share', 'Coming soon!')}>
              <Ionicons name="share-outline" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, (invoiceItems.length === 0 || isSaving) && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={invoiceItems.length === 0 || isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <Text style={styles.saveBtnText}>Saving...</Text>
              ) : (
                <>
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* ===== ALL MODALS ===== */}
        <PartySelectorModal
          visible={showPartySelector}
          onClose={() => setShowPartySelector(false)}
          onSelect={handleSelectParty}
          onAddNew={() => { setShowPartySelector(false); navigation.navigate('Parties' as never); }}
        />

        <ItemSelectorModal
          visible={showItemSelector}
          onClose={() => setShowItemSelector(false)}
          onSelect={handleSelectItem}
          onAddNew={() => { setShowItemSelector(false); navigation.navigate('Items' as never, { mode: 'create', fromScreen: 'NewInvoice' } as never); }}
          existingItemIds={existingItemIds}
        />

        <ItemEditorModal
          visible={showItemEditor}
          item={editorItem}
          onClose={() => { setShowItemEditor(false); setEditorItem(null); }}
          onAdd={handleAddItemToInvoice}
        />

        <DeleteItemModal
          visible={!!deleteItemId}
          itemName={deleteItemName}
          onConfirm={handleRemoveItem}
          onClose={() => setDeleteItemId(null)}
        />

        {/* Save Success Modal */}
        <SaveSuccessModal
          visible={showSaveSuccess}
          invoiceNumber={currentInvoiceNumber}
          partyName={selectedParty?.name || ''}
          grandTotal={totals.grandTotal}
          onViewInvoice={handleViewInvoice}
          onGoToSales={handleGoToSales}
        />

        {/* Discard Confirmation */}
        <CenterModal visible={showDiscardModal} onClose={() => setShowDiscardModal(false)}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.warningLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Ionicons name="warning" size={28} color={COLORS.warning} />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 8 }}>Discard Invoice?</Text>
            <Text style={{ fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 24 }}>
              You have unsaved changes. Are you sure you want to leave?
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
              <TouchableOpacity style={{ flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: COLORS.borderLight, alignItems: 'center' }} onPress={() => setShowDiscardModal(false)} activeOpacity={0.7}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: COLORS.textSecondary }}>Keep Editing</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 1.3, flexDirection: 'row', paddingVertical: 14, borderRadius: 14, backgroundColor: COLORS.warning, alignItems: 'center', justifyContent: 'center', gap: 6 }}
                onPress={() => { setShowDiscardModal(false); navigation.goBack(); }} activeOpacity={0.8}>
                <Ionicons name="exit-outline" size={18} color="#FFFFFF" />
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#FFFFFF' }}>Discard</Text>
              </TouchableOpacity>
            </View>
          </View>
        </CenterModal>
      </View>
    </SafeAreaView>
  );
};

// ============================================================
// STYLES
// ============================================================
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.card },
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, paddingHorizontal: 16, paddingVertical: 12, ...SHADOWS.small },
  headerBtn: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  headerSubtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  scrollContent: { padding: 16 },
  infoCard: { backgroundColor: COLORS.card, borderRadius: 18, padding: 18, marginBottom: 20, ...SHADOWS.small },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  infoCaption: { fontSize: 11, color: COLORS.textTertiary, marginTop: 2 },
  infoSep: { width: 1, height: '70%', backgroundColor: COLORS.borderLight, alignSelf: 'center' },
  invoiceNoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  invoiceNoInput: { fontSize: 14, fontWeight: '600', color: COLORS.text, borderBottomWidth: 1, borderBottomColor: COLORS.primary, minWidth: 90, paddingVertical: 0 },
  editIcon: { padding: 4 },
  selectionCard: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1.5, borderColor: COLORS.border, borderStyle: 'dashed' },
  selectionCardSelected: { borderColor: COLORS.primary, borderStyle: 'solid' },
  selectedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  selectedAvatar: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  selectedAvatarText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  selectedName: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  selectedDetail: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  selectedState: { fontSize: 11, color: COLORS.textTertiary, marginTop: 2 },
  clearBtn: { padding: 4 },
  placeholderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  placeholderIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.primary },
  itemsTotalBadge: { fontSize: 13, fontWeight: '600', color: COLORS.primary, backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  emptyItems: { alignItems: 'center', paddingVertical: 36, marginBottom: 12 },
  emptyIconBg: { width: 72, height: 72, borderRadius: 36, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4 },
  emptySubtitle: { fontSize: 13, color: COLORS.textTertiary },
  addItemBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, marginBottom: 20, borderWidth: 1.5, borderColor: COLORS.primary, borderStyle: 'dashed', borderRadius: 16, backgroundColor: COLORS.primaryLight + '40' },
  addItemBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  notesContainer: { backgroundColor: COLORS.card, borderRadius: 14, marginBottom: 16, ...SHADOWS.small },
  notesInput: { padding: 14, fontSize: 15, color: COLORS.text, minHeight: 80 },
  bottomBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.card, paddingHorizontal: 16, paddingTop: 14, ...SHADOWS.large },
  bottomLeft: { flex: 1 },
  bottomLabel: { fontSize: 12, color: COLORS.textSecondary },
  bottomTotal: { fontSize: 22, fontWeight: '800', color: COLORS.primary, marginVertical: 2 },
  bottomMeta: { fontSize: 11, color: COLORS.textTertiary },
  bottomRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bottomIconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, ...SHADOWS.medium, shadowColor: COLORS.primary },
  saveBtnDisabled: { backgroundColor: '#D1D5DB', shadowOpacity: 0 },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});

export default NewInvoiceScreen;