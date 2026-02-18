// app-example/screens/NotificationScreen.tsx
// ─── screens/NotificationScreen.tsx ─────────────────────────────────────
import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
  Animated,
  RefreshControl,
  Switch,
  Dimensions,
  Vibration,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { height: SH } = Dimensions.get('window');

// ─── Colors ─────────────────────────────────────────────────────
const C = {
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
  primaryGrad: ['#4F46E5', '#6366F1'] as [string, string],
  success: '#059669',
  successLight: '#ECFDF5',
  successGrad: ['#059669', '#10B981'] as [string, string],
  warning: '#D97706',
  warningLight: '#FFFBEB',
  warningGrad: ['#D97706', '#F59E0B'] as [string, string],
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  dangerGrad: ['#DC2626', '#EF4444'] as [string, string],
  info: '#3B82F6',
  infoLight: '#EFF6FF',
  infoGrad: ['#3B82F6', '#60A5FA'] as [string, string],
  purple: '#7C3AED',
  purpleLight: '#F5F3FF',
  purpleGrad: ['#7C3AED', '#A78BFA'] as [string, string],
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  textSec: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderSoft: '#F1F5F9',
  slate: '#64748B',
  slateGrad: ['#64748B', '#94A3B8'] as [string, string],
};

// ─── Types ──────────────────────────────────────────────────────
type NotificationType =
  | 'payment_received'
  | 'payment_due'
  | 'invoice_created'
  | 'low_stock'
  | 'order_placed'
  | 'order_delivered'
  | 'reminder'
  | 'system'
  | 'promotion'
  | 'expense'
  | 'customer'
  | 'report';

interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  isPinned?: boolean;
  amount?: number;
  actionLabel?: string;
  meta?: {
    customerName?: string;
    invoiceNumber?: string;
    itemName?: string;
    stockCount?: number;
  };
}

// ─── Config ─────────────────────────────────────────────────────
const TYPE_CONFIG: Record<
  NotificationType,
  { icon: string; grad: [string, string]; bg: string; color: string }
> = {
  payment_received: {
    icon: 'arrow-down-left',
    grad: C.successGrad,
    bg: C.successLight,
    color: C.success,
  },
  payment_due: {
    icon: 'alert-circle',
    grad: C.dangerGrad,
    bg: C.dangerLight,
    color: C.danger,
  },
  invoice_created: {
    icon: 'file-text',
    grad: C.primaryGrad,
    bg: C.primaryLight,
    color: C.primary,
  },
  low_stock: {
    icon: 'package',
    grad: C.warningGrad,
    bg: C.warningLight,
    color: C.warning,
  },
  order_placed: {
    icon: 'shopping-bag',
    grad: C.infoGrad,
    bg: C.infoLight,
    color: C.info,
  },
  order_delivered: {
    icon: 'check-circle',
    grad: C.successGrad,
    bg: C.successLight,
    color: C.success,
  },
  reminder: {
    icon: 'clock',
    grad: C.purpleGrad,
    bg: C.purpleLight,
    color: C.purple,
  },
  system: {
    icon: 'settings',
    grad: C.slateGrad,
    bg: C.borderSoft,
    color: C.slate,
  },
  promotion: {
    icon: 'gift',
    grad: C.purpleGrad,
    bg: C.purpleLight,
    color: C.purple,
  },
  expense: {
    icon: 'arrow-up-right',
    grad: C.dangerGrad,
    bg: C.dangerLight,
    color: C.danger,
  },
  customer: {
    icon: 'user-plus',
    grad: C.infoGrad,
    bg: C.infoLight,
    color: C.info,
  },
  report: {
    icon: 'bar-chart-2',
    grad: C.primaryGrad,
    bg: C.primaryLight,
    color: C.primary,
  },
};

