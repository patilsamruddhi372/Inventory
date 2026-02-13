// app-example/types/dashboard.ts

export interface TodaySummary {
  todaySales: number;
  todayCollections: number;
  todayExpenses: number;
  yesterdaySales: number;
  yesterdayCollections: number;
  yesterdayExpenses: number;
}

export interface DashboardStats {
  totalSales: number;
  totalPurchases: number;
  totalReceivables: number;
  totalPayables: number;
  lowStockItems: number;
  pendingInvoices: number;
  thisMonthSales: number;
  thisMonthPurchases: number;
  overdueInvoices: number;
  totalCustomers: number;
  totalProducts: number;
}

export interface ChartDataPoint {
  date: string;
  label: string;
  sales: number;
  purchases: number;
}

export interface PendingPayment {
  id: string;
  partyId: string;
  partyName: string;
  amount: number;
  dueDate: string;
  daysOverdue: number;
  invoiceCount: number;
}

export interface GSTSnapshot {
  outputGST: number;
  inputGST: number;
  netPayable: number;
  nextDueDate: string;
  period: string;
}

export interface ProfitSnapshot {
  totalSales: number;
  totalPurchases: number;
  totalExpenses: number;
  grossProfit: number;
  netProfit: number;
  profitMargin: number;
}

export interface ActivityItem {
  id: string;
  type: 'invoice_created' | 'payment_received' | 'stock_updated' | 'party_added' | 'expense_added';
  title: string;
  description: string;
  amount?: number;
  timestamp: string;
  icon: string;
  color: string;
}

export interface Alert {
  id: string;
  type: 'overdue_invoice' | 'low_stock' | 'gst_due' | 'payment_reminder';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actionLabel?: string;
  actionRoute?: string;
  count?: number;
}

export interface QuickAction {
  id: string;
  icon: string;
  label: string;
  route: string;
  color: string;
  isPinned: boolean;
}

export type DateFilter = 'today' | 'this_week' | 'this_month' | 'custom';

export type UserRole = 'owner' | 'accountant' | 'staff';

export interface SyncStatus {
  isOnline: boolean;
  lastSynced: string;
  pendingChanges: number;
}