// app-example/screens/ReportsScreen.tsx

import React, { useState, useRef, useEffect, useCallback, useMemo, useReducer } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  Text,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  Platform,
  Animated,
  Dimensions,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';
import type { RootStackParamList } from '../types';

type RootStackNav = NativeStackNavigationProp<RootStackParamList>;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ════════════════════════════════════════
//  CONSTANTS
// ════════════════════════════════════════

const ANIM = { CARD_DELAY: 80, SECTION_DUR: 500, SLIDE_INIT: 300, FADE_DUR: 400, TENSION: 50, FRICTION: 8 } as const;
const TIMING = { REFRESH: 1500, EXPORT: 2000, SHARE: 2000 } as const;

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'] as const;
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] as const;

const FINANCIAL_YEARS = (() => {
  const c = new Date().getFullYear();
  return Array.from({ length: 5 }, (_, i) => `${c - 3 + i}-${(c - 2 + i).toString().slice(2)}`);
})();

const REPORT_TYPES = {
  GSTR1: 'GSTR-1', GSTR2A: 'GSTR-2A', GSTR2B: 'GSTR-2B', GSTR3B: 'GSTR-3B',
  GSTR9: 'GSTR-9', GSTR9C: 'GSTR-9C',
  PL: 'P&L', SALES: 'Sales', PURCHASE: 'Purchase', STOCK: 'Stock',
} as const;

type ReportType = (typeof REPORT_TYPES)[keyof typeof REPORT_TYPES];
type FilterMode = 'monthly' | 'yearly' | 'dateRange' | 'asOfDate';
type ContactType = 'email' | 'mobile';

// ════════════════════════════════════════
//  FILTER TYPES
// ════════════════════════════════════════

interface MonthlyFilter { mode: 'monthly'; month: number; year: number }
interface YearlyFilter { mode: 'yearly'; financialYear: string }
interface DateRangeFilter { mode: 'dateRange'; from: Date; to: Date }
interface AsOfDateFilter { mode: 'asOfDate'; date: Date }
type ReportFilter = MonthlyFilter | YearlyFilter | DateRangeFilter | AsOfDateFilter;

const REPORT_FILTER_MAP: Record<ReportType, FilterMode> = {
  [REPORT_TYPES.GSTR1]: 'monthly', [REPORT_TYPES.GSTR2A]: 'monthly',
  [REPORT_TYPES.GSTR2B]: 'monthly', [REPORT_TYPES.GSTR3B]: 'monthly',
  [REPORT_TYPES.GSTR9]: 'yearly', [REPORT_TYPES.GSTR9C]: 'yearly',
  [REPORT_TYPES.PL]: 'dateRange', [REPORT_TYPES.SALES]: 'dateRange',
  [REPORT_TYPES.PURCHASE]: 'dateRange', [REPORT_TYPES.STOCK]: 'asOfDate',
};

const FILTER_LABELS: Record<FilterMode, string> = {
  monthly: 'Month & Year', yearly: 'Financial Year', dateRange: 'Date Range', asOfDate: 'As of Date',
};

