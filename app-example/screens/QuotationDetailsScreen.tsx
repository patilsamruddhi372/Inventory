// screens/QuotationDetailsScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Animated,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Types
interface QuotationItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  rate: number;
  gst: number;
  amount: number;
  unit?: string;
  hsnCode?: string;
}

interface Quotation {
  id: string;
  quotationNumber: string;
  customerName: string;
  date: string;
  validUntil: string;
  totalAmount: number;
  status: 'approved' | 'pending' | 'expired' | 'rejected';
  itemCount: number;
  items: QuotationItem[];
  notes?: string;
  gstin?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  termsAndConditions?: string;
}

// Define proper navigation types
type RootStackParamList = {
  QuotationList: undefined;
  QuotationDetails: { quotation?: Quotation };
  NewQuotation: { isNew?: boolean; fromInvoice?: boolean };
  NewInvoice: {
    fromQuotation?: boolean;
    quotationId?: string;
    quotationNumber?: string;
    invoiceNumber?: string;
    partyName?: string;
    gstin?: string;
    address?: string;
    phone?: string;
    email?: string;
    items?: any[];
    subtotal?: number;
    taxAmount?: number;
    totalAmount?: number;
    discountAmount?: number;
    notes?: string;
    termsAndConditions?: string;
    invoiceDate?: string;
    dueDate?: string;
  };
  InvoiceListForQuotation: undefined;
};

type RootStackNav = NativeStackNavigationProp<RootStackParamList>;

// Colors
const COLORS = {
  primary: '#4F46E5',
  primaryDark: '#4338CA',
  primaryLight: '#EEF2FF',
  success: '#10B981',
  successDark: '#059669',
  successLight: '#ECFDF5',
  warning: '#F59E0B',
  warningDark: '#D97706',
  warningLight: '#FFFBEB',
  danger: '#EF4444',
  dangerDark: '#DC2626',
  dangerLight: '#FEF2F2',
  purple: '#8B5CF6',
  purpleDark: '#7C3AED',
  purpleLight: '#F5F3FF',
  blue: '#3B82F6',
  blueLight: '#EFF6FF',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  overlay: 'rgba(0, 0, 0, 0.5)',
} as const;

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
    shadowRadius: 16,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
};

// Mock Data
const MOCK_QUOTATION: Quotation = {
  id: '1',
  quotationNumber: 'QT-2024-001',
  customerName: 'ABC Traders',
  date: '2024-01-20',
  validUntil: '2024-02-04',
  totalAmount: 147500,
  status: 'approved',
  itemCount: 3,
  gstin: '27ABCDE1234F1Z5',
  customerAddress:
    '123, Business Park, Andheri East, Mumbai, Maharashtra - 400069',
  customerPhone: '+91 9876543210',
  customerEmail: 'contact@abctraders.com',
  subtotal: 125000,
  taxAmount: 22500,
  discountAmount: 0,
  notes: 'Payment within 30 days. Delivery charges extra as applicable.',
  termsAndConditions:
    '1. Goods once sold will not be taken back\n2. Payment within 30 days\n3. Subject to Mumbai Jurisdiction',
  items: [
    {
      id: '1',
      name: 'Laptop Dell Inspiron 15',
      description: '15.6" Display, 8GB RAM, 512GB SSD',
      quantity: 2,
      unit: 'Nos',
      rate: 45000,
      gst: 18,
      amount: 106200,
      hsnCode: '8471',
    },
    {
      id: '2',
      name: 'Wireless Mouse',
      description: 'Logitech M235',
      quantity: 5,
      unit: 'Nos',
      rate: 800,
      gst: 18,
      amount: 4720,
      hsnCode: '8471',
    },
    {
      id: '3',
      name: 'USB Keyboard',
      description: 'Mechanical Gaming Keyboard',
      quantity: 3,
      unit: 'Nos',
      rate: 2500,
      gst: 18,
      amount: 8850,
      hsnCode: '8471',
    },
  ],
};

