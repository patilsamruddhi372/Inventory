// app-example/screens/DashboardScreen.tsx

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  StatusBar,
  Animated,
  Text,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '../components/common/Header';
import DesktopAppToast from '../components/common/DesktopAppToast';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { useAuth } from '../components/context/AuthContext';
import type { RootStackParamList } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
type Nav = NativeStackNavigationProp<RootStackParamList>;

// ─── HELPERS ───────────────────────────────────────────
const formatCurrency = (n: number): string =>
  `₹${n.toLocaleString('en-IN')}`;

const formatCompact = (n: number): string => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)} Cr`;
  if (n >= 100000)   return `₹${(n / 100000).toFixed(1)} L`;
  if (n >= 1000)     return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
};

const getGreeting = (): string => {
  const h = new Date().getHours();
  return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
};

const getGreetingEmoji = (): string => {
  const h = new Date().getHours();
  return h < 12 ? '☀️' : h < 17 ? '🌤️' : '🌙';
};

const getDateInfo = () => {
  const now  = new Date();
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return {
    day:  days[now.getDay()],
    date: now.toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric',
    }),
  };
};

const pctChange = (curr: number, prev: number) => {
  if (prev === 0) return { value: 0, up: true };
  const ch = ((curr - prev) / prev) * 100;
  return { value: Math.abs(Math.round(ch)), up: ch >= 0 };
};

// ─── MOCK DATA ─────────────────────────────────────────
const todayData = {
  sales:          45000,
  collections:    32000,
  expenses:        8500,
  yesterdaySales: 38000,
};

const overviewStats = {
  receivables:       45000,
  payables:          22000,
  overdueInvoices:       3,
  pendingInvoices:       8,
  lowStockItems:         5,
  thisMonthSales:    78500,
  thisMonthPurchases:34000,
};

const pendingPayments = [
  { id: '1', partyId: 'p1', name: 'ABC Traders',      amount: 25000, daysOverdue: 5, invoices: 2 },
  { id: '2', partyId: 'p2', name: 'XYZ Enterprises',  amount: 18500, daysOverdue: 3, invoices: 1 },
  { id: '3', partyId: 'p3', name: 'Global Industries', amount: 42000, daysOverdue: 7, invoices: 3 },
];

const quickActions = [
  { id: '1', icon: 'add-circle', label: 'New Sale',   route: 'NewInvoice',   color: '#4F46E5' },
  { id: '2', icon: 'cart',       label: 'Purchase',   route: 'PurchaseList', color: '#10B981' },
  { id: '3', icon: 'car',        label: 'E-Way Bill', route: 'EWayBill',     color: '#F59E0B' },
  { id: '4', icon: 'cube',       label: 'Add Item',   route: 'AddItem',      color: '#8B5CF6' },
  { id: '5', icon: 'people',     label: 'Parties',    route: 'Parties',      color: '#EC4899' },
  { id: '6', icon: 'bar-chart',  label: 'Reports',    route: 'Reports',      color: '#6366F1' },
];

// ─── FADE SLIDE ────────────────────────────────────────
const FadeSlide: React.FC<{
  children: React.ReactNode;
  delay?: number;
  trigger: number;
}> = ({ children, delay = 0, trigger }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(24);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1, duration: 420, delay, useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0, delay, tension: 60, friction: 10, useNativeDriver: true,
      }),
    ]).start();
  }, [trigger]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
};

// ─── GREETING ──────────────────────────────────────────
const Greeting: React.FC<{
  businessName: string;
  trigger: number;
  showToast: boolean;
  onToastClose: () => void;
  onToastDownload: () => void;
  onToastLearnMore?: () => void;
}> = ({
  businessName, trigger,
  showToast, onToastClose, onToastDownload, onToastLearnMore,
}) => {
  const { day, date } = getDateInfo();
  return (
    <FadeSlide trigger={trigger} delay={0}>
      <View style={s.greetingWrap}>
        {/* Left */}
        <View style={s.greetingLeft}>
          <View style={s.greetingLabelRow}>
            <Text style={s.greetingEmoji}>{getGreetingEmoji()}</Text>
            <Text style={s.greetingLabel}>{getGreeting()}</Text>
          </View>
          <Text style={s.greetingDay}>{day}</Text>
          <Text style={s.greetingDate}>{date}</Text>
        </View>

        {/* Right – toast */}
        <DesktopAppToast
          visible={showToast}
          onClose={onToastClose}
          onDownload={onToastDownload}
          onLearnMore={onToastLearnMore}
          autoHideDuration={15000}
          downloadUrl="https://yourapp.com/desktop/download"
          learnMoreUrl="https://yourapp.com/desktop"
        />
      </View>

      {/* Business tag */}
      <View style={s.businessTag}>
        <View style={s.businessTagDot} />
        <Ionicons name="business-outline" size={12} color={colors.primary} />
        <Text style={s.businessTagText}>{businessName}</Text>
      </View>
    </FadeSlide>
  );
};

// ─── REVENUE CARD ──────────────────────────────────────
const RevenueCard: React.FC<{
  trigger: number;
  onSalesPress: () => void;
  onCollectionsPress: () => void;
  onExpensesPress: () => void;
}> = ({ trigger, onSalesPress, onCollectionsPress, onExpensesPress }) => {
  const change = pctChange(todayData.sales, todayData.yesterdaySales);
  const profit = todayData.sales - todayData.expenses;

  return (
    <FadeSlide trigger={trigger} delay={50}>
      <View style={s.revenueCard}>
        {/* Decorative bg circles */}
        <View style={s.revBgCircle1} />
        <View style={s.revBgCircle2} />

        <View style={s.revenueTop}>
          <View style={{ flex: 1 }}>
            <View style={s.revenueLabelRow}>
              <View style={s.revenueLabelDot} />
              <Text style={s.revenueLabel}>Today's Revenue</Text>
            </View>
            <Text style={s.revenueAmount}>
              {formatCurrency(todayData.sales)}
            </Text>
            <View style={[
              s.changePill,
              { backgroundColor: change.up ? '#ECFDF5' : '#FEF2F2' },
            ]}>
              <Ionicons
                name={change.up ? 'trending-up' : 'trending-down'}
                size={12}
                color={change.up ? '#10B981' : '#EF4444'}
              />
              <Text style={[
                s.changePillText,
                { color: change.up ? '#10B981' : '#EF4444' },
              ]}>
                {change.value}% vs yesterday
              </Text>
            </View>
          </View>

          <View style={s.revenueCircle}>
            <View style={s.revenueCircleInner}>
              <Ionicons name="trending-up" size={20} color={colors.primary} />
            </View>
          </View>
        </View>

        <View style={s.revenueDivider} />

        <View style={s.revenueStatsRow}>
          {/* Collected */}
          <TouchableOpacity
            style={s.revenueStat}
            onPress={onCollectionsPress}
            activeOpacity={0.7}
          >
            <View style={[s.revenueStatIcon, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="arrow-down-circle-outline" size={18} color="#10B981" />
            </View>
            <Text style={s.revenueStatLabel}>Collected</Text>
            <Text style={s.revenueStatValue}>
              {formatCompact(todayData.collections)}
            </Text>
          </TouchableOpacity>

          <View style={s.revenueStatSep} />

          {/* Expenses */}
          <TouchableOpacity
            style={s.revenueStat}
            onPress={onExpensesPress}
            activeOpacity={0.7}
          >
            <View style={[s.revenueStatIcon, { backgroundColor: '#FEF2F2' }]}>
              <Ionicons name="arrow-up-circle-outline" size={18} color="#EF4444" />
            </View>
            <Text style={s.revenueStatLabel}>Expenses</Text>
            <Text style={s.revenueStatValue}>
              {formatCompact(todayData.expenses)}
            </Text>
          </TouchableOpacity>

          <View style={s.revenueStatSep} />

          {/* Net Profit */}
          <TouchableOpacity
            style={s.revenueStat}
            onPress={onSalesPress}
            activeOpacity={0.7}
          >
            <View style={[s.revenueStatIcon, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="wallet-outline" size={18} color="#3B82F6" />
            </View>
            <Text style={s.revenueStatLabel}>Net Profit</Text>
            <Text style={[
              s.revenueStatValue,
              { color: profit >= 0 ? '#10B981' : '#EF4444' },
            ]}>
              {formatCompact(profit)}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </FadeSlide>
  );
};

// ─── QUICK ACTIONS ─────────────────────────────────────
const QuickActions: React.FC<{
  trigger: number;
  onPress: (route: string) => void;
}> = ({ trigger, onPress }) => (
  <FadeSlide trigger={trigger} delay={120}>
    <View style={s.qaCard}>
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>Quick Actions</Text>
        <View style={s.qaCountBadge}>
          <Text style={s.qaCountText}>{quickActions.length}</Text>
        </View>
      </View>
      <View style={s.qaGrid}>
        {quickActions.map((a) => (
          <TouchableOpacity
            key={a.id}
            style={s.qaItem}
            activeOpacity={0.7}
            onPress={() => onPress(a.route)}
          >
            <View style={[s.qaIconWrap, { backgroundColor: a.color }]}>
              <Ionicons name={a.icon as any} size={22} color="#FFF" />
            </View>
            <Text style={s.qaLabel} numberOfLines={1}>{a.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  </FadeSlide>
);

// ─── OVERVIEW STRIP ────────────────────────────────────
const OverviewStrip: React.FC<{
  trigger: number;
  onPress: () => void;
}> = ({ trigger, onPress }) => {
  const items = [
    {
      icon: 'document-text-outline',
      value: overviewStats.pendingInvoices,
      label: 'Pending',
      bg: '#EFF6FF',
      ic: '#3B82F6',
    },
    {
      icon: 'alert-circle-outline',
      value: overviewStats.overdueInvoices,
      label: 'Overdue',
      bg: '#FEF2F2',
      ic: '#EF4444',
      vc: '#EF4444',
    },
    {
      icon: 'cube-outline',
      value: overviewStats.lowStockItems,
      label: 'Low Stock',
      bg: '#F5F3FF',
      ic: '#8B5CF6',
    },
  ];

  return (
    <FadeSlide trigger={trigger} delay={180}>
      <TouchableOpacity
        style={s.stripCard}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {items.map((x, i) => (
          <React.Fragment key={x.label}>
            {i > 0 && <View style={s.stripDivider} />}
            <View style={s.stripItem}>
              <View style={[s.stripIcon, { backgroundColor: x.bg }]}>
                <Ionicons name={x.icon as any} size={15} color={x.ic} />
              </View>
              <View>
                <Text style={[s.stripValue, x.vc ? { color: x.vc } : null]}>
                  {x.value}
                </Text>
                <Text style={s.stripLabel}>{x.label}</Text>
              </View>
            </View>
          </React.Fragment>
        ))}
        {/* Chevron pill */}
        <View style={s.stripChevronWrap}>
          <Ionicons name="chevron-forward" size={16} color="#6366F1" />
        </View>
      </TouchableOpacity>
    </FadeSlide>
  );
};

// ─── OVERVIEW CARDS ────────────────────────────────────
const OverviewCards: React.FC<{
  trigger: number;
  onCardPress: (key: string) => void;
}> = ({ trigger, onCardPress }) => {
  const cards = [
    {
      key: 'receivables',
      label: 'Receivables',
      value: overviewStats.receivables,
      icon: 'arrow-down-circle' as const,
      color: '#F59E0B',
      bg: '#FFFBEB',
      borderColor: 'rgba(245,158,11,0.18)',
      sub: `${overviewStats.overdueInvoices} overdue`,
      subColor: '#EF4444',
      subIcon: 'alert-circle' as const,
    },
    {
      key: 'payables',
      label: 'Payables',
      value: overviewStats.payables,
      icon: 'arrow-up-circle' as const,
      color: '#EF4444',
      bg: '#FEF2F2',
      borderColor: 'rgba(239,68,68,0.15)',
      sub: 'Due this week',
      subColor: '#6B7280',
      subIcon: 'calendar-outline' as const,
    },
  ];

  return (
    <FadeSlide trigger={trigger} delay={240}>
      <View style={s.sectionRow2}>
        <Text style={s.sectionTitle}>Business Overview</Text>
        <TouchableOpacity
          onPress={() => onCardPress('reports')}
          style={s.viewAllBtn}
        >
          <Text style={s.viewAllBtnText}>View All</Text>
          <Ionicons name="arrow-forward" size={12} color={colors.primary} />
        </TouchableOpacity>
      </View>
      <View style={s.overviewGrid}>
        {cards.map((c) => (
          <TouchableOpacity
            key={c.key}
            style={[s.overviewCard, { borderColor: c.borderColor }]}
            activeOpacity={0.75}
            onPress={() => onCardPress(c.key)}
          >
            <View style={[s.overviewIcon, { backgroundColor: c.bg }]}>
              <Ionicons name={c.icon} size={20} color={c.color} />
            </View>
            <Text style={s.overviewLabel}>{c.label}</Text>
            <Text style={s.overviewValue}>{formatCompact(c.value)}</Text>
            <View style={s.overviewSubRow}>
              <Ionicons name={c.subIcon} size={10} color={c.subColor} />
              <Text style={[s.overviewSub, { color: c.subColor }]}>
                {c.sub}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </FadeSlide>
  );
};

// ─── MONTHLY CARD ──────────────────────────────────────
const MonthlyCard: React.FC<{ trigger: number }> = ({ trigger }) => {
  const net      = overviewStats.thisMonthSales - overviewStats.thisMonthPurchases;
  const total    = overviewStats.thisMonthSales + overviewStats.thisMonthPurchases;
  const salesPct = total > 0 ? (overviewStats.thisMonthSales / total) * 100 : 50;
  const netPct   = Math.round((net / overviewStats.thisMonthSales) * 100);

  return (
    <FadeSlide trigger={trigger} delay={300}>
      <View style={s.monthCard}>
        <View style={s.sectionRow}>
          <Text style={s.sectionTitle}>This Month</Text>
          <View style={s.monthBadge}>
            <Ionicons name="calendar-outline" size={10} color={colors.primary} />
            <Text style={s.monthBadgeText}>
              {new Date().toLocaleDateString('en-IN', {
                month: 'short', year: 'numeric',
              })}
            </Text>
          </View>
        </View>

        {/* Sales */}
        <View style={s.monthRow}>
          <View style={s.monthRowLeft}>
            <View style={[s.monthDot, { backgroundColor: '#4F46E5' }]} />
            <Text style={s.monthLabel}>Sales</Text>
          </View>
          <Text style={s.monthValue}>
            {formatCurrency(overviewStats.thisMonthSales)}
          </Text>
        </View>
        <View style={s.progressBg}>
          <View style={[
            s.progressFill,
            { width: `${Math.min(salesPct, 100)}%`, backgroundColor: '#4F46E5' },
          ]} />
        </View>

        {/* Purchases */}
        <View style={[s.monthRow, { marginTop: 14 }]}>
          <View style={s.monthRowLeft}>
            <View style={[s.monthDot, { backgroundColor: '#10B981' }]} />
            <Text style={s.monthLabel}>Purchases</Text>
          </View>
          <Text style={s.monthValue}>
            {formatCurrency(overviewStats.thisMonthPurchases)}
          </Text>
        </View>
        <View style={s.progressBg}>
          <View style={[
            s.progressFill,
            { width: `${100 - salesPct}%`, backgroundColor: '#10B981' },
          ]} />
        </View>

        {/* Net margin */}
        <View style={s.monthNetRow}>
          <View>
            <Text style={s.monthNetLabel}>Net Margin</Text>
            <Text style={s.monthNetSub}>{netPct}% of sales</Text>
          </View>
          <View style={s.monthNetRight}>
            <Text style={[
              s.monthNetValue,
              { color: net >= 0 ? '#10B981' : '#EF4444' },
            ]}>
              {formatCurrency(net)}
            </Text>
            <View style={[
              s.monthNetBadge,
              { backgroundColor: net >= 0 ? '#ECFDF5' : '#FEF2F2' },
            ]}>
              <Ionicons
                name={net >= 0 ? 'trending-up' : 'trending-down'}
                size={10}
                color={net >= 0 ? '#10B981' : '#EF4444'}
              />
              <Text style={[
                s.monthNetBadgeText,
                { color: net >= 0 ? '#10B981' : '#EF4444' },
              ]}>
                {netPct}%
              </Text>
            </View>
          </View>
        </View>
      </View>
    </FadeSlide>
  );
};

// ─── PENDING PAYMENTS ──────────────────────────────────
const PendingList: React.FC<{
  trigger: number;
  onViewAll: () => void;
  onCollect: (id: string) => void;
}> = ({ trigger, onViewAll, onCollect }) => {
  const total           = pendingPayments.reduce((s, p) => s + p.amount, 0);
  const avatarColors    = ['#EEF2FF', '#ECFDF5', '#FEF2F2'];
  const avatarTextColors = [colors.primary, '#10B981', '#EF4444'];

  return (
    <FadeSlide trigger={trigger} delay={360}>
      <View style={s.pendingCard}>
        <View style={s.sectionRow}>
          <View style={s.sectionRowLeft}>
            <Text style={s.sectionTitle}>Pending Payments</Text>
            <View style={s.pendingBadge}>
              <Text style={s.pendingBadgeText}>{formatCurrency(total)}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onViewAll} style={s.viewAllBtn}>
            <Text style={s.viewAllBtnText}>See All</Text>
            <Ionicons name="arrow-forward" size={12} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {pendingPayments.map((p, i) => (
          <View
            key={p.id}
            style={[
              s.pendingItem,
              i === pendingPayments.length - 1 && {
                borderBottomWidth: 0,
                paddingBottom: 0,
              },
            ]}
          >
            <View style={s.pendingLeft}>
              <View style={[
                s.pendingAvatar,
                { backgroundColor: avatarColors[i % avatarColors.length] },
              ]}>
                <Text style={[
                  s.pendingAvatarText,
                  { color: avatarTextColors[i % avatarTextColors.length] },
                ]}>
                  {p.name.charAt(0)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.pendingName} numberOfLines={1}>
                  {p.name}
                </Text>
                <View style={s.pendingMeta}>
                  <View style={s.overduePill}>
                    <Ionicons name="time-outline" size={9} color="#EF4444" />
                    <Text style={s.overdueText}>{p.daysOverdue}d overdue</Text>
                  </View>
                  <Text style={s.pendingInvoices}>
                    {p.invoices} inv{p.invoices > 1 ? 's' : ''}
                  </Text>
                </View>
              </View>
            </View>

            <View style={s.pendingRight}>
              <Text style={s.pendingAmount}>{formatCurrency(p.amount)}</Text>
              <TouchableOpacity
                style={s.collectBtn}
                onPress={() => onCollect(p.partyId)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={11}
                  color={colors.primary}
                />
                <Text style={s.collectBtnText}>Collect</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    </FadeSlide>
  );
};

// ─── SKELETON ──────────────────────────────────────────
const Skeleton: React.FC<{
  w: number | string;
  h: number;
  r?: number;
  style?: any;
}> = ({ w, h, r = 8, style }) => {
  const pulse = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.8, duration: 700, useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35, duration: 700, useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={[{
        width: w as any,
        height: h,
        borderRadius: r,
        backgroundColor: '#E5E7EB',
        opacity: pulse,
      }, style]}
    />
  );
};

const LoadingState: React.FC = () => (
  <View style={{ paddingHorizontal: spacing.base, paddingTop: spacing.md }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
      <View style={{ gap: 8 }}>
        <Skeleton w={100} h={14} />
        <Skeleton w={140} h={24} />
        <Skeleton w={160} h={14} />
      </View>
      <Skeleton w={130} h={80} r={12} />
    </View>
    <Skeleton w="100%" h={180} r={16} style={{ marginBottom: 16 }} />
    <Skeleton w="100%" h={100} r={16} style={{ marginBottom: 16 }} />
    <Skeleton w="100%" h={56}  r={12} style={{ marginBottom: 16 }} />
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Skeleton w={(SCREEN_WIDTH - 42) / 2} h={120} r={14} />
      <Skeleton w={(SCREEN_WIDTH - 42) / 2} h={120} r={14} />
    </View>
  </View>
);

// ─── MAIN SCREEN ───────────────────────────────────────
export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { currentBusiness } = useAuth();

  const [refreshing,       setRefreshing]       = useState(false);
  const [loading,          setLoading]          = useState(true);
  const [trigger,          setTrigger]          = useState(0);
  const [showDesktopToast, setShowDesktopToast] = useState(false);

  useFocusEffect(useCallback(() => setTrigger((p) => p + 1), []));

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setShowDesktopToast(true), 5000);
    return () => clearTimeout(t);
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setLoading(true);
    setTimeout(() => {
      setRefreshing(false);
      setLoading(false);
      setTrigger((p) => p + 1);
    }, 1200);
  }, []);

  const nav = (route: string) => navigation.navigate(route as any);

  const handleOverviewPress = (key: string) => {
    const map: Record<string, string> = {
      receivables: 'Sales',
      payables:    'PurchaseList',
      reports:     'Reports',
    };
    if (map[key]) nav(map[key]);
  };

  const businessName = currentBusiness?.businessName || 'My Business';

  return (
    <View style={s.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <Header
        onNotificationPress={() =>
          navigation.navigate('Notifications' as any)
        }
        notificationCount={overviewStats.overdueInvoices}
        showSettingsIcon
      />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {loading && !refreshing ? (
          <LoadingState />
        ) : (
          <>
            <Greeting
              businessName={businessName}
              trigger={trigger}
              showToast={showDesktopToast}
              onToastClose={() => setShowDesktopToast(false)}
              onToastDownload={() => console.log('Download clicked')}
              onToastLearnMore={() => console.log('Learn more clicked')}
            />

            <RevenueCard
              trigger={trigger}
              onSalesPress={() => nav('Sales')}
              onCollectionsPress={() => nav('Sales')}
              onExpensesPress={() => {}}
            />

            <QuickActions trigger={trigger} onPress={nav} />

            <OverviewStrip
              trigger={trigger}
              onPress={() => nav('Sales')}
            />

            <OverviewCards
              trigger={trigger}
              onCardPress={handleOverviewPress}
            />

            <MonthlyCard trigger={trigger} />

            <PendingList
              trigger={trigger}
              onViewAll={() => nav('Sales')}
              onCollect={(id) => console.log('Collect:', id)}
            />

            <View style={{ height: 100 }} />
          </>
        )}
      </ScrollView>
    </View>
  );
};

// ─── STYLES ────────────────────────────────────────────
const CARD_RADIUS = 18;

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 20 },

  // ── Greeting ──────────────────────────────────────────
  greetingWrap: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm + 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingLeft: {
    flex: 1,
    paddingRight: 8,
  },
  greetingLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  greetingEmoji: { fontSize: 14 },
  greetingLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  greetingDay: {
    fontSize: 27,
    fontWeight: '800',
    color: '#111827',
    marginTop: 1,
    letterSpacing: -0.6,
  },
  greetingDate: {
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 2,
  },
  businessTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 5,
    marginTop: 10,
    marginBottom: spacing.md,
    marginHorizontal: spacing.base,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.15)',
  },
  businessTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  businessTagText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
  },

  // ── Revenue Card ──────────────────────────────────────
  revenueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: CARD_RADIUS,
    padding: spacing.lg,
    marginHorizontal: spacing.base,
    marginBottom: spacing.md,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(79,70,229,0.06)',
  },
  revBgCircle1: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(238,242,255,0.8)',
  },
  revBgCircle2: {
    position: 'absolute',
    bottom: -30,
    left: -20,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(236,253,245,0.6)',
  },
  revenueTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  revenueLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  revenueLabelDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4F46E5',
  },
  revenueLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  revenueAmount: {
    fontSize: 33,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -1,
    marginBottom: 6,
  },
  changePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  changePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  revenueCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 3,
    borderColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FF',
  },
  revenueCircleInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  revenueDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: spacing.md,
  },
  revenueStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  revenueStat: {
    flex: 1,
    alignItems: 'center',
  },
  revenueStatIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  revenueStatLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '600',
    marginBottom: 2,
  },
  revenueStatValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  revenueStatSep: {
    width: 1,
    height: 40,
    backgroundColor: '#F3F4F6',
  },

  // ── Quick Actions ─────────────────────────────────────
  qaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: CARD_RADIUS,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.base,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  qaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  qaItem: {
    width: '30%',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  qaIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 5,
  },
  qaLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  qaCountBadge: {
    backgroundColor: '#EEF2FF',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  qaCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },

  // ── Section helpers ───────────────────────────────────
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.3,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionRow2: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  sectionRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  viewAllBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },

  // ── Overview Strip ────────────────────────────────────
  stripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: spacing.md,
    marginHorizontal: spacing.base,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  stripItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stripIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stripValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  stripLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '600',
    marginTop: 1,
  },
  stripDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 4,
  },
  stripChevronWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Overview Cards ────────────────────────────────────
  overviewGrid: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: spacing.base,
    marginBottom: spacing.md,
  },
  overviewCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1.5,
  },
  overviewIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  overviewLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
    marginBottom: 3,
  },
  overviewValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  overviewSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  overviewSub: {
    fontSize: 11,
    fontWeight: '600',
  },

  // ── Monthly Card ──────────────────────────────────────
  monthCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: CARD_RADIUS,
    padding: spacing.lg,
    marginHorizontal: spacing.base,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  monthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  monthBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  monthRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  monthLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  monthValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  progressBg: {
    height: 7,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: 7,
    borderRadius: 4,
  },
  monthNetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  monthNetLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '700',
  },
  monthNetSub: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 2,
  },
  monthNetRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  monthNetValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  monthNetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  monthNetBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  // ── Pending Payments ──────────────────────────────────
  pendingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: CARD_RADIUS,
    padding: spacing.lg,
    marginHorizontal: spacing.base,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  pendingBadge: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.15)',
  },
  pendingBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EF4444',
  },
  pendingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  pendingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  pendingAvatar: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  pendingAvatarText: {
    fontSize: 16,
    fontWeight: '800',
  },
  pendingName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  pendingMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  overduePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  overdueText: {
    fontSize: 10,
    color: '#EF4444',
    fontWeight: '700',
  },
  pendingInvoices: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  pendingRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  pendingAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  collectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.15)',
  },
  collectBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
});

export default DashboardScreen;