// ─── Mock Data ──────────────────────────────────────────────────
const MOCK: NotificationItem[] = [
  {
    id: '1',
    type: 'payment_received',
    title: 'Payment Received',
    message:
      '₹25,000 received from Rajesh Kumar for Invoice #INV-2024-0156',
    timestamp: new Date(Date.now() - 5 * 60000).toISOString(),
    isRead: false,
    isPinned: true,
    amount: 25000,
    actionLabel: 'View Invoice',
    meta: {
      customerName: 'Rajesh Kumar',
      invoiceNumber: 'INV-2024-0156',
    },
  },
  {
    id: '2',
    type: 'low_stock',
    title: 'Low Stock Alert',
    message: 'Samsung Galaxy S24 Ultra — Only 3 units remaining',
    timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
    isRead: false,
    actionLabel: 'Update Stock',
    meta: { itemName: 'Samsung Galaxy S24 Ultra', stockCount: 3 },
  },
  {
    id: '3',
    type: 'payment_due',
    title: 'Payment Overdue',
    message: '₹18,500 from Priya Sharma is overdue by 5 days',
    timestamp: new Date(Date.now() - 30 * 60000).toISOString(),
    isRead: false,
    amount: 18500,
    actionLabel: 'Send Reminder',
    meta: {
      customerName: 'Priya Sharma',
      invoiceNumber: 'INV-2024-0142',
    },
  },
  {
    id: '4',
    type: 'invoice_created',
    title: 'Invoice Generated',
    message: 'Invoice #INV-2024-0158 for Amit Patel — ₹42,300',
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
    isRead: false,
    amount: 42300,
    actionLabel: 'View Invoice',
    meta: {
      customerName: 'Amit Patel',
      invoiceNumber: 'INV-2024-0158',
    },
  },
  {
    id: '5',
    type: 'order_placed',
    title: 'New Order Received',
    message: 'Purchase order #PO-2024-089 from Metro Distributors',
    timestamp: new Date(Date.now() - 3 * 3600000).toISOString(),
    isRead: true,
    actionLabel: 'View Order',
    meta: { customerName: 'Metro Distributors' },
  },
  {
    id: '6',
    type: 'reminder',
    title: 'GST Filing Reminder',
    message: 'GSTR-3B deadline approaching — Due: 20th Jan 2025',
    timestamp: new Date(Date.now() - 5 * 3600000).toISOString(),
    isRead: true,
    isPinned: true,
    actionLabel: 'View Details',
  },
  {
    id: '7',
    type: 'expense',
    title: 'Expense Recorded',
    message: 'Office rent ₹35,000 recorded for January 2025',
    timestamp: new Date(Date.now() - 8 * 3600000).toISOString(),
    isRead: true,
    amount: 35000,
    actionLabel: 'View Expense',
  },
  {
    id: '8',
    type: 'customer',
    title: 'New Customer Added',
    message: 'Vikram Industries — Credit limit ₹1,00,000',
    timestamp: new Date(Date.now() - 12 * 3600000).toISOString(),
    isRead: true,
    actionLabel: 'View Customer',
    meta: { customerName: 'Vikram Industries' },
  },
  {
    id: '9',
    type: 'order_delivered',
    title: 'Order Delivered',
    message: 'Order #ORD-2024-567 delivered to Sunshine Enterprises',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    isRead: true,
    actionLabel: 'View Order',
    meta: { customerName: 'Sunshine Enterprises' },
  },
  {
    id: '10',
    type: 'report',
    title: 'Monthly Report Ready',
    message: 'December 2024 report — Revenue: ₹12,45,000',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    isRead: true,
    amount: 1245000,
    actionLabel: 'View Report',
  },
  {
    id: '11',
    type: 'system',
    title: 'App Update Available',
    message: 'Version 2.5.0 — Improved invoices & performance',
    timestamp: new Date(Date.now() - 2 * 86400000).toISOString(),
    isRead: true,
    actionLabel: 'Update Now',
  },
  {
    id: '12',
    type: 'low_stock',
    title: 'Stock Depleted',
    message: 'iPhone 15 Pro Max (256GB) — Out of stock',
    timestamp: new Date(Date.now() - 4 * 86400000).toISOString(),
    isRead: true,
    actionLabel: 'Reorder',
    meta: { itemName: 'iPhone 15 Pro Max (256GB)', stockCount: 0 },
  },
];

