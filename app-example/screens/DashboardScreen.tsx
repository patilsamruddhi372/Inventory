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
  Linking,
  Share,
  PanResponder,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '../components/common/Header';
import { Card } from '../components/common/Card';
import { Typography, SectionTitle } from '../components/common/Typography';
import { FilterTabs } from '../components/common/FilterTabs';

import {
  TodaySummaryBanner,
  SalesChart,
  PendingPaymentsCard,
  GSTSnapshotCard,
  ActivityTimeline,
  AlertsSection,
  SyncStatusBar,
  SummaryBannerSkeleton,
  ChartSkeleton,
} from '../components/dashboard';

import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { generateChartData } from '../utils/dashboardUtils';
import { useAuth } from '../components/context/AuthContext';
import type { RootStackParamList } from '../types';
import type {
  TodaySummary,
  DashboardStats,
  PendingPayment,
  GSTSnapshot,
  ActivityItem,
  Alert,
  QuickAction,
  SyncStatus,
  DateFilter,
} from '../types/dashboard';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
type RootStackNav = NativeStackNavigationProp<RootStackParamList>;

// ============ CONFIG ============
const DESKTOP_CONFIG = {
  downloadUrl: 'https://yourapp.com/desktop/download',
  windowsUrl: 'https://yourapp.com/download/windows',
  macUrl: 'https://yourapp.com/download/mac',
  webAppUrl: 'https://app.yourapp.com',
  firstShowDelay: 5000,
  repeatInterval: 60000,
  autoHideMs: 15000,
};

const TOAST_BOTTOM = Platform.OS === 'ios' ? 145 : 125;

// ============ MOCK DATA ============
const mockTodaySummary: TodaySummary = {
  todaySales: 45000, todayCollections: 32000, todayExpenses: 8500,
  yesterdaySales: 38000, yesterdayCollections: 28000, yesterdayExpenses: 12000,
};

const mockStats: DashboardStats = {
  totalSales: 245000, totalPurchases: 125000, totalReceivables: 45000, totalPayables: 22000,
  lowStockItems: 5, pendingInvoices: 8, thisMonthSales: 78500, thisMonthPurchases: 34000,
  overdueInvoices: 3, totalCustomers: 89, totalProducts: 156,
};

const mockPendingPayments: PendingPayment[] = [
  { id: '1', partyId: 'p1', partyName: 'ABC Traders', amount: 25000, dueDate: '2024-01-10', daysOverdue: 5, invoiceCount: 2 },
  { id: '2', partyId: 'p2', partyName: 'XYZ Enterprises', amount: 18500, dueDate: '2024-01-12', daysOverdue: 3, invoiceCount: 1 },
  { id: '3', partyId: 'p3', partyName: 'Global Industries', amount: 42000, dueDate: '2024-01-08', daysOverdue: 7, invoiceCount: 3 },
];

const mockGSTSnapshot: GSTSnapshot = {
  outputGST: 45000, inputGST: 32000, netPayable: 13000, nextDueDate: '2024-01-20', period: 'January 2024',
};

const mockActivities: ActivityItem[] = [
  { id: '1', type: 'payment_received', title: 'Payment Received', description: 'From ABC Traders', amount: 15000, timestamp: new Date(Date.now() - 30 * 60000).toISOString(), icon: 'cash-outline', color: colors.success },
  { id: '2', type: 'invoice_created', title: 'Invoice Created', description: 'INV-2024-015 for XYZ Corp', amount: 28500, timestamp: new Date(Date.now() - 2 * 3600000).toISOString(), icon: 'document-text-outline', color: colors.primary },
  { id: '3', type: 'stock_updated', title: 'Stock Updated', description: 'Laptop - Dell XPS 15 (+10)', timestamp: new Date(Date.now() - 4 * 3600000).toISOString(), icon: 'cube-outline', color: colors.info },
  { id: '4', type: 'party_added', title: 'New Customer Added', description: 'Tech Solutions Pvt Ltd', timestamp: new Date(Date.now() - 6 * 3600000).toISOString(), icon: 'person-add-outline', color: colors.accent },
  { id: '5', type: 'expense_recorded', title: 'Expense Recorded', description: 'Office Rent - January', amount: 25000, timestamp: new Date(Date.now() - 8 * 3600000).toISOString(), icon: 'wallet-outline', color: '#EF4444' },
];

const mockAlerts: Alert[] = [
  { id: '1', type: 'overdue_invoice', priority: 'high', title: 'Overdue Invoices', description: '3 invoices are overdue totaling ₹85,500', count: 3, actionLabel: 'View', actionRoute: 'Sales' },
  { id: '2', type: 'low_stock', priority: 'medium', title: 'Low Stock Alert', description: '5 items running low on stock', count: 5, actionLabel: 'View', actionRoute: 'Stock' },
];

const mockQuickActions: QuickAction[] = [
  { id: '1', icon: 'add-circle', label: 'New Sale', route: 'SalesList', color: '#4F46E5', isPinned: true },
  { id: '2', icon: 'cart', label: 'Purchase', route: 'PurchaseList', color: '#10B981', isPinned: true },
  { id: '3', icon: 'car', label: 'E-Way Bill', route: 'EWayBill', color: '#F59E0B', isPinned: true },
  { id: '4', icon: 'cube', label: 'Add Item', route: 'Items', color: '#8B5CF6', isPinned: true },
  { id: '5', icon: 'people', label: 'Parties', route: 'Parties', color: '#EC4899', isPinned: true },
  { id: '6', icon: 'bar-chart', label: 'Reports', route: 'Reports', color: '#6366F1', isPinned: true },
];

