// app-example/utils/dashboardUtils.ts

import type {
  TodaySummary,
  ChartDataPoint,
  PendingPayment,
  ActivityItem,
  Alert,
  GSTSnapshot,
  ProfitSnapshot,
} from '../types/dashboard';
import { colors } from '../theme/colors';

export const formatCurrency = (amount: number): string => {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
};

export const formatCurrencyShort = (amount: number): string => {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(1)}Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}K`;
  }
  return `₹${amount}`;
};

export const calculateTrend = (current: number, previous: number): { value: number; isUp: boolean } => {
  if (previous === 0) return { value: 0, isUp: true };
  const change = ((current - previous) / previous) * 100;
  return {
    value: Math.abs(Math.round(change)),
    isUp: change >= 0,
  };
};

export const formatTime = (timestamp: string): string => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
};

export const formatLastSynced = (timestamp: string): string => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getActivityIcon = (type: ActivityItem['type']): { icon: string; color: string } => {
  const icons: Record<ActivityItem['type'], { icon: string; color: string }> = {
    invoice_created: { icon: 'document-text-outline', color: colors.primary },
    payment_received: { icon: 'cash-outline', color: colors.success },
    stock_updated: { icon: 'cube-outline', color: colors.info },
    party_added: { icon: 'person-add-outline', color: colors.accent },
    expense_added: { icon: 'card-outline', color: colors.warning },
  };
  return icons[type];
};

export const getAlertPriorityColor = (priority: Alert['priority']): string => {
  const priorityColors: Record<Alert['priority'], string> = {
    high: colors.error,
    medium: colors.warning,
    low: colors.info,
  };
  return priorityColors[priority];
};

export const generateChartData = (days: number = 7): ChartDataPoint[] => {
  const data: ChartDataPoint[] = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    data.push({
      date: date.toISOString(),
      label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      sales: Math.floor(Math.random() * 50000) + 10000,
      purchases: Math.floor(Math.random() * 30000) + 5000,
    });
  }

  return data;
};