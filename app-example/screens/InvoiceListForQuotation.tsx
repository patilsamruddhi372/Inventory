// screens/InvoiceListForQuotation.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Animated,
  Alert,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Types
interface InvoiceItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  unit: string;
  rate: number;
  gst: number;
  amount: number;
  hsnCode?: string;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  date: string;
  dueDate: string;
  totalAmount: number;
  status: 'paid' | 'unpaid' | 'partial' | 'overdue';
  itemCount: number;
  items: InvoiceItem[];
  gstin?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  subtotal?: number;
  taxAmount?: number;
  discountAmount?: number;
  notes?: string;
  termsAndConditions?: string;
}

// Navigation Types
type RootStackParamList = {
  QuotationList: undefined;
  NewQuotation: {
    fromInvoice?: boolean;
    invoiceId?: string;
    invoiceNumber?: string;
    customerName?: string;
    gstin?: string;
    customerAddress?: string;
    customerPhone?: string;
    customerEmail?: string;
    items?: any[];
    subtotal?: number;
    taxAmount?: number;
    discountAmount?: number;
    totalAmount?: number;
    notes?: string;
    termsAndConditions?: string;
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
};

// Mock Invoices Data
const MOCK_INVOICES: Invoice[] = [
  {
    id: '1',
    invoiceNumber: 'INV-2024-001',
    customerName: 'ABC Traders',
    date: '2024-01-15',
    dueDate: '2024-02-15',
    totalAmount: 147500,
    status: 'paid',
    itemCount: 3,
    gstin: '27ABCDE1234F1Z5',
    customerAddress: '123, Business Park, Andheri East, Mumbai - 400069',
    customerPhone: '+91 9876543210',
    customerEmail: 'contact@abctraders.com',
    subtotal: 125000,
    taxAmount: 22500,
    discountAmount: 0,
    notes: 'Payment received on time.',
    termsAndConditions: '1. Goods once sold will not be taken back\n2. Payment within 30 days',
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
  },
  {
    id: '2',
    invoiceNumber: 'INV-2024-002',
    customerName: 'XYZ Enterprises',
    date: '2024-01-18',
    dueDate: '2024-02-18',
    totalAmount: 89000,
    status: 'unpaid',
    itemCount: 2,
    gstin: '27PQRST5678G2H6',
    customerAddress: 'Tower B, Hinjewadi IT Park, Pune - 411057',
    customerPhone: '+91 9988776655',
    customerEmail: 'info@xyzenterprises.com',
    subtotal: 75424,
    taxAmount: 13576,
    notes: 'Pending payment reminder sent.',
    items: [
      {
        id: '1',
        name: 'Monitor 27" 4K',
        description: 'Dell UltraSharp 4K Monitor',
        quantity: 2,
        unit: 'Nos',
        rate: 35000,
        gst: 18,
        amount: 82600,
        hsnCode: '8528',
      },
      {
        id: '2',
        name: 'HDMI Cable',
        description: '2m Premium HDMI Cable',
        quantity: 4,
        unit: 'Nos',
        rate: 500,
        gst: 18,
        amount: 2360,
        hsnCode: '8544',
      },
    ],
  },
  {
    id: '3',
    invoiceNumber: 'INV-2024-003',
    customerName: 'Global Industries',
    date: '2024-01-20',
    dueDate: '2024-02-20',
    totalAmount: 325000,
    status: 'partial',
    itemCount: 4,
    gstin: '33MNOPQ9012R3S7',
    customerAddress: 'Guindy Industrial Estate, Chennai - 600032',
    customerPhone: '+91 9123456789',
    customerEmail: 'purchase@globalind.com',
    subtotal: 275424,
    taxAmount: 49576,
    notes: '50% advance received. Balance pending.',
    termsAndConditions: '1. 50% advance payment\n2. Balance on delivery',
    items: [
      {
        id: '1',
        name: 'Server HP ProLiant',
        description: 'DL380 Gen10 Server',
        quantity: 1,
        unit: 'Nos',
        rate: 250000,
        gst: 18,
        amount: 295000,
        hsnCode: '8471',
      },
      {
        id: '2',
        name: 'Network Switch',
        description: '24-Port Managed Switch',
        quantity: 2,
        unit: 'Nos',
        rate: 12000,
        gst: 18,
        amount: 28320,
        hsnCode: '8517',
      },
    ],
  },
  {
    id: '4',
    invoiceNumber: 'INV-2024-004',
    customerName: 'Tech Solutions Ltd',
    date: '2024-01-10',
    dueDate: '2024-01-25',
    totalAmount: 56000,
    status: 'overdue',
    itemCount: 3,
    gstin: '29KLMNO3456P4Q7',
    customerAddress: 'Electronic City Phase 2, Bangalore - 560100',
    customerPhone: '+91 8877665544',
    customerEmail: 'orders@techsolutions.in',
    subtotal: 47458,
    taxAmount: 8542,
    notes: 'Payment overdue. Final reminder sent.',
    items: [
      {
        id: '1',
        name: 'Webcam HD',
        description: 'Logitech C920 HD Pro',
        quantity: 10,
        unit: 'Nos',
        rate: 4500,
        gst: 18,
        amount: 53100,
        hsnCode: '8525',
      },
    ],
  },
  {
    id: '5',
    invoiceNumber: 'INV-2024-005',
    customerName: 'Sharma Electronics',
    date: '2024-01-22',
    dueDate: '2024-02-22',
    totalAmount: 178000,
    status: 'unpaid',
    itemCount: 5,
    gstin: '09ABCDE1234F1Z5',
    customerAddress: 'Nehru Place, New Delhi - 110019',
    customerPhone: '+91 9999888877',
    customerEmail: 'buy@sharmaelectronics.com',
    subtotal: 150847,
    taxAmount: 27153,
    notes: 'Delivery completed. Invoice sent.',
    items: [
      {
        id: '1',
        name: 'Printer HP LaserJet',
        description: 'Color LaserJet Pro MFP',
        quantity: 5,
        unit: 'Nos',
        rate: 28000,
        gst: 18,
        amount: 165200,
        hsnCode: '8443',
      },
      {
        id: '2',
        name: 'Toner Cartridge',
        description: 'HP Original Black Toner',
        quantity: 10,
        unit: 'Nos',
        rate: 1200,
        gst: 18,
        amount: 14160,
        hsnCode: '8443',
      },
    ],
  },
];

// Utilities
const formatCurrency = (amount: number): string => {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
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

const getStatusConfig = (status: string) => {
  switch (status) {
    case 'paid':
      return {
        color: COLORS.success,
        bg: COLORS.successLight,
        label: 'Paid',
        icon: 'checkmark-circle',
      };
    case 'unpaid':
      return {
        color: COLORS.warning,
        bg: COLORS.warningLight,
        label: 'Unpaid',
        icon: 'time',
      };
    case 'partial':
      return {
        color: COLORS.blue,
        bg: COLORS.blueLight,
        label: 'Partial',
        icon: 'pie-chart',
      };
    case 'overdue':
      return {
        color: COLORS.danger,
        bg: COLORS.dangerLight,
        label: 'Overdue',
        icon: 'alert-circle',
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

// Invoice Card Component
const InvoiceCard: React.FC<{
  invoice: Invoice;
  index: number;
  onSelect: () => void;
}> = React.memo(({ invoice, index, onSelect }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const statusConfig = getStatusConfig(invoice.status);

  useEffect(() => {
    const delay = Math.min(index * 80, 400);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(slideY, {
        toValue: 0,
        tension: 50,
        friction: 7,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideY }, { scale: scaleAnim }],
      }}
    >
      <TouchableOpacity
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={styles.invoiceCard}>
          {/* Header */}
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <View style={styles.invoiceNumber}>
                <MaterialCommunityIcons
                  name="receipt"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.invoiceNumberText}>
                  {invoice.invoiceNumber}
                </Text>
              </View>
              <Text style={styles.customerName} numberOfLines={1}>
                {invoice.customerName}
              </Text>
              {invoice.customerAddress && (
                <Text style={styles.customerAddress} numberOfLines={1}>
                  <Ionicons
                    name="location-outline"
                    size={10}
                    color={COLORS.textTertiary}
                  />{' '}
                  {invoice.customerAddress}
                </Text>
              )}
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: statusConfig.bg },
              ]}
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

          {/* Details */}
          <View style={styles.detailsRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Date</Text>
              <Text style={styles.detailValue}>
                {formatDate(invoice.date)}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Items</Text>
              <Text style={styles.detailValue}>{invoice.itemCount}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Amount</Text>
              <Text style={[styles.detailValue, styles.amountValue]}>
                {formatCurrency(invoice.totalAmount)}
              </Text>
            </View>
          </View>

          {/* Select Button */}
          <View style={styles.cardFooter}>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={onSelect}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name="file-export-outline"
                size={16}
                color={COLORS.primary}
              />
              <Text style={styles.selectButtonText}>
                Create Quotation from this Invoice
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

// Empty State Component
const EmptyState: React.FC<{ searchActive: boolean }> = ({ searchActive }) => (
  <View style={styles.emptyState}>
    <View style={styles.emptyIconBg}>
      {searchActive ? (
        <Ionicons name="search" size={48} color={COLORS.textTertiary} />
      ) : (
        <MaterialCommunityIcons
          name="receipt"
          size={48}
          color={COLORS.textTertiary}
        />
      )}
    </View>
    <Text style={styles.emptyTitle}>
      {searchActive ? 'No Matching Invoices' : 'No Invoices Found'}
    </Text>
    <Text style={styles.emptyDesc}>
      {searchActive
        ? 'Try adjusting your search term'
        : 'Create invoices first to use this feature'}
    </Text>
  </View>
);

// Main Component
export default function InvoiceListForQuotation() {
  const navigation = useNavigation<RootStackNav>();
  const insets = useSafeAreaInsets();

  const [invoices] = useState<Invoice[]>(MOCK_INVOICES);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter invoices
  const filteredInvoices = invoices.filter((inv) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return (
      inv.invoiceNumber.toLowerCase().includes(query) ||
      inv.customerName.toLowerCase().includes(query)
    );
  });

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // ✅ Select invoice and navigate to NewQuotation with pre-filled data
  const handleSelectInvoice = useCallback(
    (invoice: Invoice) => {
      Alert.alert(
        'Create Quotation',
        `Create a quotation from ${invoice.invoiceNumber}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Create',
            onPress: () => {
              navigation.navigate('NewQuotation', {
                fromInvoice: true,
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                customerName: invoice.customerName,
                gstin: invoice.gstin || '',
                customerAddress: invoice.customerAddress || '',
                customerPhone: invoice.customerPhone || '',
                customerEmail: invoice.customerEmail || '',
                items: invoice.items.map((item) => ({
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
                subtotal: invoice.subtotal || 0,
                taxAmount: invoice.taxAmount || 0,
                discountAmount: invoice.discountAmount || 0,
                totalAmount: invoice.totalAmount,
                notes: invoice.notes || '',
                termsAndConditions: invoice.termsAndConditions || '',
              });
            },
          },
        ]
      );
    },
    [navigation]
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Invoice; index: number }) => (
      <InvoiceCard
        invoice={item}
        index={index}
        onSelect={() => handleSelectInvoice(item)}
      />
    ),
    [handleSelectInvoice]
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      <Header showBackButton onBackPress={handleBack} />

      <FlatList
        data={filteredInvoices}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        ListEmptyComponent={
          <EmptyState searchActive={searchQuery.trim().length > 0} />
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={
          <View>
            {/* Page Title */}
            <View style={styles.pageTitleSection}>
              <Text style={styles.pageTitle}>Select Invoice</Text>
              <Text style={styles.pageSubtitle}>
                Choose an invoice to create a quotation from
              </Text>
            </View>

            {/* Info Banner */}
            <View style={styles.infoBanner}>
              <Ionicons
                name="information-circle"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.infoBannerText}>
                Select an invoice to auto-fill quotation details including
                customer info and items
              </Text>
            </View>

            {/* Search Bar */}
            <View style={styles.searchSection}>
              <View style={styles.searchBar}>
                <Ionicons
                  name="search"
                  size={20}
                  color={COLORS.textTertiary}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search invoice or customer..."
                  placeholderTextColor={COLORS.textTertiary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCorrect={false}
                  returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={COLORS.textTertiary}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Results Count */}
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>Available Invoices</Text>
              <View style={styles.resultsCount}>
                <Text style={styles.resultsCountText}>
                  {filteredInvoices.length}
                </Text>
              </View>
            </View>
          </View>
        }
      />
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: 16,
  },
  pageTitleSection: {
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.primary,
    lineHeight: 18,
  },
  searchSection: {
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 0,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  resultsCount: {
    backgroundColor: COLORS.borderLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  resultsCountText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  invoiceCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    ...SHADOWS.small,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 8,
  },
  invoiceNumber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  invoiceNumberText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  customerAddress: {
    fontSize: 12,
    color: COLORS.textTertiary,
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
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  amountValue: {
    color: COLORS.success,
  },
  cardFooter: {
    alignItems: 'stretch',
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  selectButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});