// Utilities
const formatCurrency = (amount: number): string => {
  return `₹${amount.toLocaleString('en-IN')}`;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getDaysRemaining = (validUntil: string): number => {
  const today = new Date();
  const valid = new Date(validUntil);
  return Math.ceil(
    (valid.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
};

const getStatusConfig = (status: string) => {
  switch (status) {
    case 'approved':
      return {
        color: COLORS.success,
        bg: COLORS.successLight,
        label: 'Approved',
        icon: 'checkmark-circle',
      };
    case 'pending':
      return {
        color: COLORS.warning,
        bg: COLORS.warningLight,
        label: 'Pending',
        icon: 'time',
      };
    case 'expired':
      return {
        color: COLORS.danger,
        bg: COLORS.dangerLight,
        label: 'Expired',
        icon: 'close-circle',
      };
    case 'rejected':
      return {
        color: COLORS.textSecondary,
        bg: COLORS.borderLight,
        label: 'Rejected',
        icon: 'close-circle',
      };
    default:
      return {
        color: COLORS.textSecondary,
        bg: COLORS.borderLight,
        label: status,
        icon: 'help-circle',
      };
  }
};

// Header Component
const DetailsHeader: React.FC<{
  onBack: () => void;
  onShare: () => void;
  onPrint: () => void;
}> = React.memo(({ onBack, onShare, onPrint }) => (
  <View style={styles.header}>
    <TouchableOpacity
      style={styles.headerButton}
      onPress={onBack}
      activeOpacity={0.7}
    >
      <Ionicons name="arrow-back" size={24} color={COLORS.text} />
    </TouchableOpacity>

    <Text style={styles.headerTitle}>Quotation Details</Text>

    <View style={styles.headerActions}>
      <TouchableOpacity
        style={styles.headerButton}
        onPress={onShare}
        activeOpacity={0.7}
      >
        <Feather name="share-2" size={20} color={COLORS.text} />
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.headerButton}
        onPress={onPrint}
        activeOpacity={0.7}
      >
        <Feather name="printer" size={20} color={COLORS.text} />
      </TouchableOpacity>
    </View>
  </View>
));

// Item Card Component
const ItemCard: React.FC<{
  item: QuotationItem;
  index: number;
}> = React.memo(({ item, index }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideX = useRef(new Animated.Value(-30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.spring(slideX, {
        toValue: 0,
        tension: 50,
        friction: 7,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  return (
    <Animated.View
      style={[
        styles.itemCard,
        {
          opacity: fadeAnim,
          transform: [{ translateX: slideX }],
        },
      ]}
    >
      <View style={styles.itemHeader}>
        <View style={styles.itemIndexBadge}>
          <Text style={styles.itemIndex}>{index + 1}</Text>
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{item.name}</Text>
          {item.description && (
            <Text style={styles.itemDescription}>{item.description}</Text>
          )}
          {item.hsnCode && (
            <Text style={styles.itemHsn}>HSN: {item.hsnCode}</Text>
          )}
        </View>
      </View>

      <View style={styles.itemDetails}>
        <View style={styles.itemDetailRow}>
          <Text style={styles.itemDetailLabel}>Quantity</Text>
          <Text style={styles.itemDetailValue}>
            {item.quantity} {item.unit || 'Nos'}
          </Text>
        </View>
        <View style={styles.itemDetailRow}>
          <Text style={styles.itemDetailLabel}>Rate</Text>
          <Text style={styles.itemDetailValue}>
            {formatCurrency(item.rate)}
          </Text>
        </View>
        <View style={styles.itemDetailRow}>
          <Text style={styles.itemDetailLabel}>GST</Text>
          <Text style={styles.itemDetailValue}>{item.gst}%</Text>
        </View>
        <View style={[styles.itemDetailRow, styles.itemTotalRow]}>
          <Text style={styles.itemDetailLabel}>Total</Text>
          <Text style={styles.itemTotalAmount}>
            {formatCurrency(item.amount)}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
});

// Main Component
export default function QuotationDetailsScreen() {
  const navigation = useNavigation<RootStackNav>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const [quotation] = useState<Quotation>(
    route.params?.quotation || MOCK_QUOTATION
  );

  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const statusConfig = getStatusConfig(quotation.status);
  const daysRemaining = getDaysRemaining(quotation.validUntil);
  const isExpired = daysRemaining < 0;
  const canConvert =
    quotation.status === 'approved' || quotation.status === 'pending';

  const handleBack = () => navigation.goBack();

  const handleShare = () => {
    Alert.alert('Share', 'Share functionality will be implemented');
  };

  const handlePrint = () => {
    Alert.alert('Print', 'Print functionality will be implemented');
  };

  // ✅ MAIN FUNCTION: Create Invoice from Quotation
  const handleCreateInvoice = () => {
    if (!canConvert) {
      Alert.alert(
        'Cannot Convert',
        'This quotation cannot be converted to an invoice'
      );
      return;
    }

    // Calculate subtotal and tax
    const calculatedSubtotal = quotation.items.reduce(
      (sum, item) => sum + item.quantity * item.rate,
      0
    );
    const calculatedTax = quotation.items.reduce(
      (sum, item) => sum + (item.amount - item.quantity * item.rate),
      0
    );

    // Generate Invoice Number
    const now = new Date();
    const invoiceNumber = `INV-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;

    // ✅ Navigate to NewInvoice with ALL quotation data
    navigation.navigate('NewInvoice', {
      // Source info
      fromQuotation: true,
      quotationId: quotation.id,
      quotationNumber: quotation.quotationNumber,
      invoiceNumber: invoiceNumber,

      // Customer Details
      partyName: quotation.customerName,
      gstin: quotation.gstin || '',
      address: quotation.customerAddress || '',
      phone: quotation.customerPhone || '',
      email: quotation.customerEmail || '',

      // Items (mapped for invoice)
      items: quotation.items.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description || '',
        quantity: item.quantity,
        unit: item.unit || 'Nos',
        rate: item.rate,
        gst: item.gst,
        amount: item.amount,
        hsnCode: item.hsnCode || '',
      })),

      // Amounts
      subtotal: quotation.subtotal || calculatedSubtotal,
      taxAmount: quotation.taxAmount || calculatedTax,
      totalAmount: quotation.totalAmount,
      discountAmount: quotation.discountAmount || 0,

      // Additional Info
      notes: quotation.notes || '',
      termsAndConditions: quotation.termsAndConditions || '',

      // Dates
      invoiceDate: now.toISOString().split('T')[0],
      dueDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
    });
  };

  // Calculate totals
  const subtotal = quotation.items.reduce(
    (sum, item) => sum + item.quantity * item.rate,
    0
  );
  const taxAmount = quotation.items.reduce(
    (sum, item) => sum + (item.amount - item.quantity * item.rate),
    0
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      {/* Fixed Header */}
      <DetailsHeader
        onBack={handleBack}
        onShare={handleShare}
        onPrint={handlePrint}
      />

      {/* Animated Header Background */}
      <Animated.View
        style={[styles.animatedHeaderBg, { opacity: headerOpacity }]}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* Quotation Header Card */}
        <View style={styles.quotationHeaderCard}>
          <View style={styles.quotationNumberSection}>
            <View style={styles.quotationNumberBadge}>
              <MaterialCommunityIcons
                name="file-document-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.quotationNumber}>
                {quotation.quotationNumber}
              </Text>
            </View>
            <View
              style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}
            >
              <Ionicons
                name={statusConfig.icon as any}
                size={14}
                color={statusConfig.color}
              />
              <Text
                style={[styles.statusText, { color: statusConfig.color }]}
              >
                {statusConfig.label}
              </Text>
            </View>
          </View>

          <View style={styles.dateSection}>
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>Created On</Text>
              <Text style={styles.dateValue}>
                {formatDate(quotation.date)}
              </Text>
            </View>
            <View style={styles.dateDivider} />
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>Valid Until</Text>
              <Text
                style={[
                  styles.dateValue,
                  isExpired && { color: COLORS.danger },
                ]}
              >
                {formatDate(quotation.validUntil)}
              </Text>
              {!isExpired && daysRemaining <= 5 && (
                <Text style={styles.expiryWarning}>
                  {daysRemaining} day{daysRemaining !== 1 ? 's' : ''} left
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* From Quotation Badge */}
        <View style={styles.quotationSourceBadge}>
          <Ionicons name="link" size={14} color={COLORS.primary} />
          <Text style={styles.quotationSourceText}>
            Quotation: {quotation.quotationNumber}
          </Text>
        </View>

        {/* Customer Details Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="person-outline"
                size={16}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.sectionTitle}>Customer Details</Text>
          </View>

          <View style={styles.customerDetails}>
            <Text style={styles.customerName}>
              {quotation.customerName}
            </Text>

            {quotation.customerAddress && (
              <View style={styles.customerRow}>
                <Ionicons
                  name="location-outline"
                  size={14}
                  color={COLORS.textTertiary}
                />
                <Text style={styles.customerText}>
                  {quotation.customerAddress}
                </Text>
              </View>
            )}

            {quotation.gstin && (
              <View style={styles.customerRow}>
                <MaterialCommunityIcons
                  name="file-document"
                  size={14}
                  color={COLORS.textTertiary}
                />
                <Text style={styles.customerText}>
                  GSTIN: {quotation.gstin}
                </Text>
              </View>
            )}

            {quotation.customerPhone && (
              <View style={styles.customerRow}>
                <Ionicons
                  name="call-outline"
                  size={14}
                  color={COLORS.textTertiary}
                />
                <Text style={styles.customerText}>
                  {quotation.customerPhone}
                </Text>
              </View>
            )}

            {quotation.customerEmail && (
              <View style={styles.customerRow}>
                <Ionicons
                  name="mail-outline"
                  size={14}
                  color={COLORS.textTertiary}
                />
                <Text style={styles.customerText}>
                  {quotation.customerEmail}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Items Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="cube-outline"
                size={16}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.sectionTitle}>
              Items ({quotation.items.length})
            </Text>
          </View>

          {quotation.items.map((item, index) => (
            <ItemCard key={item.id} item={item} index={index} />
          ))}
        </View>

        {/* Amount Summary */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons
                name="calculator-outline"
                size={16}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.sectionTitle}>Amount Summary</Text>
          </View>

          <View style={styles.amountSummary}>
            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Subtotal</Text>
              <Text style={styles.amountValue}>
                {formatCurrency(subtotal)}
              </Text>
            </View>

            {quotation.discountAmount !== undefined &&
              quotation.discountAmount > 0 && (
                <View style={styles.amountRow}>
                  <Text style={styles.amountLabel}>Discount</Text>
                  <Text style={styles.amountValue}>
                    - {formatCurrency(quotation.discountAmount)}
                  </Text>
                </View>
              )}

            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Tax (GST)</Text>
              <Text style={styles.amountValue}>
                {formatCurrency(taxAmount)}
              </Text>
            </View>

            <View style={styles.amountDivider} />

            <View style={styles.amountRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(quotation.totalAmount)}
              </Text>
            </View>
          </View>
        </View>

        {/* Notes & Terms */}
        {(quotation.notes || quotation.termsAndConditions) && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons
                  name="document-text-outline"
                  size={16}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.sectionTitle}>Additional Information</Text>
            </View>

            {quotation.notes && (
              <View style={styles.notesSection}>
                <Text style={styles.notesTitle}>Notes</Text>
                <Text style={styles.notesText}>{quotation.notes}</Text>
              </View>
            )}

            {quotation.termsAndConditions && (
              <View style={styles.notesSection}>
                <Text style={styles.notesTitle}>Terms & Conditions</Text>
                <Text style={styles.notesText}>
                  {quotation.termsAndConditions}
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Button */}
      {canConvert && (
        <View
          style={[
            styles.bottomActions,
            { paddingBottom: insets.bottom || 20 },
          ]}
        >
          <TouchableOpacity
            style={styles.createInvoiceButton}
            onPress={handleCreateInvoice}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="file-export"
              size={20}
              color="#FFF"
            />
            <Text style={styles.createInvoiceText}>Create Invoice</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      )}

      {!canConvert && quotation.status === 'expired' && (
        <View
          style={[
            styles.bottomActions,
            { paddingBottom: insets.bottom || 20 },
          ]}
        >
          <View style={styles.expiredNotice}>
            <Ionicons
              name="information-circle"
              size={20}
              color={COLORS.danger}
            />
            <Text style={styles.expiredText}>
              This quotation has expired
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 10,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  animatedHeaderBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: COLORS.card,
    zIndex: 5,
  },
  scrollContent: {
    padding: 16,
  },
  quotationHeaderCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    ...SHADOWS.small,
  },
  quotationNumberSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  quotationNumberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quotationNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  dateItem: {
    flex: 1,
    alignItems: 'center',
  },
  dateLabel: {
    fontSize: 12,
    color: COLORS.textTertiary,
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  dateDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.borderLight,
    marginHorizontal: 16,
  },
  expiryWarning: {
    fontSize: 10,
    color: COLORS.warning,
    marginTop: 2,
  },
  quotationSourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    marginBottom: 16,
  },
  quotationSourceText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    ...SHADOWS.small,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  customerDetails: {
    gap: 12,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  customerText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  itemCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  itemIndexBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIndex: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  itemInfo: {
    flex: 1,
    marginLeft: 10,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemHsn: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  itemDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  itemDetailRow: {
    width: '45%',
  },
  itemDetailLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  itemDetailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemTotalRow: {
    width: '100%',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    marginTop: 8,
  },
  itemTotalAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.success,
  },
  amountSummary: {
    gap: 12,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  amountValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  amountDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.success,
  },
  notesSection: {
    marginTop: 12,
  },
  notesTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  notesText: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 20,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOWS.medium,
  },
  createInvoiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  createInvoiceText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  expiredNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerLight,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  expiredText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
});