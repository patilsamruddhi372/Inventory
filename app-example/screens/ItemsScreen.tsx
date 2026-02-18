// ─── screens/ItemsScreen.tsx ────────────────────────────────────────
import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  View, StyleSheet, FlatList, RefreshControl, ScrollView,
  TouchableOpacity, Switch, StatusBar, Text, TextInput, Modal,
  Animated, Platform, Alert, Vibration, Dimensions, SafeAreaView,
  KeyboardAvoidingView, Easing,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Header } from '../components/common/Header';
import { ItemStore, ItemData } from '../screens/stores/itemStore';
import type { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;
const { width: SW, height: SH } = Dimensions.get('window');

// ─── Design Tokens ──────────────────────────────────────────────────
const P = {
  primary: '#4F46E5',
  primarySoft: '#818CF8',
  primaryLight: '#EEF2FF',
  primaryDark: '#3730A3',
  primaryGrad: ['#4F46E5', '#7C3AED'] as [string, string],
  success: '#059669',
  successLight: '#ECFDF5',
  successGrad: ['#059669', '#10B981'] as [string, string],
  warning: '#D97706',
  warningLight: '#FFFBEB',
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  purple: '#7C3AED',
  purpleLight: '#F3E8FF',
  purpleGrad: ['#7C3AED', '#A78BFA'] as [string, string],
  pink: '#EC4899',
  info: '#0284C7',
  infoLight: '#E0F2FE',
  bg: '#F8FAFC',
  bgAlt: '#F1F5F9',
  surface: '#FFFFFF',
  text: '#0F172A',
  textSec: '#475569',
  textMuted: '#94A3B8',
  textLight: '#CBD5E1',
  border: '#E2E8F0',
  borderSoft: '#F1F5F9',
  divider: '#F1F5F9',
  overlay: 'rgba(15, 23, 42, 0.55)',
};
const R = { sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// ─── Constants ──────────────────────────────────────────────────────
const GOODS_UNITS = ['Pcs', 'Box', 'Packet', 'Carton', 'Bag', 'Kg', 'Gram', 'Ton', 'Liter', 'ML', 'Meter', 'Foot', 'Dozen', 'Set'];
const SERVICE_UNITS = ['Hour', 'Day', 'Week', 'Month', 'Year', 'Project', 'Session', 'Job'];
const GST_RATES = ['0', '0.25', '3', '5', '12', '18', '28'];
const CATEGORIES = ['Electronics', 'Beverages', 'Food', 'Clothing', 'IT Services', 'Consulting', 'Hardware', 'Software', 'Stationery', 'Medical', 'General'];

type SortKey = 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'stock_asc' | 'stock_desc' | 'recent' | 'oldest';
const SORT_OPTIONS: { key: SortKey; label: string; icon: string }[] = [
  { key: 'name_asc', label: 'Name (A → Z)', icon: 'sort-alphabetical-ascending' },
  { key: 'name_desc', label: 'Name (Z → A)', icon: 'sort-alphabetical-descending' },
  { key: 'price_asc', label: 'Price (Low → High)', icon: 'sort-ascending' },
  { key: 'price_desc', label: 'Price (High → Low)', icon: 'sort-descending' },
  { key: 'stock_asc', label: 'Stock (Low → High)', icon: 'sort-numeric-ascending' },
  { key: 'stock_desc', label: 'Stock (High → Low)', icon: 'sort-numeric-descending' },
  { key: 'recent', label: 'Recently Added', icon: 'clock-outline' },
  { key: 'oldest', label: 'Oldest First', icon: 'clock-check-outline' },
];

// ─── Helpers ────────────────────────────────────────────────────────
const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const isValidHSN = (c: string) => /^\d{4}(\d{2})?(\d{2})?$/.test(c.trim());
const isValidSAC = (c: string) => /^\d{6,8}$/.test(c.trim());

const stockStatus = (item: ItemData) => {
  if (item.type === 'service') return { key: 'service', label: 'Service', color: P.purple, bg: P.purpleLight, icon: 'briefcase-outline' as const };
  if (item.stock === 0) return { key: 'out', label: 'Out of Stock', color: P.danger, bg: P.dangerLight, icon: 'alert-circle-outline' as const };
  if (item.lowStockAlert && item.stock <= item.lowStockAlert) return { key: 'low', label: 'Low Stock', color: P.warning, bg: P.warningLight, icon: 'warning-outline' as const };
  return { key: 'ok', label: 'In Stock', color: P.success, bg: P.successLight, icon: 'checkmark-circle-outline' as const };
};

const doSort = (items: ItemData[], key: SortKey): ItemData[] => {
  const s = [...items];
  switch (key) {
    case 'name_asc': return s.sort((a, b) => a.name.localeCompare(b.name));
    case 'name_desc': return s.sort((a, b) => b.name.localeCompare(a.name));
    case 'price_asc': return s.sort((a, b) => a.salePrice - b.salePrice);
    case 'price_desc': return s.sort((a, b) => b.salePrice - a.salePrice);
    case 'stock_asc': return s.sort((a, b) => a.stock - b.stock);
    case 'stock_desc': return s.sort((a, b) => b.stock - a.stock);
    case 'recent': return s.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    case 'oldest': return s.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    default: return s;
  }
};

// ═══════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════

const AnimCounter: React.FC<{ value: number; style?: any; prefix?: string }> = ({ value, style, prefix = '' }) => {
  const a = useRef(new Animated.Value(0)).current;
  const [d, setD] = useState(0);
  useEffect(() => {
    a.setValue(0);
    Animated.timing(a, { toValue: value, duration: 1000, useNativeDriver: false }).start();
    const l = a.addListener(({ value: v }) => setD(Math.round(v)));
    return () => a.removeListener(l);
  }, [value]);
  return <Text style={style}>{prefix}{d.toLocaleString('en-IN')}</Text>;
};

// ── Stats Card ──────────────────────────────────────────────────────
const StatsCard: React.FC<{ total: number; value: number; low: number; out: number; goods: number; services: number }> = ({ total, value, low, out, goods, services }) => (
  <View style={stS.card}>
    <LinearGradient colors={P.primaryGrad} style={stS.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      <View style={stS.gradRow}>
        <View>
          <Text style={stS.gradLabel}>Total Inventory Value</Text>
          <AnimCounter value={value} style={stS.gradValue} prefix="₹" />
        </View>
        <View style={stS.countBadge}>
          <Feather name="layers" size={14} color="#fff" />
          <Text style={stS.countText}>{total}</Text>
        </View>
      </View>
    </LinearGradient>
    <View style={stS.grid}>
      {[
        { icon: 'box', label: 'Goods', v: goods, c: P.primary, bg: P.primaryLight },
        { icon: 'briefcase', label: 'Services', v: services, c: P.purple, bg: P.purpleLight },
        { icon: 'alert-triangle', label: 'Low', v: low, c: P.warning, bg: P.warningLight },
        { icon: 'x-circle', label: 'Out', v: out, c: P.danger, bg: P.dangerLight },
      ].map((s, i) => (
        <View key={i} style={stS.gridItem}>
          <View style={[stS.gridIcon, { backgroundColor: s.bg }]}>
            <Feather name={s.icon as any} size={14} color={s.c} />
          </View>
          <Text style={stS.gridLabel}>{s.label}</Text>
          <Text style={[stS.gridVal, { color: s.c }]}>{s.v}</Text>
        </View>
      ))}
    </View>
  </View>
);
const stS = StyleSheet.create({
  card: { backgroundColor: P.surface, borderRadius: R.xl, overflow: 'hidden', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 4 },
  grad: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24 },
  gradRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  gradLabel: { fontSize: 13, color: 'rgba(255,255,255,0.75)', fontWeight: '500', marginBottom: 4 },
  gradValue: { fontSize: 32, fontWeight: '800', color: '#fff', letterSpacing: -1.5 },
  countBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 6 },
  countText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  grid: { flexDirection: 'row', padding: 16, gap: 8 },
  gridItem: { flex: 1, alignItems: 'center', paddingVertical: 12, backgroundColor: P.bgAlt, borderRadius: R.md, gap: 4 },
  gridIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  gridLabel: { fontSize: 10, fontWeight: '600', color: P.textMuted, textTransform: 'uppercase', letterSpacing: 0.3 },
  gridVal: { fontSize: 18, fontWeight: '800' },
});

// ── Item Card ───────────────────────────────────────────────────────
const ItemCard: React.FC<{
  item: ItemData; index: number; onPress: () => void; onFav: (id: string) => void;
  selMode: boolean; selected: boolean; onSelect: (id: string) => void;
}> = React.memo(({ item, index, onPress, onFav, selMode, selected, onSelect }) => {
  const status = stockStatus(item);
  const margin = item.purchasePrice > 0 ? ((item.salePrice - item.purchasePrice) / item.purchasePrice * 100).toFixed(1) : null;
  const initials = item.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const scale = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 400, delay: index * 50, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 450, delay: index * 50, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);

  const handlePress = () => { selMode ? onSelect(item.id) : onPress(); };
  const handleLong = () => { if (!selMode) { Vibration.vibrate(30); onSelect(item.id); } };

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }, { scale }] }}>
      <TouchableOpacity
        style={[cS.card, selected && cS.cardSel, !item.isActive && { opacity: 0.55 }]}
        onPress={handlePress} onLongPress={handleLong}
        onPressIn={() => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start()}
        activeOpacity={0.95}
      >
        {selMode && (
          <View style={[cS.check, selected && cS.checkOn]}>
            {selected && <Feather name="check" size={13} color="#fff" />}
          </View>
        )}
        <View style={cS.top}>
          <LinearGradient colors={item.type === 'service' ? P.purpleGrad : P.primaryGrad} style={cS.avatar} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Text style={cS.avatarText}>{initials}</Text>
          </LinearGradient>
          <View style={cS.info}>
            <View style={cS.nameRow}>
              <Text style={cS.name} numberOfLines={1}>{item.name}</Text>
              {item.isFavorite && <Ionicons name="heart" size={14} color={P.pink} />}
            </View>
            <View style={cS.metaRow}>
              {item.sku && <><Text style={cS.meta}>{item.sku}</Text><View style={cS.dot} /></>}
              <Text style={cS.meta}>{item.category}</Text>
              <View style={cS.dot} /><Text style={cS.meta}>{item.unit}</Text>
            </View>
            {item.brand && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Feather name="award" size={10} color={P.textMuted} />
                <Text style={{ fontSize: 11, color: P.textMuted, fontStyle: 'italic' }}>{item.brand}</Text>
              </View>
            )}
          </View>
          <TouchableOpacity onPress={() => { onFav(item.id); Vibration.vibrate(20); }} style={{ padding: 4 }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={item.isFavorite ? 'heart' : 'heart-outline'} size={18} color={item.isFavorite ? P.pink : P.textLight} />
          </TouchableOpacity>
        </View>
        <View style={cS.statusRow}>
          <View style={[cS.statusBadge, { backgroundColor: status.bg }]}>
            <Ionicons name={status.icon} size={12} color={status.color} />
            <Text style={[cS.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
          {item.hsn && (
            <View style={cS.hsnBadge}>
              <Text style={cS.hsnText}>{item.type === 'goods' ? 'HSN' : 'SAC'} {item.hsn}</Text>
            </View>
          )}
        </View>
        <View style={cS.priceCard}>
          <View style={cS.priceGrid}>
            <View style={cS.priceCol}>
              <Text style={cS.priceLabel}>Sale Price</Text>
              <Text style={cS.priceVal}>{fmt(item.salePrice)}</Text>
              {item.mrpPrice && item.mrpPrice > item.salePrice && <Text style={cS.mrp}>MRP {fmt(item.mrpPrice)}</Text>}
            </View>
            <View style={cS.priceDivider} />
            {item.type === 'goods' ? (
              <View style={cS.priceCol}>
                <Text style={cS.priceLabel}>Stock</Text>
                <Text style={[cS.priceVal, { color: status.color }]}>{item.stock}</Text>
                <Text style={cS.priceUnit}>{item.unit}</Text>
              </View>
            ) : (
              <View style={cS.priceCol}>
                <Text style={cS.priceLabel}>Rate</Text>
                <Text style={[cS.priceVal, { color: P.purple }]}>/{item.unit}</Text>
              </View>
            )}
            <View style={cS.priceDivider} />
            <View style={cS.priceCol}>
              <Text style={cS.priceLabel}>GST</Text>
              <Text style={cS.priceVal}>{item.gstRate}%</Text>
            </View>
          </View>
          {margin && (
            <View style={cS.profitRow}>
              <View style={cS.profitBg}>
                <LinearGradient colors={P.successGrad} style={[cS.profitFill, { width: `${Math.min(100, parseFloat(margin))}%` }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              </View>
              <View style={cS.profitBadge}>
                <Feather name="trending-up" size={11} color={P.success} />
                <Text style={cS.profitText}>{margin}%</Text>
              </View>
            </View>
          )}
        </View>
        {item.tags && item.tags.length > 0 && (
          <View style={cS.tagsRow}>
            <Feather name="tag" size={11} color={P.textMuted} style={{ marginRight: 4 }} />
            {item.tags.slice(0, 3).map(t => <View key={t} style={cS.tag}><Text style={cS.tagText}>{t}</Text></View>)}
            {item.tags.length > 3 && <Text style={{ fontSize: 10, fontWeight: '600', color: P.primarySoft }}>+{item.tags.length - 3}</Text>}
          </View>
        )}
        <View style={{ position: 'absolute', bottom: 16, right: 16 }}>
          <Feather name="chevron-right" size={16} color={P.textLight} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});
const cS = StyleSheet.create({
  card: { backgroundColor: P.surface, borderRadius: R.xl, padding: 16, borderWidth: 1.5, borderColor: 'transparent', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4 },
  cardSel: { borderColor: P.primary, backgroundColor: '#F5F3FF' },
  check: { position: 'absolute', top: 14, right: 14, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: P.border, justifyContent: 'center', alignItems: 'center', zIndex: 10, backgroundColor: P.surface },
  checkOn: { backgroundColor: P.primary, borderColor: P.primary },
  top: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  avatar: { width: 48, height: 48, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  info: { flex: 1, marginLeft: 12, marginRight: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 16, fontWeight: '700', color: P.text, flex: 1, letterSpacing: -0.2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3, flexWrap: 'wrap' },
  meta: { fontSize: 11, color: P.textMuted, fontWeight: '500' },
  dot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: P.textLight, marginHorizontal: 5 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12, flexWrap: 'wrap' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  statusText: { fontSize: 10, fontWeight: '600' },
  hsnBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: P.bgAlt },
  hsnText: { fontSize: 10, fontWeight: '600', color: P.textMuted },
  priceCard: { backgroundColor: P.bgAlt, borderRadius: R.md, padding: 14, borderWidth: 1, borderColor: P.borderSoft },
  priceGrid: { flexDirection: 'row' },
  priceCol: { flex: 1, alignItems: 'center' },
  priceDivider: { width: 1, backgroundColor: P.divider, marginHorizontal: 8 },
  priceLabel: { fontSize: 9, fontWeight: '700', color: P.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  priceVal: { fontSize: 16, fontWeight: '800', color: P.text },
  mrp: { fontSize: 10, color: P.textMuted, textDecorationLine: 'line-through', marginTop: 2 },
  priceUnit: { fontSize: 9, color: P.textMuted, marginTop: 1 },
  profitRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
  profitBg: { flex: 1, height: 5, backgroundColor: P.borderSoft, borderRadius: 3, overflow: 'hidden' },
  profitFill: { height: '100%', borderRadius: 3 },
  profitBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: P.successLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  profitText: { fontSize: 11, fontWeight: '700', color: P.success },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 12, gap: 5 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: P.borderSoft, borderWidth: 1, borderColor: P.border },
  tagText: { fontSize: 10, fontWeight: '500', color: P.textMuted },
});

// ── Sort Sheet ──────────────────────────────────────────────────────
const SortSheet: React.FC<{ visible: boolean; onClose: () => void; current: SortKey; onChange: (s: SortKey) => void }> = ({ visible, onClose, current, onChange }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <TouchableOpacity style={ssS.overlay} activeOpacity={1} onPress={onClose}>
      <View style={ssS.sheet}>
        <View style={ssS.handle} />
        <View style={ssS.header}>
          <MaterialCommunityIcons name="sort" size={20} color={P.primary} />
          <Text style={ssS.title}>Sort Items By</Text>
        </View>
        {SORT_OPTIONS.map(o => {
          const sel = current === o.key;
          return (
            <TouchableOpacity key={o.key} style={[ssS.opt, sel && ssS.optActive]} onPress={() => { onChange(o.key); onClose(); }} activeOpacity={0.7}>
              <MaterialCommunityIcons name={o.icon as any} size={20} color={sel ? P.primary : P.textSec} />
              <Text style={[ssS.optText, sel && { color: P.primary, fontWeight: '700' }]}>{o.label}</Text>
              {sel && <Feather name="check" size={16} color={P.primary} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </TouchableOpacity>
  </Modal>
);
const ssS = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: P.overlay },
  sheet: { backgroundColor: P.surface, borderTopLeftRadius: R.xxl, borderTopRightRadius: R.xxl, paddingBottom: 40 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: P.border, alignSelf: 'center', marginTop: 12, marginBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '700', color: P.text },
  opt: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20, gap: 14 },
  optActive: { backgroundColor: P.primaryLight },
  optText: { flex: 1, fontSize: 15, color: P.text, fontWeight: '500' },
});

// ── Filters ─────────────────────────────────────────────────────────
const Filters: React.FC<{ active: string; counts: Record<string, number>; onChange: (f: string) => void }> = ({ active, counts, onChange }) => {
  const filters = [
    { key: 'all', label: 'All', color: P.primary, icon: 'grid' },
    { key: 'goods', label: 'Goods', color: P.success, icon: 'box' },
    { key: 'services', label: 'Services', color: P.purple, icon: 'briefcase' },
    { key: 'lowStock', label: 'Low Stock', color: P.warning, icon: 'alert-triangle' },
    { key: 'outOfStock', label: 'Out', color: P.danger, icon: 'alert-circle' },
    { key: 'favorites', label: 'Favorites', color: P.pink, icon: 'heart' },
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 6, gap: 8 }}>
      {filters.map(f => {
        const on = active === f.key;
        return (
          <TouchableOpacity key={f.key} style={[fS.tab, on && { backgroundColor: f.color, borderColor: f.color }]} onPress={() => onChange(f.key)} activeOpacity={0.7}>
            <Feather name={f.icon as any} size={13} color={on ? '#fff' : f.color} />
            <Text style={[fS.tabText, on && { color: '#fff' }]}>{f.label}</Text>
            <View style={[fS.badge, on && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
              <Text style={[fS.badgeText, on && { color: '#fff' }]}>{counts[f.key] || 0}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};
const fS = StyleSheet.create({
  tab: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22, backgroundColor: P.surface, borderWidth: 1.5, borderColor: P.border, gap: 6 },
  tabText: { fontSize: 13, fontWeight: '600', color: P.textSec },
  badge: { backgroundColor: P.bgAlt, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 10, minWidth: 22, alignItems: 'center' },
  badgeText: { fontSize: 11, fontWeight: '700', color: P.textSec },
});

// ── Empty State ─────────────────────────────────────────────────────
const EmptyState: React.FC<{ onAction: () => void; filter: string }> = ({ onAction, filter }) => (
  <View style={{ alignItems: 'center', paddingVertical: 56, paddingHorizontal: 40 }}>
    <LinearGradient colors={[P.primaryLight, P.purpleLight]} style={{ width: 96, height: 96, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 24 }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      <MaterialCommunityIcons name="package-variant-closed-remove" size={42} color={P.primarySoft} />
    </LinearGradient>
    <Text style={{ fontSize: 20, fontWeight: '800', color: P.text, marginBottom: 8 }}>{filter === 'all' ? 'No Items Yet' : 'No Results'}</Text>
    <Text style={{ fontSize: 14, color: P.textMuted, textAlign: 'center', lineHeight: 21, marginBottom: 28, maxWidth: 280 }}>
      {filter === 'all' ? 'Start building your inventory by adding products and services' : 'Try adjusting your search or filters'}
    </Text>
    {filter === 'all' && (
      <TouchableOpacity onPress={onAction} activeOpacity={0.85}>
        <LinearGradient colors={P.primaryGrad} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 28, paddingVertical: 16, borderRadius: R.lg }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <Feather name="plus" size={18} color="#fff" />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>Add First Item</Text>
        </LinearGradient>
      </TouchableOpacity>
    )}
  </View>
);

// ── Quick Actions ───────────────────────────────────────────────────
const QuickActions: React.FC<{ onGoods: () => void; onService: () => void; onImport: () => void; onExport: () => void }> = ({ onGoods, onService, onImport, onExport }) => (
  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
    {[
      { l: 'Goods', i: 'package-variant', g: P.primaryGrad, lib: 'mci', fn: onGoods },
      { l: 'Service', i: 'briefcase', g: P.purpleGrad, lib: 'ion', fn: onService },
      { l: 'Import', i: 'download', g: P.successGrad, lib: 'feather', fn: onImport },
      { l: 'Export', i: 'upload', g: ['#0284C7', '#38BDF8'] as [string, string], lib: 'feather', fn: onExport },
    ].map((a, i) => (
      <TouchableOpacity key={i} style={{ flex: 1, backgroundColor: P.surface, borderRadius: R.lg, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: P.borderSoft }} onPress={a.fn} activeOpacity={0.8}>
        <LinearGradient colors={a.g} style={{ width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 8 }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          {a.lib === 'mci' && <MaterialCommunityIcons name={a.i as any} size={22} color="#fff" />}
          {a.lib === 'ion' && <Ionicons name={a.i as any} size={20} color="#fff" />}
          {a.lib === 'feather' && <Feather name={a.i as any} size={20} color="#fff" />}
        </LinearGradient>
        <Text style={{ fontSize: 12, fontWeight: '600', color: P.textSec }}>{a.l}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

// ═══════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════════════════
export default function ItemsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const [allItems, setAllItems] = useState<ItemData[]>(ItemStore.getAll());
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState<SortKey>('name_asc');
  const [showSort, setShowSort] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const selMode = selected.size > 0;

  // ── Navigation Handlers ─────────────────────────────────────────
 const handleAddItem = useCallback((type?: 'goods' | 'service') => {
  if (type) {
    navigation.navigate('AddItem', { type });
  } else {
    navigation.navigate('AddItem');
  }
}, [navigation]);

  const handleAddGoods = useCallback(() => {
    handleAddItem('goods');
  }, [handleAddItem]);

  const handleAddService = useCallback(() => {
    handleAddItem('service');
  }, [handleAddItem]);

  const handleItemPress = useCallback((itemId: string) => {
    navigation.navigate('ItemDetails' as never, { itemId } as never);
  }, [navigation]);

  // Subscribe to store changes
  useEffect(() => {
    const unsub = ItemStore.subscribe(() => setAllItems(ItemStore.getAll()));
    return unsub;
  }, []);

  // Auto-refresh when navigating back
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      setAllItems(ItemStore.getAll());
    });
    return unsub;
  }, [navigation]);

  const stats = useMemo(() => {
    const goods = allItems.filter(i => i.type === 'goods');
    const services = allItems.filter(i => i.type === 'service');
    const active = goods.filter(i => i.isActive);
    return {
      total: allItems.length,
      goods: goods.length,
      services: services.length,
      lowStock: active.filter(i => i.stock > 0 && i.lowStockAlert && i.stock <= i.lowStockAlert).length,
      outOfStock: active.filter(i => i.stock === 0).length,
      totalValue: active.reduce((s, i) => s + i.stock * i.salePrice, 0),
      favorites: allItems.filter(i => i.isFavorite).length,
    };
  }, [allItems]);

  const filtered = useMemo(() => {
    let r = [...allItems];
    if (search) {
      const q = search.toLowerCase();
      r = r.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.sku?.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.brand?.toLowerCase().includes(q) ||
        i.tags?.some(t => t.toLowerCase().includes(q))
      );
    }
    switch (filter) {
      case 'goods': r = r.filter(i => i.type === 'goods'); break;
      case 'services': r = r.filter(i => i.type === 'service'); break;
      case 'lowStock': r = r.filter(i => i.type === 'goods' && i.stock > 0 && i.lowStockAlert && i.stock <= i.lowStockAlert); break;
      case 'outOfStock': r = r.filter(i => i.type === 'goods' && i.stock === 0); break;
      case 'favorites': r = r.filter(i => i.isFavorite); break;
    }
    return doSort(r, sort);
  }, [allItems, search, filter, sort]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setAllItems(ItemStore.getAll());
      setRefreshing(false);
    }, 800);
  }, []);

  const toggleFav = useCallback((id: string) => {
    ItemStore.toggleFavorite(id);
    Vibration.vibrate(20);
  }, []);

  const toggleSel = (id: string) => {
    setSelected(p => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
    Vibration.vibrate(15);
  };

  const clearSel = () => setSelected(new Set());

  const bulkDelete = () => {
    Alert.alert('Delete Items', `Delete ${selected.size} selected items?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: () => {
          ItemStore.removeMany(selected);
          clearSel();
          Vibration.vibrate(80);
        }
      },
    ]);
  };

  const sortLabel = SORT_OPTIONS.find(s => s.key === sort)?.label || 'Sort';

  const renderHeader = () => (
    <View>
      {/* Title & Add Button */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <View>
          <Text style={{ fontSize: 28, fontWeight: '800', color: P.text, letterSpacing: -0.8 }}>Items</Text>
          <Text style={{ fontSize: 13, color: P.textSec, marginTop: 3 }}>Manage your products & services</Text>
        </View>
        <TouchableOpacity onPress={() => handleAddItem()} activeOpacity={0.85}>
          <LinearGradient colors={P.primaryGrad} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 11, borderRadius: R.md, gap: 6 }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Feather name="plus" size={18} color="#fff" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#fff' }}>Add Item</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <StatsCard total={stats.total} value={stats.totalValue} low={stats.lowStock} out={stats.outOfStock} goods={stats.goods} services={stats.services} />

      {/* Quick Actions */}
      <QuickActions
        onGoods={handleAddGoods}
        onService={handleAddService}
        onImport={() => Alert.alert('Import', 'Import from CSV/Excel')}
        onExport={() => Alert.alert('Export', 'Export items')}
      />

      {/* Search */}
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: P.surface, borderRadius: R.lg, paddingHorizontal: 14, height: 50, gap: 10, borderWidth: 1.5, borderColor: P.borderSoft, marginBottom: 14 }}>
        <Feather name="search" size={18} color={P.textMuted} />
        <TextInput
          style={{ flex: 1, fontSize: 14, color: P.text }}
          placeholder="Search name, SKU, brand, tag..."
          placeholderTextColor={P.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={{ padding: 4 }}>
            <Feather name="x-circle" size={16} color={P.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters */}
      <Filters
        active={filter}
        counts={{
          all: stats.total,
          goods: stats.goods,
          services: stats.services,
          lowStock: stats.lowStock,
          outOfStock: stats.outOfStock,
          favorites: stats.favorites,
        }}
        onChange={setFilter}
      />

      {/* Sort & Count */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 12 }}>
        <Text style={{ fontSize: 14, fontWeight: '700', color: P.text }}>{filtered.length} item{filtered.length !== 1 ? 's' : ''}</Text>
        <TouchableOpacity
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: P.primaryLight, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 }}
          onPress={() => setShowSort(true)}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="sort" size={14} color={P.primary} />
          <Text style={{ fontSize: 12, fontWeight: '600', color: P.primary }}>{sortLabel}</Text>
          <Feather name="chevron-down" size={14} color={P.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: P.bg }}>
      <StatusBar barStyle="dark-content" backgroundColor={P.surface} />
      <Header showBackButton onBackPress={() => navigation.goBack()} />

      {/* Selection Bar */}
      {selMode && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: P.surface, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: P.divider }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity onPress={clearSel} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: P.bgAlt, justifyContent: 'center', alignItems: 'center' }}>
              <Feather name="x" size={18} color={P.text} />
            </TouchableOpacity>
            <Text style={{ fontSize: 14, fontWeight: '700', color: P.text }}>{selected.size} selected</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={bulkDelete} style={{ width: 38, height: 38, borderRadius: 11, backgroundColor: P.dangerLight, justifyContent: 'center', alignItems: 'center' }}>
              <Feather name="trash-2" size={16} color={P.danger} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Item List */}
      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={({ item, index }) => (
          <ItemCard
            item={item}
            index={index}
            onPress={() => handleItemPress(item.id)}
            onFav={toggleFav}
            selMode={selMode}
            selected={selected.has(item.id)}
            onSelect={toggleSel}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<EmptyState onAction={() => handleAddItem()} filter={filter} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[P.primary]} tintColor={P.primary} />}
      />

      {/* FAB */}
      {!selMode && (
        <TouchableOpacity
          style={{ position: 'absolute', right: 20, bottom: insets.bottom + 80 }}
          onPress={() => handleAddItem()}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={P.primaryGrad}
            style={{
              width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center',
              shadowColor: P.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 10,
            }}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          >
            <Feather name="plus" size={26} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Sort Sheet */}
      <SortSheet visible={showSort} onClose={() => setShowSort(false)} current={sort} onChange={setSort} />
    </View>
  );
}