const getDefaultFilter = (mode: FilterMode): ReportFilter => {
  const now = new Date();
  switch (mode) {
    case 'monthly': return { mode: 'monthly', month: now.getMonth(), year: now.getFullYear() };
    case 'yearly': {
      const fy = now.getMonth() >= 3 ? `${now.getFullYear()}-${(now.getFullYear()+1).toString().slice(2)}` : `${now.getFullYear()-1}-${now.getFullYear().toString().slice(2)}`;
      return { mode: 'yearly', financialYear: fy };
    }
    case 'dateRange': return { mode: 'dateRange', from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
    case 'asOfDate': return { mode: 'asOfDate', date: now };
  }
};

const getFilterText = (f: ReportFilter): string => {
  switch (f.mode) {
    case 'monthly': return `${MONTHS_FULL[f.month]} ${f.year}`;
    case 'yearly': return `FY ${f.financialYear}`;
    case 'dateRange': return `${f.from.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})} — ${f.to.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}`;
    case 'asOfDate': return `As of ${f.date.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}`;
  }
};

// ════════════════════════════════════════
//  BUSINESS & CA TYPES
// ════════════════════════════════════════

const BUSINESS = {
  gstin: '27AABCT1234R1ZM', legalName: 'TechVista Solutions Pvt Ltd',
  tradeName: 'TechVista', state: 'Maharashtra', stateCode: '27',
};

interface CADetails { name: string; firmName: string; email: string; mobile: string; membershipNo: string }
const DEFAULT_CA: CADetails = { name: '', firmName: '', email: '', mobile: '', membershipNo: '' };

// ════════════════════════════════════════
//  DATA TYPES
// ════════════════════════════════════════

interface TaxBreakdown { cgst: number; sgst: number; igst: number; cess: number }
interface Invoice { invoiceNo: string; date: string; value: number; taxableValue: number; rate: number; cgst: number; sgst: number; igst: number; cess: number; pos: string; reverseCharge: boolean; invoiceType: string }
interface B2BParty { gstin: string; partyName: string; invoices: Invoice[] }
interface CDNEntry { noteNo: string; noteDate: string; noteType: 'Credit'|'Debit'; originalInvoiceNo: string; originalInvoiceDate: string; gstin: string; partyName: string; reason: string; taxableValue: number; cgst: number; sgst: number; igst: number }
interface HSNEntry { hsnCode: string; description: string; uqc: string; qty: number; rate: number; taxableValue: number; cgst: number; sgst: number; igst: number; cess: number; totalValue: number }
interface NilRatedSupply { description: string; nilRated: number; exempted: number; nonGST: number }

interface GSTR1Data {
  table4_b2b: B2BParty[];
  table5_b2cLarge: Array<{ pos: string; rate: number; taxableValue: number; igst: number }>;
  table7_b2cSmall: Array<{ pos: string; supplyType: string; rate: number; taxableValue: number; cgst: number; sgst: number }>;
  table8_nilRated: NilRatedSupply[];
  table9_cdn: CDNEntry[];
  table12_hsn: HSNEntry[];
  table13_documents: Array<{ documentType: string; netIssued: number }>;
  summary: { totalTaxableValue: number; totalCGST: number; totalSGST: number; totalIGST: number; totalCess: number; totalInvoiceValue: number };
}

interface GSTR3BData {
  table3_1: { outwardTaxable: { taxable: number; igst: number; cgst: number; sgst: number }; outwardZeroRated: { taxable: number }; inwardReverseCharge: { taxable: number; cgst: number; sgst: number }; nonGSTOutward: { taxable: number } };
  table4: { itcAvailable: { importGoods: TaxBreakdown; inwardReverseCharge: TaxBreakdown; allOtherITC: TaxBreakdown }; netITC: TaxBreakdown; ineligibleITC: { asPerSection17_5: TaxBreakdown } };
  table5: { interState: NilRatedSupply; intraState: NilRatedSupply };
  table6_1: { taxPayable: TaxBreakdown; paidThroughITC: TaxBreakdown; paidThroughCash: TaxBreakdown; taxStillDue: TaxBreakdown };
}

interface GSTR2AData {
  b2b: Array<{ gstin: string; supplierName: string; filingStatus: 'Filed'|'Not Filed'; invoices: Array<{ invoiceNo: string; date: string; taxableValue: number; cgst: number; sgst: number; igst: number; itcAvailable: 'Yes'|'No' }> }>;
  importGoods: Array<{ billOfEntry: string; date: string; taxableValue: number; igst: number }>;
  summary: { totalITC_CGST: number; totalITC_SGST: number; totalITC_IGST: number; totalITC_Cess: number };
}

interface GSTR2BData {
  partA_itcAvailable: { b2b: Array<{ gstin: string; supplierName: string; invoiceCount: number; taxableValue: number; cgst: number; sgst: number; igst: number }> };
  partB_itcNotAvailable: { b2b: Array<{ gstin: string; supplierName: string; reason: string; taxableValue: number; igst: number }> };
  summary: { totalITCAvailable: { cgst: number; sgst: number; igst: number; total: number }; totalITCNotAvailable: { total: number }; netITC: { cgst: number; sgst: number; igst: number; total: number } };
}

interface GSTR9Data {
  partII: { outwardSupplies: { b2b: number; b2c: number; exports: number; advances: number }; totalTurnover: number };
  partIII: { itcAvailed: { totalITC: TaxBreakdown }; itcReversed: { totalReversed: TaxBreakdown }; netITC: TaxBreakdown };
  partIV: { taxPaid: { throughCash: TaxBreakdown; throughITC: TaxBreakdown }; interestPaid: number; lateFeePaid: number };
  filingStatus: string; dueDate: string; financialYear: string;
}

interface GSTR9CData {
  partA: { turnoverReconciliation: { turnoverPerAuditedAccounts: number; unbilledRevenue: number; advancesReceived: number; creditNotesPerAccounts: number; tradeDiscounts: number; otherAdjustments: number; adjustedTurnover: number; turnoverAsPerGSTReturns: number; unreconciled: number }; taxReconciliation: { taxPayablePerAccounts: TaxBreakdown; taxPayablePerReturns: TaxBreakdown; unreconciled: TaxBreakdown } };
  partB: { auditorName: string; firmName: string; dateOfReport: string; recommendations: string[] };
  additionalLiability: { taxPayable: TaxBreakdown; interestPayable: number; totalAdditionalLiability: number };
}

interface PLStatement {
  revenue: { salesRevenue: number; serviceRevenue: number; otherRevenue: number; totalRevenue: number };
  costOfGoodsSold: { openingStock: number; purchases: number; directExpenses: number; closingStock: number; totalCOGS: number };
  grossProfit: number;
  operatingExpenses: { salaries: number; rent: number; utilities: number; marketing: number; depreciation: number; otherExpenses: number; totalExpenses: number };
  operatingProfit: number; otherIncome: number; ebitda: number; interest: number; taxes: number; netProfit: number; profitMargin: number;
}

interface SalesReport {
  totalSales: number; numberOfInvoices: number; averageInvoiceValue: number;
  topCustomers: Array<{ name: string; amount: number; percentage: number }>;
  paymentStatus: { paid: number; pending: number; overdue: number };
  monthlyTrend: Array<{ month: string; sales: number; growth: number }>;
}

interface PurchaseReport {
  totalPurchases: number; numberOfBills: number;
  topSuppliers: Array<{ name: string; amount: number; percentage: number }>;
  categoryWise: Array<{ category: string; amount: number; percentage: number }>;
  paymentStatus: { paid: number; pending: number; overdue: number };
}

interface StockReport {
  totalItems: number; totalValue: number;
  stockMovement: { openingStock: number; stockIn: number; stockOut: number; closingStock: number };
  categoryWise: Array<{ category: string; items: number; value: number; percentage: number }>;
  stockStatus: { inStock: number; lowStock: number; outOfStock: number };
  topMovingItems: Array<{ name: string; turnover: number; quantity: number }>;
  slowMovingItems: Array<{ name: string; daysInStock: number; quantity: number }>;
}

type ReportData = GSTR1Data | GSTR2AData | GSTR2BData | GSTR3BData | GSTR9Data | GSTR9CData | PLStatement | SalesReport | PurchaseReport | StockReport;

interface ReportDefinition { title: string; description: string; icon: string; color: string; type: ReportType; filterMode: FilterMode; filedBy: string }

// ════════════════════════════════════════
//  STATE REDUCER
// ════════════════════════════════════════

interface ScreenState {
  refreshing: boolean; showShareModal: boolean; showReportView: boolean;
  currentReportType: ReportType | ''; currentReportData: ReportData | null;
  currentFilter: ReportFilter | null; shareLoading: boolean; animationKey: number;
  showBundleShareModal: boolean; savedCA: CADetails;
}

type ScreenAction =
  | { type: 'SET_REFRESHING'; p: boolean } | { type: 'TOGGLE_SHARE'; p: boolean }
  | { type: 'TOGGLE_REPORT'; p: boolean } | { type: 'SET_SHARE_LOADING'; p: boolean }
  | { type: 'INC_ANIM' } | { type: 'OPEN_REPORT'; p: { type: ReportType; data: ReportData; filter: ReportFilter } }
  | { type: 'UPDATE_FILTER'; p: ReportFilter } | { type: 'CLOSE_REPORT_SHARE' }
  | { type: 'TOGGLE_BUNDLE'; p: boolean } | { type: 'SAVE_CA'; p: CADetails };

const initState: ScreenState = {
  refreshing: false, showShareModal: false, showReportView: false,
  currentReportType: '', currentReportData: null, currentFilter: null,
  shareLoading: false, animationKey: 0, showBundleShareModal: false, savedCA: DEFAULT_CA,
};

function reducer(s: ScreenState, a: ScreenAction): ScreenState {
  switch (a.type) {
    case 'SET_REFRESHING': return { ...s, refreshing: a.p };
    case 'TOGGLE_SHARE': return { ...s, showShareModal: a.p };
    case 'TOGGLE_REPORT': return { ...s, showReportView: a.p };
    case 'SET_SHARE_LOADING': return { ...s, shareLoading: a.p };
    case 'INC_ANIM': return { ...s, animationKey: s.animationKey + 1 };
    case 'OPEN_REPORT': return { ...s, currentReportType: a.p.type, currentReportData: a.p.data, currentFilter: a.p.filter, showReportView: true };
    case 'UPDATE_FILTER': return { ...s, currentFilter: a.p };
    case 'CLOSE_REPORT_SHARE': return { ...s, showReportView: false, showShareModal: true };
    case 'TOGGLE_BUNDLE': return { ...s, showBundleShareModal: a.p };
    case 'SAVE_CA': return { ...s, savedCA: a.p };
    default: return s;
  }
}

// ════════════════════════════════════════
//  UTILITIES
// ════════════════════════════════════════

const fc = (v: number) => `₹${v.toLocaleString('en-IN')}`;
const getDaysInMonth = (m: number, y: number) => new Date(y, m + 1, 0).getDate();
const daysBetween = (a: Date, b: Date) => Math.ceil((b.getTime() - a.getTime()) / 86400000);
const formatDateFull = (d: Date) => d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const isValidMobile = (m: string) => /^\d{10}$/.test(m);
const sanitizeMobile = (t: string) => t.replace(/[^0-9]/g, '').slice(0, 10);
const sanitizeFileName = (n: string) => n.replace(/[^a-zA-Z0-9-_]/g, '_');

// ════════════════════════════════════════
//  MOCK DATA GENERATORS
// ════════════════════════════════════════

const genGSTR1 = (): GSTR1Data => ({
  table4_b2b: [
    { gstin: '27AABCU9603R1ZM', partyName: 'ABC Traders Pvt Ltd', invoices: [
      { invoiceNo: 'INV-2024-001', date: '15-01-2024', value: 118000, taxableValue: 100000, rate: 18, cgst: 9000, sgst: 9000, igst: 0, cess: 0, pos: '27-Maharashtra', reverseCharge: false, invoiceType: 'Regular' },
      { invoiceNo: 'INV-2024-005', date: '22-01-2024', value: 59000, taxableValue: 50000, rate: 18, cgst: 4500, sgst: 4500, igst: 0, cess: 0, pos: '27-Maharashtra', reverseCharge: false, invoiceType: 'Regular' },
    ]},
    { gstin: '24AADCG1234H1Z5', partyName: 'Global Industries Ltd', invoices: [
      { invoiceNo: 'INV-2024-012', date: '28-01-2024', value: 236000, taxableValue: 200000, rate: 18, cgst: 0, sgst: 0, igst: 36000, cess: 0, pos: '24-Gujarat', reverseCharge: false, invoiceType: 'Inter-State' },
    ]},
  ],
  table5_b2cLarge: [{ pos: '24-Gujarat', rate: 18, taxableValue: 150000, igst: 27000 }],
  table7_b2cSmall: [
    { pos: '27-Maharashtra', supplyType: 'Intra-State', rate: 18, taxableValue: 45000, cgst: 4050, sgst: 4050 },
    { pos: '27-Maharashtra', supplyType: 'Intra-State', rate: 12, taxableValue: 28000, cgst: 1680, sgst: 1680 },
  ],
  table8_nilRated: [{ description: 'Intra-State', nilRated: 15000, exempted: 8000, nonGST: 5000 }],
  table9_cdn: [{ noteNo: 'CN-2024-001', noteDate: '28-01-2024', noteType: 'Credit', originalInvoiceNo: 'INV-2024-001', originalInvoiceDate: '15-01-2024', gstin: '27AABCU9603R1ZM', partyName: 'ABC Traders', reason: 'Post-sale discount', taxableValue: 10000, cgst: 900, sgst: 900, igst: 0 }],
  table12_hsn: [{ hsnCode: '8471', description: 'Computers & laptops', uqc: 'NOS', qty: 50, rate: 18, taxableValue: 3601694, cgst: 324152, sgst: 324152, igst: 36000, cess: 0, totalValue: 4285998 }],
  table13_documents: [{ documentType: 'Invoices', netIssued: 23 }, { documentType: 'Credit Notes', netIssued: 3 }],
  summary: { totalTaxableValue: 850000, totalCGST: 76500, totalSGST: 76500, totalIGST: 117600, totalCess: 0, totalInvoiceValue: 1120600 },
});

const genGSTR3B = (): GSTR3BData => ({
  table3_1: { outwardTaxable: { taxable: 850000, igst: 72600, cgst: 49530, sgst: 49530 }, outwardZeroRated: { taxable: 180000 }, inwardReverseCharge: { taxable: 25000, cgst: 2250, sgst: 2250 }, nonGSTOutward: { taxable: 5000 } },
  table4: { itcAvailable: { importGoods: { cgst: 0, sgst: 0, igst: 81000, cess: 0 }, inwardReverseCharge: { cgst: 2250, sgst: 2250, igst: 0, cess: 0 }, allOtherITC: { cgst: 38700, sgst: 38700, igst: 0, cess: 0 } }, netITC: { cgst: 40950, sgst: 40950, igst: 81000, cess: 0 }, ineligibleITC: { asPerSection17_5: { cgst: 1200, sgst: 1200, igst: 0, cess: 0 } } },
  table5: { interState: { description: 'Inter-State', nilRated: 0, exempted: 3000, nonGST: 0 }, intraState: { description: 'Intra-State', nilRated: 15000, exempted: 8000, nonGST: 5000 } },
  table6_1: { taxPayable: { cgst: 51780, sgst: 51780, igst: 72600, cess: 0 }, paidThroughITC: { cgst: 40950, sgst: 40950, igst: 72600, cess: 0 }, paidThroughCash: { cgst: 10830, sgst: 10830, igst: 0, cess: 0 }, taxStillDue: { cgst: 0, sgst: 0, igst: 0, cess: 0 } },
});

const genGSTR2A = (): GSTR2AData => ({
  b2b: [{ gstin: '27AAACR5055K1ZK', supplierName: 'Dell India Pvt Ltd', filingStatus: 'Filed', invoices: [{ invoiceNo: 'DL-INV-89012', date: '05-01-2024', taxableValue: 300000, cgst: 27000, sgst: 27000, igst: 0, itcAvailable: 'Yes' }] }],
  importGoods: [{ billOfEntry: 'BOE-2024-001234', date: '08-01-2024', taxableValue: 450000, igst: 81000 }],
  summary: { totalITC_CGST: 37350, totalITC_SGST: 37350, totalITC_IGST: 93600, totalITC_Cess: 0 },
});

const genGSTR2B = (): GSTR2BData => ({
  partA_itcAvailable: { b2b: [{ gstin: '27AAACR5055K1ZK', supplierName: 'Dell India Pvt Ltd', invoiceCount: 2, taxableValue: 350000, cgst: 31500, sgst: 31500, igst: 0 }] },
  partB_itcNotAvailable: { b2b: [{ gstin: '29AAHCT4321Q1ZW', supplierName: 'Tech Distributors', reason: 'Return not filed', taxableValue: 70000, igst: 12600 }] },
  summary: { totalITCAvailable: { cgst: 39600, sgst: 39600, igst: 81000, total: 160200 }, totalITCNotAvailable: { total: 12600 }, netITC: { cgst: 39600, sgst: 39600, igst: 68400, total: 147600 } },
});

const genGSTR9 = (): GSTR9Data => ({
  partII: { outwardSupplies: { b2b: 5100000, b2c: 1020000, exports: 2580000, advances: 300000 }, totalTurnover: 9150000 },
  partIII: { itcAvailed: { totalITC: { cgst: 245700, sgst: 245700, igst: 486000, cess: 0 } }, itcReversed: { totalReversed: { cgst: 7200, sgst: 7200, igst: 0, cess: 0 } }, netITC: { cgst: 238500, sgst: 238500, igst: 486000, cess: 0 } },
  partIV: { taxPaid: { throughCash: { cgst: 64980, sgst: 64980, igst: 0, cess: 0 }, throughITC: { cgst: 238500, sgst: 238500, igst: 486000, cess: 0 } }, interestPaid: 0, lateFeePaid: 0 },
  filingStatus: 'Not Filed', dueDate: '31-12-2024', financialYear: '2023-24',
});

const genGSTR9C = (): GSTR9CData => ({
  partA: {
    turnoverReconciliation: { turnoverPerAuditedAccounts: 9500000, unbilledRevenue: 120000, advancesReceived: 300000, creditNotesPerAccounts: -85000, tradeDiscounts: -45000, otherAdjustments: -15000, adjustedTurnover: 9775000, turnoverAsPerGSTReturns: 9150000, unreconciled: 625000 },
    taxReconciliation: { taxPayablePerAccounts: { cgst: 312000, sgst: 312000, igst: 495000, cess: 0 }, taxPayablePerReturns: { cgst: 303480, sgst: 303480, igst: 486000, cess: 0 }, unreconciled: { cgst: 8520, sgst: 8520, igst: 9000, cess: 0 } },
  },
  partB: { auditorName: 'CA Rajesh Kumar', firmName: 'Sharma & Associates', dateOfReport: '15-09-2024', recommendations: ['Reconcile ₹6,25,000 turnover gap', 'File DRC-03 for ₹26,040 extra tax'] },
  additionalLiability: { taxPayable: { cgst: 8520, sgst: 8520, igst: 9000, cess: 0 }, interestPayable: 2340, totalAdditionalLiability: 28380 },
});

const genPL = (): PLStatement => ({
  revenue: { salesRevenue: 892000, serviceRevenue: 50000, otherRevenue: 8000, totalRevenue: 950000 },
  costOfGoodsSold: { openingStock: 120000, purchases: 456000, directExpenses: 15000, closingStock: 150000, totalCOGS: 441000 },
  grossProfit: 509000,
  operatingExpenses: { salaries: 80000, rent: 25000, utilities: 8000, marketing: 10000, depreciation: 5000, otherExpenses: 12000, totalExpenses: 140000 },
  operatingProfit: 369000, otherIncome: 5000, ebitda: 374000, interest: 0, taxes: 93500, netProfit: 280500, profitMargin: 29.5,
});

const genSales = (): SalesReport => ({
  totalSales: 892000, numberOfInvoices: 145, averageInvoiceValue: 6152,
  topCustomers: [{ name: 'ABC Traders', amount: 250000, percentage: 28 }, { name: 'XYZ Enterprises', amount: 180000, percentage: 20 }, { name: 'Global Industries', amount: 150000, percentage: 17 }],
  paymentStatus: { paid: 650000, pending: 180000, overdue: 62000 },
  monthlyTrend: [{ month: 'Jan', sales: 125000, growth: 0 }, { month: 'Feb', sales: 145000, growth: 16 }, { month: 'Mar', sales: 168000, growth: 15.9 }],
});

const genPurchase = (): PurchaseReport => ({
  totalPurchases: 456000, numberOfBills: 78,
  topSuppliers: [{ name: 'Dell India', amount: 150000, percentage: 33 }, { name: 'Logitech India', amount: 80000, percentage: 18 }],
  categoryWise: [{ category: 'Electronics', amount: 250000, percentage: 55 }, { category: 'Accessories', amount: 156000, percentage: 34 }],
  paymentStatus: { paid: 380000, pending: 56000, overdue: 20000 },
});

const genStock = (): StockReport => ({
  totalItems: 7, totalValue: 3250000,
  stockMovement: { openingStock: 2800000, stockIn: 1200000, stockOut: 750000, closingStock: 3250000 },
  categoryWise: [{ category: 'Electronics', items: 2, value: 2200000, percentage: 68 }, { category: 'Accessories', items: 4, value: 980000, percentage: 30 }],
  stockStatus: { inStock: 5, lowStock: 1, outOfStock: 1 },
  topMovingItems: [{ name: 'Wireless Mouse', turnover: 12.5, quantity: 45 }],
  slowMovingItems: [{ name: 'Monitor Stand', daysInStock: 45, quantity: 30 }],
});

const GENERATORS: Record<ReportType, () => ReportData> = {
  [REPORT_TYPES.GSTR1]: genGSTR1, [REPORT_TYPES.GSTR2A]: genGSTR2A,
  [REPORT_TYPES.GSTR2B]: genGSTR2B, [REPORT_TYPES.GSTR3B]: genGSTR3B,
  [REPORT_TYPES.GSTR9]: genGSTR9, [REPORT_TYPES.GSTR9C]: genGSTR9C,
  [REPORT_TYPES.PL]: genPL, [REPORT_TYPES.SALES]: genSales,
  [REPORT_TYPES.PURCHASE]: genPurchase, [REPORT_TYPES.STOCK]: genStock,
};

const mockExport = async (rt: string, fmt: string) => {
  await new Promise(r => setTimeout(r, TIMING.EXPORT));
  return { success: true, fileName: `${sanitizeFileName(rt)}_${Date.now()}.${fmt.toLowerCase()}` };
};

const mockShare = async (_rt: string, ct: ContactType) => {
  await new Promise(r => setTimeout(r, TIMING.SHARE));
  return { success: true, message: `Shared via ${ct === 'email' ? 'Email' : 'SMS'}` };
};

// ════════════════════════════════════════
//  REPORT ELEMENT TYPES & BUILDER
// ════════════════════════════════════════

type ReportElement =
  | { kind: 'header'; title: string; subtitle: string; period: string; filterInfo: string }
  | { kind: 'businessInfo' }
  | { kind: 'section'; number: string; title: string }
  | { kind: 'subSection'; title: string }
  | { kind: 'row'; label: string; value: string; bold?: boolean; indent?: number; color?: string }
  | { kind: 'divider'; type?: 'dotted' }
  | { kind: 'spacer' }
  | { kind: 'partyHeader'; index: number; name: string; gstin: string }
  | { kind: 'invoiceHeader'; invoiceNo: string; date: string }
  | { kind: 'statusBadge'; label: string; status: 'success' | 'warning' | 'error' }
  | { kind: 'summaryCard'; title: string; items: Array<{ label: string; value: string; highlight?: boolean }> }
  | { kind: 'totalRow'; label: string; value: string }
  | { kind: 'note'; text: string; index?: number }
  | { kind: 'endOfReport' };

const addTaxRows = (label: string, v: TaxBreakdown, els: ReportElement[]) => {
  const t = v.cgst + v.sgst + v.igst + v.cess;
  if (t !== 0) {
    els.push({ kind: 'subSection', title: label });
    if (v.cgst) els.push({ kind: 'row', label: 'CGST', value: fc(v.cgst), indent: 1 });
    if (v.sgst) els.push({ kind: 'row', label: 'SGST', value: fc(v.sgst), indent: 1 });
    if (v.igst) els.push({ kind: 'row', label: 'IGST', value: fc(v.igst), indent: 1 });
    if (v.cess) els.push({ kind: 'row', label: 'Cess', value: fc(v.cess), indent: 1 });
    els.push({ kind: 'spacer' });
  }
};

const buildElements = (type: ReportType, data: ReportData, filter: ReportFilter): ReportElement[] => {
  const els: ReportElement[] = [];
  const period = getFilterText(filter);
  const fLabel = FILTER_LABELS[filter.mode];

  switch (type) {
    case REPORT_TYPES.GSTR1: {
      const d = data as GSTR1Data;
      els.push({ kind: 'header', title: 'FORM GSTR-1', subtitle: 'Statement of Outward Supplies', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: '4A', title: 'B2B Supplies' });
      d.table4_b2b.forEach((p, i) => {
        els.push({ kind: 'partyHeader', index: i + 1, name: p.partyName, gstin: p.gstin });
        p.invoices.forEach(inv => {
          els.push({ kind: 'invoiceHeader', invoiceNo: inv.invoiceNo, date: inv.date });
          els.push({ kind: 'row', label: 'Taxable', value: fc(inv.taxableValue) });
          els.push({ kind: 'row', label: 'Rate', value: `${inv.rate}%` });
          if (inv.cgst) els.push({ kind: 'row', label: `CGST @${inv.rate/2}%`, value: fc(inv.cgst) });
          if (inv.sgst) els.push({ kind: 'row', label: `SGST @${inv.rate/2}%`, value: fc(inv.sgst) });
          if (inv.igst) els.push({ kind: 'row', label: `IGST @${inv.rate}%`, value: fc(inv.igst) });
          els.push({ kind: 'row', label: 'Invoice Value', value: fc(inv.value), bold: true });
          els.push({ kind: 'spacer' });
        });
        els.push({ kind: 'divider', type: 'dotted' });
      });
      els.push({ kind: 'section', number: '7', title: 'B2C Small' });
      d.table7_b2cSmall.forEach(e => els.push({ kind: 'row', label: `${e.supplyType} @${e.rate}%`, value: fc(e.taxableValue) }));
      els.push({ kind: 'section', number: '12', title: 'HSN Summary' });
      d.table12_hsn.forEach(h => {
        els.push({ kind: 'subSection', title: `${h.hsnCode} — ${h.description}` });
        els.push({ kind: 'row', label: 'Qty', value: `${h.qty} ${h.uqc}`, indent: 1 });
        els.push({ kind: 'row', label: 'Taxable', value: fc(h.taxableValue), indent: 1 });
        els.push({ kind: 'row', label: 'Total', value: fc(h.totalValue), bold: true, indent: 1 });
      });
      els.push({ kind: 'section', number: '13', title: 'Documents' });
      d.table13_documents.forEach(doc => els.push({ kind: 'row', label: doc.documentType, value: `${doc.netIssued} issued` }));
      const s = d.summary;
      els.push({ kind: 'summaryCard', title: 'Summary', items: [
        { label: 'Total Taxable', value: fc(s.totalTaxableValue) }, { label: 'CGST', value: fc(s.totalCGST) },
        { label: 'SGST', value: fc(s.totalSGST) }, { label: 'IGST', value: fc(s.totalIGST) },
        { label: 'Total Invoice Value', value: fc(s.totalInvoiceValue), highlight: true },
      ]}); break;
    }
    case REPORT_TYPES.GSTR3B: {
      const d = data as GSTR3BData;
      els.push({ kind: 'header', title: 'FORM GSTR-3B', subtitle: 'Monthly Summary Return', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: '3.1', title: 'Outward Supplies' });
      els.push({ kind: 'row', label: 'Outward Taxable', value: fc(d.table3_1.outwardTaxable.taxable), bold: true });
      els.push({ kind: 'row', label: 'IGST', value: fc(d.table3_1.outwardTaxable.igst), indent: 1 });
      els.push({ kind: 'row', label: 'CGST', value: fc(d.table3_1.outwardTaxable.cgst), indent: 1 });
      els.push({ kind: 'row', label: 'SGST', value: fc(d.table3_1.outwardTaxable.sgst), indent: 1 });
      els.push({ kind: 'row', label: 'Zero Rated', value: fc(d.table3_1.outwardZeroRated.taxable) });
      els.push({ kind: 'row', label: 'Non-GST', value: fc(d.table3_1.nonGSTOutward.taxable) });
      els.push({ kind: 'section', number: '4', title: 'Eligible ITC' });
      addTaxRows('Import of Goods', d.table4.itcAvailable.importGoods, els);
      addTaxRows('All Other ITC', d.table4.itcAvailable.allOtherITC, els);
      els.push({ kind: 'totalRow', label: 'Net ITC', value: fc(d.table4.netITC.cgst + d.table4.netITC.sgst + d.table4.netITC.igst) });
      els.push({ kind: 'section', number: '6.1', title: 'Tax Payment' });
      const pay = (l: string, v: TaxBreakdown) => { els.push({ kind: 'subSection', title: l }); els.push({ kind: 'row', label: 'CGST', value: fc(v.cgst), indent: 1 }); els.push({ kind: 'row', label: 'SGST', value: fc(v.sgst), indent: 1 }); els.push({ kind: 'row', label: 'IGST', value: fc(v.igst), indent: 1 }); els.push({ kind: 'spacer' }); };
      pay('Tax Payable', d.table6_1.taxPayable); pay('Paid via ITC', d.table6_1.paidThroughITC); pay('Paid Cash', d.table6_1.paidThroughCash);
      const tp = d.table6_1.taxPayable; const ca = d.table6_1.paidThroughCash;
      els.push({ kind: 'summaryCard', title: 'Payment Summary', items: [
        { label: 'Total Payable', value: fc(tp.cgst+tp.sgst+tp.igst), highlight: true },
        { label: 'Cash Payment', value: fc(ca.cgst+ca.sgst), highlight: true },
      ]}); break;
    }
    case REPORT_TYPES.GSTR2A: {
      const d = data as GSTR2AData;
      els.push({ kind: 'header', title: 'FORM GSTR-2A', subtitle: 'Auto-Drafted Inward Supplies', period, filterInfo: `${fLabel} • Live` });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: 'I', title: 'B2B Supplies' });
      d.b2b.forEach((sup, i) => {
        els.push({ kind: 'partyHeader', index: i+1, name: sup.supplierName, gstin: sup.gstin });
        els.push({ kind: 'statusBadge', label: sup.filingStatus, status: sup.filingStatus === 'Filed' ? 'success' : 'error' });
        sup.invoices.forEach(inv => {
          els.push({ kind: 'invoiceHeader', invoiceNo: inv.invoiceNo, date: inv.date });
          els.push({ kind: 'row', label: 'Taxable', value: fc(inv.taxableValue) });
          if (inv.cgst) els.push({ kind: 'row', label: 'CGST', value: fc(inv.cgst), indent: 1 });
          if (inv.sgst) els.push({ kind: 'row', label: 'SGST', value: fc(inv.sgst), indent: 1 });
          if (inv.igst) els.push({ kind: 'row', label: 'IGST', value: fc(inv.igst), indent: 1 });
          els.push({ kind: 'statusBadge', label: `ITC: ${inv.itcAvailable}`, status: inv.itcAvailable === 'Yes' ? 'success' : 'warning' });
          els.push({ kind: 'spacer' });
        });
      });
      const itc = d.summary; const total = itc.totalITC_CGST + itc.totalITC_SGST + itc.totalITC_IGST;
      els.push({ kind: 'summaryCard', title: 'ITC Summary', items: [
        { label: 'CGST', value: fc(itc.totalITC_CGST) }, { label: 'SGST', value: fc(itc.totalITC_SGST) },
        { label: 'IGST', value: fc(itc.totalITC_IGST) }, { label: 'Total ITC', value: fc(total), highlight: true },
      ]}); break;
    }
    case REPORT_TYPES.GSTR2B: {
      const d = data as GSTR2BData;
      els.push({ kind: 'header', title: 'FORM GSTR-2B', subtitle: 'Auto-Drafted ITC Statement', period, filterInfo: `${fLabel} • Fixed` });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: 'A', title: 'ITC Available' });
      d.partA_itcAvailable.b2b.forEach(s => {
        els.push({ kind: 'partyHeader', index: 0, name: s.supplierName, gstin: s.gstin });
        els.push({ kind: 'row', label: 'Invoices', value: `${s.invoiceCount}` });
        els.push({ kind: 'row', label: 'Taxable', value: fc(s.taxableValue) });
        if (s.cgst) els.push({ kind: 'row', label: 'CGST', value: fc(s.cgst), indent: 1 });
        if (s.sgst) els.push({ kind: 'row', label: 'SGST', value: fc(s.sgst), indent: 1 });
        els.push({ kind: 'spacer' });
      });
      els.push({ kind: 'section', number: 'B', title: 'ITC Not Available' });
      d.partB_itcNotAvailable.b2b.forEach(s => {
        els.push({ kind: 'partyHeader', index: 0, name: s.supplierName, gstin: s.gstin });
        els.push({ kind: 'row', label: 'Reason', value: s.reason, color: '#EF4444' });
        els.push({ kind: 'row', label: 'IGST Blocked', value: fc(s.igst), color: '#EF4444' });
      });
      els.push({ kind: 'summaryCard', title: 'ITC Summary', items: [
        { label: 'Available', value: fc(d.summary.totalITCAvailable.total) },
        { label: 'Not Available', value: fc(d.summary.totalITCNotAvailable.total) },
        { label: 'Net ITC', value: fc(d.summary.netITC.total), highlight: true },
      ]}); break;
    }
    case REPORT_TYPES.GSTR9: {
      const d = data as GSTR9Data;
      els.push({ kind: 'header', title: 'FORM GSTR-9', subtitle: 'Annual Return', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'statusBadge', label: `Filing: ${d.filingStatus}`, status: d.filingStatus === 'Filed' ? 'success' : 'warning' });
      els.push({ kind: 'row', label: 'Due Date', value: d.dueDate });
      els.push({ kind: 'section', number: 'II', title: 'Outward Supplies' });
      const os = d.partII.outwardSupplies;
      els.push({ kind: 'row', label: 'B2B', value: fc(os.b2b) }); els.push({ kind: 'row', label: 'B2C', value: fc(os.b2c) });
      els.push({ kind: 'row', label: 'Exports', value: fc(os.exports) }); els.push({ kind: 'row', label: 'Advances', value: fc(os.advances) });
      els.push({ kind: 'totalRow', label: 'Total Turnover', value: fc(d.partII.totalTurnover) });
      els.push({ kind: 'section', number: 'III', title: 'ITC' });
      addTaxRows('Total ITC Availed', d.partIII.itcAvailed.totalITC, els);
      addTaxRows('Total Reversed', d.partIII.itcReversed.totalReversed, els);
      els.push({ kind: 'totalRow', label: 'Net ITC', value: fc(d.partIII.netITC.cgst + d.partIII.netITC.sgst + d.partIII.netITC.igst) });
      els.push({ kind: 'summaryCard', title: 'Annual Summary', items: [
        { label: 'Turnover', value: fc(d.partII.totalTurnover), highlight: true },
        { label: 'Net ITC', value: fc(d.partIII.netITC.cgst + d.partIII.netITC.sgst + d.partIII.netITC.igst) },
      ]}); break;
    }
    case REPORT_TYPES.GSTR9C: {
      const d = data as GSTR9CData;
      els.push({ kind: 'header', title: 'FORM GSTR-9C', subtitle: 'Reconciliation Statement', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: 'A', title: 'Turnover Reconciliation' });
      const tr = d.partA.turnoverReconciliation;
      els.push({ kind: 'row', label: 'Per Accounts', value: fc(tr.turnoverPerAuditedAccounts) });
      els.push({ kind: 'row', label: 'Add: Unbilled', value: fc(tr.unbilledRevenue) });
      els.push({ kind: 'row', label: 'Less: Credit Notes', value: fc(tr.creditNotesPerAccounts) });
      els.push({ kind: 'totalRow', label: 'Adjusted', value: fc(tr.adjustedTurnover) });
      els.push({ kind: 'totalRow', label: 'Per Returns', value: fc(tr.turnoverAsPerGSTReturns) });
      els.push({ kind: 'totalRow', label: 'Unreconciled', value: fc(tr.unreconciled) });
      els.push({ kind: 'section', number: 'B', title: 'Auditor' });
      els.push({ kind: 'row', label: 'Auditor', value: d.partB.auditorName });
      els.push({ kind: 'row', label: 'Firm', value: d.partB.firmName });
      els.push({ kind: 'subSection', title: 'Recommendations' });
      d.partB.recommendations.forEach((r, i) => els.push({ kind: 'note', text: r, index: i + 1 }));
      els.push({ kind: 'summaryCard', title: 'Additional Liability', items: [
        { label: 'CGST', value: fc(d.additionalLiability.taxPayable.cgst) },
        { label: 'SGST', value: fc(d.additionalLiability.taxPayable.sgst) },
        { label: 'IGST', value: fc(d.additionalLiability.taxPayable.igst) },
        { label: 'Interest', value: fc(d.additionalLiability.interestPayable) },
        { label: 'Total', value: fc(d.additionalLiability.totalAdditionalLiability), highlight: true },
      ]}); break;
    }
    case REPORT_TYPES.PL: {
      const d = data as PLStatement;
      els.push({ kind: 'header', title: 'Profit & Loss', subtitle: 'Financial Performance', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: 'I', title: 'Revenue' });
      els.push({ kind: 'row', label: 'Sales', value: fc(d.revenue.salesRevenue) });
      els.push({ kind: 'row', label: 'Service', value: fc(d.revenue.serviceRevenue) });
      els.push({ kind: 'row', label: 'Other', value: fc(d.revenue.otherRevenue) });
      els.push({ kind: 'totalRow', label: 'Total Revenue', value: fc(d.revenue.totalRevenue) });
      els.push({ kind: 'section', number: 'II', title: 'COGS' });
      els.push({ kind: 'row', label: 'Opening Stock', value: fc(d.costOfGoodsSold.openingStock) });
      els.push({ kind: 'row', label: 'Purchases', value: fc(d.costOfGoodsSold.purchases) });
      els.push({ kind: 'row', label: 'Less: Closing', value: fc(d.costOfGoodsSold.closingStock) });
      els.push({ kind: 'totalRow', label: 'Total COGS', value: fc(d.costOfGoodsSold.totalCOGS) });
      els.push({ kind: 'section', number: 'III', title: 'Expenses' });
      els.push({ kind: 'row', label: 'Salaries', value: fc(d.operatingExpenses.salaries) });
      els.push({ kind: 'row', label: 'Rent', value: fc(d.operatingExpenses.rent) });
      els.push({ kind: 'row', label: 'Marketing', value: fc(d.operatingExpenses.marketing) });
      els.push({ kind: 'totalRow', label: 'Total Expenses', value: fc(d.operatingExpenses.totalExpenses) });
      els.push({ kind: 'summaryCard', title: 'Profitability', items: [
        { label: 'Gross Profit', value: fc(d.grossProfit) }, { label: 'Operating Profit', value: fc(d.operatingProfit) },
        { label: 'Net Profit', value: fc(d.netProfit), highlight: true },
        { label: 'Margin', value: `${d.profitMargin.toFixed(1)}%`, highlight: true },
      ]}); break;
    }
    case REPORT_TYPES.SALES: {
      const d = data as SalesReport;
      els.push({ kind: 'header', title: 'Sales Report', subtitle: 'Performance Analysis', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: 'I', title: 'Overview' });
      els.push({ kind: 'row', label: 'Total Sales', value: fc(d.totalSales), bold: true });
      els.push({ kind: 'row', label: 'Invoices', value: `${d.numberOfInvoices}` });
      els.push({ kind: 'section', number: 'II', title: 'Top Customers' });
      d.topCustomers.forEach((c, i) => els.push({ kind: 'row', label: `${i+1}. ${c.name}`, value: `${fc(c.amount)} (${c.percentage}%)` }));
      els.push({ kind: 'section', number: 'III', title: 'Payment Status' });
      els.push({ kind: 'row', label: 'Paid', value: fc(d.paymentStatus.paid), color: '#10B981' });
      els.push({ kind: 'row', label: 'Pending', value: fc(d.paymentStatus.pending), color: '#F59E0B' });
      els.push({ kind: 'row', label: 'Overdue', value: fc(d.paymentStatus.overdue), color: '#EF4444' });
      els.push({ kind: 'section', number: 'IV', title: 'Trend' });
      d.monthlyTrend.forEach(m => { const g = m.growth > 0 ? `+${m.growth}%` : m.growth < 0 ? `${m.growth}%` : '—'; els.push({ kind: 'row', label: m.month, value: `${fc(m.sales)} (${g})` }); });
      break;
    }
    case REPORT_TYPES.PURCHASE: {
      const d = data as PurchaseReport;
      els.push({ kind: 'header', title: 'Purchase Report', subtitle: 'Procurement Analysis', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: 'I', title: 'Overview' });
      els.push({ kind: 'row', label: 'Total Purchases', value: fc(d.totalPurchases), bold: true });
      els.push({ kind: 'row', label: 'Bills', value: `${d.numberOfBills}` });
      els.push({ kind: 'section', number: 'II', title: 'Top Suppliers' });
      d.topSuppliers.forEach((s, i) => els.push({ kind: 'row', label: `${i+1}. ${s.name}`, value: `${fc(s.amount)} (${s.percentage}%)` }));
      els.push({ kind: 'section', number: 'III', title: 'Payment Status' });
      els.push({ kind: 'row', label: 'Paid', value: fc(d.paymentStatus.paid), color: '#10B981' });
      els.push({ kind: 'row', label: 'Pending', value: fc(d.paymentStatus.pending), color: '#F59E0B' });
      els.push({ kind: 'row', label: 'Overdue', value: fc(d.paymentStatus.overdue), color: '#EF4444' });
      break;
    }
    case REPORT_TYPES.STOCK: {
      const d = data as StockReport;
      els.push({ kind: 'header', title: 'Stock Report', subtitle: 'Inventory Analysis', period, filterInfo: fLabel });
      els.push({ kind: 'businessInfo' });
      els.push({ kind: 'section', number: 'I', title: 'Overview' });
      els.push({ kind: 'row', label: 'Total Items', value: `${d.totalItems}` });
      els.push({ kind: 'row', label: 'Total Value', value: fc(d.totalValue), bold: true });
      els.push({ kind: 'section', number: 'II', title: 'Movement' });
      els.push({ kind: 'row', label: 'Opening', value: fc(d.stockMovement.openingStock) });
      els.push({ kind: 'row', label: 'In', value: fc(d.stockMovement.stockIn), color: '#10B981' });
      els.push({ kind: 'row', label: 'Out', value: fc(d.stockMovement.stockOut), color: '#EF4444' });
      els.push({ kind: 'totalRow', label: 'Closing', value: fc(d.stockMovement.closingStock) });
      els.push({ kind: 'section', number: 'III', title: 'Status' });
      els.push({ kind: 'row', label: 'In Stock', value: `${d.stockStatus.inStock}`, color: '#10B981' });
      els.push({ kind: 'row', label: 'Low Stock', value: `${d.stockStatus.lowStock}`, color: '#F59E0B' });
      els.push({ kind: 'row', label: 'Out', value: `${d.stockStatus.outOfStock}`, color: '#EF4444' });
      break;
    }
  }
  els.push({ kind: 'endOfReport' });
  return els;
};

