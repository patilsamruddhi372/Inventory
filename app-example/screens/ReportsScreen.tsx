// screens/ReportsScreen.tsx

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
  KeyboardAvoidingView,
  FlatList,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';
import type { RootStackParamList } from '../types';

type RootStackNav = NativeStackNavigationProp<RootStackParamList>;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ════════════════════════════════════════
// COLORS
// ════════════════════════════════════════
const COLORS = {
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
  primaryDark: '#4338CA',
  success: '#10B981',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  pink: '#EC4899',
  teal: '#14B8A6',
  blue: '#3B82F6',
  orange: '#F97316',
  green: '#84CC16',
  text: '#1E293B',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
} as const;

// ════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════
const ANIM = { CARD_DELAY: 80, SECTION_DUR: 500, SLIDE_INIT: 300, FADE_DUR: 400, TENSION: 50, FRICTION: 8 } as const;
const TIMING = { REFRESH: 1500, EXPORT: 2000, SHARE: 2000 } as const;

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'] as const;
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] as const;
const FINANCIAL_YEARS = (() => { const c = new Date().getFullYear(); return Array.from({ length: 5 }, (_, i) => `${c-3+i}-${(c-2+i).toString().slice(2)}`); })();

const REPORT_TYPES = {
  GSTR1:'GSTR-1', GSTR2A:'GSTR-2A', GSTR2B:'GSTR-2B', GSTR3B:'GSTR-3B',
  GSTR9:'GSTR-9', GSTR9C:'GSTR-9C',
  PL:'P&L', SALES:'Sales', PURCHASE:'Purchase', STOCK:'Stock',
} as const;
type ReportType = (typeof REPORT_TYPES)[keyof typeof REPORT_TYPES];
type FilterMode = 'monthly'|'yearly'|'dateRange'|'asOfDate';
type ContactType = 'email'|'mobile';
type QuickFilter = 'thisWeek'|'thisMonth'|'lastMonth'|'thisQuarter'|'thisYear'|'custom';

// ════════════════════════════════════════
// FILTER TYPES
// ════════════════════════════════════════
interface MonthlyFilter { mode:'monthly'; month:number; year:number }
interface YearlyFilter { mode:'yearly'; financialYear:string }
interface DateRangeFilter { mode:'dateRange'; from:Date; to:Date }
interface AsOfDateFilter { mode:'asOfDate'; date:Date }
type ReportFilter = MonthlyFilter|YearlyFilter|DateRangeFilter|AsOfDateFilter;

const REPORT_FILTER_MAP: Record<ReportType, FilterMode> = {
  [REPORT_TYPES.GSTR1]:'monthly', [REPORT_TYPES.GSTR2A]:'monthly',
  [REPORT_TYPES.GSTR2B]:'monthly', [REPORT_TYPES.GSTR3B]:'monthly',
  [REPORT_TYPES.GSTR9]:'yearly', [REPORT_TYPES.GSTR9C]:'yearly',
  [REPORT_TYPES.PL]:'dateRange', [REPORT_TYPES.SALES]:'dateRange',
  [REPORT_TYPES.PURCHASE]:'dateRange', [REPORT_TYPES.STOCK]:'asOfDate',
};
const FILTER_LABELS: Record<FilterMode,string> = { monthly:'Month & Year', yearly:'Financial Year', dateRange:'Date Range', asOfDate:'As of Date' };

const getDefaultFilter = (mode: FilterMode): ReportFilter => {
  const now = new Date();
  switch(mode) {
    case 'monthly': return { mode:'monthly', month:now.getMonth(), year:now.getFullYear() };
    case 'yearly': { const fy = now.getMonth()>=3?`${now.getFullYear()}-${(now.getFullYear()+1).toString().slice(2)}`:`${now.getFullYear()-1}-${now.getFullYear().toString().slice(2)}`; return { mode:'yearly', financialYear:fy }; }
    case 'dateRange': return { mode:'dateRange', from:new Date(now.getFullYear(),now.getMonth(),1), to:now };
    case 'asOfDate': return { mode:'asOfDate', date:now };
  }
};
const getFilterText = (f: ReportFilter): string => {
  switch(f.mode) {
    case 'monthly': return `${MONTHS_FULL[f.month]} ${f.year}`;
    case 'yearly': return `FY ${f.financialYear}`;
    case 'dateRange': return `${f.from.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})} — ${f.to.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}`;
    case 'asOfDate': return `As of ${f.date.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}`;
  }
};

// Quick filter helpers
const getQuickFilterRange = (qf: QuickFilter): { from: Date; to: Date } => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  switch(qf) {
    case 'thisWeek': {
      const day = today.getDay();
      const from = new Date(today); from.setDate(today.getDate() - day);
      return { from, to: now };
    }
    case 'thisMonth': return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
    case 'lastMonth': {
      const from = new Date(now.getFullYear(), now.getMonth()-1, 1);
      const to = new Date(now.getFullYear(), now.getMonth(), 0);
      return { from, to };
    }
    case 'thisQuarter': {
      const q = Math.floor(now.getMonth()/3);
      return { from: new Date(now.getFullYear(), q*3, 1), to: now };
    }
    case 'thisYear': return { from: new Date(now.getFullYear(), 0, 1), to: now };
    default: return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
  }
};

// ════════════════════════════════════════
// BUSINESS & CA TYPES
// ════════════════════════════════════════
const BUSINESS = { gstin:'27AABCT1234R1ZM', legalName:'TechVista Solutions Pvt Ltd', tradeName:'TechVista', state:'Maharashtra', stateCode:'27' };
interface CADetails { name:string; firmName:string; email:string; mobile:string; membershipNo:string }
const DEFAULT_CA: CADetails = { name:'', firmName:'', email:'', mobile:'', membershipNo:'' };

// GST Filing Status Types
type FilingStatus = 'filed'|'pending'|'overdue'|'not_applicable';
interface GSTFilingMonth { month: string; year: number; gstr1: FilingStatus; gstr3b: FilingStatus; gstr2b: FilingStatus; dueDate: string; filedDate?: string }

// Download History
interface DownloadRecord {
  id: string; reportType: ReportType; period: string; format: 'PDF'|'Excel';
  downloadedAt: Date; fileSize: string; fileName: string;
}

// Bookmark
interface BookmarkedReport {
  id: string; reportType: ReportType; title: string; description: string;
  icon: string; color: string; filterMode: FilterMode; filedBy: string;
  bookmarkedAt: Date;
}

// Report Schedule
interface ReportSchedule {
  id: string; reportType: ReportType; frequency: 'daily'|'weekly'|'monthly';
  dayOfWeek?: number; dayOfMonth?: number; time: string;
  recipients: string[]; format: 'PDF'|'Excel'|'Both'; isActive: boolean;
  lastSent?: Date; nextSend: Date;
}

// Comparison Data
interface ComparisonData {
  current: { label: string; value: number; growth?: number };
  previous: { label: string; value: number };
  percentChange: number;
  isPositive: boolean;
}

// ════════════════════════════════════════
// DATA TYPES (same as before)
// ════════════════════════════════════════
interface TaxBreakdown { cgst:number; sgst:number; igst:number; cess:number }
interface Invoice { invoiceNo:string; date:string; value:number; taxableValue:number; rate:number; cgst:number; sgst:number; igst:number; cess:number; pos:string; reverseCharge:boolean; invoiceType:string }
interface B2BParty { gstin:string; partyName:string; invoices:Invoice[] }
interface CDNEntry { noteNo:string; noteDate:string; noteType:'Credit'|'Debit'; originalInvoiceNo:string; originalInvoiceDate:string; gstin:string; partyName:string; reason:string; taxableValue:number; cgst:number; sgst:number; igst:number }
interface HSNEntry { hsnCode:string; description:string; uqc:string; qty:number; rate:number; taxableValue:number; cgst:number; sgst:number; igst:number; cess:number; totalValue:number }
interface NilRatedSupply { description:string; nilRated:number; exempted:number; nonGST:number }

interface GSTR1Data { table4_b2b:B2BParty[]; table5_b2cLarge:Array<{pos:string;rate:number;taxableValue:number;igst:number}>; table7_b2cSmall:Array<{pos:string;supplyType:string;rate:number;taxableValue:number;cgst:number;sgst:number}>; table8_nilRated:NilRatedSupply[]; table9_cdn:CDNEntry[]; table12_hsn:HSNEntry[]; table13_documents:Array<{documentType:string;netIssued:number}>; summary:{totalTaxableValue:number;totalCGST:number;totalSGST:number;totalIGST:number;totalCess:number;totalInvoiceValue:number} }
interface GSTR3BData { table3_1:{outwardTaxable:{taxable:number;igst:number;cgst:number;sgst:number};outwardZeroRated:{taxable:number};inwardReverseCharge:{taxable:number;cgst:number;sgst:number};nonGSTOutward:{taxable:number}}; table4:{itcAvailable:{importGoods:TaxBreakdown;inwardReverseCharge:TaxBreakdown;allOtherITC:TaxBreakdown};netITC:TaxBreakdown;ineligibleITC:{asPerSection17_5:TaxBreakdown}}; table5:{interState:NilRatedSupply;intraState:NilRatedSupply}; table6_1:{taxPayable:TaxBreakdown;paidThroughITC:TaxBreakdown;paidThroughCash:TaxBreakdown;taxStillDue:TaxBreakdown} }
interface GSTR2AData { b2b:Array<{gstin:string;supplierName:string;filingStatus:'Filed'|'Not Filed';invoices:Array<{invoiceNo:string;date:string;taxableValue:number;cgst:number;sgst:number;igst:number;itcAvailable:'Yes'|'No'}>}>; importGoods:Array<{billOfEntry:string;date:string;taxableValue:number;igst:number}>; summary:{totalITC_CGST:number;totalITC_SGST:number;totalITC_IGST:number;totalITC_Cess:number} }
interface GSTR2BData { partA_itcAvailable:{b2b:Array<{gstin:string;supplierName:string;invoiceCount:number;taxableValue:number;cgst:number;sgst:number;igst:number}>}; partB_itcNotAvailable:{b2b:Array<{gstin:string;supplierName:string;reason:string;taxableValue:number;igst:number}>}; summary:{totalITCAvailable:{cgst:number;sgst:number;igst:number;total:number};totalITCNotAvailable:{total:number};netITC:{cgst:number;sgst:number;igst:number;total:number}} }
interface GSTR9Data { partII:{outwardSupplies:{b2b:number;b2c:number;exports:number;advances:number};totalTurnover:number}; partIII:{itcAvailed:{totalITC:TaxBreakdown};itcReversed:{totalReversed:TaxBreakdown};netITC:TaxBreakdown}; partIV:{taxPaid:{throughCash:TaxBreakdown;throughITC:TaxBreakdown};interestPaid:number;lateFeePaid:number}; filingStatus:string; dueDate:string; financialYear:string }
interface GSTR9CData { partA:{turnoverReconciliation:{turnoverPerAuditedAccounts:number;unbilledRevenue:number;advancesReceived:number;creditNotesPerAccounts:number;tradeDiscounts:number;otherAdjustments:number;adjustedTurnover:number;turnoverAsPerGSTReturns:number;unreconciled:number};taxReconciliation:{taxPayablePerAccounts:TaxBreakdown;taxPayablePerReturns:TaxBreakdown;unreconciled:TaxBreakdown}}; partB:{auditorName:string;firmName:string;dateOfReport:string;recommendations:string[]}; additionalLiability:{taxPayable:TaxBreakdown;interestPayable:number;totalAdditionalLiability:number} }
interface PLStatement { revenue:{salesRevenue:number;serviceRevenue:number;otherRevenue:number;totalRevenue:number}; costOfGoodsSold:{openingStock:number;purchases:number;directExpenses:number;closingStock:number;totalCOGS:number}; grossProfit:number; operatingExpenses:{salaries:number;rent:number;utilities:number;marketing:number;depreciation:number;otherExpenses:number;totalExpenses:number}; operatingProfit:number; otherIncome:number; ebitda:number; interest:number; taxes:number; netProfit:number; profitMargin:number }
interface SalesReport { totalSales:number; numberOfInvoices:number; averageInvoiceValue:number; topCustomers:Array<{name:string;amount:number;percentage:number}>; paymentStatus:{paid:number;pending:number;overdue:number}; monthlyTrend:Array<{month:string;sales:number;growth:number}> }
interface PurchaseReport { totalPurchases:number; numberOfBills:number; topSuppliers:Array<{name:string;amount:number;percentage:number}>; categoryWise:Array<{category:string;amount:number;percentage:number}>; paymentStatus:{paid:number;pending:number;overdue:number} }
interface StockReport { totalItems:number; totalValue:number; stockMovement:{openingStock:number;stockIn:number;stockOut:number;closingStock:number}; categoryWise:Array<{category:string;items:number;value:number;percentage:number}>; stockStatus:{inStock:number;lowStock:number;outOfStock:number}; topMovingItems:Array<{name:string;turnover:number;quantity:number}>; slowMovingItems:Array<{name:string;daysInStock:number;quantity:number}> }
type ReportData = GSTR1Data|GSTR2AData|GSTR2BData|GSTR3BData|GSTR9Data|GSTR9CData|PLStatement|SalesReport|PurchaseReport|StockReport;

interface ReportDefinition { title:string; description:string; icon:string; color:string; type:ReportType; filterMode:FilterMode; filedBy:string }

// ════════════════════════════════════════
// MOCK DATA
// ════════════════════════════════════════
const MOCK_GST_FILING: GSTFilingMonth[] = [
  { month:'November', year:2024, gstr1:'filed', gstr3b:'filed', gstr2b:'filed', dueDate:'11 Dec 2024', filedDate:'10 Dec 2024' },
  { month:'October', year:2024, gstr1:'filed', gstr3b:'filed', gstr2b:'filed', dueDate:'11 Nov 2024', filedDate:'09 Nov 2024' },
  { month:'September', year:2024, gstr1:'filed', gstr3b:'pending', gstr2b:'filed', dueDate:'20 Oct 2024' },
  { month:'August', year:2024, gstr1:'filed', gstr3b:'filed', gstr2b:'filed', dueDate:'11 Sep 2024', filedDate:'10 Sep 2024' },
  { month:'July', year:2024, gstr1:'overdue', gstr3b:'overdue', gstr2b:'filed', dueDate:'11 Aug 2024' },
  { month:'June', year:2024, gstr1:'filed', gstr3b:'filed', gstr2b:'filed', dueDate:'11 Jul 2024', filedDate:'08 Jul 2024' },
];

const MOCK_DOWNLOAD_HISTORY: DownloadRecord[] = [
  { id:'d1', reportType:REPORT_TYPES.GSTR1, period:'November 2024', format:'PDF', downloadedAt:new Date('2024-12-01'), fileSize:'245 KB', fileName:'GSTR1_November_2024.pdf' },
  { id:'d2', reportType:REPORT_TYPES.SALES, period:'Oct 2024 — Nov 2024', format:'Excel', downloadedAt:new Date('2024-11-30'), fileSize:'128 KB', fileName:'Sales_Report_Nov2024.xlsx' },
  { id:'d3', reportType:REPORT_TYPES.GSTR3B, period:'October 2024', format:'PDF', downloadedAt:new Date('2024-11-10'), fileSize:'89 KB', fileName:'GSTR3B_October_2024.pdf' },
  { id:'d4', reportType:REPORT_TYPES.PL, period:'Apr 2024 — Oct 2024', format:'PDF', downloadedAt:new Date('2024-11-01'), fileSize:'312 KB', fileName:'PL_Statement_Q2_2024.pdf' },
  { id:'d5', reportType:REPORT_TYPES.STOCK, period:'As of 30 Oct 2024', format:'Excel', downloadedAt:new Date('2024-10-31'), fileSize:'156 KB', fileName:'Stock_Report_Oct2024.xlsx' },
];

const MOCK_SCHEDULES: ReportSchedule[] = [
  { id:'s1', reportType:REPORT_TYPES.SALES, frequency:'weekly', dayOfWeek:1, time:'09:00', recipients:['manager@company.com'], format:'PDF', isActive:true, nextSend:new Date('2024-12-09') },
  { id:'s2', reportType:REPORT_TYPES.GSTR3B, frequency:'monthly', dayOfMonth:5, time:'10:00', recipients:['ca@firm.com','owner@company.com'], format:'Both', isActive:true, nextSend:new Date('2024-12-05') },
];

const MOCK_COMPARISON: ComparisonData[] = [
  { current:{ label:'Nov 2024', value:892000, growth:12.4 }, previous:{ label:'Oct 2024', value:793000 }, percentChange:12.4, isPositive:true },
  { current:{ label:'Nov 2024', value:76500, growth:-5.2 }, previous:{ label:'Oct 2024', value:80700 }, percentChange:-5.2, isPositive:false },
];

