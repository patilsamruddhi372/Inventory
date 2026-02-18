// screens/GenerateEWayBillScreen.tsx

import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Text,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  Modal,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../types/navigation';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// ─── COLORS ──────────────────────────────────────────────
const COLORS = {
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
  success: '#10B981',
  successLight: '#ECFDF5',
  danger: '#EF4444',
  dangerLight: '#FEF2F2',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
};

const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
};

// ─── TYPES ───────────────────────────────────────────────
interface FormData {
  invoiceNo: string;
  invoiceDate: string;
  customerName: string;
  totalInvoiceValue: string;
  fromGstin: string;
  fromBusinessName: string;
  fromState: string;
  fromAddress: string;
  fromPincode: string;
  toGstin: string;
  toPartyName: string;
  toState: string;
  toAddress: string;
  toPincode: string;
  transporterId: string;
  transporterName: string;
  transporterPhone: string;
  documentNo: string;
  documentDate: string;
  transportMode: string;
  approxDistance: string;
  vehicleNumber: string;
}

interface Invoice {
  id: string;
  number: string;
  date: string;
  customerName: string;
  totalAmount: number;
  buyerGstin: string;
  buyerName: string;
  buyerState: string;
  buyerAddress: string;
  buyerPincode: string;
}

interface SavedTransporter {
  id: string;
  gstin: string;
  name: string;
  phone: string;
  lastUsed: string;
}

// ─── MOCK DATA ───────────────────────────────────────────
const MOCK_INVOICES: Invoice[] = [
  {
    id: '1',
    number: 'INV-2024-001',
    date: '2024-01-15',
    customerName: 'ABC Traders Pvt Ltd',
    totalAmount: 578200,
    buyerGstin: '29ABCDE1234F1Z5',
    buyerName: 'ABC Traders Pvt Ltd',
    buyerState: 'Karnataka',
    buyerAddress: '45, Industrial Area, Whitefield, Bangalore',
    buyerPincode: '560066',
  },
  {
    id: '2',
    number: 'INV-2024-002',
    date: '2024-01-16',
    customerName: 'XYZ Enterprises',
    totalAmount: 125000,
    buyerGstin: '07XYZAB1234C5D6',
    buyerName: 'XYZ Enterprises',
    buyerState: 'Delhi',
    buyerAddress: '12, Connaught Place, New Delhi',
    buyerPincode: '110001',
  },
  {
    id: '3',
    number: 'INV-2024-003',
    date: '2024-01-17',
    customerName: 'Tech Solutions Inc',
    totalAmount: 345600,
    buyerGstin: '33MNOPQ9012R3S7',
    buyerName: 'Tech Solutions Inc',
    buyerState: 'Tamil Nadu',
    buyerAddress: '78, Anna Nagar, Chennai',
    buyerPincode: '600040',
  },
  {
    id: '4',
    number: 'INV-2024-004',
    date: '2024-01-18',
    customerName: 'Global Industries Ltd',
    totalAmount: 892100,
    buyerGstin: '24PQRST1234U5V6',
    buyerName: 'Global Industries Ltd',
    buyerState: 'Gujarat',
    buyerAddress: '56, GIDC, Vatva, Ahmedabad',
    buyerPincode: '382445',
  },
];

const MOCK_TRANSPORTERS: SavedTransporter[] = [
  {
    id: '1',
    gstin: '27AABCT1234D1ZP',
    name: 'Fast Logistics Pvt Ltd',
    phone: '+91 98765 43210',
    lastUsed: '2024-01-15',
  },
  {
    id: '2',
    gstin: '27BCDEA5678E2ZQ',
    name: 'Quick Transport Services',
    phone: '+91 98765 43211',
    lastUsed: '2024-01-10',
  },
  {
    id: '3',
    gstin: '33CDEFB9012F3ZR',
    name: 'Express Cargo',
    phone: '+91 98765 43212',
    lastUsed: '2024-01-08',
  },
  {
    id: '4',
    gstin: '29GHIJK3456L7MN',
    name: 'Delhi Fast Movers',
    phone: '+91 98765 43213',
    lastUsed: '2024-01-05',
  },
];

const TRANSPORT_MODES = ['Road', 'Rail', 'Air', 'Ship'];

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu & Kashmir',
];