// ════════════════════════════════════════
//  REPORT ELEMENT RENDERER
// ════════════════════════════════════════

const REl: React.FC<{ el: ReportElement }> = React.memo(({ el }) => {
  switch (el.kind) {
    case 'header': return (<View style={rs.hCard}><View style={rs.hBadge}><Text style={rs.hBadgeT}>{el.title}</Text></View><Text style={rs.hSub}>{el.subtitle}</Text><View style={rs.hPeriod}><Ionicons name="calendar-outline" size={14} color="#fff" /><Text style={rs.hPeriodT}>{el.period}</Text></View><Text style={rs.hFilter}>{el.filterInfo}</Text></View>);
    case 'businessInfo': return (<View style={rs.bCard}><View style={rs.bRow}><Text style={rs.bL}>GSTIN</Text><Text style={rs.bV}>{BUSINESS.gstin}</Text></View><View style={rs.bRow}><Text style={rs.bL}>Legal Name</Text><Text style={rs.bV}>{BUSINESS.legalName}</Text></View><View style={rs.bRow}><Text style={rs.bL}>Trade Name</Text><Text style={rs.bV}>{BUSINESS.tradeName}</Text></View><View style={rs.bRow}><Text style={rs.bL}>State</Text><Text style={rs.bV}>{BUSINESS.state} ({BUSINESS.stateCode})</Text></View><View style={rs.bRow}><Text style={rs.bL}>Generated</Text><Text style={rs.bV}>{formatDateFull(new Date())}</Text></View></View>);
    case 'section': return (<View style={rs.secBox}><View style={rs.secBadge}><Text style={rs.secBadgeT}>{el.number}</Text></View><Text style={rs.secTitle}>{el.title}</Text></View>);
    case 'subSection': return (<View style={rs.subBox}><View style={rs.subDot} /><Text style={rs.subTitle}>{el.title}</Text></View>);
    case 'row': return (<View style={[rs.dRow, el.indent ? { paddingLeft: 16 + el.indent * 12 } : null]}><Text style={[rs.dLabel, el.bold && rs.dBold]} numberOfLines={2}>{el.label}</Text>{el.value !== '' && <Text style={[rs.dValue, el.bold && rs.dBold, el.color ? { color: el.color } : null]}>{el.value}</Text>}</View>);
    case 'totalRow': return (<View style={rs.tRow}><Text style={rs.tLabel}>{el.label}</Text><Text style={rs.tValue}>{el.value}</Text></View>);
    case 'divider': return <View style={[rs.div, el.type === 'dotted' && rs.divDot]} />;
    case 'spacer': return <View style={rs.spc} />;
    case 'partyHeader': return (<View style={rs.pCard}><View style={rs.pRow}>{el.index > 0 && <View style={rs.pIdx}><Text style={rs.pIdxT}>{el.index}</Text></View>}<View style={{ flex: 1 }}><Text style={rs.pName}>{el.name}</Text><Text style={rs.pGst}>{el.gstin}</Text></View></View></View>);
    case 'invoiceHeader': return (<View style={rs.invBox}><Ionicons name="document-text-outline" size={14} color="#6366F1" /><Text style={rs.invNo}>{el.invoiceNo}</Text><Text style={rs.invDate}>{el.date}</Text></View>);
    case 'statusBadge': { const c = { success: { bg: '#ECFDF5', t: '#059669' }, warning: { bg: '#FFFBEB', t: '#D97706' }, error: { bg: '#FEF2F2', t: '#DC2626' } }[el.status]; const ic = el.status === 'success' ? 'checkmark-circle' : el.status === 'error' ? 'close-circle' : 'alert-circle'; return (<View style={[rs.sBadge, { backgroundColor: c.bg }]}><Ionicons name={ic as any} size={13} color={c.t} /><Text style={[rs.sBadgeT, { color: c.t }]}>{el.label}</Text></View>); }
    case 'summaryCard': return (<View style={rs.sumBox}><Text style={rs.sumTitle}>{el.title}</Text>{el.items.map((it, i) => (<View key={i} style={[rs.sumRow, it.highlight && rs.sumRowHL]}><Text style={[rs.sumL, it.highlight && rs.sumLHL]}>{it.label}</Text><Text style={[rs.sumV, it.highlight && rs.sumVHL]}>{it.value}</Text></View>))}</View>);
    case 'note': return (<View style={rs.noteRow}>{el.index !== undefined && <Text style={rs.noteIdx}>{el.index}.</Text>}<Text style={rs.noteT}>{el.text}</Text></View>);
    case 'endOfReport': return (<View style={rs.endBox}><View style={rs.endLine} /><Text style={rs.endT}>End of Report</Text><View style={rs.endLine} /></View>);
    default: return null;
  }
});