const mockSyncStatus: SyncStatus = {
  isOnline: true, lastSynced: new Date(Date.now() - 5 * 60000).toISOString(), pendingChanges: 0,
};

const dateFilterTabs = [
  { key: 'today', label: 'Today' }, { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' }, { key: 'this_quarter', label: 'Quarter' },
];

// ============ HELPERS ============
const formatCurrency = (n: number): string => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toLocaleString('en-IN')}`;
};
const formatFullCurrency = (n: number): string => `₹${n.toLocaleString('en-IN')}`;
const getGreeting = (): string => { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'; };
const getPercentChange = (c: number, p: number) => { if (p === 0) return { value: 0, isPositive: true }; const ch = ((c - p) / p) * 100; return { value: Math.abs(Math.round(ch)), isPositive: ch >= 0 }; };

// ============ SUB COMPONENTS ============

const GreetingHeader: React.FC<{ userName: string; businessName: string; animationKey: number; syncStatus: SyncStatus }> = ({ userName, businessName, animationKey, syncStatus }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-20)).current;
  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(-20);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  const timeSinceSync = () => {
    const m = Math.floor((Date.now() - new Date(syncStatus.lastSynced).getTime()) / 60000);
    return m < 1 ? 'Just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`;
  };
  return (
    <Animated.View style={[styles.greetingSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.greetingTop}>
        <View>
          <Text style={styles.greetingText}>{getGreeting()},</Text>
          <Text style={styles.greetingName}>{userName} 👋</Text>
        </View>
        <View style={styles.syncBadge}>
          <View style={[styles.syncDot, { backgroundColor: syncStatus.isOnline ? '#10B981' : '#EF4444' }]} />
          <Text style={styles.syncText}>{syncStatus.isOnline ? `Synced ${timeSinceSync()}` : 'Offline'}</Text>
        </View>
      </View>
      <View style={styles.businessBadge}>
        <Ionicons name="business-outline" size={14} color={colors.primary} />
        <Text style={styles.businessBadgeText}>{businessName}</Text>
      </View>
    </Animated.View>
  );
};