// ─── UTILITY FUNCTIONS ───────────────────────────────────
const validateVehicleNumber = (vehicleNo: string): { isValid: boolean; error?: string } => {
  if (!vehicleNo) return { isValid: false, error: 'Required' };
  
  const cleaned = vehicleNo.replace(/[-\s]/g, '').toUpperCase();
  const regex = /^[A-Z]{2}\d{2}[A-Z]{1,2}\d{4}$/;
  
  if (!regex.test(cleaned)) {
    return { isValid: false, error: 'Invalid format (e.g., MH-12-AB-1234)' };
  }
  
  return { isValid: true };
};

const formatVehicleNumber = (input: string): string => {
  const cleaned = input.replace(/[-\s]/g, '').toUpperCase();
  if (cleaned.length <= 4) return cleaned;
  if (cleaned.length <= 6) return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  if (cleaned.length <= 10) return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 6)}-${cleaned.slice(6)}`;
  return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 6)}-${cleaned.slice(6, 10)}`;
};

const calculateDistance = async (fromPincode: string, toPincode: string): Promise<number> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const distance = Math.floor(Math.random() * 950) + 50;
      resolve(distance);
    }, 1500);
  });
};

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

// ─── MAIN COMPONENT ──────────────────────────────────────
export default function GenerateEWayBillScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const buttonScale = useRef(new Animated.Value(1)).current;

  const [formData, setFormData] = useState<FormData>({
    invoiceNo: '',
    invoiceDate: '',
    customerName: '',
    totalInvoiceValue: '',
    fromGstin: '27AABCU9603R1ZM',
    fromBusinessName: 'My Business Enterprises',
    fromState: 'Maharashtra',
    fromAddress: '123, Business Park, Andheri East, Mumbai',
    fromPincode: '400069',
    toGstin: '',
    toPartyName: '',
    toState: '',
    toAddress: '',
    toPincode: '',
    transporterId: '',
    transporterName: '',
    transporterPhone: '',
    documentNo: '',
    documentDate: '',
    transportMode: 'Road',
    approxDistance: '',
    vehicleNumber: '',
  });

  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showTransporterModal, setShowTransporterModal] = useState(false);
  const [showStateModal, setShowStateModal] = useState(false);
  const [calculatingDistance, setCalculatingDistance] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const updateField = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  // ✅ Auto-fill from Invoice
  const handleSelectInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setFormData((prev) => ({
      ...prev,
      invoiceNo: invoice.number,
      invoiceDate: invoice.date,
      customerName: invoice.customerName,
      totalInvoiceValue: invoice.totalAmount.toString(),
      toGstin: invoice.buyerGstin,
      toPartyName: invoice.buyerName,
      toState: invoice.buyerState,
      toAddress: invoice.buyerAddress,
      toPincode: invoice.buyerPincode,
    }));
    setShowInvoiceModal(false);
    Alert.alert('✓ Invoice Loaded', 'All invoice details have been auto-filled!');
  };

  // ✅ Auto-fill Saved Transporter
  const handleSelectTransporter = (transporter: SavedTransporter) => {
    setFormData((prev) => ({
      ...prev,
      transporterId: transporter.gstin,
      transporterName: transporter.name,
      transporterPhone: transporter.phone,
    }));
    setShowTransporterModal(false);
  };

  // ✅ Auto-calculate Distance
  const handleAutoCalculateDistance = async () => {
    if (!formData.fromPincode || !formData.toPincode) {
      Alert.alert('Missing Information', 'Please enter both From and To pincodes');
      return;
    }

    setCalculatingDistance(true);
    try {
      const distance = await calculateDistance(formData.fromPincode, formData.toPincode);
      updateField('approxDistance', distance.toString());
      Alert.alert(
        '✓ Distance Calculated',
        `Approximate distance: ${distance} km\n\nBased on pincodes:\n${formData.fromPincode} → ${formData.toPincode}`
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to calculate distance. Please try again.');
    } finally {
      setCalculatingDistance(false);
    }
  };

  // ✅ Vehicle Number Format Validation
  const handleVehicleNumberChange = (text: string) => {
    const formatted = formatVehicleNumber(text);
    updateField('vehicleNumber', formatted);
    
    if (text.length > 0) {
      const validation = validateVehicleNumber(text);
      if (!validation.isValid) {
        setErrors((prev) => ({ ...prev, vehicleNumber: validation.error }));
      }
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<FormData> = {};

    if (!formData.invoiceNo.trim()) newErrors.invoiceNo = 'Required';
    if (!formData.invoiceDate.trim()) newErrors.invoiceDate = 'Required';
    if (!formData.customerName.trim()) newErrors.customerName = 'Required';
    if (!formData.totalInvoiceValue.trim()) {
      newErrors.totalInvoiceValue = 'Required';
    } else if (parseFloat(formData.totalInvoiceValue) < 50000) {
      newErrors.totalInvoiceValue = 'Minimum ₹50,000';
    }

    if (!formData.toGstin.trim()) {
      newErrors.toGstin = 'Required';
    } else if (formData.toGstin.length !== 15) {
      newErrors.toGstin = 'Must be 15 characters';
    }
    if (!formData.toPartyName.trim()) newErrors.toPartyName = 'Required';
    if (!formData.toState.trim()) newErrors.toState = 'Required';

    if (!formData.approxDistance.trim()) {
      newErrors.approxDistance = 'Required';
    } else if (parseInt(formData.approxDistance) <= 0) {
      newErrors.approxDistance = 'Must be > 0';
    }
    
    if (!formData.vehicleNumber.trim()) {
      newErrors.vehicleNumber = 'Required';
    } else {
      const validation = validateVehicleNumber(formData.vehicleNumber);
      if (!validation.isValid) {
        newErrors.vehicleNumber = validation.error;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePrepare = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.96, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    if (validateForm()) {
      const isNewTransporter = !MOCK_TRANSPORTERS.find(
        t => t.gstin === formData.transporterId
      );
      
      if (isNewTransporter && formData.transporterId && formData.transporterName) {
        Alert.alert(
          '✓ E-Way Bill Prepared',
          'Your E-Way Bill has been generated successfully!\n\nTransporter saved to your list for future use.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert(
          '✓ E-Way Bill Prepared',
          'Your E-Way Bill has been generated successfully!',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.card} />

      {/* ═══ HEADER ═══ */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Generate E-Way Bill</Text>
          <Text style={styles.headerSubtitle}>Complete all required fields</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ✅ AUTO-FILL FROM INVOICE BUTTON */}
          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => setShowInvoiceModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.quickActionIcon}>
              <Ionicons name="document-text" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.quickActionContent}>
              <Text style={styles.quickActionTitle}>
                {selectedInvoice ? 'Invoice Selected' : 'Select from Invoice'}
              </Text>
              <Text style={styles.quickActionDesc}>
                {selectedInvoice
                  ? `${selectedInvoice.number} - ${selectedInvoice.customerName}`
                  : 'Auto-fill all details from existing invoice'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
          </TouchableOpacity>

          {/* SECTION 1: INVOICE DETAILS */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, { backgroundColor: COLORS.primaryLight }]}>
                <Ionicons name="document-text" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Invoice Details</Text>
                <Text style={styles.cardSubtitle}>Enter invoice information</Text>
              </View>
            </View>

            <View style={styles.cardContent}>
              <View style={styles.row}>
                <View style={styles.column}>
                  <Text style={styles.label}>
                    Invoice No <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.input, errors.invoiceNo && styles.inputError]}
                    placeholder="INV-2024-001"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.invoiceNo}
                    onChangeText={(text) => updateField('invoiceNo', text)}
                    autoCapitalize="characters"
                  />
                  {errors.invoiceNo && (
                    <Text style={styles.errorText}>{errors.invoiceNo}</Text>
                  )}
                </View>

                <View style={styles.column}>
                  <Text style={styles.label}>
                    Invoice Date <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.input, errors.invoiceDate && styles.inputError]}
                    placeholder="DD/MM/YYYY"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.invoiceDate}
                    onChangeText={(text) => updateField('invoiceDate', text)}
                  />
                  {errors.invoiceDate && (
                    <Text style={styles.errorText}>{errors.invoiceDate}</Text>
                  )}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>
                  Customer Name <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.customerName && styles.inputError]}
                  placeholder="Enter customer name"
                  placeholderTextColor={COLORS.textTertiary}
                  value={formData.customerName}
                  onChangeText={(text) => updateField('customerName', text)}
                />
                {errors.customerName && (
                  <Text style={styles.errorText}>{errors.customerName}</Text>
                )}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>
                  Total Invoice Value <Text style={styles.required}>*</Text>
                </Text>
                <View
                  style={[
                    styles.amountInput,
                    errors.totalInvoiceValue && styles.inputError,
                  ]}
                >
                  <View style={styles.currencyBadge}>
                    <Text style={styles.currencySymbol}>₹</Text>
                  </View>
                  <TextInput
                    style={styles.amountField}
                    placeholder="50,000.00"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.totalInvoiceValue}
                    onChangeText={(text) => updateField('totalInvoiceValue', text)}
                    keyboardType="numeric"
                  />
                </View>
                {errors.totalInvoiceValue && (
                  <Text style={styles.errorText}>{errors.totalInvoiceValue}</Text>
                )}
                <Text style={styles.hint}>Minimum amount: ₹50,000</Text>
              </View>
            </View>
          </View>

          {/* SECTION 2: ADDRESS DETAILS */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, { backgroundColor: COLORS.successLight }]}>
                <Ionicons name="location" size={22} color={COLORS.success} />
              </View>
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Address Details</Text>
                <Text style={styles.cardSubtitle}>From & To addresses</Text>
              </View>
            </View>

            <View style={styles.cardContent}>
              {/* FROM (Seller) - Auto-filled */}
              <View style={styles.addressSection}>
                <View style={styles.addressHeader}>
                  <View style={styles.addressBadge}>
                    <Ionicons name="business" size={14} color={COLORS.success} />
                    <Text style={styles.addressBadgeText}>FROM (Seller)</Text>
                  </View>
                  <View style={styles.autoFilledBadge}>
                    <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
                    <Text style={styles.autoFilledText}>Auto-filled</Text>
                  </View>
                </View>

                <View style={styles.readOnlySection}>
                  <View style={styles.field}>
                    <Text style={styles.label}>GSTIN</Text>
                    <View style={styles.readOnlyInput}>
                      <Ionicons name="shield-checkmark" size={16} color={COLORS.textTertiary} />
                      <Text style={styles.readOnlyText}>{formData.fromGstin}</Text>
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Business Name</Text>
                    <View style={styles.readOnlyInput}>
                      <Ionicons name="business" size={16} color={COLORS.textTertiary} />
                      <Text style={styles.readOnlyText}>{formData.fromBusinessName}</Text>
                    </View>
                  </View>

                  <View style={styles.row}>
                    <View style={styles.column}>
                      <Text style={styles.label}>State</Text>
                      <View style={styles.readOnlyInput}>
                        <Ionicons name="location" size={16} color={COLORS.textTertiary} />
                        <Text style={styles.readOnlyText}>{formData.fromState}</Text>
                      </View>
                    </View>

                    <View style={styles.column}>
                      <Text style={styles.label}>Pincode</Text>
                      <View style={styles.readOnlyInput}>
                        <Ionicons name="pin" size={16} color={COLORS.textTertiary} />
                        <Text style={styles.readOnlyText}>{formData.fromPincode}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>

              {/* Arrow Divider */}
              <View style={styles.arrowDivider}>
                <View style={styles.arrowLine} />
                <View style={styles.arrowCircle}>
                  <Ionicons name="arrow-down" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.arrowLine} />
              </View>

              {/* TO (Buyer) */}
              <View style={styles.addressSection}>
                <View style={styles.addressHeader}>
                  <View style={[styles.addressBadge, { backgroundColor: COLORS.primaryLight }]}>
                    <Ionicons name="location" size={14} color={COLORS.primary} />
                    <Text style={[styles.addressBadgeText, { color: COLORS.primary }]}>
                      TO (Buyer)
                    </Text>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    GSTIN <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.input, errors.toGstin && styles.inputError]}
                    placeholder="29ABCDE1234F1Z5"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.toGstin}
                    onChangeText={(text) => updateField('toGstin', text.toUpperCase())}
                    autoCapitalize="characters"
                    maxLength={15}
                  />
                  {errors.toGstin && (
                    <Text style={styles.errorText}>{errors.toGstin}</Text>
                  )}
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    Party Name <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.input, errors.toPartyName && styles.inputError]}
                    placeholder="Enter buyer name"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.toPartyName}
                    onChangeText={(text) => updateField('toPartyName', text)}
                  />
                  {errors.toPartyName && (
                    <Text style={styles.errorText}>{errors.toPartyName}</Text>
                  )}
                </View>

                <View style={styles.row}>
                  <View style={styles.column}>
                    <Text style={styles.label}>
                      State <Text style={styles.required}>*</Text>
                    </Text>
                    <TouchableOpacity
                      style={[styles.selectInput, errors.toState && styles.inputError]}
                      onPress={() => setShowStateModal(true)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={formData.toState ? styles.selectText : styles.selectPlaceholder}
                      >
                        {formData.toState || 'Select state'}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color={COLORS.textTertiary} />
                    </TouchableOpacity>
                    {errors.toState && (
                      <Text style={styles.errorText}>{errors.toState}</Text>
                    )}
                  </View>

                  <View style={styles.column}>
                    <Text style={styles.label}>Pincode</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter pincode"
                      placeholderTextColor={COLORS.textTertiary}
                      value={formData.toPincode}
                      onChangeText={(text) => updateField('toPincode', text)}
                      keyboardType="numeric"
                      maxLength={6}
                    />
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* ✅ SAVED TRANSPORTER BUTTON */}
          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => setShowTransporterModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: COLORS.warningLight }]}>
              <Ionicons name="bus" size={24} color={COLORS.warning} />
            </View>
            <View style={styles.quickActionContent}>
              <Text style={styles.quickActionTitle}>
                {formData.transporterName ? 'Transporter Selected' : 'Choose Saved Transporter'}
              </Text>
              <Text style={styles.quickActionDesc}>
                {formData.transporterName || 'Select from your saved transporters list'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
          </TouchableOpacity>

          {/* SECTION 3: TRANSPORTATION DETAILS */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="bus" size={22} color="#F59E0B" />
              </View>
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Transportation Details</Text>
                <Text style={styles.cardSubtitle}>Optional information</Text>
              </View>
            </View>

            <View style={styles.cardContent}>
              <View style={styles.field}>
                <Text style={styles.label}>Transporter ID (GSTIN)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter transporter GSTIN (Optional)"
                  placeholderTextColor={COLORS.textTertiary}
                  value={formData.transporterId}
                  onChangeText={(text) => updateField('transporterId', text.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={15}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Transporter Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter transporter name (Optional)"
                  placeholderTextColor={COLORS.textTertiary}
                  value={formData.transporterName}
                  onChangeText={(text) => updateField('transporterName', text)}
                />
              </View>

              <View style={styles.row}>
                <View style={styles.column}>
                  <Text style={styles.label}>Document No</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="LR/Bilty No"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.documentNo}
                    onChangeText={(text) => updateField('documentNo', text)}
                  />
                </View>

                <View style={styles.column}>
                  <Text style={styles.label}>Document Date</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="DD/MM/YYYY"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.documentDate}
                    onChangeText={(text) => updateField('documentDate', text)}
                  />
                </View>
              </View>
            </View>
          </View>

          {/* SECTION 4: VEHICLE DETAILS */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, { backgroundColor: '#DBEAFE' }]}>
                <Ionicons name="car" size={22} color="#3B82F6" />
              </View>
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Vehicle Details</Text>
                <Text style={styles.cardSubtitle}>Transport & vehicle info</Text>
              </View>
            </View>

            <View style={styles.cardContent}>
              <View style={styles.field}>
                <Text style={styles.label}>
                  Mode of Transport <Text style={styles.required}>*</Text>
                </Text>
                <View style={styles.modeGrid}>
                  {TRANSPORT_MODES.map((mode) => (
                    <TouchableOpacity
                      key={mode}
                      style={[
                        styles.modeButton,
                        formData.transportMode === mode && styles.modeButtonActive,
                      ]}
                      onPress={() => updateField('transportMode', mode)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={
                          mode === 'Road' ? 'car' :
                          mode === 'Rail' ? 'train' :
                          mode === 'Air' ? 'airplane' : 'boat'
                        }
                        size={20}
                        color={formData.transportMode === mode ? '#FFF' : COLORS.textSecondary}
                      />
                      <Text
                        style={[
                          styles.modeText,
                          formData.transportMode === mode && styles.modeTextActive,
                        ]}
                      >
                        {mode}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* ✅ Auto-calculate Distance */}
              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>
                    Distance (KM) <Text style={styles.required}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={styles.autoCalcButton}
                    onPress={handleAutoCalculateDistance}
                    disabled={calculatingDistance}
                    activeOpacity={0.7}
                  >
                    {calculatingDistance ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : (
                      <>
                        <Ionicons name="navigate" size={14} color={COLORS.primary} />
                        <Text style={styles.autoCalcText}>Auto Calculate</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
                <View style={[styles.input, errors.approxDistance && styles.inputError, { flexDirection: 'row', alignItems: 'center' }]}>
                  <Ionicons name="navigate" size={16} color={COLORS.textTertiary} style={{ marginRight: 8 }} />
                  <TextInput
                    style={{ flex: 1, fontSize: 15, color: COLORS.text, padding: 0 }}
                    placeholder="450"
                    placeholderTextColor={COLORS.textTertiary}
                    value={formData.approxDistance}
                    onChangeText={(text) => updateField('approxDistance', text)}
                    keyboardType="numeric"
                  />
                </View>
                {errors.approxDistance && (
                  <Text style={styles.errorText}>{errors.approxDistance}</Text>
                )}
              </View>

              {/* ✅ Vehicle Number with Format Validation */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Vehicle Number <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={[styles.input, errors.vehicleNumber && styles.inputError]}
                  placeholder="MH-12-AB-1234"
                  placeholderTextColor={COLORS.textTertiary}
                  value={formData.vehicleNumber}
                  onChangeText={handleVehicleNumberChange}
                  autoCapitalize="characters"
                  maxLength={14}
                />
                {errors.vehicleNumber && (
                  <Text style={styles.errorText}>{errors.vehicleNumber}</Text>
                )}
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle" size={16} color={COLORS.primary} />
                  <Text style={styles.infoText}>
                    Format: XX-00-XX-0000 (e.g., MH-12-AB-1234)
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>

        {/* ═══ FOOTER BUTTON ═══ */}
        <View style={[styles.footer, { paddingBottom: insets.bottom || 20 }]}>
          <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
            <TouchableOpacity
              style={styles.prepareButton}
              onPress={handlePrepare}
              activeOpacity={0.9}
            >
              <View style={styles.buttonIconCircle}>
                <Ionicons name="document-text" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.prepareButtonText}>Prepare E-Way Bill</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>

      {/* ═══════════════════════════════════════════════ */}
      {/* ✅ INVOICE SELECTION MODAL */}
      {/* ═══════════════════════════════════════════════ */}
      <Modal
        visible={showInvoiceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInvoiceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Invoice</Text>
              <TouchableOpacity
                onPress={() => setShowInvoiceModal(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={MOCK_INVOICES}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.invoiceItem}
                  onPress={() => handleSelectInvoice(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.invoiceItemHeader}>
                    <View style={styles.invoiceItemLeft}>
                      <Text style={styles.invoiceItemNumber}>{item.number}</Text>
                      <Text style={styles.invoiceItemCustomer}>{item.customerName}</Text>
                    </View>
                    <View style={styles.invoiceItemRight}>
                      <Text style={styles.invoiceItemAmount}>
                        {formatCurrency(item.totalAmount)}
                      </Text>
                      <Text style={styles.invoiceItemDate}>{formatDate(item.date)}</Text>
                    </View>
                  </View>
                  <View style={styles.invoiceItemFooter}>
                    <View style={styles.invoiceItemBadge}>
                      <Ionicons name="shield-checkmark" size={12} color={COLORS.primary} />
                      <Text style={styles.invoiceItemBadgeText}>{item.buyerGstin}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
                  </View>
                </TouchableOpacity>
              )}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 20 }}
            />
          </View>
        </View>
      </Modal>

      {/* ═══════════════════════════════════════════════ */}
      {/* ✅ TRANSPORTER SELECTION MODAL */}
      {/* ═══════════════════════════════════════════════ */}
      <Modal
        visible={showTransporterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTransporterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Saved Transporters</Text>
              <TouchableOpacity
                onPress={() => setShowTransporterModal(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={MOCK_TRANSPORTERS}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.transporterItem}
                  onPress={() => handleSelectTransporter(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.transporterItemIcon}>
                    <Ionicons name="bus" size={24} color={COLORS.warning} />
                  </View>
                  <View style={styles.transporterItemContent}>
                    <Text style={styles.transporterItemName}>{item.name}</Text>
                    <Text style={styles.transporterItemGstin}>{item.gstin}</Text>
                    {item.phone && (
                      <Text style={styles.transporterItemPhone}>{item.phone}</Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
                </TouchableOpacity>
              )}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 20 }}
            />
          </View>
        </View>
      </Modal>

      {/* ═══════════════════════════════════════════════ */}
      {/* STATE SELECTION MODAL */}
      {/* ═══════════════════════════════════════════════ */}
      <Modal
        visible={showStateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select State</Text>
              <TouchableOpacity
                onPress={() => setShowStateModal(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={STATES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.stateOption}
                  onPress={() => {
                    updateField('toState', item);
                    setShowStateModal(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.stateOptionText}>{item}</Text>
                  {formData.toState === item && (
                    <Ionicons name="checkmark-circle" size={22} color={COLORS.success} />
                  )}
                </TouchableOpacity>
              )}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 20 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // ═══ HEADER ═══
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },

  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // ═══ SCROLL VIEW ═══
  scrollView: {
    flex: 1,
  },

  scrollContent: {
    padding: 16,
  },

  // ═══ QUICK ACTION CARD ═══
  quickActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    ...SHADOWS.small,
  },

  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quickActionContent: {
    flex: 1,
    marginLeft: 12,
  },

  quickActionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },

  quickActionDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },

  // ═══ CARD ═══
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    ...SHADOWS.medium,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.background,
  },

  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardTitleContainer: {
    marginLeft: 12,
    flex: 1,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },

  cardSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  cardContent: {
    padding: 16,
  },

  // ═══ FORM FIELDS ═══
  field: {
    marginBottom: 16,
  },

  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },

  column: {
    flex: 1,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },

  required: {
    color: COLORS.danger,
    fontSize: 13,
  },

  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 15,
    color: COLORS.text,
  },

  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight,
  },

  errorText: {
    fontSize: 11,
    color: COLORS.danger,
    marginTop: 4,
    marginLeft: 4,
    fontWeight: '500',
  },

  hint: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 4,
    marginLeft: 4,
  },

  // ═══ AMOUNT INPUT ═══
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: 'hidden',
  },

  currencyBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  currencySymbol: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFF',
  },

  amountField: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '600',
  },

  // ═══ ADDRESS SECTION ═══
  addressSection: {
    marginBottom: 16,
  },

  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  addressBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },

  addressBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.success,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  autoFilledBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 4,
  },

  autoFilledText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.success,
  },

  readOnlySection: {
    backgroundColor: COLORS.borderLight,
    borderRadius: 12,
    padding: 12,
  },

  readOnlyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },

  readOnlyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  // ═══ ARROW DIVIDER ═══
  arrowDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },

  arrowLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },

  arrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 12,
  },

  // ═══ SELECT INPUT ═══
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
  },

  selectText: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },

  selectPlaceholder: {
    fontSize: 15,
    color: COLORS.textTertiary,
  },

  // ═══ MODE GRID ═══
  modeGrid: {
    flexDirection: 'row',
    gap: 10,
  },

  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 6,
  },

  modeButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  modeText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  modeTextActive: {
    color: '#FFF',
  },

  // ═══ LABEL ROW ═══
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  autoCalcButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },

  autoCalcText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ═══ INFO BOX ═══
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    padding: 12,
    gap: 10,
    marginTop: 8,
  },

  infoText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.primary,
    lineHeight: 18,
  },

  // ═══ FOOTER ═══
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    ...SHADOWS.medium,
  },

  prepareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 12,
    ...SHADOWS.medium,
  },

  buttonIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  prepareButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFF',
    flex: 1,
    textAlign: 'center',
  },

  // ═══ MODAL ═══
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },

  modalContainer: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },

  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ═══ INVOICE ITEM ═══
  invoiceItem: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  invoiceItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  invoiceItemLeft: {
    flex: 1,
  },

  invoiceItemNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },

  invoiceItemCustomer: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  invoiceItemRight: {
    alignItems: 'flex-end',
  },

  invoiceItemAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.success,
    marginBottom: 2,
  },

  invoiceItemDate: {
    fontSize: 12,
    color: COLORS.textTertiary,
  },

  invoiceItemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  invoiceItemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },

  invoiceItemBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // ═══ TRANSPORTER ITEM ═══
  transporterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },

  transporterItemIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  transporterItemContent: {
    flex: 1,
  },

  transporterItemName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },

  transporterItemGstin: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },

  transporterItemPhone: {
    fontSize: 12,
    color: COLORS.textTertiary,
  },

  // ═══ STATE OPTION ═══
  stateOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },

  stateOptionText: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
});