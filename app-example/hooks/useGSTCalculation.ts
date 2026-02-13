import { useMemo } from 'react';

interface GSTInput {
  amount: number;
  gstRate: number;
  isInterState: boolean;
  isInclusive?: boolean;
}

interface GSTOutput {
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  totalAmount: number;
}

export const useGSTCalculation = ({
  amount,
  gstRate,
  isInterState,
  isInclusive = false,
}: GSTInput): GSTOutput => {
  return useMemo(() => {
    let taxableAmount: number;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isInclusive) {
      // Calculate taxable amount from inclusive price
      taxableAmount = (amount * 100) / (100 + gstRate);
    } else {
      taxableAmount = amount;
    }

    const totalTax = (taxableAmount * gstRate) / 100;

    if (isInterState) {
      igst = totalTax;
    } else {
      cgst = totalTax / 2;
      sgst = totalTax / 2;
    }

    const totalAmount = taxableAmount + totalTax;

    return {
      taxableAmount: Math.round(taxableAmount * 100) / 100,
      cgst: Math.round(cgst * 100) / 100,
      sgst: Math.round(sgst * 100) / 100,
      igst: Math.round(igst * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
    };
  }, [amount, gstRate, isInterState, isInclusive]);
};

export default useGSTCalculation;