// ════════════════════════════════════════
// UTILITIES
// ════════════════════════════════════════
const fc = (v:number) => `₹${v.toLocaleString('en-IN')}`;
const fcShort = (v:number) => { if(v>=10000000) return `₹${(v/10000000).toFixed(1)}Cr`; if(v>=100000) return `₹${(v/100000).toFixed(1)}L`; if(v>=1000) return `₹${(v/1000).toFixed(1)}K`; return `₹${v.toLocaleString('en-IN')}`; };
const getDaysInMonth = (m:number,y:number) => new Date(y,m+1,0).getDate();
const daysBetween = (a:Date,b:Date) => Math.ceil((b.getTime()-a.getTime())/86400000);
const formatDateFull = (d:Date) => d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
const isValidEmail = (e:string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const isValidMobile = (m:string) => /^\d{10}$/.test(m);
const sanitizeMobile = (t:string) => t.replace(/[^0-9]/g,'').slice(0,10);
const sanitizeFileName = (n:string) => n.replace(/[^a-zA-Z0-9-_]/g,'_');

// Mock generators (same as before)
const genGSTR1 = (): GSTR1Data => ({ table4_b2b:[{ gstin:'27AABCU9603R1ZM', partyName:'ABC Traders Pvt Ltd', invoices:[{ invoiceNo:'INV-2024-001', date:'15-01-2024', value:118000, taxableValue:100000, rate:18, cgst:9000, sgst:9000, igst:0, cess:0, pos:'27-Maharashtra', reverseCharge:false, invoiceType:'Regular' }] }], table5_b2cLarge:[{pos:'24-Gujarat',rate:18,taxableValue:150000,igst:27000}], table7_b2cSmall:[{pos:'27-Maharashtra',supplyType:'Intra-State',rate:18,taxableValue:45000,cgst:4050,sgst:4050}], table8_nilRated:[{description:'Intra-State',nilRated:15000,exempted:8000,nonGST:5000}], table9_cdn:[{noteNo:'CN-2024-001',noteDate:'28-01-2024',noteType:'Credit',originalInvoiceNo:'INV-2024-001',originalInvoiceDate:'15-01-2024',gstin:'27AABCU9603R1ZM',partyName:'ABC Traders',reason:'Post-sale discount',taxableValue:10000,cgst:900,sgst:900,igst:0}], table12_hsn:[{hsnCode:'8471',description:'Computers & laptops',uqc:'NOS',qty:50,rate:18,taxableValue:3601694,cgst:324152,sgst:324152,igst:36000,cess:0,totalValue:4285998}], table13_documents:[{documentType:'Invoices',netIssued:23}], summary:{totalTaxableValue:850000,totalCGST:76500,totalSGST:76500,totalIGST:117600,totalCess:0,totalInvoiceValue:1120600} });
const genGSTR3B = (): GSTR3BData => ({ table3_1:{outwardTaxable:{taxable:850000,igst:72600,cgst:49530,sgst:49530},outwardZeroRated:{taxable:180000},inwardReverseCharge:{taxable:25000,cgst:2250,sgst:2250},nonGSTOutward:{taxable:5000}}, table4:{itcAvailable:{importGoods:{cgst:0,sgst:0,igst:81000,cess:0},inwardReverseCharge:{cgst:2250,sgst:2250,igst:0,cess:0},allOtherITC:{cgst:38700,sgst:38700,igst:0,cess:0}},netITC:{cgst:40950,sgst:40950,igst:81000,cess:0},ineligibleITC:{asPerSection17_5:{cgst:1200,sgst:1200,igst:0,cess:0}}}, table5:{interState:{description:'Inter-State',nilRated:0,exempted:3000,nonGST:0},intraState:{description:'Intra-State',nilRated:15000,exempted:8000,nonGST:5000}}, table6_1:{taxPayable:{cgst:51780,sgst:51780,igst:72600,cess:0},paidThroughITC:{cgst:40950,sgst:40950,igst:72600,cess:0},paidThroughCash:{cgst:10830,sgst:10830,igst:0,cess:0},taxStillDue:{cgst:0,sgst:0,igst:0,cess:0}} });
const genGSTR2A = (): GSTR2AData => ({ b2b:[{gstin:'27AAACR5055K1ZK',supplierName:'Dell India Pvt Ltd',filingStatus:'Filed',invoices:[{invoiceNo:'DL-INV-89012',date:'05-01-2024',taxableValue:300000,cgst:27000,sgst:27000,igst:0,itcAvailable:'Yes'}]}], importGoods:[{billOfEntry:'BOE-2024-001234',date:'08-01-2024',taxableValue:450000,igst:81000}], summary:{totalITC_CGST:37350,totalITC_SGST:37350,totalITC_IGST:93600,totalITC_Cess:0} });
const genGSTR2B = (): GSTR2BData => ({ partA_itcAvailable:{b2b:[{gstin:'27AAACR5055K1ZK',supplierName:'Dell India Pvt Ltd',invoiceCount:2,taxableValue:350000,cgst:31500,sgst:31500,igst:0}]}, partB_itcNotAvailable:{b2b:[{gstin:'29AAHCT4321Q1ZW',supplierName:'Tech Distributors',reason:'Return not filed',taxableValue:70000,igst:12600}]}, summary:{totalITCAvailable:{cgst:39600,sgst:39600,igst:81000,total:160200},totalITCNotAvailable:{total:12600},netITC:{cgst:39600,sgst:39600,igst:68400,total:147600}} });
const genGSTR9 = (): GSTR9Data => ({ partII:{outwardSupplies:{b2b:5100000,b2c:1020000,exports:2580000,advances:300000},totalTurnover:9150000}, partIII:{itcAvailed:{totalITC:{cgst:245700,sgst:245700,igst:486000,cess:0}},itcReversed:{totalReversed:{cgst:7200,sgst:7200,igst:0,cess:0}},netITC:{cgst:238500,sgst:238500,igst:486000,cess:0}}, partIV:{taxPaid:{throughCash:{cgst:64980,sgst:64980,igst:0,cess:0},throughITC:{cgst:238500,sgst:238500,igst:486000,cess:0}},interestPaid:0,lateFeePaid:0}, filingStatus:'Not Filed', dueDate:'31-12-2024', financialYear:'2023-24' });
const genGSTR9C = (): GSTR9CData => ({ partA:{turnoverReconciliation:{turnoverPerAuditedAccounts:9500000,unbilledRevenue:120000,advancesReceived:300000,creditNotesPerAccounts:-85000,tradeDiscounts:-45000,otherAdjustments:-15000,adjustedTurnover:9775000,turnoverAsPerGSTReturns:9150000,unreconciled:625000},taxReconciliation:{taxPayablePerAccounts:{cgst:312000,sgst:312000,igst:495000,cess:0},taxPayablePerReturns:{cgst:303480,sgst:303480,igst:486000,cess:0},unreconciled:{cgst:8520,sgst:8520,igst:9000,cess:0}}}, partB:{auditorName:'CA Rajesh Kumar',firmName:'Sharma & Associates',dateOfReport:'15-09-2024',recommendations:['Reconcile ₹6,25,000 turnover gap','File DRC-03 for ₹26,040 extra tax']}, additionalLiability:{taxPayable:{cgst:8520,sgst:8520,igst:9000,cess:0},interestPayable:2340,totalAdditionalLiability:28380} });
const genPL = (): PLStatement => ({ revenue:{salesRevenue:892000,serviceRevenue:50000,otherRevenue:8000,totalRevenue:950000}, costOfGoodsSold:{openingStock:120000,purchases:456000,directExpenses:15000,closingStock:150000,totalCOGS:441000}, grossProfit:509000, operatingExpenses:{salaries:80000,rent:25000,utilities:8000,marketing:10000,depreciation:5000,otherExpenses:12000,totalExpenses:140000}, operatingProfit:369000, otherIncome:5000, ebitda:374000, interest:0, taxes:93500, netProfit:280500, profitMargin:29.5 });
const genSales = (): SalesReport => ({ totalSales:892000, numberOfInvoices:145, averageInvoiceValue:6152, topCustomers:[{name:'ABC Traders',amount:250000,percentage:28},{name:'XYZ Enterprises',amount:180000,percentage:20},{name:'Global Industries',amount:150000,percentage:17}], paymentStatus:{paid:650000,pending:180000,overdue:62000}, monthlyTrend:[{month:'Jan',sales:125000,growth:0},{month:'Feb',sales:145000,growth:16},{month:'Mar',sales:168000,growth:15.9}] });
const genPurchase = (): PurchaseReport => ({ totalPurchases:456000, numberOfBills:78, topSuppliers:[{name:'Dell India',amount:150000,percentage:33},{name:'Logitech India',amount:80000,percentage:18}], categoryWise:[{category:'Electronics',amount:250000,percentage:55},{category:'Accessories',amount:156000,percentage:34}], paymentStatus:{paid:380000,pending:56000,overdue:20000} });
const genStock = (): StockReport => ({ totalItems:7, totalValue:3250000, stockMovement:{openingStock:2800000,stockIn:1200000,stockOut:750000,closingStock:3250000}, categoryWise:[{category:'Electronics',items:2,value:2200000,percentage:68},{category:'Accessories',items:4,value:980000,percentage:30}], stockStatus:{inStock:5,lowStock:1,outOfStock:1}, topMovingItems:[{name:'Wireless Mouse',turnover:12.5,quantity:45}], slowMovingItems:[{name:'Monitor Stand',daysInStock:45,quantity:30}] });

const GENERATORS: Record<ReportType, ()=>ReportData> = {
  [REPORT_TYPES.GSTR1]:genGSTR1, [REPORT_TYPES.GSTR2A]:genGSTR2A,
  [REPORT_TYPES.GSTR2B]:genGSTR2B, [REPORT_TYPES.GSTR3B]:genGSTR3B,
  [REPORT_TYPES.GSTR9]:genGSTR9, [REPORT_TYPES.GSTR9C]:genGSTR9C,
  [REPORT_TYPES.PL]:genPL, [REPORT_TYPES.SALES]:genSales,
  [REPORT_TYPES.PURCHASE]:genPurchase, [REPORT_TYPES.STOCK]:genStock,
};

// ════════════════════════════════════════
// STATE REDUCER
// ════════════════════════════════════════
interface ScreenState {
  refreshing:boolean; showShareModal:boolean; showReportView:boolean;
  currentReportType:ReportType|''; currentReportData:ReportData|null;
  currentFilter:ReportFilter|null; shareLoading:boolean; animationKey:number;
  showBundleShareModal:boolean; savedCA:CADetails;
  bookmarks:BookmarkedReport[]; downloadHistory:DownloadRecord[];
  schedules:ReportSchedule[]; showGSTDashboard:boolean;
  showDownloadHistory:boolean; showScheduleModal:boolean;
  showComparisonModal:boolean;
}
type ScreenAction =
  | {type:'SET_REFRESHING';p:boolean} | {type:'TOGGLE_SHARE';p:boolean}
  | {type:'TOGGLE_REPORT';p:boolean} | {type:'SET_SHARE_LOADING';p:boolean}
  | {type:'INC_ANIM'} | {type:'OPEN_REPORT';p:{type:ReportType;data:ReportData;filter:ReportFilter}}
  | {type:'UPDATE_FILTER';p:ReportFilter} | {type:'CLOSE_REPORT_SHARE'}
  | {type:'TOGGLE_BUNDLE';p:boolean} | {type:'SAVE_CA';p:CADetails}
  | {type:'TOGGLE_BOOKMARK';p:ReportDefinition}
  | {type:'ADD_DOWNLOAD';p:DownloadRecord}
  | {type:'TOGGLE_GST_DASHBOARD';p:boolean}
  | {type:'TOGGLE_DOWNLOAD_HISTORY';p:boolean}
  | {type:'TOGGLE_SCHEDULE';p:boolean}
  | {type:'TOGGLE_COMPARISON';p:boolean}
  | {type:'UPDATE_SCHEDULE';p:ReportSchedule};

const initState: ScreenState = {
  refreshing:false, showShareModal:false, showReportView:false,
  currentReportType:'', currentReportData:null, currentFilter:null,
  shareLoading:false, animationKey:0, showBundleShareModal:false, savedCA:DEFAULT_CA,
  bookmarks:[], downloadHistory:MOCK_DOWNLOAD_HISTORY,
  schedules:MOCK_SCHEDULES, showGSTDashboard:false,
  showDownloadHistory:false, showScheduleModal:false, showComparisonModal:false,
};

function reducer(s:ScreenState, a:ScreenAction): ScreenState {
  switch(a.type) {
    case 'SET_REFRESHING': return {...s, refreshing:a.p};
    case 'TOGGLE_SHARE': return {...s, showShareModal:a.p};
    case 'TOGGLE_REPORT': return {...s, showReportView:a.p};
    case 'SET_SHARE_LOADING': return {...s, shareLoading:a.p};
    case 'INC_ANIM': return {...s, animationKey:s.animationKey+1};
    case 'OPEN_REPORT': return {...s, currentReportType:a.p.type, currentReportData:a.p.data, currentFilter:a.p.filter, showReportView:true};
    case 'UPDATE_FILTER': return {...s, currentFilter:a.p};
    case 'CLOSE_REPORT_SHARE': return {...s, showReportView:false, showShareModal:true};
    case 'TOGGLE_BUNDLE': return {...s, showBundleShareModal:a.p};
    case 'SAVE_CA': return {...s, savedCA:a.p};
    case 'TOGGLE_BOOKMARK': {
      const already = s.bookmarks.find(b=>b.reportType===a.p.type);
      if(already) return {...s, bookmarks:s.bookmarks.filter(b=>b.reportType!==a.p.type)};
      const nb: BookmarkedReport = { id:Date.now().toString(), reportType:a.p.type, title:a.p.title, description:a.p.description, icon:a.p.icon, color:a.p.color, filterMode:a.p.filterMode, filedBy:a.p.filedBy, bookmarkedAt:new Date() };
      return {...s, bookmarks:[...s.bookmarks, nb]};
    }
    case 'ADD_DOWNLOAD': return {...s, downloadHistory:[a.p, ...s.downloadHistory].slice(0,20)};
    case 'TOGGLE_GST_DASHBOARD': return {...s, showGSTDashboard:a.p};
    case 'TOGGLE_DOWNLOAD_HISTORY': return {...s, showDownloadHistory:a.p};
    case 'TOGGLE_SCHEDULE': return {...s, showScheduleModal:a.p};
    case 'TOGGLE_COMPARISON': return {...s, showComparisonModal:a.p};
    case 'UPDATE_SCHEDULE': return {...s, schedules:s.schedules.map(sc=>sc.id===a.p.id?a.p:sc)};
    default: return s;
  }
}

// ════════════════════════════════════════
// MINI BAR CHART COMPONENT
// ════════════════════════════════════════
const MiniBarChart: React.FC<{
  data: Array<{label:string; value:number; color?:string}>;
  height?: number; showValues?: boolean; title?: string;
}> = React.memo(({ data, height=100, showValues=true, title }) => {
  const maxVal = Math.max(...data.map(d=>d.value), 1);
  const barWidth = Math.max((SCREEN_WIDTH - 80) / data.length - 6, 20);

  return (
    <View style={chart.container}>
      {title && <Text style={chart.title}>{title}</Text>}
      <View style={[chart.barsRow, {height}]}>
        {data.map((d, i) => {
          const barH = Math.max((d.value/maxVal)*(height-24), 2);
          const color = d.color || COLORS.primary;
          return (
            <View key={i} style={chart.barCol}>
              {showValues && <Text style={chart.barVal}>{fcShort(d.value)}</Text>}
              <View style={[chart.bar, {height:barH, backgroundColor:color, width:barWidth}]} />
              <Text style={chart.barLabel} numberOfLines={1}>{d.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
});

// ════════════════════════════════════════
// MINI PIE/DONUT CHART (simplified SVG-free)
// ════════════════════════════════════════
const MiniPieChart: React.FC<{
  data: Array<{label:string;value:number;color:string}>;
  title?: string; size?: number;
}> = React.memo(({ data, title, size=80 }) => {
  const total = data.reduce((s,d)=>s+d.value,0)||1;
  // Render as horizontal stacked bar (SVG-free)
  return (
    <View style={chart.pieContainer}>
      {title && <Text style={chart.title}>{title}</Text>}
      <View style={[chart.stackBar, {height:14}]}>
        {data.map((d,i) => (
          <View key={i} style={[chart.stackSegment, {flex:d.value/total, backgroundColor:d.color}]} />
        ))}
      </View>
      <View style={chart.pieLegend}>
        {data.map((d,i) => (
          <View key={i} style={chart.pieLegendItem}>
            <View style={[chart.pieLegendDot, {backgroundColor:d.color}]} />
            <Text style={chart.pieLegendLabel}>{d.label}</Text>
            <Text style={chart.pieLegendVal}>{((d.value/total)*100).toFixed(0)}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
});

// ════════════════════════════════════════
// TREND LINE CHART (simplified)
// ════════════════════════════════════════
const MiniTrendChart: React.FC<{
  data: Array<{label:string;value:number;value2?:number}>;
  color?: string; color2?: string; title?: string; height?: number;
  labels?: [string, string];
}> = React.memo(({ data, color=COLORS.primary, color2=COLORS.success, title, height=80, labels }) => {
  const maxVal = Math.max(...data.flatMap(d=>[d.value,d.value2||0]),1);
  const w = (SCREEN_WIDTH-64) / (data.length-1||1);

  const pts = data.map((d,i) => ({x:i*w, y:height-(d.value/maxVal)*(height-16)}));
  const pts2 = data.map((d,i) => ({x:i*w, y:height-((d.value2||0)/maxVal)*(height-16)}));

  return (
    <View style={chart.container}>
      {title && <Text style={chart.title}>{title}</Text>}
      <View style={{height, position:'relative'}}>
        {/* Grid lines */}
        {[0,0.5,1].map(p => (
          <View key={p} style={[chart.gridLine, {bottom:p*(height-16)}]} />
        ))}
        {/* Data points connected visually */}
        {data.map((d,i) => (
          <View key={i} style={[chart.trendDot, {left:i*w-5, bottom:height-(pts[i].y)-5, backgroundColor:color}]} />
        ))}
        {data.map((d,i) => d.value2!==undefined && (
          <View key={`2-${i}`} style={[chart.trendDot, {left:i*w-5, bottom:height-(pts2[i].y)-5, backgroundColor:color2, width:8, height:8, borderRadius:4}]} />
        ))}
      </View>
      {/* X labels */}
      <View style={{flexDirection:'row', justifyContent:'space-between', marginTop:4}}>
        {data.map((d,i) => <Text key={i} style={chart.barLabel}>{d.label}</Text>)}
      </View>
      {/* Legend */}
      {labels && (
        <View style={{flexDirection:'row', gap:16, marginTop:8, justifyContent:'center'}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
            <View style={{width:10,height:3,backgroundColor:color,borderRadius:2}} />
            <Text style={chart.barLabel}>{labels[0]}</Text>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
            <View style={{width:10,height:3,backgroundColor:color2,borderRadius:2}} />
            <Text style={chart.barLabel}>{labels[1]}</Text>
          </View>
        </View>
      )}
    </View>
  );
});

// ════════════════════════════════════════
// COMPARISON CARD
// ════════════════════════════════════════
const ComparisonCard: React.FC<{
  title: string; current:{label:string;value:number}; previous:{label:string;value:number};
  color?: string; onDrillDown?: () => void;
}> = React.memo(({title, current, previous, color=COLORS.primary, onDrillDown}) => {
  const change = previous.value>0?((current.value-previous.value)/previous.value)*100:0;
  const isUp = change>=0;
  return (
    <TouchableOpacity style={comp.card} onPress={onDrillDown} activeOpacity={0.8}>
      <Text style={comp.title}>{title}</Text>
      <View style={comp.row}>
        <View style={comp.col}>
          <Text style={comp.periodLabel}>{current.label}</Text>
          <Text style={[comp.value, {color}]}>{fcShort(current.value)}</Text>
        </View>
        <View style={comp.vsBox}>
          <Text style={comp.vs}>VS</Text>
        </View>
        <View style={comp.col}>
          <Text style={comp.periodLabel}>{previous.label}</Text>
          <Text style={comp.value}>{fcShort(previous.value)}</Text>
        </View>
      </View>
      <View style={[comp.changeBadge, {backgroundColor:isUp?COLORS.successLight:COLORS.errorLight}]}>
        <Ionicons name={isUp?'trending-up':'trending-down'} size={13} color={isUp?COLORS.success:COLORS.error} />
        <Text style={[comp.changeText, {color:isUp?COLORS.success:COLORS.error}]}>
          {isUp?'+':''}{change.toFixed(1)}% vs previous period
        </Text>
      </View>
      {onDrillDown && (
        <View style={comp.drillRow}>
          <Ionicons name="analytics-outline" size={12} color={COLORS.primary} />
          <Text style={comp.drillText}>Tap to drill down</Text>
        </View>
      )}
    </TouchableOpacity>
  );
});

// ════════════════════════════════════════
// GST FILING STATUS DASHBOARD
// ════════════════════════════════════════
const GSTFilingDashboard: React.FC<{
  visible:boolean; onClose:()=>void;
  data:GSTFilingMonth[];
}> = React.memo(({visible,onClose,data}) => {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(()=>{
    if(visible){
      Animated.parallel([
        Animated.spring(slideAnim,{toValue:0,tension:50,friction:8,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:1,duration:300,useNativeDriver:true}),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim,{toValue:SCREEN_HEIGHT,duration:250,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:0,duration:250,useNativeDriver:true}),
      ]).start();
    }
  },[visible]);

  const getStatusColor = (s:FilingStatus) => ({filed:COLORS.success,pending:COLORS.warning,overdue:COLORS.error,not_applicable:COLORS.textMuted}[s]);
  const getStatusIcon = (s:FilingStatus): any => ({filed:'checkmark-circle',pending:'time',overdue:'close-circle',not_applicable:'remove-circle'}[s]);
  const getStatusLabel = (s:FilingStatus) => ({filed:'Filed',pending:'Pending',overdue:'Overdue',not_applicable:'N/A'}[s]);

  const pendingCount = data.filter(d=>d.gstr1==='pending'||d.gstr3b==='pending').length;
  const overdueCount = data.filter(d=>d.gstr1==='overdue'||d.gstr3b==='overdue').length;
  const filedCount = data.filter(d=>d.gstr1==='filed'&&d.gstr3b==='filed').length;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[sty.overlay,{opacity:fadeAnim}]}>
        <TouchableOpacity style={{flex:1}} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[gst.modal,{paddingBottom:insets.bottom+16,transform:[{translateY:slideAnim}]}]}>
        <View style={sty.dragHandle} />
        <View style={sty.mHeader}>
          <View style={{flex:1}}>
            <Text style={sty.mTitle}>GST Filing Status</Text>
            <Text style={sty.mSub}>FY 2024-25 • {BUSINESS.gstin}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={sty.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Summary Row */}
        <View style={gst.summaryRow}>
          {[
            {label:'Filed',count:filedCount,color:COLORS.success,bg:COLORS.successLight},
            {label:'Pending',count:pendingCount,color:COLORS.warning,bg:COLORS.warningLight},
            {label:'Overdue',count:overdueCount,color:COLORS.error,bg:COLORS.errorLight},
          ].map(s=>(
            <View key={s.label} style={[gst.summaryItem,{backgroundColor:s.bg}]}>
              <Text style={[gst.summaryCount,{color:s.color}]}>{s.count}</Text>
              <Text style={[gst.summaryLabel,{color:s.color}]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Column Headers */}
        <View style={gst.colHeader}>
          <Text style={[gst.colHeaderText,{flex:2}]}>Month</Text>
          <Text style={gst.colHeaderText}>GSTR-1</Text>
          <Text style={gst.colHeaderText}>3B</Text>
          <Text style={gst.colHeaderText}>2B</Text>
        </View>

        <FlatList
          data={data}
          keyExtractor={m=>m.month+m.year}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{paddingHorizontal:16,paddingBottom:8}}
          ItemSeparatorComponent={()=><View style={{height:6}}/>}
          renderItem={({item:m})=>(
            <View style={gst.row}>
              <View style={{flex:2}}>
                <Text style={gst.monthText}>{m.month} {m.year}</Text>
                <Text style={gst.dueText}>Due: {m.dueDate}</Text>
                {m.filedDate&&<Text style={gst.filedText}>Filed: {m.filedDate}</Text>}
              </View>
              {([m.gstr1,m.gstr3b,m.gstr2b] as FilingStatus[]).map((s,i)=>(
                <View key={i} style={gst.statusCell}>
                  <Ionicons name={getStatusIcon(s)} size={20} color={getStatusColor(s)} />
                  <Text style={[gst.statusText,{color:getStatusColor(s)}]}>{getStatusLabel(s)}</Text>
                </View>
              ))}
            </View>
          )}
        />
      </Animated.View>
    </Modal>
  );
});

// ════════════════════════════════════════
// DOWNLOAD HISTORY MODAL
// ════════════════════════════════════════
const DownloadHistoryModal: React.FC<{
  visible:boolean; onClose:()=>void;
  history:DownloadRecord[];
  onRedownload:(r:DownloadRecord)=>void;
}> = React.memo(({visible,onClose,history,onRedownload})=>{
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(()=>{
    if(visible){
      Animated.parallel([
        Animated.spring(slideAnim,{toValue:0,tension:50,friction:8,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:1,duration:300,useNativeDriver:true}),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim,{toValue:SCREEN_HEIGHT,duration:250,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:0,duration:250,useNativeDriver:true}),
      ]).start();
    }
  },[visible]);

  const reportColors: Record<string,string> = {
    [REPORT_TYPES.GSTR1]:COLORS.primary,[REPORT_TYPES.GSTR3B]:COLORS.warning,
    [REPORT_TYPES.SALES]:COLORS.blue,[REPORT_TYPES.PL]:COLORS.teal,
    [REPORT_TYPES.STOCK]:COLORS.green,[REPORT_TYPES.GSTR2B]:COLORS.pink,
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[sty.overlay,{opacity:fadeAnim}]}>
        <TouchableOpacity style={{flex:1}} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[dh.modal,{paddingBottom:insets.bottom+16,transform:[{translateY:slideAnim}]}]}>
        <View style={sty.dragHandle} />
        <View style={sty.mHeader}>
          <View style={{flex:1}}>
            <Text style={sty.mTitle}>Download History</Text>
            <Text style={sty.mSub}>{history.length} reports downloaded</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={sty.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={history}
          keyExtractor={r=>r.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{paddingHorizontal:16,paddingBottom:8}}
          ItemSeparatorComponent={()=><View style={{height:8}}/>}
          ListEmptyComponent={
            <View style={{alignItems:'center',padding:40}}>
              <Ionicons name="document-outline" size={48} color={COLORS.textMuted} />
              <Text style={{color:COLORS.textMuted,marginTop:12,fontSize:14}}>No downloads yet</Text>
            </View>
          }
          renderItem={({item:r})=>{
            const color = reportColors[r.reportType]||COLORS.primary;
            return (
              <View style={dh.row}>
                <View style={[dh.iconBox,{backgroundColor:color+'18'}]}>
                  <Ionicons name={r.format==='PDF'?'document-text':'grid'} size={20} color={color} />
                </View>
                <View style={{flex:1}}>
                  <Text style={dh.rowTitle} numberOfLines={1}>{r.reportType} — {r.period}</Text>
                  <Text style={dh.rowMeta}>{r.format} • {r.fileSize} • {r.downloadedAt.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}</Text>
                  <Text style={dh.rowFile} numberOfLines={1}>{r.fileName}</Text>
                </View>
                <TouchableOpacity style={dh.redownloadBtn} onPress={()=>onRedownload(r)} activeOpacity={0.7}>
                  <Ionicons name="download-outline" size={18} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            );
          }}
        />
      </Animated.View>
    </Modal>
  );
});

// ════════════════════════════════════════
// REPORT SCHEDULE MODAL
// ════════════════════════════════════════
const ScheduleModal: React.FC<{
  visible:boolean; onClose:()=>void;
  schedules:ReportSchedule[];
  onToggle:(s:ReportSchedule)=>void;
  onAdd:()=>void;
}> = React.memo(({visible,onClose,schedules,onToggle,onAdd})=>{
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(()=>{
    if(visible){
      Animated.parallel([
        Animated.spring(slideAnim,{toValue:0,tension:50,friction:8,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:1,duration:300,useNativeDriver:true}),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim,{toValue:SCREEN_HEIGHT,duration:250,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:0,duration:250,useNativeDriver:true}),
      ]).start();
    }
  },[visible]);

  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  const getFreqText = (s:ReportSchedule) => {
    switch(s.frequency){
      case 'weekly': return `Every ${DAYS[s.dayOfWeek||1]} at ${s.time}`;
      case 'monthly': return `${s.dayOfMonth}th of every month at ${s.time}`;
      case 'daily': return `Daily at ${s.time}`;
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[sty.overlay,{opacity:fadeAnim}]}>
        <TouchableOpacity style={{flex:1}} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[sch.modal,{paddingBottom:insets.bottom+16,transform:[{translateY:slideAnim}]}]}>
        <View style={sty.dragHandle} />
        <View style={sty.mHeader}>
          <View style={{flex:1}}>
            <Text style={sty.mTitle}>Report Schedules</Text>
            <Text style={sty.mSub}>Auto-generate & send reports</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={sty.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{padding:16}} showsVerticalScrollIndicator={false}>
          {/* Info Banner */}
          <View style={sch.infoBanner}>
            <Ionicons name="time-outline" size={16} color={COLORS.primary} />
            <Text style={sch.infoText}>Schedules auto-generate reports and email them to recipients</Text>
          </View>

          {schedules.map(s=>(
            <View key={s.id} style={sch.card}>
              <View style={sch.cardHeader}>
                <View style={[sch.iconBox,{backgroundColor:COLORS.primaryLight}]}>
                  <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
                </View>
                <View style={{flex:1}}>
                  <Text style={sch.cardTitle}>{s.reportType}</Text>
                  <Text style={sch.cardFreq}>{getFreqText(s)}</Text>
                </View>
                {/* Toggle Switch */}
                <TouchableOpacity
                  style={[sch.toggle,{backgroundColor:s.isActive?COLORS.primary:COLORS.border}]}
                  onPress={()=>onToggle({...s,isActive:!s.isActive})}
                >
                  <Animated.View style={[sch.toggleThumb,{transform:[{translateX:s.isActive?18:0}]}]} />
                </TouchableOpacity>
              </View>
              <View style={sch.cardBody}>
                <View style={sch.metaRow}>
                  <Ionicons name="people-outline" size={12} color={COLORS.textMuted} />
                  <Text style={sch.metaText}>{s.recipients.join(', ')}</Text>
                </View>
                <View style={sch.metaRow}>
                  <Ionicons name="document-outline" size={12} color={COLORS.textMuted} />
                  <Text style={sch.metaText}>{s.format} • Next: {s.nextSend.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}</Text>
                </View>
              </View>
            </View>
          ))}

          {/* Add New Schedule */}
          <TouchableOpacity style={sch.addBtn} onPress={()=>{
            Alert.alert('New Schedule','Configure a new report schedule',[
              {text:'Cancel',style:'cancel'},
              {text:'Set Weekly Sales Report',onPress:()=>Alert.alert('Scheduled!','Sales report will be sent every Monday at 9 AM')},
            ]);
          }} activeOpacity={0.7}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
            <Text style={sch.addBtnText}>Add New Schedule</Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
});

// ════════════════════════════════════════
// COMPARISON MODAL
// ════════════════════════════════════════
const ComparisonModal: React.FC<{
  visible:boolean; onClose:()=>void;
}> = React.memo(({visible,onClose})=>{
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [period1, setPeriod1] = useState('Nov 2024');
  const [period2, setPeriod2] = useState('Oct 2024');

  useEffect(()=>{
    if(visible){
      Animated.parallel([
        Animated.spring(slideAnim,{toValue:0,tension:50,friction:8,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:1,duration:300,useNativeDriver:true}),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim,{toValue:SCREEN_HEIGHT,duration:250,useNativeDriver:true}),
        Animated.timing(fadeAnim,{toValue:0,duration:250,useNativeDriver:true}),
      ]).start();
    }
  },[visible]);

  const salesData = [{label:period2,value:793000},{label:period1,value:892000}];
  const taxData = [{label:period2,value:80700},{label:period1,value:76500}];
  const trendData = [
    {label:'Aug',value:680000,value2:610000},
    {label:'Sep',value:720000,value2:695000},
    {label:'Oct',value:793000,value2:740000},
    {label:'Nov',value:892000,value2:793000},
  ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[sty.overlay,{opacity:fadeAnim}]}>
        <TouchableOpacity style={{flex:1}} activeOpacity={1} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[cmp.modal,{paddingBottom:insets.bottom+16,transform:[{translateY:slideAnim}]}]}>
        <View style={sty.dragHandle} />
        <View style={sty.mHeader}>
          <View style={{flex:1}}>
            <Text style={sty.mTitle}>Period Comparison</Text>
            <Text style={sty.mSub}>{period1} vs {period2}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={sty.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{padding:16}} showsVerticalScrollIndicator={false}>
          {/* Period Selector */}
          <View style={cmp.periodRow}>
            <View style={cmp.periodSelect}>
              <Text style={cmp.periodSelectLabel}>Current</Text>
              <TouchableOpacity style={cmp.periodBtn} onPress={()=>{}}>
                <Text style={cmp.periodBtnText}>{period1}</Text>
                <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            <View style={cmp.vsCircle}>
              <Text style={cmp.vsText}>VS</Text>
            </View>
            <View style={cmp.periodSelect}>
              <Text style={cmp.periodSelectLabel}>Previous</Text>
              <TouchableOpacity style={cmp.periodBtn} onPress={()=>{}}>
                <Text style={cmp.periodBtnText}>{period2}</Text>
                <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Comparison Cards */}
          <ComparisonCard
            title="Total Sales"
            current={{label:period1,value:892000}}
            previous={{label:period2,value:793000}}
            color={COLORS.primary}
            onDrillDown={()=>Alert.alert('Sales Drill-down','Tap individual invoices to see details')}
          />
          <ComparisonCard
            title="GST Collected"
            current={{label:period1,value:76500}}
            previous={{label:period2,value:80700}}
            color={COLORS.warning}
          />
          <ComparisonCard
            title="Net Profit"
            current={{label:period1,value:280500}}
            previous={{label:period2,value:240000}}
            color={COLORS.success}
            onDrillDown={()=>Alert.alert('P&L Drill-down','View detailed P&L breakdown')}
          />

          {/* Trend Chart */}
          <View style={cmp.chartCard}>
            <MiniTrendChart
              data={trendData}
              color={COLORS.primary}
              color2={COLORS.success}
              title="Sales Trend (4 months)"
              height={90}
              labels={['Sales','Previous']}
            />
          </View>

          {/* Bar Comparison */}
          <View style={cmp.chartCard}>
            <MiniBarChart
              data={[
                {label:period2,value:793000,color:COLORS.borderLight},
                {label:period1,value:892000,color:COLORS.primary},
              ]}
              title="Sales Comparison"
              height={100}
            />
          </View>

          {/* Category Comparison */}
          <View style={cmp.chartCard}>
            <Text style={chart.title}>Payment Status Split</Text>
            <MiniPieChart
              data={[
                {label:'Paid',value:650000,color:COLORS.success},
                {label:'Pending',value:180000,color:COLORS.warning},
                {label:'Overdue',value:62000,color:COLORS.error},
              ]}
            />
          </View>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
});

// ════════════════════════════════════════
// REPORT VIEW MODAL (Enhanced with charts & drill-down)
// ════════════════════════════════════════
const ReportViewModal: React.FC<{
  visible:boolean; onClose:()=>void; reportType:ReportType|''; reportData:ReportData|null;
  filter:ReportFilter|null; onShare:()=>void; onFilterChange:(f:ReportFilter)=>void;
  onExportComplete:(r:DownloadRecord)=>void;
}> = React.memo(({visible,onClose,reportType,reportData,filter,onShare,onFilterChange,onExportComplete})=>{
  const [exp,setExp] = useState(false);
  const [showFlt,setShowFlt] = useState(false);
  const [activeTab,setActiveTab] = useState<'data'|'chart'>('chart');
  const insets = useSafeAreaInsets();

  const getChartSection = () => {
    if(!reportData||!reportType) return null;
    switch(reportType) {
      case REPORT_TYPES.SALES: {
        const d = reportData as SalesReport;
        return (
          <View>
            <MiniBarChart
              data={d.monthlyTrend.map(m=>({label:m.month,value:m.sales,color:COLORS.primary}))}
              title="Monthly Sales Trend"
              height={110}
            />
            <MiniPieChart
              data={[
                {label:'Paid',value:d.paymentStatus.paid,color:COLORS.success},
                {label:'Pending',value:d.paymentStatus.pending,color:COLORS.warning},
                {label:'Overdue',value:d.paymentStatus.overdue,color:COLORS.error},
              ]}
              title="Payment Status"
            />
            <MiniBarChart
              data={d.topCustomers.map(c=>({label:c.name.split(' ')[0],value:c.amount,color:COLORS.purple}))}
              title="Top Customers"
              height={100}
            />
          </View>
        );
      }
      case REPORT_TYPES.PL: {
        const d = reportData as PLStatement;
        return (
          <View>
            <MiniBarChart
              data={[
                {label:'Revenue',value:d.revenue.totalRevenue,color:COLORS.primary},
                {label:'COGS',value:d.costOfGoodsSold.totalCOGS,color:COLORS.error},
                {label:'Expenses',value:d.operatingExpenses.totalExpenses,color:COLORS.warning},
                {label:'Net Profit',value:d.netProfit,color:COLORS.success},
              ]}
              title="P&L Overview"
              height={120}
            />
            <MiniPieChart
              data={[
                {label:'COGS',value:d.costOfGoodsSold.totalCOGS,color:COLORS.error},
                {label:'Expenses',value:d.operatingExpenses.totalExpenses,color:COLORS.warning},
                {label:'Net Profit',value:d.netProfit,color:COLORS.success},
              ]}
              title="Revenue Distribution"
            />
          </View>
        );
      }
      case REPORT_TYPES.PURCHASE: {
        const d = reportData as PurchaseReport;
        return (
          <View>
            <MiniBarChart
              data={d.topSuppliers.map(s=>({label:s.name.split(' ')[0],value:s.amount,color:COLORS.orange}))}
              title="Top Suppliers"
              height={100}
            />
            <MiniPieChart
              data={d.categoryWise.map((c,i)=>({label:c.category,value:c.amount,color:[COLORS.primary,COLORS.purple,COLORS.teal][i%3]}))}
              title="Category-wise Purchases"
            />
          </View>
        );
      }
      case REPORT_TYPES.STOCK: {
        const d = reportData as StockReport;
        return (
          <View>
            <MiniBarChart
              data={[
                {label:'Opening',value:d.stockMovement.openingStock,color:COLORS.textMuted},
                {label:'Stock In',value:d.stockMovement.stockIn,color:COLORS.success},
                {label:'Stock Out',value:d.stockMovement.stockOut,color:COLORS.error},
                {label:'Closing',value:d.stockMovement.closingStock,color:COLORS.primary},
              ]}
              title="Stock Movement"
              height={110}
            />
            <MiniPieChart
              data={d.categoryWise.map((c,i)=>({label:c.category,value:c.value,color:[COLORS.primary,COLORS.purple,COLORS.teal,COLORS.orange][i%4]}))}
              title="Category-wise Value"
            />
            <MiniBarChart
              data={[
                {label:'In Stock',value:d.stockStatus.inStock,color:COLORS.success},
                {label:'Low',value:d.stockStatus.lowStock,color:COLORS.warning},
                {label:'Out',value:d.stockStatus.outOfStock,color:COLORS.error},
              ]}
              title="Stock Status"
              height={80}
            />
          </View>
        );
      }
      case REPORT_TYPES.GSTR3B: {
        const d = reportData as GSTR3BData;
        return (
          <View>
            <MiniBarChart
              data={[
                {label:'IGST',value:d.table3_1.outwardTaxable.igst,color:COLORS.primary},
                {label:'CGST',value:d.table3_1.outwardTaxable.cgst,color:COLORS.purple},
                {label:'SGST',value:d.table3_1.outwardTaxable.sgst,color:COLORS.pink},
              ]}
              title="Tax Collected (Outward)"
              height={100}
            />
            <MiniPieChart
              data={[
                {label:'Via ITC',value:d.table6_1.paidThroughITC.cgst+d.table6_1.paidThroughITC.sgst+d.table6_1.paidThroughITC.igst,color:COLORS.success},
                {label:'Cash',value:d.table6_1.paidThroughCash.cgst+d.table6_1.paidThroughCash.sgst,color:COLORS.warning},
              ]}
              title="Tax Payment Method"
            />
          </View>
        );
      }
      default: return (
        <View style={{alignItems:'center',padding:32}}>
          <Ionicons name="bar-chart-outline" size={48} color={COLORS.textMuted} />
          <Text style={{color:COLORS.textMuted,marginTop:12,fontSize:14}}>Charts available for Sales, P&L, Purchase, Stock, GSTR-3B</Text>
        </View>
      );
    }
  };

  const doExport = async (fmt:'PDF'|'Excel') => {
    setExp(true);
    try {
      await new Promise(r=>setTimeout(r,TIMING.EXPORT));
      const fn = `${sanitizeFileName(reportType)}_${Date.now()}.${fmt==='PDF'?'pdf':'xlsx'}`;
      const dr: DownloadRecord = {
        id:Date.now().toString(), reportType:reportType as ReportType,
        period:filter?getFilterText(filter):'', format:fmt,
        downloadedAt:new Date(), fileSize:`${Math.floor(Math.random()*300+80)} KB`,
        fileName:fn,
      };
      onExportComplete(dr);
      Alert.alert('✅ Exported',`Saved as ${fn}`);
    } catch { Alert.alert('Error','Failed'); } finally { setExp(false); }
  };

  const els = useMemo(()=>{
  if(!reportType) return null;

    if(!reportType||!reportData||!filter) return [];
    return buildElements(reportType as ReportType, reportData, filter);
  },[reportType,reportData,filter]);

  return (<>
    <Modal visible={visible} animationType="slide">
      <View style={[sty.rvContainer,{paddingTop:insets.top}]}>
        <View style={sty.rvHeader}>
          <TouchableOpacity onPress={onClose} style={sty.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={{flex:1}}>
            <Text style={sty.rvTitle}>{reportType}</Text>
            {filter&&<Text style={sty.rvSub}>{getFilterText(filter)}</Text>}
          </View>
          <TouchableOpacity style={sty.hActBtn} onPress={()=>setShowFlt(true)}>
            <Ionicons name="funnel-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={sty.hActBtn} onPress={onShare}>
            <Ionicons name="share-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Filter Chip */}
        {filter&&(
          <TouchableOpacity style={sty.fChip} onPress={()=>setShowFlt(true)} activeOpacity={0.7}>
            <Ionicons name="calendar" size={14} color={COLORS.primary} />
            <Text style={sty.fChipT}>{getFilterText(filter)}</Text>
            <View style={sty.fChipBadge}><Text style={sty.fChipBadgeT}>{FILTER_LABELS[filter.mode]}</Text></View>
            <Ionicons name="chevron-down" size={14} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}

        {/* Tab Switcher */}
        <View style={rv.tabs}>
          {(['chart','data'] as const).map(tab=>(
            <TouchableOpacity key={tab} style={[rv.tab,activeTab===tab&&rv.tabActive]} onPress={()=>setActiveTab(tab)}>
              <Ionicons name={tab==='chart'?'bar-chart-outline':'document-text-outline'} size={16} color={activeTab===tab?COLORS.primary:COLORS.textMuted} />
              <Text style={[rv.tabText,activeTab===tab&&rv.tabTextActive]}>{tab==='chart'?'Charts':'Report Data'}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView style={sty.rvContent} contentContainerStyle={sty.rvContentInner} showsVerticalScrollIndicator={false}>
          {activeTab==='chart' ? (
            <View>{getChartSection()}<View style={{height:20}}/></View>
          ) : (
            <View>{els.map((el,i)=><REl key={i} el={el}/>)}<View style={{height:20}}/></View>
          )}
        </ScrollView>

        <View style={[sty.rvFooter,{paddingBottom:Math.max(insets.bottom,16)}]}>
          <TouchableOpacity style={sty.expBtn} onPress={()=>doExport('PDF')} disabled={exp}>
            {exp?<ActivityIndicator size="small" color="#fff"/>:<><Ionicons name="document-text" size={16} color="#fff"/><Text style={sty.expBtnT}>PDF</Text></>}
          </TouchableOpacity>
          <TouchableOpacity style={[sty.expBtn,sty.expBtnAlt]} onPress={()=>doExport('Excel')} disabled={exp}>
            <Ionicons name="grid" size={16} color={COLORS.primary}/><Text style={[sty.expBtnT,sty.expBtnTAlt]}>Excel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[sty.expBtn,sty.expBtnShare]} onPress={onShare}>
            <Ionicons name="share-outline" size={16} color={COLORS.success}/><Text style={[sty.expBtnT,sty.expBtnTShare]}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
    {showFlt&&reportType&&filter&&(
      <FilterPicker visible={showFlt} onClose={()=>setShowFlt(false)} reportType={reportType as ReportType} currentFilter={filter} onApply={f=>{onFilterChange(f);setShowFlt(false);}} />
    )}
  </>);
});

// ════════════════════════════════════════
// QUICK FILTER CHIPS
// ════════════════════════════════════════
const QuickFilterChips: React.FC<{
  active:QuickFilter; onSelect:(qf:QuickFilter)=>void;
}> = React.memo(({active,onSelect})=>{
  const chips: {key:QuickFilter;label:string}[] = [
    {key:'thisWeek',label:'This Week'},
    {key:'thisMonth',label:'This Month'},
    {key:'lastMonth',label:'Last Month'},
    {key:'thisQuarter',label:'This Quarter'},
    {key:'thisYear',label:'This Year'},
    {key:'custom',label:'Custom'},
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingVertical:4}}>
      {chips.map(c=>(
        <TouchableOpacity
          key={c.key}
          style={[qfc.chip, active===c.key&&qfc.chipActive]}
          onPress={()=>onSelect(c.key)}
          activeOpacity={0.7}
        >
          {c.key==='custom'&&<Ionicons name="calendar-outline" size={12} color={active===c.key?'#fff':COLORS.textSecondary}/>}
          <Text style={[qfc.chipText,active===c.key&&qfc.chipTextActive]}>{c.label}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
});

// ════════════════════════════════════════
// BOOKMARKS SECTION
// ════════════════════════════════════════
const BookmarksSection: React.FC<{
  bookmarks:BookmarkedReport[];
  onPress:(b:BookmarkedReport)=>void;
  onRemove:(b:BookmarkedReport)=>void;
}> = React.memo(({bookmarks,onPress,onRemove})=>{
  if(bookmarks.length===0) return null;
  return (
    <View style={bm.section}>
      <View style={bm.header}>
        <Ionicons name="bookmark" size={16} color={COLORS.warning} />
        <Text style={bm.headerText}>Bookmarked Reports</Text>
        <Text style={bm.headerCount}>{bookmarks.length}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingBottom:4}}>
        {bookmarks.map(b=>(
          <View key={b.id} style={bm.card}>
            <TouchableOpacity style={bm.cardMain} onPress={()=>onPress(b)} activeOpacity={0.7}>
              <View style={[bm.cardIcon,{backgroundColor:b.color+'18'}]}>
                <MaterialCommunityIcons name={b.icon as any} size={20} color={b.color} />
              </View>
              <Text style={bm.cardTitle} numberOfLines={1}>{b.title}</Text>
              <Text style={bm.cardDesc} numberOfLines={1}>{b.description}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={bm.removeBtn} onPress={()=>onRemove(b)}>
              <Ionicons name="bookmark" size={14} color={COLORS.warning} />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </View>
  );
});

// ════════════════════════════════════════
// REPORT ELEMENT BUILDER (same as before)
// ════════════════════════════════════════
type ReportElement =
  | { kind:'header'; title:string; subtitle:string; period:string; filterInfo:string }
  | { kind:'businessInfo' }
  | { kind:'section'; number:string; title:string }
  | { kind:'subSection'; title:string }
  | { kind:'row'; label:string; value:string; bold?:boolean; indent?:number; color?:string }
  | { kind:'divider'; type?:'dotted' }
  | { kind:'spacer' }
  | { kind:'partyHeader'; index:number; name:string; gstin:string }
  | { kind:'invoiceHeader'; invoiceNo:string; date:string }
  | { kind:'statusBadge'; label:string; status:'success'|'warning'|'error' }
  | { kind:'summaryCard'; title:string; items:Array<{label:string;value:string;highlight?:boolean}> }
  | { kind:'totalRow'; label:string; value:string }
  | { kind:'note'; text:string; index?:number }
  | { kind:'endOfReport' };

const addTaxRows = (label:string, v:TaxBreakdown, els:ReportElement[]) => {
  const t = v.cgst+v.sgst+v.igst+v.cess;
  if(t!==0){ els.push({kind:'subSection',title:label}); if(v.cgst) els.push({kind:'row',label:'CGST',value:fc(v.cgst),indent:1}); if(v.sgst) els.push({kind:'row',label:'SGST',value:fc(v.sgst),indent:1}); if(v.igst) els.push({kind:'row',label:'IGST',value:fc(v.igst),indent:1}); if(v.cess) els.push({kind:'row',label:'Cess',value:fc(v.cess),indent:1}); els.push({kind:'spacer'}); }
};

const buildElements = (type:ReportType, data:ReportData, filter:ReportFilter): ReportElement[] => {
  const els:ReportElement[] = [];
  const period = getFilterText(filter);
  const fLabel = FILTER_LABELS[filter.mode];
  switch(type){
    case REPORT_TYPES.GSTR1:{ const d=data as GSTR1Data; els.push({kind:'header',title:'FORM GSTR-1',subtitle:'Statement of Outward Supplies',period,filterInfo:fLabel}); els.push({kind:'businessInfo'}); els.push({kind:'section',number:'4A',title:'B2B Supplies'}); d.table4_b2b.forEach((p,i)=>{ els.push({kind:'partyHeader',index:i+1,name:p.partyName,gstin:p.gstin}); p.invoices.forEach(inv=>{ els.push({kind:'invoiceHeader',invoiceNo:inv.invoiceNo,date:inv.date}); els.push({kind:'row',label:'Taxable',value:fc(inv.taxableValue)}); els.push({kind:'row',label:'Rate',value:`${inv.rate}%`}); if(inv.cgst) els.push({kind:'row',label:`CGST @${inv.rate/2}%`,value:fc(inv.cgst)}); if(inv.sgst) els.push({kind:'row',label:`SGST @${inv.rate/2}%`,value:fc(inv.sgst)}); if(inv.igst) els.push({kind:'row',label:`IGST @${inv.rate}%`,value:fc(inv.igst)}); els.push({kind:'row',label:'Invoice Value',value:fc(inv.value),bold:true}); els.push({kind:'spacer'}); }); els.push({kind:'divider',type:'dotted'}); }); const s=d.summary; els.push({kind:'summaryCard',title:'Summary',items:[{label:'Total Taxable',value:fc(s.totalTaxableValue)},{label:'CGST',value:fc(s.totalCGST)},{label:'SGST',value:fc(s.totalSGST)},{label:'IGST',value:fc(s.totalIGST)},{label:'Total Invoice Value',value:fc(s.totalInvoiceValue),highlight:true}]}); break; }
    case REPORT_TYPES.GSTR3B:{ const d=data as GSTR3BData; els.push({kind:'header',title:'FORM GSTR-3B',subtitle:'Monthly Summary Return',period,filterInfo:fLabel}); els.push({kind:'businessInfo'}); els.push({kind:'section',number:'3.1',title:'Outward Supplies'}); els.push({kind:'row',label:'Outward Taxable',value:fc(d.table3_1.outwardTaxable.taxable),bold:true}); els.push({kind:'row',label:'IGST',value:fc(d.table3_1.outwardTaxable.igst),indent:1}); els.push({kind:'row',label:'CGST',value:fc(d.table3_1.outwardTaxable.cgst),indent:1}); els.push({kind:'row',label:'SGST',value:fc(d.table3_1.outwardTaxable.sgst),indent:1}); els.push({kind:'section',number:'4',title:'Eligible ITC'}); addTaxRows('Import of Goods',d.table4.itcAvailable.importGoods,els); addTaxRows('All Other ITC',d.table4.itcAvailable.allOtherITC,els); els.push({kind:'totalRow',label:'Net ITC',value:fc(d.table4.netITC.cgst+d.table4.netITC.sgst+d.table4.netITC.igst)}); const tp=d.table6_1.taxPayable; const ca=d.table6_1.paidThroughCash; els.push({kind:'summaryCard',title:'Payment Summary',items:[{label:'Total Payable',value:fc(tp.cgst+tp.sgst+tp.igst),highlight:true},{label:'Cash Payment',value:fc(ca.cgst+ca.sgst),highlight:true}]}); break; }
    case REPORT_TYPES.PL:{ const d=data as PLStatement; els.push({kind:'header',title:'Profit & Loss',subtitle:'Financial Performance',period,filterInfo:fLabel}); els.push({kind:'businessInfo'}); els.push({kind:'section',number:'I',title:'Revenue'}); els.push({kind:'row',label:'Sales',value:fc(d.revenue.salesRevenue)}); els.push({kind:'row',label:'Service',value:fc(d.revenue.serviceRevenue)}); els.push({kind:'totalRow',label:'Total Revenue',value:fc(d.revenue.totalRevenue)}); els.push({kind:'section',number:'II',title:'COGS'}); els.push({kind:'totalRow',label:'Total COGS',value:fc(d.costOfGoodsSold.totalCOGS)}); els.push({kind:'section',number:'III',title:'Expenses'}); els.push({kind:'totalRow',label:'Total Expenses',value:fc(d.operatingExpenses.totalExpenses)}); els.push({kind:'summaryCard',title:'Profitability',items:[{label:'Gross Profit',value:fc(d.grossProfit)},{label:'Net Profit',value:fc(d.netProfit),highlight:true},{label:'Margin',value:`${d.profitMargin.toFixed(1)}%`,highlight:true}]}); break; }
    case REPORT_TYPES.SALES:{ const d=data as SalesReport; els.push({kind:'header',title:'Sales Report',subtitle:'Performance Analysis',period,filterInfo:fLabel}); els.push({kind:'businessInfo'}); els.push({kind:'row',label:'Total Sales',value:fc(d.totalSales),bold:true}); els.push({kind:'row',label:'Invoices',value:`${d.numberOfInvoices}`}); d.topCustomers.forEach((c,i)=>els.push({kind:'row',label:`${i+1}. ${c.name}`,value:`${fc(c.amount)} (${c.percentage}%)`})); els.push({kind:'row',label:'Paid',value:fc(d.paymentStatus.paid),color:COLORS.success}); els.push({kind:'row',label:'Pending',value:fc(d.paymentStatus.pending),color:COLORS.warning}); els.push({kind:'row',label:'Overdue',value:fc(d.paymentStatus.overdue),color:COLORS.error}); break; }
    case REPORT_TYPES.PURCHASE:{ const d=data as PurchaseReport; els.push({kind:'header',title:'Purchase Report',subtitle:'Procurement Analysis',period,filterInfo:fLabel}); els.push({kind:'businessInfo'}); els.push({kind:'row',label:'Total Purchases',value:fc(d.totalPurchases),bold:true}); els.push({kind:'row',label:'Bills',value:`${d.numberOfBills}`}); d.topSuppliers.forEach((s,i)=>els.push({kind:'row',label:`${i+1}. ${s.name}`,value:`${fc(s.amount)} (${s.percentage}%)`})); els.push({kind:'row',label:'Paid',value:fc(d.paymentStatus.paid),color:COLORS.success}); els.push({kind:'row',label:'Pending',value:fc(d.paymentStatus.pending),color:COLORS.warning}); els.push({kind:'row',label:'Overdue',value:fc(d.paymentStatus.overdue),color:COLORS.error}); break; }
    case REPORT_TYPES.STOCK:{ const d=data as StockReport; els.push({kind:'header',title:'Stock Report',subtitle:'Inventory Analysis',period,filterInfo:fLabel}); els.push({kind:'businessInfo'}); els.push({kind:'row',label:'Total Items',value:`${d.totalItems}`}); els.push({kind:'row',label:'Total Value',value:fc(d.totalValue),bold:true}); els.push({kind:'totalRow',label:'Closing Stock',value:fc(d.stockMovement.closingStock)}); break; }
    default: break;
  }
  els.push({kind:'endOfReport'});
  return els;
};

// ════════════════════════════════════════
// REPORT ELEMENT RENDERER (same as before)
// ════════════════════════════════════════
const REl: React.FC<{el:ReportElement}> = React.memo(({el})=>{
  switch(el.kind){
    case 'header': return(<View style={rs.hCard}><View style={rs.hBadge}><Text style={rs.hBadgeT}>{el.title}</Text></View><Text style={rs.hSub}>{el.subtitle}</Text><View style={rs.hPeriod}><Ionicons name="calendar-outline" size={14} color="#fff"/><Text style={rs.hPeriodT}>{el.period}</Text></View><Text style={rs.hFilter}>{el.filterInfo}</Text></View>);
    case 'businessInfo': return(<View style={rs.bCard}><View style={rs.bRow}><Text style={rs.bL}>GSTIN</Text><Text style={rs.bV}>{BUSINESS.gstin}</Text></View><View style={rs.bRow}><Text style={rs.bL}>Legal Name</Text><Text style={rs.bV}>{BUSINESS.legalName}</Text></View><View style={rs.bRow}><Text style={rs.bL}>State</Text><Text style={rs.bV}>{BUSINESS.state}</Text></View></View>);
    case 'section': return(<View style={rs.secBox}><View style={rs.secBadge}><Text style={rs.secBadgeT}>{el.number}</Text></View><Text style={rs.secTitle}>{el.title}</Text></View>);
    case 'subSection': return(<View style={rs.subBox}><View style={rs.subDot}/><Text style={rs.subTitle}>{el.title}</Text></View>);
    case 'row': return(<View style={[rs.dRow,el.indent?{paddingLeft:16+el.indent*12}:null]}><Text style={[rs.dLabel,el.bold&&rs.dBold]} numberOfLines={2}>{el.label}</Text>{el.value!==''&&<Text style={[rs.dValue,el.bold&&rs.dBold,el.color?{color:el.color}:null]}>{el.value}</Text>}</View>);
    case 'totalRow': return(<View style={rs.tRow}><Text style={rs.tLabel}>{el.label}</Text><Text style={rs.tValue}>{el.value}</Text></View>);
    case 'divider': return <View style={[rs.div,el.type==='dotted'&&rs.divDot]}/>;
    case 'spacer': return <View style={rs.spc}/>;
    case 'partyHeader': return(<View style={rs.pCard}><View style={rs.pRow}>{el.index>0&&<View style={rs.pIdx}><Text style={rs.pIdxT}>{el.index}</Text></View>}<View style={{flex:1}}><Text style={rs.pName}>{el.name}</Text><Text style={rs.pGst}>{el.gstin}</Text></View></View></View>);
    case 'invoiceHeader': return(<View style={rs.invBox}><Ionicons name="document-text-outline" size={14} color="#6366F1"/><Text style={rs.invNo}>{el.invoiceNo}</Text><Text style={rs.invDate}>{el.date}</Text></View>);
    case 'statusBadge':{ const c={success:{bg:'#ECFDF5',t:'#059669'},warning:{bg:'#FFFBEB',t:'#D97706'},error:{bg:'#FEF2F2',t:'#DC2626'}}[el.status]; const ic=el.status==='success'?'checkmark-circle':el.status==='error'?'close-circle':'alert-circle'; return(<View style={[rs.sBadge,{backgroundColor:c.bg}]}><Ionicons name={ic as any} size={13} color={c.t}/><Text style={[rs.sBadgeT,{color:c.t}]}>{el.label}</Text></View>); }
    case 'summaryCard': return(<View style={rs.sumBox}><Text style={rs.sumTitle}>{el.title}</Text>{el.items.map((it,i)=>(<View key={i} style={[rs.sumRow,it.highlight&&rs.sumRowHL]}><Text style={[rs.sumL,it.highlight&&rs.sumLHL]}>{it.label}</Text><Text style={[rs.sumV,it.highlight&&rs.sumVHL]}>{it.value}</Text></View>))}</View>);
    case 'note': return(<View style={rs.noteRow}>{el.index!==undefined&&<Text style={rs.noteIdx}>{el.index}.</Text>}<Text style={rs.noteT}>{el.text}</Text></View>);
    case 'endOfReport': return(<View style={rs.endBox}><View style={rs.endLine}/><Text style={rs.endT}>End of Report</Text><View style={rs.endLine}/></View>);
    default: return null;
  }
});

// ════════════════════════════════════════
// FILTER PICKER (same as before, enhanced)
// ════════════════════════════════════════
const FilterPicker: React.FC<{visible:boolean;onClose:()=>void;reportType:ReportType;currentFilter:ReportFilter;onApply:(f:ReportFilter)=>void}> = React.memo(({visible,onClose,reportType,currentFilter,onApply})=>{
  const fm = REPORT_FILTER_MAP[reportType];
  const [mo,setMo] = useState(currentFilter.mode==='monthly'?currentFilter.month:new Date().getMonth());
  const [yr,setYr] = useState(currentFilter.mode==='monthly'?currentFilter.year:new Date().getFullYear());
  const [fy,setFy] = useState(currentFilter.mode==='yearly'?currentFilter.financialYear:FINANCIAL_YEARS[FINANCIAL_YEARS.length-2]);
  const [fd,setFd] = useState(currentFilter.mode==='dateRange'?currentFilter.from:new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [td,setTd] = useState(currentFilter.mode==='dateRange'?currentFilter.to:new Date());
  const [ad,setAd] = useState(currentFilter.mode==='asOfDate'?currentFilter.date:new Date());
  const [df,setDf] = useState<'from'|'to'|'asOf'|null>(null);
  const [activeQF,setActiveQF] = useState<QuickFilter>('thisMonth');
  const cY=new Date().getFullYear(); const yrs=Array.from({length:6},(_,i)=>cY-4+i);

  const handleQuickFilter = (qf:QuickFilter) => {
    setActiveQF(qf);
    if(qf!=='custom'&&fm==='dateRange'){
      const {from,to} = getQuickFilterRange(qf);
      setFd(from); setTd(to);
    }
  };

  const apply = ()=>{
    let f:ReportFilter;
    switch(fm){
      case 'monthly': f={mode:'monthly',month:mo,year:yr}; break;
      case 'yearly': f={mode:'yearly',financialYear:fy}; break;
      case 'dateRange': if(fd>td){Alert.alert('Error','From must be before To');return;} f={mode:'dateRange',from:fd,to:td}; break;
      case 'asOfDate': f={mode:'asOfDate',date:ad}; break;
    }
    onApply(f); onClose();
  };

  const DayScroll: React.FC<{date:Date;onDay:(d:number)=>void}>=({date,onDay})=>(<ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:8}}>{Array.from({length:getDaysInMonth(date.getMonth(),date.getFullYear())},(_,i)=>i+1).map(d=>(<TouchableOpacity key={d} style={[sty.dayBtn,date.getDate()===d&&sty.dayBtnA]} onPress={()=>onDay(d)}><Text style={[sty.dayBtnT,date.getDate()===d&&sty.dayBtnTA]}>{d}</Text></TouchableOpacity>))}</ScrollView>);

  return(
    <Modal visible={visible} animationType="slide" transparent>
      <View style={sty.overlay}><View style={sty.filterModal}>
        <View style={sty.mHeader}><View><Text style={sty.mTitle}>Select Period</Text><Text style={sty.mSub}>{reportType} • {FILTER_LABELS[fm]}</Text></View><TouchableOpacity onPress={onClose} style={sty.closeBtn}><Ionicons name="close" size={24} color="#64748B"/></TouchableOpacity></View>
        <ScrollView style={sty.filterContent} showsVerticalScrollIndicator={false}>

          {/* Quick Filters for date range */}
          {fm==='dateRange'&&(<><Text style={sty.fLabel}>Quick Select</Text><QuickFilterChips active={activeQF} onSelect={handleQuickFilter}/><View style={{height:12}}/></>)}

          {fm==='monthly'&&(<>
            <Text style={sty.fLabel}>Month</Text>
            <View style={sty.monthGrid}>{MONTHS_SHORT.map((m,i)=>(<TouchableOpacity key={i} style={[sty.monthItem,mo===i&&sty.monthItemA]} onPress={()=>setMo(i)}><Text style={[sty.monthItemT,mo===i&&sty.monthItemTA]}>{m}</Text></TouchableOpacity>))}</View>
            <Text style={[sty.fLabel,{marginTop:20}]}>Year</Text>
            <View style={sty.yearRow}>{yrs.map(y=>(<TouchableOpacity key={y} style={[sty.yearItem,yr===y&&sty.yearItemA]} onPress={()=>setYr(y)}><Text style={[sty.yearItemT,yr===y&&sty.yearItemTA]}>{y}</Text></TouchableOpacity>))}</View>
            <View style={sty.fPreview}><Ionicons name="calendar" size={18} color={COLORS.primary}/><Text style={sty.fPreviewT}>{MONTHS_FULL[mo]} {yr}</Text></View>
          </>)}
          {fm==='yearly'&&(<>
            <Text style={sty.fLabel}>Financial Year</Text>
            <View style={{gap:8}}>{FINANCIAL_YEARS.map(f=>(<TouchableOpacity key={f} style={[sty.fyItem,fy===f&&sty.fyItemA]} onPress={()=>setFy(f)}><Text style={[sty.fyItemT,fy===f&&sty.fyItemTA]}>FY {f}</Text><Text style={[sty.fyItemS,fy===f&&sty.fyItemSA]}>Apr {f.split('-')[0]} — Mar 20{f.split('-')[1]}</Text>{fy===f&&<Ionicons name="checkmark-circle" size={22} color={COLORS.primary}/>}</TouchableOpacity>))}</View>
          </>)}
          {fm==='dateRange'&&(<>
            <Text style={sty.fLabel}>From Date</Text>
            <TouchableOpacity style={[sty.dateBtn,df==='from'&&sty.dateBtnA]} onPress={()=>setDf(df==='from'?null:'from')}><Ionicons name="calendar-outline" size={18} color={COLORS.primary}/><Text style={sty.dateBtnT}>{formatDateFull(fd)}</Text></TouchableOpacity>
            {df==='from'&&<View style={sty.datePicker}><DayScroll date={fd} onDay={d=>setFd(new Date(fd.getFullYear(),fd.getMonth(),d))}/></View>}
            <Text style={[sty.fLabel,{marginTop:16}]}>To Date</Text>
            <TouchableOpacity style={[sty.dateBtn,df==='to'&&sty.dateBtnA]} onPress={()=>setDf(df==='to'?null:'to')}><Ionicons name="calendar-outline" size={18} color={COLORS.primary}/><Text style={sty.dateBtnT}>{formatDateFull(td)}</Text></TouchableOpacity>
            {df==='to'&&<View style={sty.datePicker}><DayScroll date={td} onDay={d=>setTd(new Date(td.getFullYear(),td.getMonth(),d))}/></View>}
            <View style={sty.fPreview}><Text style={sty.fPreviewT}>{daysBetween(fd,td)} days selected</Text></View>
          </>)}
          {fm==='asOfDate'&&(<>
            <Text style={sty.fLabel}>As of Date</Text>
            <TouchableOpacity style={[sty.dateBtn,sty.dateBtnA]} onPress={()=>setDf('asOf')}><Ionicons name="calendar-outline" size={18} color={COLORS.primary}/><Text style={sty.dateBtnT}>{formatDateFull(ad)}</Text></TouchableOpacity>
            {df==='asOf'&&<View style={sty.datePicker}><DayScroll date={ad} onDay={d=>setAd(new Date(ad.getFullYear(),ad.getMonth(),d))}/></View>}
          </>)}
        </ScrollView>
        <View style={sty.mActions}><TouchableOpacity style={sty.cancelBtn} onPress={onClose}><Text style={sty.cancelBtnT}>Cancel</Text></TouchableOpacity><TouchableOpacity style={sty.applyBtn} onPress={apply}><Text style={sty.applyBtnT}>Generate Report</Text></TouchableOpacity></View>
      </View></View>
    </Modal>
  );
});

// ════════════════════════════════════════
// SHARE MODAL
// ════════════════════════════════════════
const ShareModal: React.FC<{visible:boolean;onClose:()=>void;reportType:string;loading:boolean;onShare:(ct:ContactType,c:string,m:string)=>Promise<void>}> = React.memo(({visible,onClose,reportType,loading,onShare})=>{
  const [ct,setCt] = useState<ContactType>('email');
  const [c,setC] = useState(''); const [m,setM] = useState('');
  const [err,setErr] = useState<{c?:string}>({});
  const validate = async ()=>{ const e:{c?:string}={}; if(!c.trim()) e.c=`Enter ${ct==='email'?'email':'mobile'}`; else if(ct==='email'&&!isValidEmail(c)) e.c='Invalid email'; else if(ct==='mobile'&&!isValidMobile(c)) e.c='10-digit number required'; if(Object.keys(e).length){setErr(e);return;} setErr({}); await onShare(ct,c,m); };
  return(
    <Modal visible={visible} animationType="slide" transparent>
      <View style={sty.overlay}><View style={sty.shareModal}>
        <View style={sty.mHeader}><Text style={sty.mTitle}>Share {reportType}</Text><TouchableOpacity onPress={onClose} style={sty.closeBtn}><Ionicons name="close" size={24} color="#64748B"/></TouchableOpacity></View>
        <ScrollView style={{padding:20}}>
          <View style={sty.ctRow}>{(['email','mobile'] as ContactType[]).map(t=>(<TouchableOpacity key={t} style={[sty.ctBtn,ct===t&&sty.ctBtnA]} onPress={()=>{setCt(t);setC('');setErr({});}}><Ionicons name={t==='email'?'mail':'phone-portrait'} size={20} color={ct===t?'#fff':COLORS.primary}/><Text style={[sty.ctBtnT,ct===t&&sty.ctBtnTA]}>{t==='email'?'Email':'SMS'}</Text></TouchableOpacity>))}</View>
          <View style={sty.iGroup}><Text style={sty.iLabel}>{ct==='email'?'Email':'Mobile'}</Text><TextInput style={[sty.input,err.c&&sty.inputErr]} placeholder={ct==='email'?'Email':'10-digit'} placeholderTextColor="#94A3B8" value={c} onChangeText={t=>{setC(ct==='mobile'?sanitizeMobile(t):t);setErr({});}} keyboardType={ct==='email'?'email-address':'phone-pad'} autoCapitalize="none" maxLength={ct==='mobile'?10:undefined}/>{err.c&&<Text style={sty.errT}>{err.c}</Text>}</View>
          <View style={sty.iGroup}><Text style={sty.iLabel}>Message</Text><TextInput style={[sty.input,sty.tArea]} placeholder="Message..." placeholderTextColor="#94A3B8" value={m} onChangeText={setM} multiline maxLength={500}/></View>
        </ScrollView>
        <View style={sty.mActions}><TouchableOpacity style={sty.cancelBtn} onPress={onClose} disabled={loading}><Text style={sty.cancelBtnT}>Cancel</Text></TouchableOpacity><TouchableOpacity style={[sty.shareBtn,loading&&sty.disabled]} onPress={validate} disabled={loading}>{loading?<ActivityIndicator size="small" color="#fff"/>:<><Ionicons name="send" size={18} color="#fff"/><Text style={sty.shareBtnT}>Share</Text></>}</TouchableOpacity></View>
      </View></View>
    </Modal>
  );
});

// ════════════════════════════════════════
// BUNDLE SHARE MODAL
// ════════════════════════════════════════
const allReportDefs: Array<{type:ReportType;label:string;color:string;filterMode:FilterMode}> = [
  {type:REPORT_TYPES.GSTR1,label:'GSTR-1',color:COLORS.primary,filterMode:'monthly'},
  {type:REPORT_TYPES.GSTR2B,label:'GSTR-2B',color:COLORS.pink,filterMode:'monthly'},
  {type:REPORT_TYPES.GSTR3B,label:'GSTR-3B',color:COLORS.warning,filterMode:'monthly'},
  {type:REPORT_TYPES.GSTR9,label:'GSTR-9',color:COLORS.success,filterMode:'yearly'},
  {type:REPORT_TYPES.GSTR9C,label:'GSTR-9C',color:COLORS.error,filterMode:'yearly'},
  {type:REPORT_TYPES.PL,label:'P&L',color:COLORS.teal,filterMode:'dateRange'},
  {type:REPORT_TYPES.SALES,label:'Sales',color:COLORS.blue,filterMode:'dateRange'},
  {type:REPORT_TYPES.PURCHASE,label:'Purchase',color:COLORS.orange,filterMode:'dateRange'},
  {type:REPORT_TYPES.STOCK,label:'Stock',color:COLORS.green,filterMode:'asOfDate'},
];

const BundleShareModal: React.FC<{visible:boolean;onClose:()=>void;savedCA:CADetails;onSaveCA:(ca:CADetails)=>void}> = React.memo(({visible,onClose,savedCA,onSaveCA})=>{
  const [step,setStep] = useState<'select'|'period'|'ca'|'confirm'>('select');
  const [sel,setSel] = useState<ReportType[]>([]);
  const [pType,setPType] = useState<'monthly'|'yearly'>('monthly');
  const [mo,setMo] = useState(new Date().getMonth()); const [yr,setYr] = useState(new Date().getFullYear());
  const [fy,setFy] = useState(FINANCIAL_YEARS[FINANCIAL_YEARS.length-2]);
  const [caName,setCaName] = useState(savedCA.name); const [caEmail,setCaEmail] = useState(savedCA.email);
  const [caMobile,setCaMobile] = useState(savedCA.mobile); const [caFirm,setCaFirm] = useState(savedCA.firmName);
  const [shareVia,setShareVia] = useState<'email'|'whatsapp'|'both'>('email');
  const [msg,setMsg] = useState(''); const [saveCA,setSaveCA] = useState(true);
  const [err,setErr] = useState<Record<string,string>>({}); const [sending,setSending] = useState(false);

  const filtered = useMemo(()=>allReportDefs.filter(r=>pType==='monthly'?r.filterMode==='monthly':r.filterMode==='yearly'),[pType]);
  const toggle=(t:ReportType)=>setSel(p=>p.includes(t)?p.filter(r=>r!==t):[...p,t]);
  const selectAll=()=>setSel(s=>s.length===filtered.length?[]:filtered.map(r=>r.type));
  const periodText=pType==='monthly'?`${MONTHS_FULL[mo]} ${yr}`:`FY ${fy}`;
  const cY=new Date().getFullYear(); const yrs=Array.from({length:6},(_,i)=>cY-4+i);
  const steps:typeof step[]=['select','period','ca','confirm'];
  const stepNum=steps.indexOf(step)+1;

  const next=()=>{ if(step==='select'&&sel.length===0){Alert.alert('Select Reports','Pick at least one');return;} if(step==='ca'){const e:Record<string,string>={}; if(!caName.trim()) e.caName='Required'; if(!caEmail.trim()) e.caEmail='Required'; else if(!isValidEmail(caEmail)) e.caEmail='Invalid'; if(caMobile&&!isValidMobile(caMobile)) e.caMobile='Invalid'; if(Object.keys(e).length){setErr(e);return;} setErr({});} const i=steps.indexOf(step); if(i<steps.length-1) setStep(steps[i+1]); };
  const back=()=>{ const i=steps.indexOf(step); if(i>0) setStep(steps[i-1]); else onClose(); };
  const send=async()=>{ setSending(true); try{ if(saveCA) onSaveCA({name:caName,firmName:caFirm,email:caEmail,mobile:caMobile,membershipNo:''}); await new Promise(r=>setTimeout(r,2500)); Alert.alert('✅ Sent!',`${sel.length} report(s) sent to ${caName}`,[{text:'OK',onPress:()=>{onClose();setStep('select');}}]); } catch{Alert.alert('Error','Failed');} finally{setSending(false);} };

  return(
    <Modal visible={visible} animationType="slide" transparent>
      <View style={sty.overlay}><View style={bs.modal}>
        <View style={sty.mHeader}><View><Text style={sty.mTitle}>Share to CA</Text><Text style={bs.stepInd}>Step {stepNum}/4</Text></View><TouchableOpacity onPress={onClose} style={sty.closeBtn}><Ionicons name="close" size={24} color="#64748B"/></TouchableOpacity></View>
        <View style={bs.progBar}>{steps.map((s,i)=>(<View key={s} style={[bs.progDot,i<stepNum&&bs.progDotA]}/>))}</View>
        <ScrollView style={{padding:20}} showsVerticalScrollIndicator={false}>
          {step==='select'&&(<>
            <Text style={sty.fLabel}>Period Type</Text>
            <View style={bs.ptRow}>{(['monthly','yearly'] as const).map(t=>(<TouchableOpacity key={t} style={[bs.ptBtn,pType===t&&bs.ptBtnA]} onPress={()=>{setPType(t);setSel([]);}}><Text style={[bs.ptBtnT,pType===t&&bs.ptBtnTA]}>{t==='monthly'?'Monthly':'Yearly'}</Text></TouchableOpacity>))}</View>
            <View style={[bs.qRow,{marginTop:12}]}>
              <TouchableOpacity style={bs.qBtn} onPress={()=>{setSel([REPORT_TYPES.GSTR1,REPORT_TYPES.GSTR3B,REPORT_TYPES.GSTR2B]);setPType('monthly');}}><Ionicons name="flash" size={16} color={COLORS.primary}/><Text style={bs.qBtnT}>Monthly GST</Text></TouchableOpacity>
              <TouchableOpacity style={bs.qBtn} onPress={()=>{setSel([REPORT_TYPES.GSTR9,REPORT_TYPES.GSTR9C]);setPType('yearly');}}><Ionicons name="calendar" size={16} color={COLORS.success}/><Text style={bs.qBtnT}>Annual</Text></TouchableOpacity>
              <TouchableOpacity style={bs.qBtn} onPress={selectAll}><Ionicons name="list" size={16} color={COLORS.warning}/><Text style={bs.qBtnT}>All</Text></TouchableOpacity>
            </View>
            <Text style={[sty.fLabel,{marginTop:16}]}>Select Reports</Text>
            {filtered.map(r=>{const on=sel.includes(r.type);return(<TouchableOpacity key={r.type} style={[bs.chkBox,on&&bs.chkBoxA]} onPress={()=>toggle(r.type)}><View style={[bs.chk,on&&bs.chkA]}>{on&&<Ionicons name="checkmark" size={14} color="#fff"/>}</View><View style={[bs.rDot,{backgroundColor:r.color}]}/><Text style={[bs.chkLabel,on&&bs.chkLabelA]}>{r.label}</Text></TouchableOpacity>);})}
            {sel.length>0&&<View style={bs.selCount}><Ionicons name="documents" size={16} color={COLORS.primary}/><Text style={bs.selCountT}>{sel.length} selected</Text></View>}
          </>)}
          {step==='period'&&(<>
            {pType==='monthly'?(<>
              <Text style={sty.fLabel}>Month</Text>
              <View style={sty.monthGrid}>{MONTHS_SHORT.map((m,i)=>(<TouchableOpacity key={i} style={[sty.monthItem,mo===i&&sty.monthItemA]} onPress={()=>setMo(i)}><Text style={[sty.monthItemT,mo===i&&sty.monthItemTA]}>{m}</Text></TouchableOpacity>))}</View>
              <Text style={[sty.fLabel,{marginTop:16}]}>Year</Text>
              <View style={sty.yearRow}>{yrs.map(y=>(<TouchableOpacity key={y} style={[sty.yearItem,yr===y&&sty.yearItemA]} onPress={()=>setYr(y)}><Text style={[sty.yearItemT,yr===y&&sty.yearItemTA]}>{y}</Text></TouchableOpacity>))}</View>
            </>):(<>
              <Text style={sty.fLabel}>Financial Year</Text>
              <View style={{gap:8}}>{FINANCIAL_YEARS.map(f=>(<TouchableOpacity key={f} style={[sty.fyItem,fy===f&&sty.fyItemA]} onPress={()=>setFy(f)}><Text style={[sty.fyItemT,fy===f&&sty.fyItemTA]}>FY {f}</Text>{fy===f&&<Ionicons name="checkmark-circle" size={22} color={COLORS.primary}/>}</TouchableOpacity>))}</View>
            </>)}
            <View style={sty.fPreview}><Ionicons name="calendar" size={18} color={COLORS.primary}/><Text style={sty.fPreviewT}>{periodText}</Text></View>
          </>)}
          {step==='ca'&&(<>
            <Text style={sty.fLabel}>Share Via</Text>
            <View style={bs.svRow}>{([{k:'email' as const,i:'mail',l:'Email'},{k:'whatsapp' as const,i:'logo-whatsapp',l:'WhatsApp'},{k:'both' as const,i:'paper-plane',l:'Both'}]).map(it=>(<TouchableOpacity key={it.k} style={[bs.svBtn,shareVia===it.k&&bs.svBtnA]} onPress={()=>setShareVia(it.k)}><Ionicons name={it.i as any} size={18} color={shareVia===it.k?'#fff':COLORS.primary}/><Text style={[bs.svBtnT,shareVia===it.k&&bs.svBtnTA]}>{it.l}</Text></TouchableOpacity>))}</View>
            <Text style={[sty.fLabel,{marginTop:16}]}>CA Details</Text>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Name *</Text><TextInput style={[sty.input,err.caName&&sty.inputErr]} placeholder="CA Name" placeholderTextColor="#94A3B8" value={caName} onChangeText={t=>{setCaName(t);setErr(e=>({...e,caName:''}));}}/></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Firm</Text><TextInput style={sty.input} placeholder="Optional" placeholderTextColor="#94A3B8" value={caFirm} onChangeText={setCaFirm}/></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Email *</Text><TextInput style={[sty.input,err.caEmail&&sty.inputErr]} placeholder="ca@example.com" placeholderTextColor="#94A3B8" value={caEmail} onChangeText={t=>{setCaEmail(t);setErr(e=>({...e,caEmail:''}));}} keyboardType="email-address" autoCapitalize="none"/></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Mobile</Text><TextInput style={[sty.input,err.caMobile&&sty.inputErr]} placeholder="Optional" placeholderTextColor="#94A3B8" value={caMobile} onChangeText={t=>{setCaMobile(sanitizeMobile(t));setErr(e=>({...e,caMobile:''}));}} keyboardType="phone-pad" maxLength={10}/></View>
            <View style={sty.iGroup}><Text style={sty.iLabel}>Message</Text><TextInput style={[sty.input,sty.tArea]} placeholder="Please find reports attached..." placeholderTextColor="#94A3B8" value={msg} onChangeText={setMsg} multiline maxLength={500}/></View>
            <TouchableOpacity style={bs.saveCaRow} onPress={()=>setSaveCA(!saveCA)}><View style={[bs.chk,saveCA&&bs.chkA]}>{saveCA&&<Ionicons name="checkmark" size={14} color="#fff"/>}</View><Text style={bs.saveCaT}>Save CA details for next time</Text></TouchableOpacity>
          </>)}
          {step==='confirm'&&(<>
            <View style={bs.cfCard}>
              <Text style={bs.cfTitle}>📋 Review & Send</Text>
              <View style={bs.cfSec}><Text style={bs.cfL}>Recipient</Text><Text style={bs.cfV}>{caName}</Text>{caFirm?<Text style={bs.cfS}>{caFirm}</Text>:null}<Text style={bs.cfS}>{caEmail}</Text></View>
              <View style={bs.cfDiv}/>
              <View style={bs.cfSec}><Text style={bs.cfL}>Period</Text><Text style={bs.cfV}>{periodText}</Text></View>
              <View style={bs.cfDiv}/>
              <View style={bs.cfSec}><Text style={bs.cfL}>Reports ({sel.length})</Text>{sel.map(t=>{const r=allReportDefs.find(x=>x.type===t);return(<View key={t} style={bs.cfRRow}><View style={[bs.cfRDot,{backgroundColor:r?.color||COLORS.primary}]}/><Text style={bs.cfRT}>{r?.label||t}</Text></View>);})}</View>
              <View style={bs.cfDiv}/>
              <View style={bs.cfSec}><Text style={bs.cfL}>Via</Text><Text style={bs.cfV}>{shareVia==='email'?'📧 Email':shareVia==='whatsapp'?'💬 WhatsApp':'📧+💬 Both'}</Text></View>
            </View>
          </>)}
        </ScrollView>
        <View style={sty.mActions}>
          <TouchableOpacity style={sty.cancelBtn} onPress={back} disabled={sending}><Text style={sty.cancelBtnT}>{step==='select'?'Cancel':'Back'}</Text></TouchableOpacity>
          {step==='confirm'?(<TouchableOpacity style={[bs.sendBtn,sending&&sty.disabled]} onPress={send} disabled={sending}>{sending?<ActivityIndicator size="small" color="#fff"/>:<><Ionicons name="send" size={18} color="#fff"/><Text style={bs.sendBtnT}>Send Reports to CA</Text></>}</TouchableOpacity>):(<TouchableOpacity style={sty.applyBtn} onPress={next}><Text style={sty.applyBtnT}>Next →</Text></TouchableOpacity>)}
        </View>
      </View></View>
    </Modal>
  );
});

// ════════════════════════════════════════
// REPORT CARD
// ════════════════════════════════════════
const ReportCard: React.FC<{item:ReportDefinition;index:number;onPress:()=>void;onBookmark:()=>void;isBookmarked:boolean;animKey:number}> = React.memo(({item,index,onPress,onBookmark,isBookmarked,animKey})=>{
  const slide=useRef(new Animated.Value(ANIM.SLIDE_INIT)).current;
  const fade=useRef(new Animated.Value(0)).current;
  useEffect(()=>{ slide.setValue(ANIM.SLIDE_INIT); fade.setValue(0); const t=setTimeout(()=>{ Animated.parallel([Animated.spring(slide,{toValue:0,tension:ANIM.TENSION,friction:ANIM.FRICTION,useNativeDriver:true}),Animated.timing(fade,{toValue:1,duration:ANIM.FADE_DUR,useNativeDriver:true})]).start(); },index*ANIM.CARD_DELAY); return()=>clearTimeout(t); },[animKey,index]);
  return(
    <Animated.View style={[sty.rCard,{opacity:fade,transform:[{translateX:slide}]}]}>
      <TouchableOpacity style={sty.rCardTouch} onPress={onPress} activeOpacity={0.7}>
        <View style={[sty.rIcon,{backgroundColor:item.color+'15'}]}><MaterialCommunityIcons name={item.icon as any} size={24} color={item.color}/></View>
        <View style={sty.rCardContent}>
          <Text style={sty.rTitle}>{item.title}</Text>
          <Text style={sty.rDesc} numberOfLines={1}>{item.description}</Text>
          <View style={sty.rMeta}><View style={[sty.rFBadge,{backgroundColor:item.color+'15'}]}><Text style={[sty.rFBadgeT,{color:item.color}]}>{FILTER_LABELS[item.filterMode]}</Text></View><Text style={sty.rFiled}>{item.filedBy}</Text></View>
        </View>
        <TouchableOpacity onPress={onBookmark} style={{padding:8}} activeOpacity={0.7}>
          <Ionicons name={isBookmarked?'bookmark':'bookmark-outline'} size={18} color={isBookmarked?COLORS.warning:COLORS.textMuted}/>
        </TouchableOpacity>
        <View style={sty.rArrow}><Ionicons name="chevron-forward" size={16} color="#94A3B8"/></View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const SecHeader: React.FC<{title:string;sub?:string;animKey:number;delay:number}> = React.memo(({title,sub,animKey,delay})=>{
  const fade=useRef(new Animated.Value(0)).current;
  useEffect(()=>{ fade.setValue(0); const t=setTimeout(()=>{ Animated.timing(fade,{toValue:1,duration:ANIM.SECTION_DUR,useNativeDriver:true}).start(); },delay); return()=>clearTimeout(t); },[animKey,delay]);
  return(<Animated.View style={[sty.secHeader,{opacity:fade}]}><Text style={sty.secHeaderT}>{title}</Text>{sub&&<Text style={sty.secHeaderS}>{sub}</Text>}</Animated.View>);
});

// ════════════════════════════════════════
// MAIN SCREEN
// ════════════════════════════════════════
export default function ReportsScreen() {
  const nav = useNavigation<RootStackNav>();
  const insets = useSafeAreaInsets();
  const [state, dispatch] = useReducer(reducer, initState);
  const [activeQF, setActiveQF] = useState<QuickFilter>('thisMonth');

  const gstReports: ReportDefinition[] = useMemo(()=>[
    {title:REPORT_TYPES.GSTR1,description:'Outward supplies & sales',icon:'file-document-outline',color:COLORS.primary,type:REPORT_TYPES.GSTR1,filterMode:'monthly',filedBy:'You file • 11th'},
    {title:REPORT_TYPES.GSTR2A,description:'Auto-drafted inward supplies',icon:'file-download-outline',color:COLORS.purple,type:REPORT_TYPES.GSTR2A,filterMode:'monthly',filedBy:'Auto (Live)'},
    {title:REPORT_TYPES.GSTR2B,description:'Fixed ITC statement',icon:'file-check-outline',color:COLORS.pink,type:REPORT_TYPES.GSTR2B,filterMode:'monthly',filedBy:'Auto (Fixed)'},
    {title:REPORT_TYPES.GSTR3B,description:'Monthly tax payment',icon:'file-chart-outline',color:COLORS.warning,type:REPORT_TYPES.GSTR3B,filterMode:'monthly',filedBy:'You file • 20th'},
    {title:REPORT_TYPES.GSTR9,description:'Annual return',icon:'file-table-outline',color:COLORS.success,type:REPORT_TYPES.GSTR9,filterMode:'yearly',filedBy:'Yearly • 31 Dec'},
    {title:REPORT_TYPES.GSTR9C,description:'Audit reconciliation',icon:'file-search-outline',color:COLORS.error,type:REPORT_TYPES.GSTR9C,filterMode:'yearly',filedBy:'CA files • Yearly'},
  ],[]);

  const finReports: ReportDefinition[] = useMemo(()=>[
    {title:REPORT_TYPES.PL,description:'Profit & Loss',icon:'chart-line',color:COLORS.teal,type:REPORT_TYPES.PL,filterMode:'dateRange',filedBy:'Date Range'},
    {title:REPORT_TYPES.SALES,description:'Sales analysis',icon:'cart-outline',color:COLORS.blue,type:REPORT_TYPES.SALES,filterMode:'dateRange',filedBy:'Date Range'},
    {title:REPORT_TYPES.PURCHASE,description:'Purchase analysis',icon:'shopping-outline',color:COLORS.orange,type:REPORT_TYPES.PURCHASE,filterMode:'dateRange',filedBy:'Date Range'},
    {title:REPORT_TYPES.STOCK,description:'Inventory snapshot',icon:'warehouse',color:COLORS.green,type:REPORT_TYPES.STOCK,filterMode:'asOfDate',filedBy:'As of Date'},
  ],[]);

  const allReportsList = useMemo(()=>[...gstReports,...finReports],[gstReports,finReports]);

  useFocusEffect(useCallback(()=>{ dispatch({type:'INC_ANIM'}); },[]));

  const onRefresh = useCallback(()=>{ dispatch({type:'SET_REFRESHING',p:true}); setTimeout(()=>{ dispatch({type:'SET_REFRESHING',p:false}); dispatch({type:'INC_ANIM'}); },TIMING.REFRESH); },[]);

  const onReport = useCallback((r:ReportDefinition)=>{
    let f = getDefaultFilter(REPORT_FILTER_MAP[r.type]);
    // Apply quick filter if date range
    if(f.mode==='dateRange'&&activeQF!=='custom'){
      const {from,to} = getQuickFilterRange(activeQF);
      f = {mode:'dateRange',from,to};
    }
    const d = GENERATORS[r.type]();
    dispatch({type:'OPEN_REPORT',p:{type:r.type,data:d,filter:f}});
  },[activeQF]);

  const onFilterChange = useCallback((f:ReportFilter)=>dispatch({type:'UPDATE_FILTER',p:f}),[]);

  const onShare = useCallback(async(ct:ContactType,c:string,_m:string)=>{
    dispatch({type:'SET_SHARE_LOADING',p:true});
    try{ const r=await new Promise<{success:boolean;message:string}>(res=>setTimeout(()=>res({success:true,message:`Shared via ${ct==='email'?'Email':'SMS'}`}),TIMING.SHARE)); Alert.alert('✅',r.message); dispatch({type:'TOGGLE_SHARE',p:false}); }
    catch{Alert.alert('Error','Failed');} finally{dispatch({type:'SET_SHARE_LOADING',p:false});}
  },[state.currentReportType]);

  const pendingGST = MOCK_GST_FILING.filter(m=>m.gstr1==='pending'||m.gstr3b==='pending'||m.gstr1==='overdue'||m.gstr3b==='overdue').length;

  return (
    <View style={sty.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
      <Header />

      <ScrollView
        style={sty.scroll}
        contentContainerStyle={sty.scrollInner}
        refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]}/>}
        showsVerticalScrollIndicator={false}
      >
        {/* Page Title */}
        <View style={sty.pageTitleSection}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <View>
              <Text style={sty.pageTitle}>Reports</Text>
              <Text style={sty.pageSubtitle}>{gstReports.length+finReports.length} reports • {gstReports.length} GST • {finReports.length} financial</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons Row */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingBottom:4,marginBottom:12}}>
          {/* GST Filing Status */}
          <TouchableOpacity style={[ab.btn,{borderColor:pendingGST>0?COLORS.warning:COLORS.success}]} onPress={()=>dispatch({type:'TOGGLE_GST_DASHBOARD',p:true})} activeOpacity={0.7}>
            <View style={[ab.dot,{backgroundColor:pendingGST>0?COLORS.warning:COLORS.success}]}/>
            <Text style={ab.btnText}>GST Status</Text>
            {pendingGST>0&&<View style={ab.badge}><Text style={ab.badgeText}>{pendingGST}</Text></View>}
          </TouchableOpacity>
          {/* Compare Periods */}
          <TouchableOpacity style={ab.btn} onPress={()=>dispatch({type:'TOGGLE_COMPARISON',p:true})} activeOpacity={0.7}>
            <Ionicons name="git-compare-outline" size={14} color={COLORS.primary}/>
            <Text style={ab.btnText}>Compare</Text>
          </TouchableOpacity>
          {/* Schedules */}
          <TouchableOpacity style={ab.btn} onPress={()=>dispatch({type:'TOGGLE_SCHEDULE',p:true})} activeOpacity={0.7}>
            <Ionicons name="time-outline" size={14} color={COLORS.primary}/>
            <Text style={ab.btnText}>Schedules</Text>
            <View style={[ab.badge,{backgroundColor:COLORS.success}]}><Text style={ab.badgeText}>{state.schedules.filter(s=>s.isActive).length}</Text></View>
          </TouchableOpacity>
          {/* Download History */}
          <TouchableOpacity style={ab.btn} onPress={()=>dispatch({type:'TOGGLE_DOWNLOAD_HISTORY',p:true})} activeOpacity={0.7}>
            <Ionicons name="download-outline" size={14} color={COLORS.primary}/>
            <Text style={ab.btnText}>History</Text>
            <View style={[ab.badge,{backgroundColor:COLORS.textMuted}]}><Text style={ab.badgeText}>{state.downloadHistory.length}</Text></View>
          </TouchableOpacity>
          {/* Share to CA */}
          <TouchableOpacity style={[ab.btn,{backgroundColor:COLORS.primary,borderColor:COLORS.primary}]} onPress={()=>dispatch({type:'TOGGLE_BUNDLE',p:true})} activeOpacity={0.7}>
            <Ionicons name="paper-plane-outline" size={14} color="#fff"/>
            <Text style={[ab.btnText,{color:'#fff'}]}>Share to CA</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Bookmarks */}
        <BookmarksSection
          bookmarks={state.bookmarks}
          onPress={b=>{ const rd=allReportsList.find(r=>r.type===b.reportType); if(rd) onReport(rd); }}
          onRemove={b=>dispatch({type:'TOGGLE_BOOKMARK',p:allReportsList.find(r=>r.type===b.reportType)!})}
        />

        {/* Quick Filter Chips */}
        <View style={{marginBottom:12}}>
          <Text style={sty.fLabel}>Quick Date Filter</Text>
          <QuickFilterChips active={activeQF} onSelect={qf=>{
            setActiveQF(qf);
            if(qf==='custom') dispatch({type:'TOGGLE_REPORT',p:false});
          }}/>
        </View>

        {/* Info Banner */}
        <View style={sty.infoBanner}>
          <Ionicons name="information-circle" size={16} color={COLORS.primary}/>
          <Text style={sty.infoT}>Tap a report to view with charts, filter period, then export or share</Text>
        </View>

        <SecHeader title="GST Reports" sub="Tax filing & compliance" animKey={state.animationKey} delay={0}/>
        {gstReports.map((r,i)=>(
          <ReportCard
            key={r.type} item={r} index={i}
            onPress={()=>onReport(r)}
            onBookmark={()=>dispatch({type:'TOGGLE_BOOKMARK',p:r})}
            isBookmarked={state.bookmarks.some(b=>b.reportType===r.type)}
            animKey={state.animationKey}
          />
        ))}

        <SecHeader title="Financial Reports" sub="Business performance" animKey={state.animationKey} delay={gstReports.length*ANIM.CARD_DELAY}/>
        {finReports.map((r,i)=>(
          <ReportCard
            key={r.type} item={r} index={i+gstReports.length}
            onPress={()=>onReport(r)}
            onBookmark={()=>dispatch({type:'TOGGLE_BOOKMARK',p:r})}
            isBookmarked={state.bookmarks.some(b=>b.reportType===r.type)}
            animKey={state.animationKey}
          />
        ))}

        <View style={{height:100}}/>
      </ScrollView>

      {/* Modals */}
      <ReportViewModal
        visible={state.showReportView}
        onClose={()=>dispatch({type:'TOGGLE_REPORT',p:false})}
        reportType={state.currentReportType}
        reportData={state.currentReportData}
        filter={state.currentFilter}
        onShare={()=>dispatch({type:'CLOSE_REPORT_SHARE'})}
        onFilterChange={onFilterChange}
        onExportComplete={r=>dispatch({type:'ADD_DOWNLOAD',p:r})}
      />
      <ShareModal visible={state.showShareModal} onClose={()=>dispatch({type:'TOGGLE_SHARE',p:false})} reportType={state.currentReportType} loading={state.shareLoading} onShare={onShare}/>
      <BundleShareModal visible={state.showBundleShareModal} onClose={()=>dispatch({type:'TOGGLE_BUNDLE',p:false})} savedCA={state.savedCA} onSaveCA={ca=>dispatch({type:'SAVE_CA',p:ca})}/>
      <GSTFilingDashboard visible={state.showGSTDashboard} onClose={()=>dispatch({type:'TOGGLE_GST_DASHBOARD',p:false})} data={MOCK_GST_FILING}/>
      <DownloadHistoryModal
        visible={state.showDownloadHistory}
        onClose={()=>dispatch({type:'TOGGLE_DOWNLOAD_HISTORY',p:false})}
        history={state.downloadHistory}
        onRedownload={r=>Alert.alert('Re-downloading',`${r.fileName}`)}
      />
      <ScheduleModal
        visible={state.showScheduleModal}
        onClose={()=>dispatch({type:'TOGGLE_SCHEDULE',p:false})}
        schedules={state.schedules}
        onToggle={s=>dispatch({type:'UPDATE_SCHEDULE',p:s})}
        onAdd={()=>{}}
      />
      <ComparisonModal visible={state.showComparisonModal} onClose={()=>dispatch({type:'TOGGLE_COMPARISON',p:false})}/>
    </View>
  );
}

// ════════════════════════════════════════
// STYLES
// ════════════════════════════════════════

// Chart styles
const chart = StyleSheet.create({
  container:{ backgroundColor:COLORS.card, borderRadius:16, padding:16, marginBottom:12, borderWidth:1, borderColor:COLORS.border },
  title:{ fontSize:13, fontWeight:'700', color:COLORS.text, marginBottom:12 },
  barsRow:{ flexDirection:'row', alignItems:'flex-end', justifyContent:'space-around' },
  barCol:{ alignItems:'center', flex:1 },
  bar:{ borderRadius:6, minHeight:4 },
  barVal:{ fontSize:9, color:COLORS.textSecondary, marginBottom:4, fontWeight:'600' },
  barLabel:{ fontSize:9, color:COLORS.textMuted, marginTop:4, textAlign:'center' },
  gridLine:{ position:'absolute', left:0, right:0, height:1, backgroundColor:COLORS.borderLight },
  trendDot:{ position:'absolute', width:10, height:10, borderRadius:5, borderWidth:2, borderColor:'#fff' },
  pieContainer:{ backgroundColor:COLORS.card, borderRadius:16, padding:16, marginBottom:12, borderWidth:1, borderColor:COLORS.border },
  stackBar:{ flexDirection:'row', borderRadius:8, overflow:'hidden', marginBottom:10 },
  stackSegment:{ height:'100%' },
  pieLegend:{ flexDirection:'row', flexWrap:'wrap', gap:8 },
  pieLegendItem:{ flexDirection:'row', alignItems:'center', gap:4 },
  pieLegendDot:{ width:8, height:8, borderRadius:4 },
  pieLegendLabel:{ fontSize:11, color:COLORS.textSecondary },
  pieLegendVal:{ fontSize:11, fontWeight:'700', color:COLORS.text },
});

// Comparison styles
const comp = StyleSheet.create({
  card:{ backgroundColor:COLORS.card, borderRadius:16, padding:16, marginBottom:12, borderWidth:1, borderColor:COLORS.border },
  title:{ fontSize:13, fontWeight:'700', color:COLORS.text, marginBottom:12 },
  row:{ flexDirection:'row', alignItems:'center', marginBottom:10 },
  col:{ flex:1, alignItems:'center' },
  vsBox:{ width:36, height:36, borderRadius:18, backgroundColor:COLORS.borderLight, alignItems:'center', justifyContent:'center', marginHorizontal:8 },
  vs:{ fontSize:11, fontWeight:'800', color:COLORS.textSecondary },
  periodLabel:{ fontSize:11, color:COLORS.textMuted, marginBottom:4 },
  value:{ fontSize:18, fontWeight:'800', color:COLORS.text },
  changeBadge:{ flexDirection:'row', alignItems:'center', justifyContent:'center', paddingVertical:6, paddingHorizontal:12, borderRadius:10, gap:6, marginBottom:8 },
  changeText:{ fontSize:12, fontWeight:'600' },
  drillRow:{ flexDirection:'row', alignItems:'center', justifyContent:'center', gap:4 },
  drillText:{ fontSize:11, color:COLORS.primary, fontWeight:'500' },
});

// Quick filter chip styles
const qfc = StyleSheet.create({
  chip:{ paddingHorizontal:14, paddingVertical:8, borderRadius:20, backgroundColor:COLORS.card, borderWidth:1.5, borderColor:COLORS.border, flexDirection:'row', alignItems:'center', gap:4 },
  chipActive:{ backgroundColor:COLORS.primary, borderColor:COLORS.primary },
  chipText:{ fontSize:13, fontWeight:'600', color:COLORS.textSecondary },
  chipTextActive:{ color:'#fff' },
});

// Bookmark styles
const bm = StyleSheet.create({
  section:{ marginBottom:16 },
  header:{ flexDirection:'row', alignItems:'center', gap:6, marginBottom:10 },
  headerText:{ fontSize:15, fontWeight:'700', color:COLORS.text, flex:1 },
  headerCount:{ fontSize:12, color:COLORS.textMuted, backgroundColor:COLORS.borderLight, paddingHorizontal:8, paddingVertical:2, borderRadius:10 },
  card:{ width:130, backgroundColor:COLORS.card, borderRadius:14, padding:12, borderWidth:1, borderColor:COLORS.border, position:'relative' },
  cardMain:{ alignItems:'center' },
  cardIcon:{ width:44, height:44, borderRadius:12, alignItems:'center', justifyContent:'center', marginBottom:8 },
  cardTitle:{ fontSize:13, fontWeight:'700', color:COLORS.text, textAlign:'center', marginBottom:2 },
  cardDesc:{ fontSize:10, color:COLORS.textMuted, textAlign:'center' },
  removeBtn:{ position:'absolute', top:8, right:8 },
});

// Action buttons
const ab = StyleSheet.create({
  btn:{ flexDirection:'row', alignItems:'center', gap:6, paddingHorizontal:14, paddingVertical:9, borderRadius:20, backgroundColor:COLORS.card, borderWidth:1.5, borderColor:COLORS.border },
  btnText:{ fontSize:13, fontWeight:'600', color:COLORS.primary },
  dot:{ width:7, height:7, borderRadius:3.5 },
  badge:{ backgroundColor:COLORS.warning, borderRadius:10, minWidth:18, height:18, alignItems:'center', justifyContent:'center', paddingHorizontal:4 },
  badgeText:{ fontSize:10, fontWeight:'700', color:'#fff' },
});

// Report View tab styles
const rv = StyleSheet.create({
  tabs:{ flexDirection:'row', marginHorizontal:16, marginTop:4, backgroundColor:COLORS.borderLight, borderRadius:12, padding:4 },
  tab:{ flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', paddingVertical:8, borderRadius:10, gap:6 },
  tabActive:{ backgroundColor:COLORS.card, shadowColor:'#000', shadowOpacity:0.06, shadowOffset:{width:0,height:1}, shadowRadius:4, elevation:2 },
  tabText:{ fontSize:13, fontWeight:'600', color:COLORS.textMuted },
  tabTextActive:{ color:COLORS.primary },
});

// GST Filing Dashboard styles
const gst = StyleSheet.create({
  modal:{ position:'absolute', bottom:0, left:0, right:0, backgroundColor:COLORS.card, borderTopLeftRadius:24, borderTopRightRadius:24, maxHeight:SCREEN_HEIGHT*0.85 },
  summaryRow:{ flexDirection:'row', gap:8, paddingHorizontal:16, marginBottom:12 },
  summaryItem:{ flex:1, borderRadius:12, padding:12, alignItems:'center' },
  summaryCount:{ fontSize:22, fontWeight:'800' },
  summaryLabel:{ fontSize:11, fontWeight:'600', marginTop:2 },
  colHeader:{ flexDirection:'row', paddingHorizontal:16, paddingBottom:8, borderBottomWidth:1, borderBottomColor:COLORS.border },
  colHeaderText:{ flex:1, fontSize:11, fontWeight:'700', color:COLORS.textMuted, textAlign:'center' },
  row:{ flexDirection:'row', alignItems:'center', backgroundColor:COLORS.bg, borderRadius:14, padding:14 },
  monthText:{ fontSize:14, fontWeight:'600', color:COLORS.text },
  dueText:{ fontSize:11, color:COLORS.textMuted, marginTop:1 },
  filedText:{ fontSize:11, color:COLORS.success, marginTop:1 },
  statusCell:{ flex:1, alignItems:'center', gap:2 },
  statusText:{ fontSize:9, fontWeight:'600' },
});

// Download History styles
const dh = StyleSheet.create({
  modal:{ position:'absolute', bottom:0, left:0, right:0, backgroundColor:COLORS.card, borderTopLeftRadius:24, borderTopRightRadius:24, maxHeight:SCREEN_HEIGHT*0.8 },
  row:{ flexDirection:'row', alignItems:'center', backgroundColor:COLORS.bg, borderRadius:14, padding:14, gap:12 },
  iconBox:{ width:44, height:44, borderRadius:12, alignItems:'center', justifyContent:'center' },
  rowTitle:{ fontSize:14, fontWeight:'600', color:COLORS.text, marginBottom:2 },
  rowMeta:{ fontSize:11, color:COLORS.textSecondary, marginBottom:1 },
  rowFile:{ fontSize:10, color:COLORS.textMuted, fontFamily:Platform.OS==='ios'?'Menlo':'monospace' },
  redownloadBtn:{ width:36, height:36, borderRadius:10, backgroundColor:COLORS.primaryLight, alignItems:'center', justifyContent:'center' },
});

// Schedule Modal styles
const sch = StyleSheet.create({
  modal:{ position:'absolute', bottom:0, left:0, right:0, backgroundColor:COLORS.card, borderTopLeftRadius:24, borderTopRightRadius:24, maxHeight:SCREEN_HEIGHT*0.8 },
  infoBanner:{ flexDirection:'row', alignItems:'center', backgroundColor:COLORS.primaryLight, borderRadius:12, padding:12, marginBottom:16, gap:8 },
  infoText:{ fontSize:12, color:COLORS.primary, flex:1 },
  card:{ backgroundColor:COLORS.bg, borderRadius:16, padding:16, marginBottom:10, borderWidth:1, borderColor:COLORS.border },
  cardHeader:{ flexDirection:'row', alignItems:'center', gap:12, marginBottom:10 },
  iconBox:{ width:40, height:40, borderRadius:12, alignItems:'center', justifyContent:'center' },
  cardTitle:{ fontSize:15, fontWeight:'700', color:COLORS.text },
  cardFreq:{ fontSize:12, color:COLORS.textSecondary, marginTop:2 },
  toggle:{ width:44, height:26, borderRadius:13, justifyContent:'center', paddingHorizontal:2 },
  toggleThumb:{ width:22, height:22, borderRadius:11, backgroundColor:'#fff', shadowColor:'#000', shadowOpacity:0.15, shadowOffset:{width:0,height:1}, shadowRadius:3, elevation:2 },
  cardBody:{ gap:6 },
  metaRow:{ flexDirection:'row', alignItems:'center', gap:6 },
  metaText:{ fontSize:12, color:COLORS.textSecondary, flex:1 },
  addBtn:{ flexDirection:'row', alignItems:'center', justifyContent:'center', paddingVertical:14, borderRadius:14, borderWidth:2, borderColor:COLORS.primary, borderStyle:'dashed', gap:8 },
  addBtnText:{ fontSize:14, fontWeight:'600', color:COLORS.primary },
});

// Comparison Modal styles
const cmp = StyleSheet.create({
  modal:{ position:'absolute', bottom:0, left:0, right:0, backgroundColor:COLORS.card, borderTopLeftRadius:24, borderTopRightRadius:24, maxHeight:SCREEN_HEIGHT*0.88 },
  periodRow:{ flexDirection:'row', alignItems:'center', marginBottom:16, gap:8 },
  periodSelect:{ flex:1 },
  periodSelectLabel:{ fontSize:11, color:COLORS.textMuted, marginBottom:4, fontWeight:'600', textTransform:'uppercase' },
  periodBtn:{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor:COLORS.primaryLight, paddingHorizontal:12, paddingVertical:10, borderRadius:12 },
  periodBtnText:{ fontSize:13, fontWeight:'600', color:COLORS.primary },
  vsCircle:{ width:40, height:40, borderRadius:20, backgroundColor:COLORS.borderLight, alignItems:'center', justifyContent:'center' },
  vsText:{ fontSize:11, fontWeight:'800', color:COLORS.textSecondary },
  chartCard:{ marginBottom:4 },
});

// Report Element Styles
const rs = StyleSheet.create({
  hCard:{ backgroundColor:'#4F46E5', borderRadius:16, padding:20, marginBottom:12, alignItems:'center' },
  hBadge:{ backgroundColor:'rgba(255,255,255,0.2)', paddingHorizontal:16, paddingVertical:6, borderRadius:20, marginBottom:8 },
  hBadgeT:{ color:'#fff', fontSize:18, fontWeight:'800' },
  hSub:{ color:'rgba(255,255,255,0.85)', fontSize:14, marginBottom:8 },
  hPeriod:{ flexDirection:'row', alignItems:'center', backgroundColor:'rgba(255,255,255,0.15)', paddingHorizontal:12, paddingVertical:5, borderRadius:12, gap:6, marginBottom:4 },
  hPeriodT:{ color:'#fff', fontSize:13, fontWeight:'600' },
  hFilter:{ color:'rgba(255,255,255,0.6)', fontSize:11, marginTop:4 },
  bCard:{ backgroundColor:'#F8FAFC', borderRadius:12, padding:14, marginBottom:16, borderWidth:1, borderColor:'#E2E8F0' },
  bRow:{ flexDirection:'row', justifyContent:'space-between', paddingVertical:4 },
  bL:{ fontSize:11, color:'#94A3B8', flex:1 }, bV:{ fontSize:11, color:'#334155', fontWeight:'600', flex:2, textAlign:'right' },
  secBox:{ flexDirection:'row', alignItems:'center', marginTop:20, marginBottom:12, gap:10 },
  secBadge:{ backgroundColor:'#6366F1', width:30, height:30, borderRadius:8, justifyContent:'center', alignItems:'center' },
  secBadgeT:{ color:'#fff', fontSize:11, fontWeight:'800' }, secTitle:{ fontSize:15, fontWeight:'700', color:'#1E293B', flex:1 },
  subBox:{ flexDirection:'row', alignItems:'center', paddingVertical:6, paddingHorizontal:4, gap:8 },
  subDot:{ width:5, height:5, borderRadius:3, backgroundColor:'#6366F1' }, subTitle:{ fontSize:12, fontWeight:'600', color:'#475569', flex:1 },
  dRow:{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingVertical:5, paddingHorizontal:12, minHeight:30 },
  dLabel:{ fontSize:12, color:'#64748B', flex:1, marginRight:8 }, dValue:{ fontSize:12, color:'#1E293B', fontWeight:'500', textAlign:'right' }, dBold:{ fontWeight:'700', color:'#1E293B' },
  tRow:{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingVertical:10, paddingHorizontal:12, backgroundColor:'#F1F5F9', borderRadius:8, marginVertical:4 },
  tLabel:{ fontSize:13, fontWeight:'700', color:'#1E293B' }, tValue:{ fontSize:13, fontWeight:'800', color:'#4F46E5' },
  div:{ height:1, backgroundColor:'#E2E8F0', marginVertical:6 }, divDot:{ borderStyle:'dashed' as any },
  spc:{ height:6 },
  pCard:{ backgroundColor:'#FAFBFF', borderRadius:10, padding:12, marginVertical:4, borderLeftWidth:3, borderLeftColor:'#6366F1' },
  pRow:{ flexDirection:'row', alignItems:'center', gap:10 },
  pIdx:{ width:26, height:26, borderRadius:13, backgroundColor:'#6366F1', justifyContent:'center', alignItems:'center' },
  pIdxT:{ color:'#fff', fontSize:11, fontWeight:'700' }, pName:{ fontSize:13, fontWeight:'700', color:'#1E293B' },
  pGst:{ fontSize:10, color:'#94A3B8', fontFamily:Platform.OS==='ios'?'Menlo':'monospace', marginTop:1 },
  invBox:{ flexDirection:'row', alignItems:'center', backgroundColor:'#EEF2FF', borderRadius:8, paddingVertical:7, paddingHorizontal:10, marginVertical:3, gap:6 },
  invNo:{ fontSize:12, fontWeight:'600', color:'#4F46E5', flex:1 }, invDate:{ fontSize:11, color:'#64748B' },
  sBadge:{ flexDirection:'row', alignItems:'center', alignSelf:'flex-start', paddingHorizontal:8, paddingVertical:3, borderRadius:10, gap:4, marginVertical:3, marginLeft:12 },
  sBadgeT:{ fontSize:10, fontWeight:'600' },
  sumBox:{ backgroundColor:'#F8FAFC', borderRadius:14, padding:16, marginTop:16, marginBottom:8, borderWidth:1, borderColor:'#E2E8F0' },
  sumTitle:{ fontSize:14, fontWeight:'700', color:'#1E293B', marginBottom:10, textAlign:'center' },
  sumRow:{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingVertical:6, paddingHorizontal:4, borderBottomWidth:1, borderBottomColor:'#F1F5F9' },
  sumRowHL:{ backgroundColor:'#EEF2FF', borderRadius:8, paddingHorizontal:10, marginHorizontal:-6, borderBottomWidth:0, marginTop:4 },
  sumL:{ fontSize:12, color:'#64748B' }, sumLHL:{ color:'#4F46E5', fontWeight:'700' },
  sumV:{ fontSize:12, color:'#1E293B', fontWeight:'600' }, sumVHL:{ color:'#4F46E5', fontWeight:'800', fontSize:13 },
  noteRow:{ flexDirection:'row', paddingVertical:3, paddingHorizontal:16, gap:6 },
  noteIdx:{ fontSize:11, color:'#6366F1', fontWeight:'700', minWidth:16 }, noteT:{ fontSize:11, color:'#475569', lineHeight:16, flex:1 },
  endBox:{ flexDirection:'row', alignItems:'center', justifyContent:'center', marginTop:20, marginBottom:12, gap:10 },
  endLine:{ height:1, backgroundColor:'#CBD5E1', flex:1 }, endT:{ fontSize:11, color:'#94A3B8', fontStyle:'italic' },
});

// Bundle Share styles
const bs = StyleSheet.create({
  modal:{ backgroundColor:'#fff', borderTopLeftRadius:24, borderTopRightRadius:24, maxHeight:'90%' },
  stepInd:{ fontSize:12, color:'#94A3B8', marginTop:2 },
  progBar:{ flexDirection:'row', justifyContent:'center', gap:8, paddingVertical:12, paddingHorizontal:20 },
  progDot:{ height:4, flex:1, borderRadius:2, backgroundColor:'#E2E8F0' }, progDotA:{ backgroundColor:'#6366F1' },
  qRow:{ flexDirection:'row', gap:8 },
  qBtn:{ flex:1, backgroundColor:'#F8FAFC', borderRadius:12, padding:12, alignItems:'center', borderWidth:1, borderColor:'#E2E8F0' },
  qBtnT:{ fontSize:12, fontWeight:'600', color:'#1E293B', marginTop:4 },
  ptRow:{ flexDirection:'row', gap:8 },
  ptBtn:{ flex:1, paddingVertical:12, borderRadius:10, backgroundColor:'#F8FAFC', borderWidth:1, borderColor:'#E2E8F0', alignItems:'center' },
  ptBtnA:{ backgroundColor:'#6366F1', borderColor:'#6366F1' }, ptBtnT:{ fontSize:14, fontWeight:'600', color:'#64748B' }, ptBtnTA:{ color:'#fff' },
  chkBox:{ flexDirection:'row', alignItems:'center', paddingVertical:12, paddingHorizontal:14, borderRadius:10, backgroundColor:'#F8FAFC', marginBottom:6, borderWidth:1, borderColor:'#E2E8F0', gap:10 },
  chkBoxA:{ backgroundColor:'#EEF2FF', borderColor:'#C7D2FE' },
  chk:{ width:22, height:22, borderRadius:6, borderWidth:2, borderColor:'#CBD5E1', justifyContent:'center', alignItems:'center' },
  chkA:{ backgroundColor:'#6366F1', borderColor:'#6366F1' },
  rDot:{ width:8, height:8, borderRadius:4 },
  chkLabel:{ fontSize:14, color:'#64748B', flex:1 }, chkLabelA:{ color:'#1E293B', fontWeight:'600' },
  selCount:{ flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, paddingVertical:12, backgroundColor:'#EEF2FF', borderRadius:10, marginTop:12 },
  selCountT:{ fontSize:13, fontWeight:'600', color:'#4F46E5' },
  svRow:{ flexDirection:'row', gap:8 },
  svBtn:{ flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, paddingVertical:12, borderRadius:10, backgroundColor:'#F8FAFC', borderWidth:1, borderColor:'#E2E8F0' },
  svBtnA:{ backgroundColor:'#6366F1', borderColor:'#6366F1' }, svBtnT:{ fontSize:12, fontWeight:'600', color:'#6366F1' }, svBtnTA:{ color:'#fff' },
  saveCaRow:{ flexDirection:'row', alignItems:'center', gap:10, paddingVertical:12 }, saveCaT:{ fontSize:13, color:'#64748B' },
  cfCard:{ backgroundColor:'#F8FAFC', borderRadius:16, padding:20, borderWidth:1, borderColor:'#E2E8F0' },
  cfTitle:{ fontSize:16, fontWeight:'700', color:'#1E293B', marginBottom:16, textAlign:'center' },
  cfSec:{ paddingVertical:8 }, cfL:{ fontSize:11, fontWeight:'600', color:'#94A3B8', textTransform:'uppercase', marginBottom:4 },
  cfV:{ fontSize:15, fontWeight:'600', color:'#1E293B' }, cfS:{ fontSize:13, color:'#64748B', marginTop:2 },
  cfDiv:{ height:1, backgroundColor:'#E2E8F0', marginVertical:8 },
  cfRRow:{ flexDirection:'row', alignItems:'center', gap:8, paddingVertical:3 },
  cfRDot:{ width:6, height:6, borderRadius:3 }, cfRT:{ fontSize:13, color:'#475569' },
  sendBtn:{ flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, paddingVertical:14, borderRadius:12, backgroundColor:'#10B981' },
  sendBtnT:{ fontSize:15, fontWeight:'700', color:'#fff' },
});

// Main styles
const sty = StyleSheet.create({
  container:{ flex:1, backgroundColor:COLORS.bg },
  scroll:{ flex:1 }, scrollInner:{ paddingHorizontal:16 },
  overlay:{ position:'absolute', top:0, left:0, right:0, bottom:0, backgroundColor:'rgba(0,0,0,0.5)' },
  dragHandle:{ width:36, height:4, backgroundColor:COLORS.border, borderRadius:2, alignSelf:'center', marginTop:12, marginBottom:8 },
  mHeader:{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:20, paddingVertical:16, borderBottomWidth:1, borderBottomColor:COLORS.border },
  mTitle:{ fontSize:18, fontWeight:'700', color:COLORS.text }, mSub:{ fontSize:12, color:COLORS.textMuted, marginTop:2 },
  closeBtn:{ width:40, height:40, borderRadius:12, backgroundColor:COLORS.borderLight, alignItems:'center', justifyContent:'center' },
  mActions:{ flexDirection:'row', gap:12, padding:20, borderTopWidth:1, borderTopColor:COLORS.border },
  cancelBtn:{ flex:1, paddingVertical:14, borderRadius:12, backgroundColor:COLORS.borderLight, alignItems:'center' },
  cancelBtnT:{ fontSize:15, fontWeight:'600', color:COLORS.textSecondary },
  applyBtn:{ flex:1, paddingVertical:14, borderRadius:12, backgroundColor:COLORS.primary, alignItems:'center' },
  applyBtnT:{ fontSize:15, fontWeight:'600', color:'#fff' },
  pageTitleSection:{ paddingTop:8, paddingBottom:4 },
  pageTitle:{ fontSize:28, fontWeight:'800', color:COLORS.text, letterSpacing:-0.4 },
  pageSubtitle:{ fontSize:13, color:COLORS.textSecondary, marginTop:4, marginBottom:12 },
  fLabel:{ fontSize:14, fontWeight:'600', color:COLORS.text, marginBottom:10 },
  secHeader:{ marginTop:20, marginBottom:10, paddingHorizontal:2 },
  secHeaderT:{ fontSize:17, fontWeight:'700', color:COLORS.text }, secHeaderS:{ fontSize:12, color:COLORS.textMuted, marginTop:2 },
  rCard:{ marginBottom:8, backgroundColor:COLORS.card, borderRadius:14, shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.04, shadowRadius:6, elevation:2 },
  rCardTouch:{ flexDirection:'row', alignItems:'center', padding:14 },
  rIcon:{ width:46, height:46, borderRadius:12, justifyContent:'center', alignItems:'center', marginRight:12 },
  rCardContent:{ flex:1, marginRight:4 }, rTitle:{ fontSize:15, fontWeight:'700', color:COLORS.text },
  rDesc:{ fontSize:12, color:COLORS.textMuted, marginTop:1 },
  rMeta:{ flexDirection:'row', alignItems:'center', marginTop:6, gap:8 },
  rFBadge:{ paddingHorizontal:8, paddingVertical:2, borderRadius:6 }, rFBadgeT:{ fontSize:10, fontWeight:'600' },
  rFiled:{ fontSize:10, color:COLORS.textMuted },
  rArrow:{ width:26, height:26, borderRadius:13, backgroundColor:COLORS.borderLight, justifyContent:'center', alignItems:'center' },
  filterModal:{ backgroundColor:'#fff', borderTopLeftRadius:24, borderTopRightRadius:24, maxHeight:'80%' },
  filterContent:{ padding:20 },
  monthGrid:{ flexDirection:'row', flexWrap:'wrap', gap:8 },
  monthItem:{ width:(SCREEN_WIDTH-72)/4, paddingVertical:12, borderRadius:10, backgroundColor:COLORS.bg, borderWidth:1, borderColor:COLORS.border, alignItems:'center' },
  monthItemA:{ backgroundColor:COLORS.primary, borderColor:COLORS.primary },
  monthItemT:{ fontSize:14, fontWeight:'500', color:COLORS.textSecondary }, monthItemTA:{ color:'#fff', fontWeight:'700' },
  yearRow:{ flexDirection:'row', flexWrap:'wrap', gap:8 },
  yearItem:{ paddingHorizontal:16, paddingVertical:10, borderRadius:10, backgroundColor:COLORS.bg, borderWidth:1, borderColor:COLORS.border },
  yearItemA:{ backgroundColor:COLORS.primary, borderColor:COLORS.primary },
  yearItemT:{ fontSize:14, fontWeight:'500', color:COLORS.textSecondary }, yearItemTA:{ color:'#fff', fontWeight:'700' },
  fyItem:{ flexDirection:'row', alignItems:'center', paddingHorizontal:16, paddingVertical:14, borderRadius:12, backgroundColor:COLORS.bg, borderWidth:1, borderColor:COLORS.border },
  fyItemA:{ backgroundColor:COLORS.primaryLight, borderColor:COLORS.primary },
  fyItemT:{ fontSize:15, fontWeight:'600', color:COLORS.text, flex:1 }, fyItemTA:{ color:COLORS.primary },
  fyItemS:{ fontSize:12, color:COLORS.textMuted, marginRight:8 }, fyItemSA:{ color:COLORS.primary },
  dateBtn:{ flexDirection:'row', alignItems:'center', gap:10, paddingHorizontal:16, paddingVertical:14, backgroundColor:COLORS.bg, borderRadius:12, borderWidth:1, borderColor:COLORS.border },
  dateBtnA:{ borderColor:COLORS.primary, backgroundColor:COLORS.primaryLight }, dateBtnT:{ fontSize:15, fontWeight:'500', color:COLORS.text },
  datePicker:{ marginTop:10, backgroundColor:COLORS.bg, borderRadius:12, padding:10 },
  dayBtn:{ width:38, height:38, borderRadius:19, justifyContent:'center', alignItems:'center', marginHorizontal:3 },
  dayBtnA:{ backgroundColor:COLORS.primary }, dayBtnT:{ fontSize:14, color:COLORS.textSecondary }, dayBtnTA:{ color:'#fff', fontWeight:'700' },
  fPreview:{ flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, padding:14, backgroundColor:COLORS.borderLight, borderRadius:10, marginTop:16 },
  fPreviewT:{ fontSize:14, fontWeight:'600', color:COLORS.primary },
  shareModal:{ backgroundColor:'#fff', borderTopLeftRadius:24, borderTopRightRadius:24, maxHeight:'80%' },
  ctRow:{ flexDirection:'row', gap:12, marginBottom:24 },
  ctBtn:{ flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, paddingVertical:14, borderRadius:12, backgroundColor:COLORS.bg, borderWidth:1, borderColor:COLORS.border },
  ctBtnA:{ backgroundColor:COLORS.primary, borderColor:COLORS.primary }, ctBtnT:{ fontSize:15, fontWeight:'600', color:COLORS.primary }, ctBtnTA:{ color:'#fff' },
  iGroup:{ marginBottom:16 }, iLabel:{ fontSize:14, fontWeight:'600', color:COLORS.text, marginBottom:8 },
  input:{ backgroundColor:COLORS.bg, borderRadius:12, paddingHorizontal:16, paddingVertical:14, fontSize:15, color:COLORS.text, borderWidth:1, borderColor:COLORS.border },
  inputErr:{ borderColor:COLORS.error }, tArea:{ minHeight:80, textAlignVertical:'top' },
  errT:{ fontSize:12, color:COLORS.error, marginTop:6 },
  shareBtn:{ flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8, paddingVertical:14, borderRadius:12, backgroundColor:COLORS.primary },
  shareBtnT:{ fontSize:15, fontWeight:'600', color:'#fff' }, disabled:{ opacity:0.6 },
  rvContainer:{ flex:1, backgroundColor:COLORS.bg },
  rvHeader:{ flexDirection:'row', alignItems:'center', paddingHorizontal:12, paddingVertical:10, borderBottomWidth:1, borderBottomColor:COLORS.border, backgroundColor:COLORS.card },
  backBtn:{ padding:8, marginRight:4 }, rvTitle:{ fontSize:16, fontWeight:'700', color:COLORS.text }, rvSub:{ fontSize:11, color:COLORS.textMuted, marginTop:1 },
  hActBtn:{ padding:8 },
  fChip:{ flexDirection:'row', alignItems:'center', justifyContent:'center', marginHorizontal:16, marginTop:8, paddingVertical:8, paddingHorizontal:14, backgroundColor:COLORS.primaryLight, borderRadius:10, gap:6 },
  fChipT:{ fontSize:12, fontWeight:'600', color:COLORS.primary, flex:1 },
  fChipBadge:{ backgroundColor:COLORS.primary, paddingHorizontal:8, paddingVertical:2, borderRadius:6 },
  fChipBadgeT:{ fontSize:9, fontWeight:'700', color:'#fff' },
  rvContent:{ flex:1 }, rvContentInner:{ padding:16 },
  rvFooter:{ flexDirection:'row', gap:10, paddingHorizontal:16, paddingTop:12, borderTopWidth:1, borderTopColor:COLORS.border, backgroundColor:COLORS.card },
  expBtn:{ flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, paddingVertical:12, borderRadius:10, backgroundColor:COLORS.primary },
  expBtnAlt:{ backgroundColor:COLORS.primaryLight, borderWidth:1, borderColor:'#C7D2FE' },
  expBtnShare:{ backgroundColor:COLORS.successLight, borderWidth:1, borderColor:'#A7F3D0' },
  expBtnT:{ fontSize:13, fontWeight:'600', color:'#fff' }, expBtnTAlt:{ color:COLORS.primary }, expBtnTShare:{ color:COLORS.success },
  infoBanner:{ flexDirection:'row', alignItems:'center', backgroundColor:COLORS.primaryLight, borderRadius:10, padding:12, marginBottom:12, gap:8 },
  infoT:{ fontSize:11, color:COLORS.primary, flex:1 },
});