// ─── Helpers ────────────────────────────────────────────────────
const fmtTime = (ts: string): string => {
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (mins < 1) return 'Now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

const fmtAmt = (n: number): string => {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toLocaleString('en-IN')}`;
};

const groupByDate = (items: NotificationItem[]) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const buckets: Record<string, NotificationItem[]> = {
    Today: [],
    Yesterday: [],
    'This Week': [],
    Earlier: [],
  };

  items.forEach((n) => {
    const d = new Date(n.timestamp);
    if (d >= todayStart) buckets.Today.push(n);
    else if (d >= new Date(todayStart.getTime() - 86400000))
      buckets.Yesterday.push(n);
    else if (d >= new Date(todayStart.getTime() - 7 * 86400000))
      buckets['This Week'].push(n);
    else buckets.Earlier.push(n);
  });

  return Object.entries(buckets)
    .filter(([, arr]) => arr.length > 0)
    .map(([label, arr]) => ({ label, items: arr }));
};

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
export default function NotificationScreen() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [notifs, setNotifs] = useState<NotificationItem[]>(MOCK);
  const [refreshing, setRefreshing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState<NotificationItem | null>(
    null
  );

  const [pushOn, setPushOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [vibrateOn, setVibrateOn] = useState(true);
  const [emailOn, setEmailOn] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;

  const unread = notifs.filter((n) => !n.isRead).length;
  const pinned = notifs.filter((n) => n.isPinned).length;

  // No filter: show all, but still keep pinned+recent ordering
  const sorted = [...notifs].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return (
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  });

  const grouped = groupByDate(sorted);

  // ─── Actions ───────────────────────────────────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Vibration.vibrate(8);
    setTimeout(() => setRefreshing(false), 900);
  }, []);

  const markRead = (id: string) =>
    setNotifs((p) =>
      p.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );

  const markAllRead = () => {
    setNotifs((p) => p.map((n) => ({ ...n, isRead: true })));
    Vibration.vibrate(15);
  };

  const togglePin = (id: string) => {
    setNotifs((p) =>
      p.map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n))
    );
    Vibration.vibrate(10);
  };

  const toggleRead = (id: string) => {
    setNotifs((p) =>
      p.map((n) => (n.id === id ? { ...n, isRead: !n.isRead } : n))
    );
    Vibration.vibrate(10);
  };

  const deleteOne = (id: string) => {
    setNotifs((p) => p.filter((n) => n.id !== id));
    Vibration.vibrate(15);
  };

  const clearAll = () => {
    Alert.alert('Clear All?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          setNotifs([]);
          Vibration.vibrate(20);
        },
      },
    ]);
  };

  const onCardPress = (item: NotificationItem) => {
    markRead(item.id);
    Vibration.vibrate(6);
  };

  const onCardLongPress = (item: NotificationItem) => {
    Vibration.vibrate(15);
    setSelectedNotif(item);
  };

  // ─── Card ──────────────────────────────────────────────────
  const Card: React.FC<{ item: NotificationItem }> = ({ item }) => {
    const cfg = TYPE_CONFIG[item.type];
    const isUnread = !item.isRead;

    return (
      <TouchableOpacity
        style={[s.card, isUnread && s.cardUnread]}
        onPress={() => onCardPress(item)}
        onLongPress={() => onCardLongPress(item)}
        activeOpacity={0.65}
        delayLongPress={280}
      >
        {isUnread && <View style={[s.strip, { backgroundColor: cfg.color }]} />}

        <View style={s.cardInner}>
          <LinearGradient
            colors={cfg.grad}
            style={s.cardIcon}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Feather name={cfg.icon as any} size={14} color="#fff" />
          </LinearGradient>

          <View style={s.cardBody}>
            <View style={s.titleRow}>
              <View style={s.titleLeft}>
                {item.isPinned && (
                  <Feather
                    name="bookmark"
                    size={10}
                    color={C.warning}
                    style={{ marginRight: 3 }}
                  />
                )}
                <Text
                  style={[s.title, isUnread && { fontWeight: '700' }]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
              </View>
              <Text style={s.time}>{fmtTime(item.timestamp)}</Text>
            </View>

            <Text style={s.msg} numberOfLines={2}>
              {item.message}
            </Text>

            <View style={s.bottom}>
              {item.amount ? (
                <View style={[s.amt, { backgroundColor: cfg.bg }]}>
                  <Text style={[s.amtText, { color: cfg.color }]}>
                    {item.type === 'payment_received' ? '+' : ''}
                    {fmtAmt(item.amount)}
                  </Text>
                </View>
              ) : (
                <View />
              )}

              {item.actionLabel && (
                <TouchableOpacity
                  style={[s.actBtn, { backgroundColor: cfg.bg }]}
                  onPress={() => onCardPress(item)}
                  activeOpacity={0.7}
                >
                  <Text style={[s.actText, { color: cfg.color }]}>
                    {item.actionLabel}
                  </Text>
                  <Feather name="arrow-right" size={10} color={cfg.color} />
                </TouchableOpacity>
              )}
            </View>

            {(item.meta?.customerName || item.meta?.itemName) && (
              <View style={s.metaRow}>
                {item.meta?.customerName && (
                  <View style={s.chip}>
                    <Feather name="user" size={9} color={C.textMuted} />
                    <Text style={s.chipText}>{item.meta.customerName}</Text>
                  </View>
                )}
                {item.meta?.invoiceNumber && (
                  <View style={s.chip}>
                    <Feather name="file-text" size={9} color={C.textMuted} />
                    <Text style={s.chipText}>{item.meta.invoiceNumber}</Text>
                  </View>
                )}
                {item.meta?.stockCount !== undefined && (
                  <View
                    style={[
                      s.chip,
                      {
                        backgroundColor:
                          item.meta.stockCount === 0
                            ? C.dangerLight
                            : C.warningLight,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.chipText,
                        {
                          color:
                            item.meta.stockCount === 0
                              ? C.danger
                              : C.warning,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {item.meta.stockCount === 0
                        ? 'Out of Stock'
                        : `${item.meta.stockCount} left`}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ─── Options Sheet (COMPACT) ──────────────────────────────
  const OptionsSheet = () => {
    if (!selectedNotif) return null;
    const cfg = TYPE_CONFIG[selectedNotif.type];

    return (
      <View style={s.full}>
        <TouchableOpacity
          style={s.overlay}
          onPress={() => setSelectedNotif(null)}
          activeOpacity={1}
        />
        <View style={[s.optSheet, { paddingBottom: insets.bottom + 10 }]}>
          <View style={s.sheetHandle} />
          <View style={s.optPreview}>
            <LinearGradient
              colors={cfg.grad}
              style={s.optIcon}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name={cfg.icon as any} size={12} color="#fff" />
            </LinearGradient>
            <Text style={s.optTitle} numberOfLines={1}>
              {selectedNotif.title}
            </Text>
            <Text style={s.optTime}>{fmtTime(selectedNotif.timestamp)}</Text>
          </View>

          <View style={s.optRow}>
            <TouchableOpacity
              style={s.optBtn}
              onPress={() => {
                togglePin(selectedNotif.id);
                setSelectedNotif(null);
              }}
              activeOpacity={0.8}
            >
              <View
                style={[
                  s.optBtnIcon,
                  { backgroundColor: C.warningLight },
                ]}
              >
                <Feather name="bookmark" size={14} color={C.warning} />
              </View>
              <Text style={s.optBtnText}>
                {selectedNotif.isPinned ? 'Unpin' : 'Pin'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={s.optBtn}
              onPress={() => {
                toggleRead(selectedNotif.id);
                setSelectedNotif(null);
              }}
              activeOpacity={0.8}
            >
              <View
                style={[
                  s.optBtnIcon,
                  { backgroundColor: C.primaryLight },
                ]}
              >
                <Feather
                  name={selectedNotif.isRead ? 'mail' : 'check'}
                  size={14}
                  color={C.primary}
                />
              </View>
              <Text style={s.optBtnText}>
                {selectedNotif.isRead ? 'Mark Unread' : 'Mark Read'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={s.optBtn}
              onPress={() => {
                deleteOne(selectedNotif.id);
                setSelectedNotif(null);
              }}
              activeOpacity={0.8}
            >
              <View
                style={[
                  s.optBtnIcon,
                  { backgroundColor: C.dangerLight },
                ]}
              >
                <Feather name="trash-2" size={14} color={C.danger} />
              </View>
              <Text style={[s.optBtnText, { color: C.danger }]}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // ─── Settings Sheet (COMPACT) ─────────────────────────────
  const SettingsSheet = () => {
    if (!showSettings) return null;

    const Row: React.FC<{
      icon: string;
      grad: [string, string];
      label: string;
      value: boolean;
      onToggle: (v: boolean) => void;
    }> = ({ icon, grad, label, value, onToggle }) => (
      <View style={s.setRow}>
        <LinearGradient
          colors={grad}
          style={s.setIcon}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Feather name={icon as any} size={12} color="#fff" />
        </LinearGradient>
        <Text style={s.setLabel}>{label}</Text>
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: C.border, true: C.primary + '40' }}
          thumbColor={value ? C.primary : '#ccc'}
          style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
        />
      </View>
    );

    return (
      <View style={s.full}>
        <TouchableOpacity
          style={s.overlay}
          onPress={() => setShowSettings(false)}
          activeOpacity={1}
        />
        <View style={[s.setSheet, { paddingBottom: insets.bottom + 10 }]}>
          <View style={s.sheetHandle} />
          <Text style={s.setTitle}>Settings</Text>

          <Row
            icon="bell"
            grad={C.primaryGrad}
            label="Push Notifications"
            value={pushOn}
            onToggle={setPushOn}
          />
          <Row
            icon="volume-2"
            grad={C.infoGrad}
            label="Sound"
            value={soundOn}
            onToggle={setSoundOn}
          />
          <Row
            icon="smartphone"
            grad={C.purpleGrad}
            label="Vibration"
            value={vibrateOn}
            onToggle={setVibrateOn}
          />
          <Row
            icon="mail"
            grad={C.successGrad}
            label="Email Digest"
            value={emailOn}
            onToggle={setEmailOn}
          />

          <View style={s.setDivider} />

          <View style={s.setBtns}>
            <TouchableOpacity
              style={[s.setBtn, { backgroundColor: C.primaryLight }]}
              onPress={() => {
                markAllRead();
                setShowSettings(false);
              }}
              activeOpacity={0.8}
            >
              <Feather name="check-circle" size={13} color={C.primary} />
              <Text style={[s.setBtnText, { color: C.primary }]}>
                Mark All Read
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.setBtn, { backgroundColor: C.dangerLight }]}
              onPress={() => {
                clearAll();
                setShowSettings(false);
              }}
              activeOpacity={0.8}
            >
              <Feather name="trash-2" size={13} color={C.danger} />
              <Text style={[s.setBtnText, { color: C.danger }]}>
                Clear All
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // ═════════════════════════════════════════════════════════════
  // RENDER
  // ═════════════════════════════════════════════════════════════
  return (
    <View style={s.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={C.surface} />

      {/* Header */}
      <View style={[s.header, { paddingTop: insets.top + 6 }]}>
        <TouchableOpacity
          onPress={() => nav.goBack()}
          style={s.hBtn}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={18} color={C.text} />
        </TouchableOpacity>

        <View style={s.hCenter}>
          <Text style={s.hTitle}>Notifications</Text>
          {unread > 0 && (
            <View style={s.hBadge}>
              <Text style={s.hBadgeText}>{unread}</Text>
            </View>
          )}
        </View>

        <View style={s.hRight}>
          {unread > 0 && (
            <TouchableOpacity
              onPress={markAllRead}
              style={s.hBtn}
              activeOpacity={0.7}
            >
              <Feather name="check-circle" size={16} color={C.primary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => setShowSettings(true)}
            style={s.hBtn}
            activeOpacity={0.7}
          >
            <Feather name="sliders" size={16} color={C.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats */}
      <View style={s.stats}>
        {[
          { n: notifs.length, l: 'Total', c: C.primary },
          { n: unread, l: 'Unread', c: C.danger },
          { n: pinned, l: 'Pinned', c: C.warning },
          { n: notifs.filter((x) => x.isRead).length, l: 'Read', c: C.success },
        ].map((st, i) => (
          <React.Fragment key={st.l}>
            {i > 0 && <View style={s.statDiv} />}
            <View style={s.statItem}>
              <Text style={[s.statNum, { color: st.c }]}>{st.n}</Text>
              <Text style={s.statLabel}>{st.l}</Text>
            </View>
          </React.Fragment>
        ))}
      </View>

      {/* List */}
      {sorted.length === 0 ? (
        <View style={s.empty}>
          <View style={s.emptyCircle}>
            <Feather name="bell-off" size={26} color={C.textMuted} />
          </View>
          <Text style={s.emptyTitle}>No Notifications</Text>
          <Text style={s.emptyMsg}>
            Notifications will appear here when there are updates.
          </Text>
        </View>
      ) : (
        <Animated.ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[C.primary]}
              tintColor={C.primary}
            />
          }
        >
          {grouped.map((g) => (
            <View key={g.label}>
              <View style={s.secHeader}>
                <Text style={s.secLabel}>{g.label}</Text>
                <View style={s.secLine} />
                <Text style={s.secCount}>{g.items.length}</Text>
              </View>
              {g.items.map((item) => (
                <Card key={item.id} item={item} />
              ))}
            </View>
          ))}

          {notifs.length > 3 && (
            <TouchableOpacity
              style={s.clearBtn}
              onPress={clearAll}
              activeOpacity={0.8}
            >
              <Feather name="trash-2" size={12} color={C.danger} />
              <Text style={s.clearBtnText}>Clear All</Text>
            </TouchableOpacity>
          )}
        </Animated.ScrollView>
      )}

      {/* Sheets */}
      <OptionsSheet />
      <SettingsSheet />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
  },
  hBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: C.borderSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
    gap: 6,
  },
  hTitle: { fontSize: 16, fontWeight: '700', color: C.text },
  hBadge: {
    backgroundColor: C.danger,
    borderRadius: 7,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hBadgeText: { fontSize: 10, fontWeight: '800', color: '#fff' },
  hRight: { flexDirection: 'row', gap: 5 },

  // Stats bar
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    marginHorizontal: 14,
    marginTop: 10,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: C.borderSoft,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 15, fontWeight: '800', color: C.primary },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: C.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 1,
  },
  statDiv: { width: 1, height: 22, backgroundColor: C.borderSoft },

  // Section headers
  secHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 8,
  },
  secLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  secLine: { flex: 1, height: 1, backgroundColor: C.border },
  secCount: {
    fontSize: 10,
    fontWeight: '700',
    color: C.textMuted,
    backgroundColor: C.borderSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },

  // Cards
  card: {
    backgroundColor: C.surface,
    marginHorizontal: 14,
    marginBottom: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.borderSoft,
    overflow: 'hidden',
  },
  cardUnread: { borderColor: C.primary + '20', backgroundColor: '#FDFDFF' },
  strip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  cardInner: {
    flexDirection: 'row',
    padding: 12,
    paddingLeft: 14,
    gap: 10,
  },
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  cardBody: { flex: 1 },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  title: { fontSize: 13, fontWeight: '600', color: C.text, flex: 1 },
  time: { fontSize: 10, fontWeight: '500', color: C.textMuted },
  msg: { fontSize: 12, color: C.textSec, lineHeight: 16, marginBottom: 8 },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amt: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
  amtText: { fontSize: 11, fontWeight: '800' },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 3,
  },
  actText: { fontSize: 10, fontWeight: '700' },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.borderSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 3,
  },
  chipText: { fontSize: 9, fontWeight: '600', color: C.textMuted },

  // Empty state
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 60,
  },
  emptyCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: C.borderSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
    marginBottom: 6,
  },
  emptyMsg: {
    fontSize: 12,
    color: C.textSec,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 16,
  },

  // Clear button
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    marginHorizontal: 14,
    marginTop: 6,
    borderRadius: 8,
    backgroundColor: C.dangerLight,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.danger,
  },

  // Overlays
  full: { ...StyleSheet.absoluteFillObject },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.3)',
  },

  // Options sheet
  optSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: C.surface,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    maxHeight: SH * 0.22,
  },
  sheetHandle: {
    width: 28,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: C.border,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  optPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  optIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
  },
  optTime: { fontSize: 10, color: C.textMuted },
  optRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
  },
  optBtn: { flex: 1, alignItems: 'center', gap: 4 },
  optBtnIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: C.textSec,
  },

  // Settings sheet
  setSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: C.surface,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    maxHeight: SH * 0.4,
  },
  setTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 7,
    gap: 10,
  },
  setIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  setLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
  },
  setDivider: {
    height: 1,
    backgroundColor: C.borderSoft,
    marginHorizontal: 16,
    marginVertical: 6,
  },
  setBtns: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 2,
  },
  setBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 8,
  },
  setBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
});