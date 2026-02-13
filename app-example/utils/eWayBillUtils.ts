// utils/eWayBillUtils.ts

export interface EWayBillValidation {
  isValid: boolean;
  errors: string[];
}

export interface VehicleNumberValidation {
  isValid: boolean;
  error?: string;
}

export interface GSTINValidation {
  isValid: boolean;
  error?: string;
}

/**
 * GST E-Way Bill Rules:
 * - Mandatory for inter-state movement when value > ₹50,000
 * - Mandatory for intra-state movement as per state rules (usually > ₹50,000)
 * - Vehicle number is mandatory for Road transport
 * - Valid for 1 day per 100 km (or part thereof)
 * - Can be cancelled within 24 hours
 */

export const GST_RULES = {
  MIN_INVOICE_VALUE: 50000, // ₹50,000
  VALIDITY_PER_100KM: 1, // 1 day per 100 km
  CANCELLATION_HOURS: 24,
  VEHICLE_NUMBER_REGEX: /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,2}[0-9]{4}$/,
  GSTIN_REGEX: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
};

/**
 * Check if invoice is eligible for E-Way Bill
 */
export const isInvoiceEligible = (invoiceAmount: number): boolean => {
  return invoiceAmount >= GST_RULES.MIN_INVOICE_VALUE;
};

/**
 * Get eligibility message
 */
export const getEligibilityMessage = (invoiceAmount: number): string => {
  if (invoiceAmount < GST_RULES.MIN_INVOICE_VALUE) {
    return `E-Way Bill is required only for invoices ≥ ₹${GST_RULES.MIN_INVOICE_VALUE.toLocaleString('en-IN')}`;
  }
  return 'This invoice is eligible for E-Way Bill generation';
};

/**
 * Calculate E-Way Bill validity in days based on distance
 */
export const calculateValidity = (distanceKm: number): number => {
  if (distanceKm <= 0) return 0;
  return Math.ceil(distanceKm / 100) * GST_RULES.VALIDITY_PER_100KM;
};

/**
 * Calculate expiry date based on distance
 */
export const calculateExpiryDate = (
  startDate: Date,
  distanceKm: number
): Date => {
  const validityDays = calculateValidity(distanceKm);
  const expiryDate = new Date(startDate);
  expiryDate.setDate(expiryDate.getDate() + validityDays);
  return expiryDate;
};

/**
 * Check if E-Way Bill is expired
 */
export const isExpired = (expiryDate: string | Date): boolean => {
  const expiry = new Date(expiryDate);
  const now = new Date();
  return now > expiry;
};

/**
 * Check if E-Way Bill can be cancelled (within 24 hours)
 */
export const canBeCancelled = (createdAt: string | Date): boolean => {
  const created = new Date(createdAt);
  const now = new Date();
  const hoursDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
  return hoursDiff <= GST_RULES.CANCELLATION_HOURS;
};

/**
 * Get remaining time until expiry
 */
export const getRemainingTime = (
  expiryDate: string | Date
): {
  days: number;
  hours: number;
  minutes: number;
  isExpired: boolean;
  totalHours: number;
} => {
  const expiry = new Date(expiryDate);
  const now = new Date();
  const diff = expiry.getTime() - now.getTime();

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, isExpired: true, totalHours: 0 };
  }

  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  return { days, hours, minutes, isExpired: false, totalHours };
};

/**
 * Format remaining time for display
 */
