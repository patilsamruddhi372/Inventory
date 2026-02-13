export const isValidGSTIN = (gstin: string): boolean => {
  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return gstinRegex.test(gstin.toUpperCase());
};

export const isValidPAN = (pan: string): boolean => {
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
  return panRegex.test(pan.toUpperCase());
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidPhone = (phone: string): boolean => {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 || (cleaned.length === 12 && cleaned.startsWith('91'));
};

export const isValidHSN = (hsn: string): boolean => {
  const hsnRegex = /^[0-9]{4,8}$/;
  return hsnRegex.test(hsn);
};

export const isValidVehicleNumber = (vehicleNo: string): boolean => {
  const vehicleRegex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;
  return vehicleRegex.test(vehicleNo.replace(/\s/g, '').toUpperCase());
};

export const isPositiveNumber = (value: string | number): boolean => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return !isNaN(num) && num > 0;
};

export const isNonNegativeNumber = (value: string | number): boolean => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return !isNaN(num) && num >= 0;
};

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export const validateInvoiceForm = (data: {
  partyId?: string;
  items?: Array<{ itemId: string; quantity: number; rate: number }>;
  invoiceNumber?: string;
  invoiceDate?: string;
}): ValidationResult => {
  const errors: Record<string, string> = {};

  if (!data.partyId) {
    errors.partyId = 'Please select a party';
  }

  if (!data.items || data.items.length === 0) {
    errors.items = 'Please add at least one item';
  }

  if (!data.invoiceNumber) {
    errors.invoiceNumber = 'Invoice number is required';
  }

  if (!data.invoiceDate) {
    errors.invoiceDate = 'Invoice date is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validatePartyForm = (data: {
  name?: string;
  gstin?: string;
  phone?: string;
  email?: string;
}): ValidationResult => {
  const errors: Record<string, string> = {};

  if (!data.name || data.name.trim().length === 0) {
    errors.name = 'Party name is required';
  }

  if (data.gstin && !isValidGSTIN(data.gstin)) {
    errors.gstin = 'Invalid GSTIN format';
  }

  if (data.phone && !isValidPhone(data.phone)) {
    errors.phone = 'Invalid phone number';
  }

  if (data.email && !isValidEmail(data.email)) {
    errors.email = 'Invalid email address';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateItemForm = (data: {
  name?: string;
  salePrice?: number | string;
  purchasePrice?: number | string;
  gstRate?: number | string;
  hsn?: string;
}): ValidationResult => {
  const errors: Record<string, string> = {};

  if (!data.name || data.name.trim().length === 0) {
    errors.name = 'Item name is required';
  }

  if (!data.salePrice || !isPositiveNumber(data.salePrice)) {
    errors.salePrice = 'Valid sale price is required';
  }

  if (data.purchasePrice && !isNonNegativeNumber(data.purchasePrice)) {
    errors.purchasePrice = 'Invalid purchase price';
  }

  if (data.gstRate !== undefined && !isNonNegativeNumber(data.gstRate)) {
    errors.gstRate = 'Invalid GST rate';
  }

  if (data.hsn && !isValidHSN(data.hsn)) {
    errors.hsn = 'HSN code must be 4-8 digits';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};