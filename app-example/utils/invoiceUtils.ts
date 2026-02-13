// app-example/utils/invoiceUtils.ts

import type { Invoice, Payment, InvoiceSortOption, DateFilterOption } from '../types';

/**
 * Calculate invoice status based on balance and due date
 */
export const calculateInvoiceStatus = (
  balance: number,
  grandTotal: number,
  dueDate?: string
): Invoice['status'] => {
  if (balance === 0) {
    return 'paid';
  }

  if (balance > 0 && balance < grandTotal) {
    if (dueDate && new Date(dueDate) < new Date()) {
      return 'overdue';
    }
    return 'partial';
  }

  if (balance === grandTotal) {
    if (dueDate && new Date(dueDate) < new Date()) {
      return 'overdue';
    }
    return 'pending';
  }

  return 'pending';
};

/**
 * Format currency in Indian format
 */
export const formatCurrency = (amount: number): string => {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Format currency short form (Lakhs/Crores)
 */
export const formatCurrencyShort = (amount: number): string => {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)}Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}K`;
  }
  return `₹${amount.toFixed(2)}`;
};

/**
 * Format date in Indian format
 */
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Format date with time
 */
export const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Check if invoice is overdue
 */
export const isOverdue = (dueDate?: string, balance?: number): boolean => {
  if (!dueDate || !balance || balance === 0) return false;
  return new Date(dueDate) < new Date();
};

/**
 * Get days until due or days overdue
 */
export const getDueDays = (dueDate?: string): { days: number; isOverdue: boolean } | null => {
  if (!dueDate) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);

  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return {
    days: Math.abs(diffDays),
    isOverdue: diffDays < 0,
  };
};

/**
 * Calculate total paid amount from payments
 */
export const calculateTotalPaid = (payments: Payment[]): number => {
  return payments.reduce((sum, payment) => sum + payment.amount, 0);
};

/**
 * Get payment mode label
 */
export const getPaymentModeLabel = (mode: Payment['paymentMode']): string => {
  const labels: Record<Payment['paymentMode'], string> = {
    cash: 'Cash',
    upi: 'UPI',
    bank_transfer: 'Bank Transfer',
    cheque: 'Cheque',
    card: 'Card',
  };
  return labels[mode];
};

/**
 * Get payment mode icon
 */
export const getPaymentModeIcon = (mode: Payment['paymentMode']): string => {
  const icons: Record<Payment['paymentMode'], string> = {
    cash: 'cash-outline',
    upi: 'phone-portrait-outline',
    bank_transfer: 'business-outline',
    cheque: 'document-text-outline',
    card: 'card-outline',
  };
  return icons[mode];
};

/**
 * Filter invoices by date range
 */
export const filterByDateRange = (
  invoices: Invoice[],
  filter: DateFilterOption,
  customStart?: Date,
  customEnd?: Date
): Invoice[] => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (filter) {
    case 'today':
      return invoices.filter((inv) => {
        const invDate = new Date(inv.date);
        invDate.setHours(0, 0, 0, 0);
        return invDate.getTime() === today.getTime();
      });

    case 'this_week':
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      return invoices.filter((inv) => {
        const invDate = new Date(inv.date);
        return invDate >= weekStart && invDate <= today;
      });

    case 'this_month':
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      return invoices.filter((inv) => {
        const invDate = new Date(inv.date);
        return invDate >= monthStart && invDate <= today;
      });

    case 'custom':
      if (customStart && customEnd) {
        return invoices.filter((inv) => {
          const invDate = new Date(inv.date);
          return invDate >= customStart && invDate <= customEnd;
        });
      }
      return invoices;

    default:
      return invoices;
  }
};

/**
 * Sort invoices
 */
export const sortInvoices = (
  invoices: Invoice[],
  sortBy: InvoiceSortOption
): Invoice[] => {
  const sorted = [...invoices];

  switch (sortBy) {
    case 'latest':
      return sorted.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

    case 'oldest':
      return sorted.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );

    case 'amount_high':
      return sorted.sort((a, b) => b.grandTotal - a.grandTotal);

    case 'amount_low':
      return sorted.sort((a, b) => a.grandTotal - b.grandTotal);

    case 'due_date':
      return sorted.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });

    default:
      return sorted;
  }
};

/**
 * Generate invoice number
 */
export const generateInvoiceNumber = (prefix: string = 'INV'): string => {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}-${year}-${random}`;
};

/**
 * Calculate GST amounts
 */
export const calculateGST = (
  taxableAmount: number,
  gstRate: number,
  isInterState: boolean
): { cgst: number; sgst: number; igst: number; totalTax: number } => {
  if (isInterState) {
    const igst = (taxableAmount * gstRate) / 100;
    return {
      cgst: 0,
      sgst: 0,
      igst,
      totalTax: igst,
    };
  } else {
    const halfRate = gstRate / 2;
    const cgst = (taxableAmount * halfRate) / 100;
    const sgst = (taxableAmount * halfRate) / 100;
    return {
      cgst,
      sgst,
      igst: 0,
      totalTax: cgst + sgst,
    };
  }
};