export const formatRemainingTime = (expiryDate: string | Date): string | null => {
  const { days, hours, minutes, isExpired, totalHours } = getRemainingTime(expiryDate);

  if (isExpired) return null;

  if (days > 0) {
    return `${days}d ${hours}h remaining`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m remaining`;
  } else {
    return `${minutes}m remaining`;
  }
};

/**
 * Get warning level based on remaining time
 */
export const getWarningLevel = (
  expiryDate: string | Date
): 'none' | 'info' | 'warning' | 'critical' => {
  const { totalHours, isExpired } = getRemainingTime(expiryDate);

  if (isExpired) return 'critical';
  if (totalHours <= 6) return 'critical';
  if (totalHours <= 24) return 'warning';
  if (totalHours <= 48) return 'info';
  return 'none';
};

/**
 * Validate vehicle number (Indian format)
 */
export const validateVehicleNumber = (
  vehicleNumber: string
): VehicleNumberValidation => {
  const cleaned = vehicleNumber.trim().toUpperCase().replace(/\s+/g, '');

  if (!cleaned) {
    return { isValid: false, error: 'Vehicle number is required' };
  }

  if (!GST_RULES.VEHICLE_NUMBER_REGEX.test(cleaned)) {
    return {
      isValid: false,
      error: 'Invalid format. Use: MH12AB1234',
    };
  }

  return { isValid: true };
};

/**
 * Format vehicle number
 */
export const formatVehicleNumber = (vehicleNumber: string): string => {
  const cleaned = vehicleNumber.trim().toUpperCase().replace(/\s+/g, '');
  // Format: MH 12 AB 1234
  if (cleaned.length >= 10) {
    return cleaned.replace(
      /^([A-Z]{2})([0-9]{1,2})([A-Z]{1,2})([0-9]{4})$/,
      '$1 $2 $3 $4'
    );
  }
  return cleaned;
};

/**
 * Validate GSTIN
 */
export const validateGSTIN = (gstin: string): GSTINValidation => {
  const cleaned = gstin.trim().toUpperCase().replace(/\s+/g, '');

  if (!cleaned) {
    return { isValid: true }; // GSTIN is optional for transporter
  }

  if (cleaned.length !== 15) {
    return { isValid: false, error: 'GSTIN must be 15 characters' };
  }

  if (!GST_RULES.GSTIN_REGEX.test(cleaned)) {
    return { isValid: false, error: 'Invalid GSTIN format' };
  }

  return { isValid: true };
};

/**
 * Validate E-Way Bill form
 */
export const validateEWayBillForm = (data: {
  invoiceId?: string;
  invoiceAmount?: number;
  transportMode: string;
  vehicleNumber?: string;
  transporterName?: string;
  transporterId?: string;
  distance?: string;
}): EWayBillValidation => {
  const errors: string[] = [];

  // Invoice validation
  if (!data.invoiceId) {
    errors.push('Please select an invoice');
  }

  if (data.invoiceAmount && data.invoiceAmount < GST_RULES.MIN_INVOICE_VALUE) {
    errors.push(
      `Invoice amount must be ≥ ₹${GST_RULES.MIN_INVOICE_VALUE.toLocaleString('en-IN')}`
    );
  }

  // Transport mode validation
  if (!data.transportMode) {
    errors.push('Please select transport mode');
  }

  // Vehicle number validation (mandatory for road transport)
  if (data.transportMode === 'road') {
    if (!data.vehicleNumber) {
      errors.push('Vehicle number is required for road transport');
    } else {
      const vehicleValidation = validateVehicleNumber(data.vehicleNumber);
      if (!vehicleValidation.isValid && vehicleValidation.error) {
        errors.push(vehicleValidation.error);
      }
    }
  }

  // Distance validation
  if (!data.distance || data.distance.trim() === '') {
    errors.push('Distance is required');
  } else {
    const dist = parseFloat(data.distance);
    if (isNaN(dist) || dist <= 0) {
      errors.push('Distance must be greater than 0');
    } else if (dist > 4000) {
      errors.push('Distance seems unusually high. Please verify.');
    }
  }

  // Transporter GSTIN validation (if provided)
  if (data.transporterId) {
    const gstinValidation = validateGSTIN(data.transporterId);
    if (!gstinValidation.isValid && gstinValidation.error) {
      errors.push(gstinValidation.error);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Generate E-Way Bill number (mock)
 */
export const generateEWayBillNumber = (): string => {
  const timestamp = Date.now().toString().slice(-10);
  const random = Math.floor(Math.random() * 90) + 10;
  return `EWB-24${timestamp}${random}`;
};