// ════════════════════════════════════════
//  FILTER PICKER MODAL
// ════════════════════════════════════════

const FilterPicker: React.FC<{ visible: boolean; onClose: () => void; reportType: ReportType; currentFilter: ReportFilter; onApply: (f: ReportFilter) => void }> = React.memo(({ visible, onClose, reportType, currentFilter, onApply }) => {
  const fm = REPORT_FILTER_MAP[reportType];
  const [mo, setMo] = useState(currentFilter.mode === 'monthly' ? currentFilter.month : new Date().getMonth());
  const [yr, setYr] = useState(currentFilter.mode === 'monthly' ? currentFilter.year : new Date().getFullYear());
  const [fy, setFy] = useState(currentFilter.mode === 'yearly' ? currentFilter.financialYear : FINANCIAL_YEARS[FINANCIAL_YEARS.length - 2]);
  const [fd, setFd] = useState(currentFilter.mode === 'dateRange' ? currentFilter.from : new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [td, setTd] = useState(currentFilter.mode === 'dateRange' ? currentFilter.to : new Date());
  const [ad, setAd] = useState(currentFilter.mode === 'asOfDate' ? currentFilter.date : new Date());
  const [df, setDf] = useState<'from' | 'to' | 'asOf' | null>(null);
  const cY = new Date().getFullYear(); const yrs = Array.from({ length: 6 }, (_, i) => cY - 4 + i);

  const apply = () => {
    let f: ReportFilter;
    switch (fm) {
      case 'monthly': f = { mode: 'monthly', month: mo, year: yr }; break;
      case 'yearly': f = { mode: 'yearly', financialYear: fy }; break;
      case 'dateRange': if (fd > td) { Alert.alert('Error', 'From must be before To'); return; } f = { mode: 'dateRange', from: fd, to: td }; break;
      case 'asOfDate': f = { mode: 'asOfDate', date: ad }; break;
    }
    onApply(f); onClose();
  };

  const DayScroll: React.FC<{ date: Date; onDay: (d: number) => void }> = ({ date, onDay }) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
      {Array.from({ length: getDaysInMonth(date.getMonth(), date.getFullYear()) }, (_, i) => i + 1).map(d => (
        <TouchableOpacity key={d} style={[sty.dayBtn, date.getDate() === d && sty.dayBtnA]} onPress={() => onDay(d)}>
          <Text style={[sty.dayBtnT, date.getDate() === d && sty.dayBtnTA]}>{d}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const MonthScroll: React.FC<{ date: Date; onMonth: (m: number) => void }> = ({ date, onMonth }) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {MONTHS_SHORT.map((m, i) => (
        <TouchableOpacity key={i} style={[sty.miniBtn, date.getMonth() === i && sty.miniBtnA]} onPress={() => onMonth(i)}>
          <Text style={[sty.miniBtnT, date.getMonth() === i && sty.miniBtnTA]}>{m}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={sty.overlay}><View style={sty.filterModal}>
        <View style={sty.mHeader}><View><Text style={sty.mTitle}>Select Period</Text><Text style={sty.mSub}>{reportType} • {FILTER_LABELS[fm]}</Text></View><TouchableOpacity onPress={onClose} style={sty.closeBtn}><Ionicons name="close" size={24} color="#64748B" /></TouchableOpacity></View>
        <ScrollView style={sty.filterContent} showsVerticalScrollIndicator={false}>
          {fm === 'monthly' && (<>
            <Text style={sty.fLabel}>Month</Text>
            <View style={sty.monthGrid}>{MONTHS_SHORT.map((m, i) => (<TouchableOpacity key={i} style={[sty.monthItem, mo === i && sty.monthItemA]} onPress={() => setMo(i)}><Text style={[sty.monthItemT, mo === i && sty.monthItemTA]}>{m}</Text></TouchableOpacity>))}</View>
            <Text style={[sty.fLabel, { marginTop: 20 }]}>Year</Text>
            <View style={sty.yearRow}>{yrs.map(y => (<TouchableOpacity key={y} style={[sty.yearItem, yr === y && sty.yearItemA]} onPress={() => setYr(y)}><Text style={[sty.yearItemT, yr === y && sty.yearItemTA]}>{y}</Text></TouchableOpacity>))}</View>
            <View style={sty.fPreview}><Ionicons name="calendar" size={18} color="#6366F1" /><Text style={sty.fPreviewT}>{MONTHS_FULL[mo]} {yr}</Text></View>
          </>)}
          {fm === 'yearly' && (<>
            <Text style={sty.fLabel}>Financial Year</Text>
            <View style={{ gap: 8 }}>{FINANCIAL_YEARS.map(f => (<TouchableOpacity key={f} style={[sty.fyItem, fy === f && sty.fyItemA]} onPress={() => setFy(f)}><Text style={[sty.fyItemT, fy === f && sty.fyItemTA]}>FY {f}</Text><Text style={[sty.fyItemS, fy === f && sty.fyItemSA]}>Apr {f.split('-')[0]} — Mar 20{f.split('-')[1]}</Text>{fy === f && <Ionicons name="checkmark-circle" size={22} color="#6366F1" />}</TouchableOpacity>))}</View>
          </>)}
          {fm === 'dateRange' && (<>
            <Text style={sty.fLabel}>From</Text>
            <TouchableOpacity style={[sty.dateBtn, df === 'from' && sty.dateBtnA]} onPress={() => setDf(df === 'from' ? null : 'from')}><Ionicons name="calendar-outline" size={18} color="#6366F1" /><Text style={sty.dateBtnT}>{formatDateFull(fd)}</Text></TouchableOpacity>
            {df === 'from' && <View style={sty.datePicker}><DayScroll date={fd} onDay={d => setFd(new Date(fd.getFullYear(), fd.getMonth(), d))} /><MonthScroll date={fd} onMonth={m => setFd(new Date(fd.getFullYear(), m, Math.min(fd.getDate(), getDaysInMonth(m, fd.getFullYear()))))} /></View>}
            <Text style={[sty.fLabel, { marginTop: 16 }]}>To</Text>
            <TouchableOpacity style={[sty.dateBtn, df === 'to' && sty.dateBtnA]} onPress={() => setDf(df === 'to' ? null : 'to')}><Ionicons name="calendar-outline" size={18} color="#6366F1" /><Text style={sty.dateBtnT}>{formatDateFull(td)}</Text></TouchableOpacity>
            {df === 'to' && <View style={sty.datePicker}><DayScroll date={td} onDay={d => setTd(new Date(td.getFullYear(), td.getMonth(), d))} /><MonthScroll date={td} onMonth={m => setTd(new Date(td.getFullYear(), m, Math.min(td.getDate(), getDaysInMonth(m, td.getFullYear()))))} /></View>}
            <View style={sty.fPreview}><Text style={sty.fPreviewT}>{daysBetween(fd, td)} days</Text></View>
          </>)}
          {fm === 'asOfDate' && (<>
            <Text style={sty.fLabel}>As of</Text>
            <TouchableOpacity style={[sty.dateBtn, sty.dateBtnA]} onPress={() => setDf('asOf')}><Ionicons name="calendar-outline" size={18} color="#6366F1" /><Text style={sty.dateBtnT}>{formatDateFull(ad)}</Text></TouchableOpacity>
            {df === 'asOf' && <View style={sty.datePicker}><DayScroll date={ad} onDay={d => setAd(new Date(ad.getFullYear(), ad.getMonth(), d))} /></View>}
          </>)}
        </ScrollView>
        <View style={sty.mActions}><TouchableOpacity style={sty.cancelBtn} onPress={onClose}><Text style={sty.cancelBtnT}>Cancel</Text></TouchableOpacity><TouchableOpacity style={sty.applyBtn} onPress={apply}><Text style={sty.applyBtnT}>Generate</Text></TouchableOpacity></View>
      </View></View>
    </Modal>
  );
});

// ════════════════════════════════════════
//  SHARE MODAL
// ════════════════════════════════════════

const ShareModal: React.FC<{ visible: boolean; onClose: () => void; reportType: string; loading: boolean; onShare: (ct: ContactType, c: string, m: string) => Promise<void> }> = React.memo(({ visible, onClose, reportType, loading, onShare }) => {
  const [ct, setCt] = useState<ContactType>('email');
  const [c, setC] = useState(''); const [m, setM] = useState('');
  const [err, setErr] = useState<{ c?: string }>({});
  const validate = async () => {
    const e: { c?: string } = {};
    if (!c.trim()) e.c = `Enter ${ct === 'email' ? 'email' : 'mobile'}`;
    else if (ct === 'email' && !isValidEmail(c)) e.c = 'Invalid email';
    else if (ct === 'mobile' && !isValidMobile(c)) e.c = '10-digit number required';
    if (Object.keys(e).length) { setErr(e); return; } setErr({}); await onShare(ct, c, m);
  };
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={sty.overlay}><View style={sty.shareModal}>
        <View style={sty.mHeader}><Text style={sty.mTitle}>Share {reportType}</Text><TouchableOpacity onPress={onClose} style={sty.closeBtn}><Ionicons name="close" size={24} color="#64748B" /></TouchableOpacity></View>
        <ScrollView style={{ padding: 20 }}>
          <View style={sty.ctRow}>{(['email','mobile'] as ContactType[]).map(t => (<TouchableOpacity key={t} style={[sty.ctBtn, ct===t && sty.ctBtnA]} onPress={() => { setCt(t); setC(''); setErr({}); }}><Ionicons name={t==='email'?'mail':'phone-portrait'} size={20} color={ct===t?'#fff':'#6366F1'} /><Text style={[sty.ctBtnT, ct===t && sty.ctBtnTA]}>{t==='email'?'Email':'SMS'}</Text></TouchableOpacity>))}</View>
          <View style={sty.iGroup}><Text style={sty.iLabel}>{ct==='email'?'Email':'Mobile'}</Text><TextInput style={[sty.input, err.c && sty.inputErr]} placeholder={ct==='email'?'Email':'10-digit'} placeholderTextColor="#94A3B8" value={c} onChangeText={t => { setC(ct==='mobile'?sanitizeMobile(t):t); setErr({}); }} keyboardType={ct==='email'?'email-address':'phone-pad'} autoCapitalize="none" maxLength={ct==='mobile'?10:undefined} />{err.c && <Text style={sty.errT}>{err.c}</Text>}</View>
          <View style={sty.iGroup}><Text style={sty.iLabel}>Message (Optional)</Text><TextInput style={[sty.input, sty.tArea]} placeholder="Message..." placeholderTextColor="#94A3B8" value={m} onChangeText={setM} multiline maxLength={500} /></View>
        </ScrollView>
        <View style={sty.mActions}><TouchableOpacity style={sty.cancelBtn} onPress={onClose} disabled={loading}><Text style={sty.cancelBtnT}>Cancel</Text></TouchableOpacity><TouchableOpacity style={[sty.shareBtn, loading && sty.disabled]} onPress={validate} disabled={loading}>{loading ? <ActivityIndicator size="small" color="#fff" /> : <><Ionicons name="send" size={18} color="#fff" /><Text style={sty.shareBtnT}>Share</Text></>}</TouchableOpacity></View>
      </View></View>
    </Modal>
  );
});

// ════════════════════════════════════════
//  BUNDLE SHARE MODAL
// ════════════════════════════════════════

const allReportDefs: Array<{ type: ReportType; label: string; color: string; filterMode: FilterMode }> = [
  { type: REPORT_TYPES.GSTR1, label: 'GSTR-1 (Sales)', color: '#6366F1', filterMode: 'monthly' },
  { type: REPORT_TYPES.GSTR2A, label: 'GSTR-2A (Auto Purchases)', color: '#8B5CF6', filterMode: 'monthly' },
  { type: REPORT_TYPES.GSTR2B, label: 'GSTR-2B (ITC Statement)', color: '#EC4899', filterMode: 'monthly' },
  { type: REPORT_TYPES.GSTR3B, label: 'GSTR-3B (Tax Payment)', color: '#F59E0B', filterMode: 'monthly' },
  { type: REPORT_TYPES.GSTR9, label: 'GSTR-9 (Annual Return)', color: '#10B981', filterMode: 'yearly' },
  { type: REPORT_TYPES.GSTR9C, label: 'GSTR-9C (Audit)', color: '#EF4444', filterMode: 'yearly' },
  { type: REPORT_TYPES.PL, label: 'P&L Statement', color: '#14B8A6', filterMode: 'dateRange' },
  { type: REPORT_TYPES.SALES, label: 'Sales Report', color: '#3B82F6', filterMode: 'dateRange' },
  { type: REPORT_TYPES.PURCHASE, label: 'Purchase Report', color: '#F97316', filterMode: 'dateRange' },
  { type: REPORT_TYPES.STOCK, label: 'Stock Report', color: '#84CC16', filterMode: 'asOfDate' },
];

const BundleShareModal: React.FC<{ visible: boolean; onClose: () => void; savedCA: CADetails; onSaveCA: (ca: CADetails) => void }> = React.memo(({ visible, onClose, savedCA, onSaveCA }) => {
  const [step, setStep] = useState<'select'|'period'|'ca'|'confirm'>('select');
  const [sel, setSel] = useState<ReportType[]>([]);
  const [pType, setPType] = useState<'monthly'|'yearly'>('monthly');
  const [mo, setMo] = useState(new Date().getMonth()); const [yr, setYr] = useState(new Date().getFullYear());
  const [fy, setFy] = useState(FINANCIAL_YEARS[FINANCIAL_YEARS.length - 2]);
  const [caName, setCaName] = useState(savedCA.name); const [caFirm, setCaFirm] = useState(savedCA.firmName);
  const [caEmail, setCaEmail] = useState(savedCA.email); const [caMobile, setCaMobile] = useState(savedCA.mobile);
  const [shareVia, setShareVia] = useState<'email'|'whatsapp'|'both'>('email');
  const [msg, setMsg] = useState(''); const [saveCA, setSaveCA] = useState(true);
  const [err, setErr] = useState<Record<string, string>>({}); const [sending, setSending] = useState(false);

  const filtered = useMemo(() => allReportDefs.filter(r => pType === 'monthly' ? r.filterMode === 'monthly' : r.filterMode === 'yearly'), [pType]);
  const toggle = (t: ReportType) => setSel(p => p.includes(t) ? p.filter(r => r !== t) : [...p, t]);
  const selectMonthly = () => { setSel([REPORT_TYPES.GSTR1, REPORT_TYPES.GSTR3B, REPORT_TYPES.GSTR2B]); setPType('monthly'); };
  const selectYearly = () => { setSel([REPORT_TYPES.GSTR9, REPORT_TYPES.GSTR9C]); setPType('yearly'); };
  const selectAll = () => setSel(s => s.length === filtered.length ? [] : filtered.map(r => r.type));
  const periodText = pType === 'monthly' ? `${MONTHS_FULL[mo]} ${yr}` : `FY ${fy}`;
  const cY = new Date().getFullYear(); const yrs = Array.from({ length: 6 }, (_, i) => cY - 4 + i);
  const steps: typeof step[] = ['select', 'period', 'ca', 'confirm'];
  const stepNum = steps.indexOf(step) + 1;

  const next = () => {
    if (step === 'select' && sel.length === 0) { Alert.alert('Select Reports', 'Pick at least one'); return; }
    if (step === 'ca') {
      const e: Record<string, string> = {};
      if (!caName.trim()) e.caName = 'Required'; if (!caEmail.trim()) e.caEmail = 'Required';
      else if (!isValidEmail(caEmail)) e.caEmail = 'Invalid'; if (caMobile && !isValidMobile(caMobile)) e.caMobile = 'Invalid';
      if (Object.keys(e).length) { setErr(e); return; } setErr({});
    }
    const i = steps.indexOf(step); if (i < steps.length - 1) setStep(steps[i + 1]);
  };
  const back = () => { const i = steps.indexOf(step); if (i > 0) setStep(steps[i - 1]); else onClose(); };

  const send = async () => {
    setSending(true);
    try {
      if (saveCA) onSaveCA({ name: caName, firmName: caFirm, email: caEmail, mobile: caMobile, membershipNo: '' });
      await new Promise(r => setTimeout(r, 2500));
      Alert.alert('✅ Sent!', `${sel.length} report(s) sent to ${caName}`, [{ text: 'OK', onPress: () => { onClose(); setStep('select'); } }]);
    } catch { Alert.alert('Error', 'Failed'); } finally { setSending(false); }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={sty.overlay}><View style={bs.modal}>
        <View style={sty.mHeader}><View><Text style={sty.mTitle}>Share to CA</Text><Text style={bs.stepInd}>Step {stepNum}/4</Text></View><TouchableOpacity onPress={onClose} style={sty.closeBtn}><Ionicons name="close" size={24} color="#64748B" /></TouchableOpacity></View>
        <View style={bs.progBar}>{steps.map((s, i) => (<View key={s} style={[bs.progDot, i < stepNum && bs.progDotA]} />))}</View>

        <ScrollView style={{ padding: 20 }} showsVerticalScrollIndicator={false}>
          {step === 'select' && (<>
            <Text style={sty.fLabel}>Quick Select</Text>
            <View style={bs.qRow}>
              <TouchableOpacity style={bs.qBtn} onPress={selectMonthly}><Ionicons name="flash" size={16} color="#6366F1" /><Text style={bs.qBtnT}>Monthly GST</Text><Text style={bs.qBtnS}>1, 3B, 2B</Text></TouchableOpacity>
              <TouchableOpacity style={bs.qBtn} onPress={selectYearly}><Ionicons name="calendar" size={16} color="#10B981" /><Text style={bs.qBtnT}>Annual</Text><Text style={bs.qBtnS}>9, 9C</Text></TouchableOpacity>
              <TouchableOpacity style={bs.qBtn} onPress={selectAll}><Ionicons name="list" size={16} color="#F59E0B" /><Text style={bs.qBtnT}>All</Text></TouchableOpacity>
            </View>
            <Text style={[sty.fLabel, { marginTop: 16 }]}>Period Type</Text>
            <View style={bs.ptRow}>{(['monthly','yearly'] as const).map(t => (<TouchableOpacity key={t} style={[bs.ptBtn, pType===t && bs.ptBtnA]} onPress={() => { setPType(t); setSel([]); }}><Text style={[bs.ptBtnT, pType===t && bs.ptBtnTA]}>{t === 'monthly' ? 'Monthly' : 'Yearly'}</Text></TouchableOpacity>))}</View>
            <Text style={[sty.fLabel, { marginTop: 16 }]}>Reports</Text>
            {filtered.map(r => { const on = sel.includes(r.type); return (
              <TouchableOpacity key={r.type} style={[bs.chkBox, on && bs.chkBoxA]} onPress={() => toggle(r.type)}>
                <View style={[bs.chk, on && bs.chkA]}>{on && <Ionicons name="checkmark" size={14} color="#fff" />}</View>
                <View style={[bs.rDot, { backgroundColor: r.color }]} /><Text style={[bs.chkLabel, on && bs.chkLabelA]}>{r.label}</Text>
              </TouchableOpacity>);
            })}
            {sel.length > 0 && <View style={bs.selCount}><Ionicons name="documents" size={16} color="#6366F1" /><Text style={bs.selCountT}>{sel.length} selected</Text></View>}
          </>)}

          {step === 'period' && (<>
            {pType === 'monthly' ? (<>
              <Text style={sty.fLabel}>Month</Text>
              <View style={sty.monthGrid}>{MONTHS_SHORT.map((m, i) => (<TouchableOpacity key={i} style={[sty.monthItem, mo===i && sty.monthItemA]} onPress={() => setMo(i)}><Text style={[sty.monthItemT, mo===i && sty.monthItemTA]}>{m}</Text></TouchableOpacity>))}</View>
              <Text style={[sty.fLabel, { marginTop: 20 }]}>Year</Text>
              <View style={sty.yearRow}>{yrs.map(y => (<TouchableOpacity key={y} style={[sty.yearItem, yr===y && sty.yearItemA]} onPress={() => setYr(y)}><Text style={[sty.yearItemT, yr===y && sty.yearItemTA]}>{y}</Text></TouchableOpacity>))}</View>
            </>) : (<>
              <Text style={sty.fLabel}>Financial Year</Text>
              <View style={{ gap: 8 }}>{FINANCIAL_YEARS.map(f => (<TouchableOpacity key={f} style={[sty.fyItem, fy===f && sty.fyItemA]} onPress={() => setFy(f)}><Text style={[sty.fyItemT, fy===f && sty.fyItemTA]}>FY {f}</Text>{fy===f && <Ionicons name="checkmark-circle" size={22} color="#6366F1" />}</TouchableOpacity>))}</View>
            </>)}
            <View style={sty.fPreview}><Ionicons name="calendar" size={18} color="#6366F1" /><Text style={sty.fPreviewT}>{periodText}</Text></View>
          </>)}

          {step === 'ca' && (<>
            <Text style={sty.fLabel}>Share Via</Text>
            <View style={bs.svRow}>{([{ k: 'email' as const, i: 'mail', l: 'Email' }, { k: 'whatsapp' as const, i: 'logo-whatsapp', l: 'WhatsApp' }, { k: 'both' as const, i: 'paper-plane', l: 'Both' }]).map(it => (<TouchableOpacity key={it.k} style={[bs.svBtn, shareVia===it.k && bs.svBtnA]} onPress={() => setShareVia(it.k)}><Ionicons name={it.i as any} size={18} color={shareVia===it.k?'#fff':'#6366F1'} /><Text style={[bs.svBtnT, shareVia===it.k && bs.svBtnTA]}>{it.l}</Text></TouchableOpacity>))}</View>
            <Text style={[sty.fLabel, { marginTop: 16 }]}>CA Details</Text>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Name *</Text><TextInput style={[sty.input, err.caName && sty.inputErr]} placeholder="CA Name" placeholderTextColor="#94A3B8" value={caName} onChangeText={t => { setCaName(t); setErr(e => ({...e, caName: ''})); }} /></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Firm</Text><TextInput style={sty.input} placeholder="Optional" placeholderTextColor="#94A3B8" value={caFirm} onChangeText={setCaFirm} /></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Email *</Text><TextInput style={[sty.input, err.caEmail && sty.inputErr]} placeholder="ca@example.com" placeholderTextColor="#94A3B8" value={caEmail} onChangeText={t => { setCaEmail(t); setErr(e => ({...e, caEmail: ''})); }} keyboardType="email-address" autoCapitalize="none" /></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Mobile</Text><TextInput style={[sty.input, err.caMobile && sty.inputErr]} placeholder="Optional" placeholderTextColor="#94A3B8" value={caMobile} onChangeText={t => { setCaMobile(sanitizeMobile(t)); setErr(e => ({...e, caMobile: ''})); }} keyboardType="phone-pad" maxLength={10} /></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Message</Text><TextInput style={[sty.input, sty.tArea]} placeholder="Hi, please find attached..." placeholderTextColor="#94A3B8" value={msg} onChangeText={setMsg} multiline maxLength={500} /></View>
            <TouchableOpacity style={bs.saveCaRow} onPress={() => setSaveCA(!saveCA)}><View style={[bs.chk, saveCA && bs.chkA]}>{saveCA && <Ionicons name="checkmark" size={14} color="#fff" />}</View><Text style={bs.saveCaT}>Save CA details</Text></TouchableOpacity>
          </>)}

          {step === 'confirm' && (<>
            <View style={bs.cfCard}>
              <Text style={bs.cfTitle}>📋 Review</Text>
              <View style={bs.cfSec}><Text style={bs.cfL}>Recipient</Text><Text style={bs.cfV}>{caName}</Text>{caFirm?<Text style={bs.cfS}>{caFirm}</Text>:null}<Text style={bs.cfS}>{caEmail}</Text></View>
              <View style={bs.cfDiv} />
              <View style={bs.cfSec}><Text style={bs.cfL}>Period</Text><Text style={bs.cfV}>{periodText}</Text></View>
              <View style={bs.cfDiv} />
              <View style={bs.cfSec}><Text style={bs.cfL}>Reports ({sel.length})</Text>{sel.map(t => { const r = allReportDefs.find(x => x.type === t); return (<View key={t} style={bs.cfRRow}><View style={[bs.cfRDot, { backgroundColor: r?.color || '#6366F1' }]} /><Text style={bs.cfRT}>{r?.label||t}</Text></View>); })}</View>
              <View style={bs.cfDiv} />
              <View style={bs.cfSec}><Text style={bs.cfL}>Via</Text><Text style={bs.cfV}>{shareVia==='email'?'📧 Email':shareVia==='whatsapp'?'💬 WhatsApp':'📧+💬 Both'}</Text></View>
            </View>
          </>)}
        </ScrollView>

        <View style={sty.mActions}>
          <TouchableOpacity style={sty.cancelBtn} onPress={back} disabled={sending}><Text style={sty.cancelBtnT}>{step==='select'?'Cancel':'Back'}</Text></TouchableOpacity>
          {step==='confirm' ? (
            <TouchableOpacity style={[bs.sendBtn, sending && sty.disabled]} onPress={send} disabled={sending}>{sending ? <ActivityIndicator size="small" color="#fff" /> : <><Ionicons name="send" size={18} color="#fff" /><Text style={bs.sendBtnT}>Send</Text></>}</TouchableOpacity>
          ) : (
            <TouchableOpacity style={sty.applyBtn} onPress={next}><Text style={sty.applyBtnT}>Next →</Text></TouchableOpacity>
          )}
        </View>
      </View></View>
    </Modal>
  );
});

// ════════════════════════════════════════
//  REPORT VIEW MODAL
// ════════════════════════════════════════

const ReportViewModal: React.FC<{ visible: boolean; onClose: () => void; reportType: ReportType|''; reportData: ReportData|null; filter: ReportFilter|null; onShare: () => void; onFilterChange: (f: ReportFilter) => void }> = React.memo(({ visible, onClose, reportType, reportData, filter, onShare, onFilterChange }) => {
  const [exp, setExp] = useState(false); const [showFlt, setShowFlt] = useState(false);
  const insets = useSafeAreaInsets();
  const els = useMemo(() => { if (!reportType || !reportData || !filter) return []; return buildElements(reportType as ReportType, reportData, filter); }, [reportType, reportData, filter]);
  const doExport = async (fmt: string) => { setExp(true); try { const r = await mockExport(reportType, fmt); Alert.alert('✅', `Saved as ${r.fileName}`); } catch { Alert.alert('Error', 'Failed'); } finally { setExp(false); } };
  if (!reportType) return null;
  return (<>
    <Modal visible={visible} animationType="slide">
      <View style={[sty.rvContainer, { paddingTop: insets.top }]}>
        <View style={sty.rvHeader}>
          <TouchableOpacity onPress={onClose} style={sty.backBtn}><Ionicons name="arrow-back" size={24} color="#1E293B" /></TouchableOpacity>
          <View style={{ flex: 1 }}><Text style={sty.rvTitle}>{reportType}</Text>{filter && <Text style={sty.rvSub}>{getFilterText(filter)}</Text>}</View>
          <TouchableOpacity style={sty.hActBtn} onPress={() => setShowFlt(true)}><Ionicons name="funnel-outline" size={20} color="#6366F1" /></TouchableOpacity>
          <TouchableOpacity style={sty.hActBtn} onPress={onShare}><Ionicons name="share-outline" size={20} color="#6366F1" /></TouchableOpacity>
        </View>
        {filter && (<TouchableOpacity style={sty.fChip} onPress={() => setShowFlt(true)} activeOpacity={0.7}><Ionicons name="calendar" size={14} color="#6366F1" /><Text style={sty.fChipT}>{getFilterText(filter)}</Text><View style={sty.fChipBadge}><Text style={sty.fChipBadgeT}>{FILTER_LABELS[filter.mode]}</Text></View><Ionicons name="chevron-down" size={14} color="#94A3B8" /></TouchableOpacity>)}
        <ScrollView style={sty.rvContent} contentContainerStyle={sty.rvContentInner} showsVerticalScrollIndicator={false}>{els.map((el, i) => <REl key={i} el={el} />)}<View style={{ height: 20 }} /></ScrollView>
        <View style={[sty.rvFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <TouchableOpacity style={sty.expBtn} onPress={() => doExport('PDF')} disabled={exp}>{exp ? <ActivityIndicator size="small" color="#fff" /> : <><Ionicons name="document-text" size={16} color="#fff" /><Text style={sty.expBtnT}>PDF</Text></>}</TouchableOpacity>
          <TouchableOpacity style={[sty.expBtn, sty.expBtnAlt]} onPress={() => doExport('Excel')} disabled={exp}><Ionicons name="grid" size={16} color="#6366F1" /><Text style={[sty.expBtnT, sty.expBtnTAlt]}>Excel</Text></TouchableOpacity>
          <TouchableOpacity style={[sty.expBtn, sty.expBtnShare]} onPress={onShare}><Ionicons name="share-outline" size={16} color="#10B981" /><Text style={[sty.expBtnT, sty.expBtnTShare]}>Share</Text></TouchableOpacity>
        </View>
      </View>
    </Modal>
    {showFlt && reportType && filter && <FilterPicker visible={showFlt} onClose={() => setShowFlt(false)} reportType={reportType as ReportType} currentFilter={filter} onApply={f => { onFilterChange(f); setShowFlt(false); }} />}
  </>);
});

// ════════════════════════════════════════
//  ANIMATED CARD & SECTION HEADER
// ════════════════════════════════════════

const ReportCard: React.FC<{ item: ReportDefinition; index: number; onPress: () => void; animKey: number }> = React.memo(({ item, index, onPress, animKey }) => {
  const slide = useRef(new Animated.Value(ANIM.SLIDE_INIT)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => { slide.setValue(ANIM.SLIDE_INIT); fade.setValue(0); const t = setTimeout(() => { Animated.parallel([Animated.spring(slide, { toValue: 0, tension: ANIM.TENSION, friction: ANIM.FRICTION, useNativeDriver: true }), Animated.timing(fade, { toValue: 1, duration: ANIM.FADE_DUR, useNativeDriver: true })]).start(); }, index * ANIM.CARD_DELAY); return () => clearTimeout(t); }, [animKey, index, slide, fade]);
  return (
    <Animated.View style={[sty.rCard, { opacity: fade, transform: [{ translateX: slide }] }]}>
      <TouchableOpacity style={sty.rCardTouch} onPress={onPress} activeOpacity={0.7}>
        <View style={[sty.rIcon, { backgroundColor: item.color + '15' }]}><MaterialCommunityIcons name={item.icon as any} size={24} color={item.color} /></View>
        <View style={sty.rCardContent}>
          <Text style={sty.rTitle}>{item.title}</Text>
          <Text style={sty.rDesc} numberOfLines={1}>{item.description}</Text>
          <View style={sty.rMeta}><View style={[sty.rFBadge, { backgroundColor: item.color + '15' }]}><Text style={[sty.rFBadgeT, { color: item.color }]}>{FILTER_LABELS[item.filterMode]}</Text></View><Text style={sty.rFiled}>{item.filedBy}</Text></View>
        </View>
        <View style={sty.rArrow}><Ionicons name="chevron-forward" size={16} color="#94A3B8" /></View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const SecHeader: React.FC<{ title: string; sub?: string; animKey: number; delay: number }> = React.memo(({ title, sub, animKey, delay }) => {
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => { fade.setValue(0); const t = setTimeout(() => { Animated.timing(fade, { toValue: 1, duration: ANIM.SECTION_DUR, useNativeDriver: true }).start(); }, delay); return () => clearTimeout(t); }, [animKey, delay, fade]);
  return (<Animated.View style={[sty.secHeader, { opacity: fade }]}><Text style={sty.secHeaderT}>{title}</Text>{sub && <Text style={sty.secHeaderS}>{sub}</Text>}</Animated.View>);
});

// ════════════════════════════════════════
//  MAIN SCREEN COMPONENT
// ════════════════════════════════════════

export default function ReportsScreen() {
  const nav = useNavigation<RootStackNav>();
  const insets = useSafeAreaInsets();
  const [state, dispatch] = useReducer(reducer, initState);

  const gstReports: ReportDefinition[] = useMemo(() => [
    { title: REPORT_TYPES.GSTR1, description: 'Outward supplies & sales', icon: 'file-document-outline', color: '#6366F1', type: REPORT_TYPES.GSTR1, filterMode: 'monthly' as FilterMode, filedBy: 'You file • 11th' },
    { title: REPORT_TYPES.GSTR2A, description: 'Auto-drafted inward supplies', icon: 'file-download-outline', color: '#8B5CF6', type: REPORT_TYPES.GSTR2A, filterMode: 'monthly' as FilterMode, filedBy: 'Auto (Live)' },
    { title: REPORT_TYPES.GSTR2B, description: 'Fixed ITC statement', icon: 'file-check-outline', color: '#EC4899', type: REPORT_TYPES.GSTR2B, filterMode: 'monthly' as FilterMode, filedBy: 'Auto (Fixed)' },
    { title: REPORT_TYPES.GSTR3B, description: 'Monthly tax payment', icon: 'file-chart-outline', color: '#F59E0B', type: REPORT_TYPES.GSTR3B, filterMode: 'monthly' as FilterMode, filedBy: 'You file • 20th' },
    { title: REPORT_TYPES.GSTR9, description: 'Annual return', icon: 'file-table-outline', color: '#10B981', type: REPORT_TYPES.GSTR9, filterMode: 'yearly' as FilterMode, filedBy: 'Yearly • 31 Dec' },
    { title: REPORT_TYPES.GSTR9C, description: 'Audit reconciliation', icon: 'file-search-outline', color: '#EF4444', type: REPORT_TYPES.GSTR9C, filterMode: 'yearly' as FilterMode, filedBy: 'CA files • Yearly' },
  ], []);

  const finReports: ReportDefinition[] = useMemo(() => [
    { title: REPORT_TYPES.PL, description: 'Profit & Loss', icon: 'chart-line', color: '#14B8A6', type: REPORT_TYPES.PL, filterMode: 'dateRange' as FilterMode, filedBy: 'Date Range' },
    { title: REPORT_TYPES.SALES, description: 'Sales analysis', icon: 'cart-outline', color: '#3B82F6', type: REPORT_TYPES.SALES, filterMode: 'dateRange' as FilterMode, filedBy: 'Date Range' },
    { title: REPORT_TYPES.PURCHASE, description: 'Purchase analysis', icon: 'shopping-outline', color: '#F97316', type: REPORT_TYPES.PURCHASE, filterMode: 'dateRange' as FilterMode, filedBy: 'Date Range' },
    { title: REPORT_TYPES.STOCK, description: 'Inventory snapshot', icon: 'warehouse', color: '#84CC16', type: REPORT_TYPES.STOCK, filterMode: 'asOfDate' as FilterMode, filedBy: 'As of Date' },
  ], []);

  useFocusEffect(useCallback(() => { dispatch({ type: 'INC_ANIM' }); }, []));
  const onRefresh = useCallback(() => { dispatch({ type: 'SET_REFRESHING', p: true }); setTimeout(() => { dispatch({ type: 'SET_REFRESHING', p: false }); dispatch({ type: 'INC_ANIM' }); }, TIMING.REFRESH); }, []);
  const onReport = useCallback((r: ReportDefinition) => { const f = getDefaultFilter(REPORT_FILTER_MAP[r.type]); const d = GENERATORS[r.type](); dispatch({ type: 'OPEN_REPORT', p: { type: r.type, data: d, filter: f } }); }, []);
  const onFilterChange = useCallback((f: ReportFilter) => dispatch({ type: 'UPDATE_FILTER', p: f }), []);
  const onShare = useCallback(async (ct: ContactType, c: string, _m: string) => {
    dispatch({ type: 'SET_SHARE_LOADING', p: true });
    try { const r = await mockShare(state.currentReportType, ct); Alert.alert('✅', r.message); dispatch({ type: 'TOGGLE_SHARE', p: false }); }
    catch { Alert.alert('Error', 'Failed'); } finally { dispatch({ type: 'SET_SHARE_LOADING', p: false }); }
  }, [state.currentReportType]);

  const totalReports = gstReports.length + finReports.length;

  const handleBackPress = () => {
    if (nav.canGoBack()) {
      nav.goBack();
    } else {
      try { (nav as any).openDrawer?.(); } catch {}
    }
  };

  const renderHeader = () => (
    <View>
      <View style={sty.pageTitleSection}>
        <Text style={sty.pageTitle}>Reports</Text>
        <Text style={sty.pageSubtitle}>
          {totalReports} reports • {gstReports.length} GST • {finReports.length} financial
        </Text>
      </View>
    </View>
  );
   return (
    <View style={[sty.container, { paddingTop: 0}]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      <Header
       
      />

      <ScrollView
        style={sty.scroll}
        contentContainerStyle={sty.scrollInner}
        refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={onRefresh} tintColor="#6366F1" colors={['#6366F1']} />}
        showsVerticalScrollIndicator={false}
      >
        {renderHeader()}


        {/* Share to CA */}
        <TouchableOpacity style={sty.caBtn} onPress={() => dispatch({ type: 'TOGGLE_BUNDLE', p: true })} activeOpacity={0.7}>
          <View style={sty.caBtnIcon}><Ionicons name="paper-plane" size={22} color="#fff" /></View>
          <View style={sty.caBtnContent}><Text style={sty.caBtnTitle}>Share Reports to CA</Text><Text style={sty.caBtnSub}>Send multiple reports as PDF bundle</Text></View>
          <Ionicons name="chevron-forward" size={20} color="#6366F1" />
        </TouchableOpacity>

        {/* Info */}
        <View style={sty.infoBanner}><Ionicons name="information-circle" size={16} color="#6366F1" /><Text style={sty.infoT}>Each report has its own filter — Monthly, Yearly, or Date Range</Text></View>

        <SecHeader title="GST Reports" sub="Tax filing & compliance" animKey={state.animationKey} delay={0} />
        {gstReports.map((r, i) => <ReportCard key={r.type} item={r} index={i} onPress={() => onReport(r)} animKey={state.animationKey} />)}

        <SecHeader title="Financial Reports" sub="Business performance" animKey={state.animationKey} delay={gstReports.length * ANIM.CARD_DELAY} />
        {finReports.map((r, i) => <ReportCard key={r.type} item={r} index={i + gstReports.length} onPress={() => onReport(r)} animKey={state.animationKey} />)}

        <View style={{ height: 100 }} />
      </ScrollView>

      <ReportViewModal visible={state.showReportView} onClose={() => dispatch({ type: 'TOGGLE_REPORT', p: false })} reportType={state.currentReportType} reportData={state.currentReportData} filter={state.currentFilter} onShare={() => dispatch({ type: 'CLOSE_REPORT_SHARE' })} onFilterChange={onFilterChange} />
      <ShareModal visible={state.showShareModal} onClose={() => dispatch({ type: 'TOGGLE_SHARE', p: false })} reportType={state.currentReportType} loading={state.shareLoading} onShare={onShare} />
      <BundleShareModal visible={state.showBundleShareModal} onClose={() => dispatch({ type: 'TOGGLE_BUNDLE', p: false })} savedCA={state.savedCA} onSaveCA={ca => dispatch({ type: 'SAVE_CA', p: ca })} />
    </View>
  );
}

// ════════════════════════════════════════
//  REPORT VIEW STYLES
// ════════════════════════════════════════

const rs = StyleSheet.create({
  hCard: { backgroundColor: '#4F46E5', borderRadius: 16, padding: 20, marginBottom: 12, alignItems: 'center' },
  hBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, marginBottom: 8 },
  hBadgeT: { color: '#fff', fontSize: 18, fontWeight: '800' },
  hSub: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginBottom: 8 },
  hPeriod: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, gap: 6, marginBottom: 4 },
  hPeriodT: { color: '#fff', fontSize: 13, fontWeight: '600' },
  hFilter: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 4 },
  bCard: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  bRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  bL: { fontSize: 11, color: '#94A3B8', flex: 1 }, bV: { fontSize: 11, color: '#334155', fontWeight: '600', flex: 2, textAlign: 'right' },
  secBox: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 12, gap: 10 },
  secBadge: { backgroundColor: '#6366F1', width: 30, height: 30, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  secBadgeT: { color: '#fff', fontSize: 11, fontWeight: '800' }, secTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B', flex: 1 },
  subBox: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4, gap: 8 },
  subDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#6366F1' }, subTitle: { fontSize: 12, fontWeight: '600', color: '#475569', flex: 1 },
  dRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5, paddingHorizontal: 12, minHeight: 30 },
  dLabel: { fontSize: 12, color: '#64748B', flex: 1, marginRight: 8 }, dValue: { fontSize: 12, color: '#1E293B', fontWeight: '500', textAlign: 'right' }, dBold: { fontWeight: '700', color: '#1E293B' },
  tRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#F1F5F9', borderRadius: 8, marginVertical: 4 },
  tLabel: { fontSize: 13, fontWeight: '700', color: '#1E293B' }, tValue: { fontSize: 13, fontWeight: '800', color: '#4F46E5' },
  div: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 6 }, divDot: { borderStyle: 'dashed' as any, borderWidth: 1, borderColor: '#E2E8F0', height: 0, backgroundColor: 'transparent' },
  spc: { height: 6 },
  pCard: { backgroundColor: '#FAFBFF', borderRadius: 10, padding: 12, marginVertical: 4, borderLeftWidth: 3, borderLeftColor: '#6366F1' },
  pRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pIdx: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#6366F1', justifyContent: 'center', alignItems: 'center' },
  pIdxT: { color: '#fff', fontSize: 11, fontWeight: '700' }, pName: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  pGst: { fontSize: 10, color: '#94A3B8', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginTop: 1 },
  invBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF2FF', borderRadius: 8, paddingVertical: 7, paddingHorizontal: 10, marginVertical: 3, gap: 6 },
  invNo: { fontSize: 12, fontWeight: '600', color: '#4F46E5', flex: 1 }, invDate: { fontSize: 11, color: '#64748B' },
  sBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, gap: 4, marginVertical: 3, marginLeft: 12 },
  sBadgeT: { fontSize: 10, fontWeight: '600' },
  sumBox: { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 16, marginTop: 16, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  sumTitle: { fontSize: 14, fontWeight: '700', color: '#1E293B', marginBottom: 10, textAlign: 'center' },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  sumRowHL: { backgroundColor: '#EEF2FF', borderRadius: 8, paddingHorizontal: 10, marginHorizontal: -6, borderBottomWidth: 0, marginTop: 4 },
  sumL: { fontSize: 12, color: '#64748B' }, sumLHL: { color: '#4F46E5', fontWeight: '700' },
  sumV: { fontSize: 12, color: '#1E293B', fontWeight: '600' }, sumVHL: { color: '#4F46E5', fontWeight: '800', fontSize: 13 },
  noteRow: { flexDirection: 'row', paddingVertical: 3, paddingHorizontal: 16, gap: 6 },
  noteIdx: { fontSize: 11, color: '#6366F1', fontWeight: '700', minWidth: 16 }, noteT: { fontSize: 11, color: '#475569', lineHeight: 16, flex: 1 },
  endBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20, marginBottom: 12, gap: 10 },
  endLine: { height: 1, backgroundColor: '#CBD5E1', flex: 1 }, endT: { fontSize: 11, color: '#94A3B8', fontStyle: 'italic' },
});

// ════════════════════════════════════════
//  BUNDLE SHARE STYLES
// ════════════════════════════════════════

const bs = StyleSheet.create({
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  stepInd: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  progBar: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 20 },
  progDot: { height: 4, flex: 1, borderRadius: 2, backgroundColor: '#E2E8F0' }, progDotA: { backgroundColor: '#6366F1' },
  qRow: { flexDirection: 'row', gap: 8 },
  qBtn: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  qBtnT: { fontSize: 12, fontWeight: '600', color: '#1E293B', marginTop: 4 }, qBtnS: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  ptRow: { flexDirection: 'row', gap: 8 },
  ptBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  ptBtnA: { backgroundColor: '#6366F1', borderColor: '#6366F1' }, ptBtnT: { fontSize: 14, fontWeight: '600', color: '#64748B' }, ptBtnTA: { color: '#fff' },
  chkBox: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#F8FAFC', marginBottom: 6, borderWidth: 1, borderColor: '#E2E8F0', gap: 10 },
  chkBoxA: { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' },
  chk: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center' },
  chkA: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
  rDot: { width: 8, height: 8, borderRadius: 4 },
  chkLabel: { fontSize: 14, color: '#64748B', flex: 1 }, chkLabelA: { color: '#1E293B', fontWeight: '600' },
  selCount: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, backgroundColor: '#EEF2FF', borderRadius: 10, marginTop: 12 },
  selCountT: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  svRow: { flexDirection: 'row', gap: 8 },
  svBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  svBtnA: { backgroundColor: '#6366F1', borderColor: '#6366F1' }, svBtnT: { fontSize: 12, fontWeight: '600', color: '#6366F1' }, svBtnTA: { color: '#fff' },
  saveCaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }, saveCaT: { fontSize: 13, color: '#64748B' },
  cfCard: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#E2E8F0' },
  cfTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B', marginBottom: 16, textAlign: 'center' },
  cfSec: { paddingVertical: 8 }, cfL: { fontSize: 11, fontWeight: '600', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 4 },
  cfV: { fontSize: 15, fontWeight: '600', color: '#1E293B' }, cfS: { fontSize: 13, color: '#64748B', marginTop: 2 },
  cfDiv: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 8 },
  cfRRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  cfRDot: { width: 6, height: 6, borderRadius: 3 }, cfRT: { fontSize: 13, color: '#475569' },
  sendBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, backgroundColor: '#10B981' },
  sendBtnT: { fontSize: 15, fontWeight: '700', color: '#fff' },
});