const RevenueOverviewCard: React.FC<{ data: TodaySummary; animationKey: number; onSalesPress: () => void; onCollectionsPress: () => void; onExpensesPress: () => void }> = ({ data, animationKey, onSalesPress, onCollectionsPress, onExpensesPress }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 100, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, delay: 100, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  const sc = getPercentChange(data.todaySales, data.yesterdaySales);
  const np = data.todaySales - data.todayExpenses;
  return (
    <Animated.View style={[styles.revenueCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.revenueMainSection}>
        <View style={{ flex: 1 }}>
          <Text style={styles.revenueLabel}>Today's Revenue</Text>
          <Text style={styles.revenueAmount}>{formatFullCurrency(data.todaySales)}</Text>
          <View style={styles.revenueBadgeRow}>
            <View style={[styles.changeBadge, { backgroundColor: sc.isPositive ? '#ECFDF5' : '#FEF2F2' }]}>
              <Ionicons name={sc.isPositive ? 'trending-up' : 'trending-down'} size={12} color={sc.isPositive ? '#10B981' : '#EF4444'} />
              <Text style={[styles.changeBadgeText, { color: sc.isPositive ? '#10B981' : '#EF4444' }]}>{sc.value}% vs yesterday</Text>
            </View>
          </View>
        </View>
        <View style={styles.miniCircleChart}>
          <View style={styles.miniCircleInner}>
            <Ionicons name="trending-up" size={20} color={colors.primary} />
          </View>
        </View>
      </View>
      <View style={styles.revenueDivider} />
      <View style={styles.revenueStatsRow}>
        <TouchableOpacity style={styles.revenueStatTile} onPress={onCollectionsPress} activeOpacity={0.7}>
          <View style={[styles.revenueStatIcon, { backgroundColor: '#ECFDF5' }]}>
            <Ionicons name="arrow-down-circle-outline" size={18} color="#10B981" />
          </View>
          <Text style={styles.revenueStatLabel}>Collected</Text>
          <Text style={styles.revenueStatValue}>{formatCurrency(data.todayCollections)}</Text>
        </TouchableOpacity>
        <View style={styles.revenueStatDivider} />
        <TouchableOpacity style={styles.revenueStatTile} onPress={onExpensesPress} activeOpacity={0.7}>
          <View style={[styles.revenueStatIcon, { backgroundColor: '#FEF2F2' }]}>
            <Ionicons name="arrow-up-circle-outline" size={18} color="#EF4444" />
          </View>
          <Text style={styles.revenueStatLabel}>Expenses</Text>
          <Text style={styles.revenueStatValue}>{formatCurrency(data.todayExpenses)}</Text>
        </TouchableOpacity>
        <View style={styles.revenueStatDivider} />
        <TouchableOpacity style={styles.revenueStatTile} onPress={onSalesPress} activeOpacity={0.7}>
          <View style={[styles.revenueStatIcon, { backgroundColor: '#EFF6FF' }]}>
            <Ionicons name="wallet-outline" size={18} color="#3B82F6" />
          </View>
          <Text style={styles.revenueStatLabel}>Net Profit</Text>
          <Text style={[styles.revenueStatValue, { color: np >= 0 ? '#10B981' : '#EF4444' }]}>{formatCurrency(np)}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const BusinessHealthCards: React.FC<{ stats: DashboardStats; animationKey: number; onCardPress: (t: string) => void }> = ({ stats, animationKey, onCardPress }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 200, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, delay: 200, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  const cards = [
    { key: 'receivables', label: 'Receivables', value: stats.totalReceivables, icon: 'arrow-down-circle' as const, color: '#F59E0B', bg: '#FFFBEB', sub: `${stats.overdueInvoices} overdue`, subColor: '#EF4444' },
    { key: 'payables', label: 'Payables', value: stats.totalPayables, icon: 'arrow-up-circle' as const, color: '#EF4444', bg: '#FEF2F2', sub: 'Due this week', subColor: '#6B7280' },
    { key: 'customers', label: 'Customers', value: stats.totalCustomers, icon: 'people' as const, color: '#8B5CF6', bg: '#F5F3FF', sub: `${stats.totalProducts} products`, subColor: '#6B7280', isCount: true },
    { key: 'stock', label: 'Low Stock', value: stats.lowStockItems, icon: 'warning' as const, color: '#F97316', bg: '#FFF7ED', sub: 'Items to reorder', subColor: '#F97316', isCount: true },
  ];
  return (
    <Animated.View style={[styles.healthSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeader}>Business Health</Text>
        <TouchableOpacity onPress={() => onCardPress('reports')}>
          <Text style={styles.sectionHeaderAction}>View All →</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.healthGrid}>
        {cards.map((c) => (
          <TouchableOpacity key={c.key} style={styles.healthCard} onPress={() => onCardPress(c.key)} activeOpacity={0.7}>
            <View style={[styles.healthCardIcon, { backgroundColor: c.bg }]}>
              <Ionicons name={c.icon} size={20} color={c.color} />
            </View>
            <Text style={styles.healthCardLabel}>{c.label}</Text>
            <Text style={styles.healthCardValue}>{c.isCount ? c.value : formatCurrency(c.value)}</Text>
            <Text style={[styles.healthCardSubtitle, { color: c.subColor }]}>{c.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </Animated.View>
  );
};

const MonthlyComparisonCard: React.FC<{ stats: DashboardStats; animationKey: number }> = ({ stats, animationKey }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 350, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, delay: 350, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  const sp = stats.totalSales > 0 ? (stats.thisMonthSales / stats.totalSales) * 100 : 0;
  const pp = stats.totalSales > 0 ? (stats.thisMonthPurchases / stats.totalSales) * 100 : 0;
  return (
    <Animated.View style={[styles.monthlyCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeader}>This Month</Text>
        <View style={styles.monthBadge}>
          <Text style={styles.monthBadgeText}>{new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</Text>
        </View>
      </View>
      <View style={styles.monthlyRow}>
        <View style={styles.monthlyRowLeft}><View style={[styles.monthlyDot, { backgroundColor: '#4F46E5' }]} /><Text style={styles.monthlyLabel}>Sales</Text></View>
        <Text style={styles.monthlyValue}>{formatFullCurrency(stats.thisMonthSales)}</Text>
      </View>
      <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${Math.min(sp, 100)}%`, backgroundColor: '#4F46E5' }]} /></View>
      <View style={[styles.monthlyRow, { marginTop: spacing.md }]}>
        <View style={styles.monthlyRowLeft}><View style={[styles.monthlyDot, { backgroundColor: '#10B981' }]} /><Text style={styles.monthlyLabel}>Purchases</Text></View>
        <Text style={styles.monthlyValue}>{formatFullCurrency(stats.thisMonthPurchases)}</Text>
      </View>
      <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${Math.min(pp, 100)}%`, backgroundColor: '#10B981' }]} /></View>
      <View style={styles.monthlyNetRow}>
        <Text style={styles.monthlyNetLabel}>Net Margin</Text>
        <Text style={[styles.monthlyNetValue, { color: stats.thisMonthSales - stats.thisMonthPurchases >= 0 ? '#10B981' : '#EF4444' }]}>
          {formatFullCurrency(stats.thisMonthSales - stats.thisMonthPurchases)}
        </Text>
      </View>
    </Animated.View>
  );
};

const CashFlowCard: React.FC<{ stats: DashboardStats; animationKey: number }> = ({ stats, animationKey }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 450, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, delay: 450, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  const ci = stats.totalSales;
  const co = stats.totalPurchases + stats.totalPayables;
  const net = ci - co;
  const total = ci + co;
  return (
    <Animated.View style={[styles.cashFlowCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <Text style={styles.sectionHeader}>Cash Flow Overview</Text>
      <View style={styles.cashFlowBarContainer}>
        <View style={styles.cashFlowBar}>
          <View style={[styles.cashFlowBarIn, { flex: total > 0 ? ci / total : 0.5 }]} />
          <View style={[styles.cashFlowBarOut, { flex: total > 0 ? co / total : 0.5 }]} />
        </View>
      </View>
      <View style={styles.cashFlowLegend}>
        {[{ l: 'Cash In', v: ci, c: '#10B981' }, { l: 'Cash Out', v: co, c: '#EF4444' }, { l: 'Net', v: net, c: '#3B82F6' }].map((x) => (
          <View key={x.l} style={styles.cashFlowLegendItem}>
            <View style={[styles.cashFlowLegendDot, { backgroundColor: x.c }]} />
            <View>
              <Text style={styles.cashFlowLegendLabel}>{x.l}</Text>
              <Text style={[styles.cashFlowLegendValue, x.l === 'Net' && { color: net >= 0 ? '#10B981' : '#EF4444' }]}>{formatCurrency(x.v)}</Text>
            </View>
          </View>
        ))}
      </View>
    </Animated.View>
  );
};

const PendingInvoicesList: React.FC<{ payments: PendingPayment[]; animationKey: number; onViewAll: () => void; onCollect: (id: string) => void }> = ({ payments, animationKey, onViewAll, onCollect }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, delay: 500, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  const totalP = payments.reduce((s, p) => s + p.amount, 0);
  return (
    <Animated.View style={[styles.pendingCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionHeaderLeft}>
          <Text style={styles.sectionHeader}>Pending Payments</Text>
          <View style={styles.pendingTotalBadge}><Text style={styles.pendingTotalText}>{formatFullCurrency(totalP)}</Text></View>
        </View>
        <TouchableOpacity onPress={onViewAll}><Text style={styles.sectionHeaderAction}>See All →</Text></TouchableOpacity>
      </View>
      {payments.slice(0, 3).map((p, i) => (
        <View key={p.id} style={[styles.pendingItem, i === Math.min(payments.length - 1, 2) && { borderBottomWidth: 0 }]}>
          <View style={styles.pendingItemLeft}>
            <View style={styles.pendingAvatar}><Text style={styles.pendingAvatarText}>{p.partyName.charAt(0)}</Text></View>
            <View style={styles.pendingItemInfo}>
              <Text style={styles.pendingItemName} numberOfLines={1}>{p.partyName}</Text>
              <View style={styles.pendingItemMeta}>
                <View style={styles.overdueBadge}><Ionicons name="time-outline" size={10} color="#EF4444" /><Text style={styles.overdueText}>{p.daysOverdue}d overdue</Text></View>
                <Text style={styles.pendingItemInvoices}>{p.invoiceCount} invoice{p.invoiceCount > 1 ? 's' : ''}</Text>
              </View>
            </View>
          </View>
          <View style={styles.pendingItemRight}>
            <Text style={styles.pendingItemAmount}>{formatFullCurrency(p.amount)}</Text>
            <TouchableOpacity style={styles.collectButton} onPress={() => onCollect(p.partyId)} activeOpacity={0.7}>
              <Text style={styles.collectButtonText}>Collect</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </Animated.View>
  );
};

const InvoiceSummaryStrip: React.FC<{ stats: DashboardStats; animationKey: number; onPress: () => void }> = ({ stats, animationKey, onPress }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }).start();
  }, [animationKey]);
  const items = [
    { icon: 'document-text-outline', v: stats.pendingInvoices, l: 'Pending', bg: '#EFF6FF', ic: '#3B82F6' },
    { icon: 'alert-circle-outline', v: stats.overdueInvoices, l: 'Overdue', bg: '#FEF2F2', ic: '#EF4444', vc: '#EF4444' },
    { icon: 'cube-outline', v: stats.totalProducts, l: 'Products', bg: '#F5F3FF', ic: '#8B5CF6' },
  ];
  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <TouchableOpacity style={styles.invoiceStrip} onPress={onPress} activeOpacity={0.7}>
        {items.map((x, i) => (
          <React.Fragment key={x.l}>
            {i > 0 && <View style={styles.invoiceStripDivider} />}
            <View style={styles.invoiceStripItem}>
              <View style={[styles.invoiceStripIcon, { backgroundColor: x.bg }]}>
                <Ionicons name={x.icon as any} size={16} color={x.ic} />
              </View>
              <View>
                <Text style={[styles.invoiceStripValue, x.vc && { color: x.vc }]}>{x.v}</Text>
                <Text style={styles.invoiceStripLabel}>{x.l}</Text>
              </View>
            </View>
          </React.Fragment>
        ))}
        <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
      </TouchableOpacity>
    </Animated.View>
  );
};

const QuickActionButton: React.FC<{ action: QuickAction; onPress: () => void; index: number; animationKey: number }> = ({ action, onPress, index, animationKey }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    scaleAnim.setValue(0); fadeAnim.setValue(0);
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, delay: index * 60, tension: 50, friction: 7, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, delay: index * 60, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={() => Animated.spring(scaleAnim, { toValue: 0.9, useNativeDriver: true }).start()}
      onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
      activeOpacity={1}
      style={styles.quickActionTouchable}
    >
      <Animated.View style={[styles.quickActionButton, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={[styles.quickActionIconWrapper, { backgroundColor: action.color }]}>
          <Ionicons name={action.icon as any} size={24} color="#FFF" />
        </View>
        <Text style={styles.quickActionLabel} numberOfLines={1}>{action.label}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const QuickActionsGrid: React.FC<{ actions: QuickAction[]; onActionPress: (a: QuickAction) => void; animationKey: number }> = ({ actions, onActionPress, animationKey }) => {
  const cF = useRef(new Animated.Value(0)).current;
  const cS = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    cF.setValue(0); cS.setValue(20);
    Animated.parallel([
      Animated.timing(cF, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(cS, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  return (
    <Animated.View style={[styles.quickActionsSection, { opacity: cF, transform: [{ translateY: cS }] }]}>
      <Text style={styles.sectionHeader}>Quick Actions</Text>
      <View style={styles.quickActionsGrid}>
        {actions.slice(0, 6).map((a, i) => (
          <QuickActionButton key={a.id} action={a} index={i} animationKey={animationKey} onPress={() => onActionPress(a)} />
        ))}
      </View>
    </Animated.View>
  );
};

const AnimatedSection: React.FC<{ children: React.ReactNode; delay?: number; animationKey: number }> = ({ children, delay = 0, animationKey }) => {
  const f = useRef(new Animated.Value(0)).current;
  const s = useRef(new Animated.Value(30)).current;
  useEffect(() => {
    f.setValue(0); s.setValue(30);
    Animated.parallel([
      Animated.timing(f, { toValue: 1, delay, duration: 500, useNativeDriver: true }),
      Animated.spring(s, { toValue: 0, delay, tension: 50, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [animationKey]);
  return <Animated.View style={{ opacity: f, transform: [{ translateY: s }] }}>{children}</Animated.View>;
};

// ============ DESKTOP TOAST ============

const DesktopToast: React.FC<{
  visible: boolean;
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  onDismiss: () => void;
  onStop: () => void;
}> = ({ visible, expanded, onExpand, onCollapse, onDismiss, onStop }) => {
  const slideY = useRef(new Animated.Value(300)).current;
  const expandAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;
  const autoHideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseRef = useRef<Animated.CompositeAnimation | null>(null);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dy) > 10,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) slideY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 50 || gs.vy > 0.4) {
          Animated.timing(slideY, { toValue: 400, duration: 200, useNativeDriver: true }).start(() => onDismiss());
        } else {
          Animated.spring(slideY, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  // Animate in every time visible becomes true
  useEffect(() => {
    if (visible) {
      // Reset everything
      slideY.setValue(300);
      progressAnim.setValue(1);
      expandAnim.setValue(0);

      // Slide in
      Animated.spring(slideY, {
        toValue: 0,
        tension: 40,
        friction: 9,
        useNativeDriver: true,
      }).start();

      // Pulse icon
      if (pulseRef.current) pulseRef.current.stop();
      pulseRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.12, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      );
      pulseRef.current.start();

      // Auto-hide progress bar countdown
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: DESKTOP_CONFIG.autoHideMs,
        useNativeDriver: false,
      }).start();

      // Auto-hide after timeout
      if (autoHideRef.current) clearTimeout(autoHideRef.current);
      autoHideRef.current = setTimeout(() => {
        Animated.timing(slideY, { toValue: 400, duration: 250, useNativeDriver: true }).start(() => onDismiss());
      }, DESKTOP_CONFIG.autoHideMs);

      return () => {
        if (pulseRef.current) pulseRef.current.stop();
        if (autoHideRef.current) clearTimeout(autoHideRef.current);
      };
    } else {
      // When hidden, cleanup
      if (pulseRef.current) pulseRef.current.stop();
      if (autoHideRef.current) clearTimeout(autoHideRef.current);
    }
  }, [visible]);

  // Handle expand/collapse
  useEffect(() => {
    Animated.spring(expandAnim, {
      toValue: expanded ? 1 : 0,
      tension: 50,
      friction: 8,
      useNativeDriver: false,
    }).start();

    // Stop auto-hide when expanded
    if (expanded && autoHideRef.current) {
      clearTimeout(autoHideRef.current);
      autoHideRef.current = null;
      progressAnim.setValue(1);
    }
  }, [expanded]);

  const openUrl = async (url: string) => {
    try { await Linking.openURL(url); } catch {}
  };

  const handleShare = async () => {
    try { await Share.share({ message: `Try our desktop app: ${DESKTOP_CONFIG.downloadUrl}` }); } catch {}
  };

  const dismissAnimated = () => {
    Animated.timing(slideY, { toValue: 400, duration: 200, useNativeDriver: true }).start(() => onDismiss());
  };

  const stopAnimated = () => {
    Animated.timing(slideY, { toValue: 400, duration: 200, useNativeDriver: true }).start(() => onStop());
  };

  const expandHeight = expandAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 210] });
  const progressWidth = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  if (!visible) return null;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[toastStyles.wrapper, { transform: [{ translateY: slideY }] }]}
    >
      {/* Drag handle */}
      <View style={toastStyles.dragHandle}>
        <View style={toastStyles.dragBar} />
      </View>

      {/* Progress bar */}
      {!expanded && (
        <View style={toastStyles.progressBg}>
          <Animated.View style={[toastStyles.progressFill, { width: progressWidth as any }]} />
        </View>
      )}

      {/* Header */}
      <TouchableOpacity style={toastStyles.header} onPress={expanded ? onCollapse : onExpand} activeOpacity={0.9}>
        <View style={toastStyles.headerLeft}>
          <Animated.View style={[toastStyles.iconBox, { transform: [{ scale: pulseAnim }] }]}>
            <Ionicons name="desktop-outline" size={20} color="#FFF" />
          </Animated.View>
          <View style={toastStyles.headerTextWrap}>
            <View style={toastStyles.titleRow}>
              <Text style={toastStyles.title}>Desktop App</Text>
              <View style={toastStyles.newTag}><Text style={toastStyles.newTagText}>NEW</Text></View>
            </View>
            <Text style={toastStyles.subtitle}>
              {expanded ? 'Work faster on a bigger screen' : 'Now available for desktop & web!'}
            </Text>
          </View>
        </View>
        <View style={toastStyles.headerRight}>
          {!expanded && (
            <TouchableOpacity style={toastStyles.getBtn} onPress={() => openUrl(DESKTOP_CONFIG.downloadUrl)} activeOpacity={0.8}>
              <Ionicons name="download-outline" size={14} color="#FFF" />
              <Text style={toastStyles.getBtnText}>Get</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={toastStyles.closeBtn} onPress={dismissAnimated} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Ionicons name="close" size={14} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      {/* Expanded content */}
      <Animated.View style={[toastStyles.expandArea, { maxHeight: expandHeight }]}>
        <View style={toastStyles.expandInner}>
          {/* Feature chips */}
          <View style={toastStyles.chipRow}>
            {[
              { icon: 'resize-outline', text: 'Bigger Screen', c: '#4F46E5' },
              { icon: 'sync-outline', text: 'Real-time Sync', c: '#10B981' },
              { icon: 'flash-outline', text: 'Keyboard Shortcuts', c: '#F59E0B' },
            ].map((f) => (
              <View key={f.text} style={toastStyles.chip}>
                <Ionicons name={f.icon as any} size={11} color={f.c} />
                <Text style={toastStyles.chipText}>{f.text}</Text>
              </View>
            ))}
          </View>

          {/* Platform buttons */}
          <View style={toastStyles.platformRow}>
            <TouchableOpacity style={toastStyles.platformBtn} onPress={() => openUrl(DESKTOP_CONFIG.windowsUrl)} activeOpacity={0.7}>
              <Ionicons name="logo-windows" size={16} color="#0078D4" />
              <Text style={toastStyles.platformBtnText}>Windows</Text>
            </TouchableOpacity>
            <TouchableOpacity style={toastStyles.platformBtn} onPress={() => openUrl(DESKTOP_CONFIG.macUrl)} activeOpacity={0.7}>
              <Ionicons name="logo-apple" size={16} color="#333" />
              <Text style={toastStyles.platformBtnText}>macOS</Text>
            </TouchableOpacity>
            <TouchableOpacity style={toastStyles.platformBtn} onPress={() => openUrl(DESKTOP_CONFIG.webAppUrl)} activeOpacity={0.7}>
              <Ionicons name="globe-outline" size={16} color="#4F46E5" />
              <Text style={toastStyles.platformBtnText}>Web App</Text>
            </TouchableOpacity>
          </View>

          {/* Download CTA */}
          <TouchableOpacity style={toastStyles.downloadBtn} onPress={() => openUrl(DESKTOP_CONFIG.downloadUrl)} activeOpacity={0.85}>
            <Ionicons name="download-outline" size={16} color="#FFF" />
            <Text style={toastStyles.downloadBtnText}>Download Free</Text>
          </TouchableOpacity>

          {/* Footer actions */}
          <View style={toastStyles.footerRow}>
            <TouchableOpacity onPress={handleShare} style={toastStyles.footerBtn}>
              <Ionicons name="share-outline" size={13} color="#6B7280" />
              <Text style={toastStyles.footerBtnText}>Share</Text>
            </TouchableOpacity>
            <View style={toastStyles.footerDot} />
            <TouchableOpacity onPress={dismissAnimated} style={toastStyles.footerBtn}>
              <Ionicons name="time-outline" size={13} color="#6B7280" />
              <Text style={toastStyles.footerBtnText}>Later</Text>
            </TouchableOpacity>
            <View style={toastStyles.footerDot} />
            <TouchableOpacity onPress={stopAnimated} style={toastStyles.footerBtn}>
              <Ionicons name="close-circle-outline" size={13} color="#D1D5DB" />
              <Text style={[toastStyles.footerBtnText, { color: '#D1D5DB' }]}>Don't show</Text>
            </TouchableOpacity>
          </View>

          <Text style={toastStyles.swipeHint}>↓ Swipe down to dismiss</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

// ============ MAIN SCREEN ============

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<RootStackNav>();
  const { currentBusiness, user } = useAuth();

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilter>('today');
  const [alerts, setAlerts] = useState<Alert[]>(mockAlerts);
  const [animationKey, setAnimationKey] = useState(0);

  // Toast state
  const [toastVisible, setToastVisible] = useState(false);
  const [toastExpanded, setToastExpanded] = useState(false);
  const [toastStopped, setToastStopped] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const firstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const chartData = generateChartData(7);

  useFocusEffect(useCallback(() => { setAnimationKey((p) => p + 1); }, []));
  useEffect(() => { const t = setTimeout(() => setLoading(false), 800); return () => clearTimeout(t); }, []);

  // ⭐ LOOP: Show toast repeatedly
  useEffect(() => {
    if (toastStopped) return;

    // First show
    firstTimerRef.current = setTimeout(() => {
      setToastVisible(true);
      setToastExpanded(false);
    }, DESKTOP_CONFIG.firstShowDelay);

    // Repeat loop
    intervalRef.current = setInterval(() => {
      if (!toastStopped) {
        setToastVisible(true);
        setToastExpanded(false);
      }
    }, DESKTOP_CONFIG.repeatInterval);

    return () => {
      if (firstTimerRef.current) clearTimeout(firstTimerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [toastStopped]);

  // Dismiss = hide this time, loop continues
  const handleToastDismiss = useCallback(() => {
    setToastVisible(false);
    setToastExpanded(false);
  }, []);

  // Stop = hide forever, loop stops
  const handleToastStop = useCallback(() => {
    setToastVisible(false);
    setToastExpanded(false);
    setToastStopped(true);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (firstTimerRef.current) {
      clearTimeout(firstTimerRef.current);
      firstTimerRef.current = null;
    }
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true); setLoading(true);
    setTimeout(() => { setRefreshing(false); setLoading(false); }, 1200);
  }, []);

  const handleAlertDismiss = (id: string) => setAlerts((p) => p.filter((a) => a.id !== id));
  const handleAlertPress = (alert: Alert) => { if (alert.actionRoute) navigation.navigate(alert.actionRoute as any); };
  const handleQuickAction = (action: QuickAction) => navigation.navigate(action.route as any);
  const handleHealthCardPress = (type: string) => {
    const m: Record<string, string> = { receivables: 'Sales', payables: 'PurchaseList', customers: 'Parties', stock: 'Items', reports: 'Reports' };
    if (m[type]) navigation.navigate(m[type] as any);
  };

  const userName = user?.name?.split(' ')[0] || 'User';
  const businessName = currentBusiness?.businessName || 'My Business';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.cardBackground} />
      <Header onNotificationPress={() => {}} notificationCount={alerts.length} showSettingsIcon />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        <GreetingHeader userName={userName} businessName={businessName} animationKey={animationKey} syncStatus={mockSyncStatus} />
        <QuickActionsGrid actions={mockQuickActions} onActionPress={handleQuickAction} animationKey={animationKey} />

        {loading ? <SummaryBannerSkeleton /> : (
          <RevenueOverviewCard
            data={mockTodaySummary}
            animationKey={animationKey}
            onSalesPress={() => navigation.navigate('Sales' as any)}
            onCollectionsPress={() => navigation.navigate('Sales' as any)}
            onExpensesPress={() => {}}
          />
        )}

        {!loading && <InvoiceSummaryStrip stats={mockStats} animationKey={animationKey} onPress={() => navigation.navigate('Sales' as any)} />}

        {alerts.length > 0 && (
          <AnimatedSection delay={350} animationKey={animationKey}>
            <AlertsSection alerts={alerts} onAlertPress={handleAlertPress} onDismiss={handleAlertDismiss} />
          </AnimatedSection>
        )}

        {!loading && <BusinessHealthCards stats={mockStats} animationKey={animationKey} onCardPress={handleHealthCardPress} />}

        <AnimatedSection delay={400} animationKey={animationKey}>
          <View style={styles.filterSection}>
            <FilterTabs tabs={dateFilterTabs} activeTab={dateFilter} onTabPress={(k) => setDateFilter(k as DateFilter)} />
          </View>
        </AnimatedSection>

        <AnimatedSection delay={450} animationKey={animationKey}>
          {loading ? <ChartSkeleton /> : <SalesChart data={chartData} onViewDetails={() => navigation.navigate('Reports' as any)} />}
        </AnimatedSection>

        {!loading && <MonthlyComparisonCard stats={mockStats} animationKey={animationKey} />}
        {!loading && <CashFlowCard stats={mockStats} animationKey={animationKey} />}
        {!loading && (
          <PendingInvoicesList
            payments={mockPendingPayments}
            animationKey={animationKey}
            onViewAll={() => navigation.navigate('Sales' as any)}
            onCollect={(id) => console.log('Collect:', id)}
          />
        )}

        {currentBusiness?.isGSTRegistered && !loading && (
          <AnimatedSection delay={600} animationKey={animationKey}>
            <GSTSnapshotCard data={mockGSTSnapshot} onPress={() => navigation.navigate('Reports' as any)} />
          </AnimatedSection>
        )}

        <AnimatedSection delay={700} animationKey={animationKey}>
          <ActivityTimeline activities={mockActivities} onViewAll={() => {}} maxItems={5} />
        </AnimatedSection>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* ⭐ Desktop Toast */}
      <DesktopToast
        visible={toastVisible}
        expanded={toastExpanded}
        onExpand={() => setToastExpanded(true)}
        onCollapse={() => setToastExpanded(false)}
        onDismiss={handleToastDismiss}
        onStop={handleToastStop}
      />
    </View>
  );
};

// ============ DASHBOARD STYLES ============
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.base, paddingTop: spacing.sm },
  greetingSection: { marginBottom: spacing.md, paddingTop: spacing.xs },
  greetingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greetingText: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  greetingName: { fontSize: 26, fontWeight: '800', color: '#111827', marginTop: 2, letterSpacing: -0.5 },
  syncBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginTop: 4 },
  syncDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  syncText: { fontSize: 11, color: '#6B7280', fontWeight: '500' },
  businessBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 8, backgroundColor: '#EEF2FF', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, gap: 5 },
  businessBadgeText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  quickActionsSection: { backgroundColor: colors.cardBackground, borderRadius: 16, paddingVertical: spacing.lg, paddingHorizontal: spacing.md, marginBottom: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  sectionHeader: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: spacing.md },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeaderAction: { fontSize: 13, fontWeight: '600', color: colors.primary },
  quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  quickActionTouchable: { width: '30%', marginBottom: spacing.md },
  quickActionButton: { alignItems: 'center' },
  quickActionIconWrapper: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 5, elevation: 4 },
  quickActionLabel: { fontSize: 12, fontWeight: '600', color: '#374151', textAlign: 'center' },
  revenueCard: { backgroundColor: colors.cardBackground, borderRadius: 16, padding: spacing.lg, marginBottom: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
  revenueMainSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  revenueLabel: { fontSize: 13, color: '#6B7280', fontWeight: '500', marginBottom: 4 },
  revenueAmount: { fontSize: 32, fontWeight: '800', color: '#111827', letterSpacing: -1 },
  revenueBadgeRow: { flexDirection: 'row', marginTop: 6 },
  changeBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, gap: 4 },
  changeBadgeText: { fontSize: 11, fontWeight: '600' },
  miniCircleChart: { width: 60, height: 60, borderRadius: 30, borderWidth: 4, borderColor: '#E0E7FF', justifyContent: 'center', alignItems: 'center' },
  miniCircleInner: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center' },
  revenueDivider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: spacing.md },
  revenueStatsRow: { flexDirection: 'row', alignItems: 'center' },
  revenueStatTile: { flex: 1, alignItems: 'center' },
  revenueStatIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  revenueStatLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '500', marginBottom: 2 },
  revenueStatValue: { fontSize: 15, fontWeight: '700', color: '#111827' },
  revenueStatDivider: { width: 1, height: 40, backgroundColor: '#F3F4F6' },
  invoiceStrip: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBackground, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  invoiceStripItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  invoiceStripIcon: { width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  invoiceStripValue: { fontSize: 16, fontWeight: '700', color: '#111827' },
  invoiceStripLabel: { fontSize: 10, color: '#9CA3AF', fontWeight: '500' },
  invoiceStripDivider: { width: 1, height: 30, backgroundColor: '#F3F4F6', marginHorizontal: 4 },
  healthSection: { marginBottom: spacing.md },
  healthGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  healthCard: { width: (SCREEN_WIDTH - spacing.base * 2 - 10) / 2, backgroundColor: colors.cardBackground, borderRadius: 14, padding: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  healthCardIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  healthCardLabel: { fontSize: 12, color: '#9CA3AF', fontWeight: '500', marginBottom: 2 },
  healthCardValue: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 2 },
  healthCardSubtitle: { fontSize: 11, fontWeight: '500' },
  filterSection: { marginVertical: spacing.sm },
  monthlyCard: { backgroundColor: colors.cardBackground, borderRadius: 16, padding: spacing.lg, marginBottom: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  monthBadge: { backgroundColor: '#EEF2FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  monthBadgeText: { fontSize: 11, fontWeight: '600', color: colors.primary },
  monthlyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  monthlyRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monthlyDot: { width: 8, height: 8, borderRadius: 4 },
  monthlyLabel: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  monthlyValue: { fontSize: 15, fontWeight: '700', color: '#111827' },
  progressBarBg: { height: 6, backgroundColor: '#F3F4F6', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  progressBarFill: { height: 6, borderRadius: 3 },
  monthlyNetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  monthlyNetLabel: { fontSize: 14, color: '#374151', fontWeight: '600' },
  monthlyNetValue: { fontSize: 18, fontWeight: '800' },
  cashFlowCard: { backgroundColor: colors.cardBackground, borderRadius: 16, padding: spacing.lg, marginBottom: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  cashFlowBarContainer: { marginBottom: spacing.md },
  cashFlowBar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: '#F3F4F6' },
  cashFlowBarIn: { backgroundColor: '#10B981' },
  cashFlowBarOut: { backgroundColor: '#EF4444' },
  cashFlowLegend: { flexDirection: 'row', justifyContent: 'space-between' },
  cashFlowLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cashFlowLegendDot: { width: 8, height: 8, borderRadius: 4 },
  cashFlowLegendLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },
  cashFlowLegendValue: { fontSize: 14, fontWeight: '700', color: '#111827' },
  pendingCard: { backgroundColor: colors.cardBackground, borderRadius: 16, padding: spacing.lg, marginBottom: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  pendingTotalBadge: { backgroundColor: '#FEF2F2', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  pendingTotalText: { fontSize: 12, fontWeight: '700', color: '#EF4444' },
  pendingItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  pendingItemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  pendingAvatar: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  pendingAvatarText: { fontSize: 16, fontWeight: '700', color: colors.primary },
  pendingItemInfo: { flex: 1 },
  pendingItemName: { fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 3 },
  pendingItemMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  overdueBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FEF2F2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  overdueText: { fontSize: 10, color: '#EF4444', fontWeight: '600' },
  pendingItemInvoices: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },
  pendingItemRight: { alignItems: 'flex-end', gap: 6 },
  pendingItemAmount: { fontSize: 15, fontWeight: '700', color: '#111827' },
  collectButton: { backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 6 },
  collectButtonText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  bottomPadding: { height: 120 },
});

// ============ TOAST STYLES ============
const toastStyles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: TOAST_BOTTOM,
    left: 14,
    right: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    shadowColor: '#1a1a2e',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 25,
    borderWidth: 1.5,
    borderColor: '#E0E7FF',
    overflow: 'hidden',
    zIndex: 99999,
  },
  dragHandle: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 2,
  },
  dragBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
  },
  progressBg: {
    height: 3,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 14,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    backgroundColor: '#4F46E5',
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  headerTextWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  newTag: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  newTagText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  getBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 5,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  getBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandArea: {
    overflow: 'hidden',
  },
  expandInner: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#374151',
  },
  platformRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  platformBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  platformBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    marginBottom: 10,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 5,
  },
  downloadBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 4,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  footerBtnText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
  },
  footerDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#D1D5DB',
  },
  swipeHint: {
    fontSize: 9,
    color: '#D1D5DB',
    textAlign: 'center',
    fontWeight: '500',
  },
});

export default DashboardScreen;