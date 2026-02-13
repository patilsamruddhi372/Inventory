// app-example/types.ts
import type { NavigatorScreenParams } from '@react-navigation/native';

/** ---------- Domain types ---------- */

export type InvoiceStatus =
  | 'pending'
  | 'paid'
  | 'overdue'
  | 'draft'
  | 'cancelled';

export interface InvoiceItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  price: number;
  discount?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: 'sale' | 'purchase';
  partyId: string;
  partyName: string;
  date: string;
  items: InvoiceItem[];
  subtotal: number;
  totalDiscount: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalTax: number;
  grandTotal: number;
  amountPaid: number;
  balance: number;
  status: InvoiceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Business {
  id?: string;
  name: string;
  type: 'trading' | 'manufacturing' | 'service' | 'other';
  gstRegistered: boolean;
  gstNumber?: string;
  trackStock: boolean;
}

/** ---------- Navigation types ---------- */

export type MainTabParamList = {
  Dashboard: undefined;
  Sales: undefined;
  Stock: undefined;
  Reports: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Registration: undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  NewInvoice: { invoiceId?: string } | undefined;
  PurchaseEntry: undefined;
  Items: undefined;
  Parties: undefined;
  EWayBill: undefined;
  Settings: undefined;
};