// app-example/types/index.ts

// ============================================
// NAVIGATION TYPES
// ============================================

export type RootStackParamList = {
  // Auth
  Login: undefined;
  Registration: undefined;
  ForgotPassword: undefined;

  // Onboarding
  BusinessSetup: undefined;

  // Main App
  Main: undefined;
  
  // Invoice Screens
  NewInvoice: { invoiceId?: string };
  InvoiceDetails: { invoiceId: string };
  
  // Other Screens
  PurchaseEntry: { purchaseId?: string };
  Items: undefined;
  ItemDetail: { itemId: string };
  Parties: undefined;
  PartyDetail: { partyId: string };
  EWayBill: undefined;
  EWayBillDetail: { billId: string };
  Settings: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Sales: undefined;
  Stock: undefined;
  Reports: undefined;
};

// ============================================
// AUTH TYPES
// ============================================

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  isOnline: any;
  isLoading: boolean;
  isLoggedIn: boolean;
  user: User | null;
  currentBusiness: Business | null;
  businesses: Business[];
  token: string | null;
  isFirstLogin: boolean;
}

export interface LoginCredentials {
  emailOrMobile: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}

export interface BusinessSetupData {
  businessName: string;
  businessType: 'trading' | 'manufacturing' | 'service' | 'retail' | 'wholesale' | 'ecommerce' | 'restaurant' | 'healthcare' | 'education' | 'construction' | 'transport' | 'agriculture' | 'realestate' | 'consulting' | 'other';
  isGSTRegistered: boolean;
  gstNumber?: string;
  isStockRequired: boolean;
}

// ============================================
// BUSINESS TYPES
// ============================================

export interface Business {
  id: string;
  name: string;
  initials: string;
  businessType: 'trading' | 'manufacturing' | 'service' | 'retail' | 'wholesale' | 'ecommerce' | 'restaurant' | 'healthcare' | 'education' | 'construction' | 'transport' | 'agriculture' | 'realestate' | 'consulting' | 'other';
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  email?: string;
  isOnline: boolean;
  isGSTRegistered: boolean;
  isStockRequired: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// ============================================
// PARTY TYPES
// ============================================

export interface Party {
  id: string;
  name: string;
  type: 'customer' | 'supplier';
  gstin?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  balance: number;
  createdAt: string;
  updatedAt?: string;
}

// ============================================
// ITEM TYPES
// ============================================

export interface Item {
  id: string;
  name: string;
  sku?: string;
  hsn?: string;
  category?: string;
  unit: string;
  salePrice: number;
  purchasePrice: number;
  gstRate: number;
  stock: number;
  lowStockAlert?: number;
  createdAt: string;
  updatedAt?: string;
}

// ============================================
// PAYMENT TYPES
// ============================================

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paymentMode: 'cash' | 'upi' | 'bank_transfer' | 'cheque' | 'card';
  paymentDate: string;
  referenceNumber?: string;
  notes?: string;
  createdAt: string;
}

// ============================================
// INVOICE TYPES
// ============================================

export interface InvoiceItem {
  id: string;
  itemId: string;
  itemName: string;
  hsn?: string;
  quantity: number;
  unit: string;
  rate: number;
  discount: number;
  discountType: 'percentage' | 'amount';
  taxableAmount: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: 'sale' | 'purchase';
  partyId: string;
  partyName: string;
  partyGstin?: string;
  partyPhone?: string;
  partyEmail?: string;
  partyAddress?: string;
  partyState?: string;
  date: string;
  dueDate?: string;
  items: InvoiceItem[];
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalTax: number;
  grandTotal: number;
  amountPaid: number;
  balance: number;
  status: 'draft' | 'pending' | 'paid' | 'partial' | 'overdue' | 'cancelled';
  payments: Payment[];
  isInterState: boolean;
  eWayBillNumber?: string;
  eWayBillDate?: string;
  notes?: string;
  termsAndConditions?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// E-WAY BILL TYPES
// ============================================

export interface EWayBill {
  id: string;
  billNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  partyName: string;
  transporterName?: string;
  vehicleNumber?: string;
  distance?: number;
  validFrom: string;
  validTo: string;
  status: 'active' | 'expired' | 'cancelled';
  createdAt: string;
}

// ============================================
// STOCK TYPES
// ============================================

export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  referenceId?: string;
  referenceType?: 'invoice' | 'purchase' | 'adjustment';
  createdAt: string;
}

// ============================================
// DASHBOARD & REPORTS TYPES
// ============================================

export interface DashboardStats {
  totalSales: number;
  totalPurchases: number;
  totalReceivables: number;
  totalPayables: number;
  lowStockItems: number;
  pendingInvoices: number;
  thisMonthSales: number;
  thisMonthPurchases: number;
}

export interface ReportData {
  period: string;
  sales: number;
  purchases: number;
  profit: number;
  expenses: number;
}

// ============================================
// FILTER & SORT TYPES
// ============================================

export type InvoiceSortOption = 'latest' | 'oldest' | 'amount_high' | 'amount_low' | 'due_date';

export type DateFilterOption = 'all' | 'today' | 'this_week' | 'this_month' | 'custom';

export type InvoiceStatusFilter = 'all' | 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';

// ============================================
// FORM TYPES
// ============================================

export interface FormFieldError {
  field: string;
  message: string;
}

export interface SelectOption {
  label: string;
  value: string;
}