// ════════════════════════════════════════
//  MAIN STYLES (renamed to sty)
// ════════════════════════════════════════

const sty = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { flex: 1 },
  scrollInner: { paddingHorizontal: 16},

  // Header row with icons
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    gap: 6,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },

  // Page title section
  pageTitleSection: { paddingTop: 8, paddingBottom: 4 },
  pageTitle: { fontSize: 24, fontWeight: '800', color: '#1E293B', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 13, color: '#64748B', marginTop: 4 },

  // CA Button
  caBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 12, marginBottom: 4, shadowColor: '#6366F1', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4, borderWidth: 1, borderColor: '#E0E7FF' },
  caBtnIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#6366F1', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  caBtnContent: { flex: 1, marginRight: 8 }, caBtnTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  caBtnSub: { fontSize: 11, color: '#94A3B8', marginTop: 2 },

  // Info Banner
  infoBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEF2FF', borderRadius: 10, padding: 12, marginTop: 8, marginBottom: 4, gap: 8 },
  infoT: { fontSize: 11, color: '#4F46E5', flex: 1 },

  // Section Header
  secHeader: { marginTop: 20, marginBottom: 10, paddingHorizontal: 2 },
  secHeaderT: { fontSize: 17, fontWeight: '700', color: '#1E293B' }, secHeaderS: { fontSize: 12, color: '#94A3B8', marginTop: 2 },

  // Report Card
  rCard: { marginBottom: 8, backgroundColor: '#fff', borderRadius: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  rCardTouch: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  rIcon: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  rCardContent: { flex: 1, marginRight: 8 }, rTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  rDesc: { fontSize: 12, color: '#94A3B8', marginTop: 1 },
  rMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 },
  rFBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }, rFBadgeT: { fontSize: 10, fontWeight: '600' },
  rFiled: { fontSize: 10, color: '#94A3B8' },
  rArrow: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },

  // Modal Common
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  mHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  mTitle: { fontSize: 18, fontWeight: '700', color: '#1E293B' }, mSub: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  closeBtn: { padding: 4 },
  mActions: { flexDirection: 'row', gap: 12, padding: 20, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' },
  cancelBtnT: { fontSize: 15, fontWeight: '600', color: '#64748B' },
  applyBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#6366F1', alignItems: 'center' },
  applyBtnT: { fontSize: 15, fontWeight: '600', color: '#fff' },

  // Filter Modal
  filterModal: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  filterContent: { padding: 20 },
  fLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 10 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  monthItem: { width: (SCREEN_WIDTH - 72) / 4, paddingVertical: 12, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  monthItemA: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
  monthItemT: { fontSize: 14, fontWeight: '500', color: '#64748B' }, monthItemTA: { color: '#fff', fontWeight: '700' },
  yearRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  yearItem: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  yearItemA: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
  yearItemT: { fontSize: 14, fontWeight: '500', color: '#64748B' }, yearItemTA: { color: '#fff', fontWeight: '700' },
  fyItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  fyItemA: { backgroundColor: '#EEF2FF', borderColor: '#6366F1' },
  fyItemT: { fontSize: 15, fontWeight: '600', color: '#1E293B', flex: 1 }, fyItemTA: { color: '#4F46E5' },
  fyItemS: { fontSize: 12, color: '#94A3B8', marginRight: 8 }, fyItemSA: { color: '#6366F1' },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  dateBtnA: { borderColor: '#6366F1', backgroundColor: '#EEF2FF' }, dateBtnT: { fontSize: 15, fontWeight: '500', color: '#1E293B' },
  datePicker: { marginTop: 10, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 10 },
  dayBtn: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginHorizontal: 3 },
  dayBtnA: { backgroundColor: '#6366F1' }, dayBtnT: { fontSize: 14, color: '#64748B' }, dayBtnTA: { color: '#fff', fontWeight: '700' },
  miniBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginHorizontal: 3, backgroundColor: '#fff' },
  miniBtnA: { backgroundColor: '#6366F1' }, miniBtnT: { fontSize: 12, color: '#64748B' }, miniBtnTA: { color: '#fff', fontWeight: '600' },
  fPreview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, backgroundColor: '#F1F5F9', borderRadius: 10, marginTop: 16 },
  fPreviewT: { fontSize: 14, fontWeight: '600', color: '#4F46E5' },

  // Share Modal
  shareModal: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  ctRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  ctBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  ctBtnA: { backgroundColor: '#6366F1', borderColor: '#6366F1' }, ctBtnT: { fontSize: 15, fontWeight: '600', color: '#6366F1' }, ctBtnTA: { color: '#fff' },
  iGroup: { marginBottom: 16 }, iLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  input: { backgroundColor: '#F8FAFC', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: '#1E293B', borderWidth: 1, borderColor: '#E2E8F0' },
  inputErr: { borderColor: '#EF4444' }, tArea: { minHeight: 80, textAlignVertical: 'top' },
  errT: { fontSize: 12, color: '#EF4444', marginTop: 6 },
  shareBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, backgroundColor: '#6366F1' },
  shareBtnT: { fontSize: 15, fontWeight: '600', color: '#fff' }, disabled: { opacity: 0.6 },

  // Report View
  rvContainer: { flex: 1, backgroundColor: '#F8FAFC' },
  rvHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: '#fff' },
  backBtn: { padding: 8, marginRight: 4 }, rvTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B' }, rvSub: { fontSize: 11, color: '#94A3B8', marginTop: 1 },
  hActBtn: { padding: 8 },
  fChip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: 16, marginTop: 8, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#EEF2FF', borderRadius: 10, gap: 6 },
  fChipT: { fontSize: 12, fontWeight: '600', color: '#4F46E5', flex: 1 },
  fChipBadge: { backgroundColor: '#6366F1', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  fChipBadgeT: { fontSize: 9, fontWeight: '700', color: '#fff' },
  rvContent: { flex: 1 }, rvContentInner: { padding: 16 },
  rvFooter: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E2E8F0', backgroundColor: '#fff' },
  expBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 10, backgroundColor: '#6366F1' },
  expBtnAlt: { backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE' },
  expBtnShare: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0' },
  expBtnT: { fontSize: 13, fontWeight: '600', color: '#fff' }, expBtnTAlt: { color: '#6366F1' }, expBtnTShare: { color: '#10B981' },
});