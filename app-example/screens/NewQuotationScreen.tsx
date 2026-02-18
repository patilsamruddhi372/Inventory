// screens/NewQuotationScreen.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  Animated,
  Platform,
  KeyboardAvoidingView,
  Modal,
  FlatList,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/common/Header';
import DateTimePicker from '@react-native-community/datetimepicker';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Types
interface QuotationItem {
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

interface QuotationFormData {
  quotationNumber: string;
  date: Date;
  validUntil: Date;
  customerName: string;
  gstin?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  items: QuotationItem[];
  notes?: string;
  termsAndConditions?: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
}

// Navigation Types
type RootStackParamList = {
  QuotationList: undefined;
  QuotationDetails: { quotation: any };
  NewQuotation: { 
    isNew?: boolean; 
    fromInvoice?: boolean;
    customerName?: string;
    gstin?: string;
    customerAddress?: string;
    customerPhone?: string;
    customerEmail?: string;
    items?: any[];
    notes?: string;
    termsAndConditions?: string;
    subtotal?: number;
    taxAmount?: number;
    discountAmount?: number;
    totalAmount?: number;
  };
  Parties: { fromQuotation?: boolean; returnTo?: string };
  AddItem: { fromQuotation?: boolean; returnTo?: string };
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

// Mock customers for dropdown
const MOCK_CUSTOMERS = [
  { id: '1', name: 'ABC Traders', gstin: '27ABCDE1234F1Z5', address: 'Mumbai, Maharashtra', phone: '+91 9876543210', email: 'abc@traders.com' },
  { id: '2', name: 'XYZ Enterprises', gstin: '27PQRST5678G2H6', address: 'Pune, Maharashtra', phone: '+91 9876543211', email: 'xyz@enterprises.com' },
  { id: '3', name: 'Global Industries', gstin: '33MNOPQ9012R3S7', address: 'Chennai, Tamil Nadu', phone: '+91 9876543212', email: 'info@global.com' },
];

// Mock items for dropdown
const MOCK_ITEMS = [
  { id: '1', name: 'Laptop Dell Inspiron', description: '15.6" Display, 8GB RAM', unit: 'Nos', rate: 45000, gst: 18, hsnCode: '8471' },
  { id: '2', name: 'Wireless Mouse', description: 'Logitech M235', unit: 'Nos', rate: 800, gst: 18, hsnCode: '8471' },
  { id: '3', name: 'USB Keyboard', description: 'Mechanical Gaming Keyboard', unit: 'Nos', rate: 2500, gst: 18, hsnCode: '8471' },
  { id: '4', name: 'Monitor 24"', description: 'Full HD LED Display', unit: 'Nos', rate: 12000, gst: 18, hsnCode: '8528' },
  { id: '5', name: 'Printer', description: 'LaserJet Color Printer', unit: 'Nos', rate: 15000, gst: 18, hsnCode: '8443' },
];

// Generate Quotation Number
const generateQuotationNumber = () => {
  const date = new Date();
  const year = date.getFullYear();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `QT-${year}-${random}`;
};

// Format Currency
const formatCurrency = (amount: number): string => {
  return `₹${amount.toLocaleString('en-IN')}`;
};

// Customer Action Modal
const CustomerActionModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelectExisting: () => void;
  onAddNew: () => void;
}> = ({ visible, onClose, onSelectExisting, onAddNew }) => {
  const slideY = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY, {
          toValue: 300,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.actionModalOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity 
          style={StyleSheet.absoluteFillObject} 
          activeOpacity={1} 
          onPress={onClose} 
        />
        
        <Animated.View
          style={[
            styles.actionModalContent,
            { transform: [{ translateY: slideY }] }
          ]}
        >
          <View style={styles.actionModalHandle} />
          
          <Text style={styles.actionModalTitle}>Select Customer</Text>
          <Text style={styles.actionModalSubtitle}>
            Choose an existing customer or add a new one
          </Text>
          
          <TouchableOpacity
            style={styles.actionOption}
            onPress={onSelectExisting}
            activeOpacity={0.8}
          >
            <View style={styles.actionOptionIcon}>
              <Ionicons name="people" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.actionOptionContent}>
              <Text style={styles.actionOptionTitle}>Select Existing Customer</Text>
              <Text style={styles.actionOptionDesc}>
                Choose from your customer list
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionOption}
            onPress={onAddNew}
            activeOpacity={0.8}
          >
            <View style={styles.actionOptionIcon}>
              <Ionicons name="person-add" size={24} color={COLORS.success} />
            </View>
            <View style={styles.actionOptionContent}>
              <Text style={styles.actionOptionTitle}>Add New Customer</Text>
              <Text style={styles.actionOptionDesc}>
                Create a new customer profile
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.success} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionCancelButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.actionCancelText}>Cancel</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// Item Action Modal
const ItemActionModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelectExisting: () => void;
  onAddNew: () => void;
}> = ({ visible, onClose, onSelectExisting, onAddNew }) => {
  const slideY = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY, {
          toValue: 300,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.actionModalOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity 
          style={StyleSheet.absoluteFillObject} 
          activeOpacity={1} 
          onPress={onClose} 
        />
        
        <Animated.View
          style={[
            styles.actionModalContent,
            { transform: [{ translateY: slideY }] }
          ]}
        >
          <View style={styles.actionModalHandle} />
          
          <Text style={styles.actionModalTitle}>Add Item</Text>
          <Text style={styles.actionModalSubtitle}>
            Choose an existing item or create a new one
          </Text>
          
          <TouchableOpacity
            style={styles.actionOption}
            onPress={onSelectExisting}
            activeOpacity={0.8}
          >
            <View style={styles.actionOptionIcon}>
              <Ionicons name="cube" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.actionOptionContent}>
              <Text style={styles.actionOptionTitle}>Select Existing Item</Text>
              <Text style={styles.actionOptionDesc}>
                Choose from your item list
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionOption}
            onPress={onAddNew}
            activeOpacity={0.8}
          >
            <View style={styles.actionOptionIcon}>
              <Ionicons name="add-circle" size={24} color={COLORS.success} />
            </View>
            <View style={styles.actionOptionContent}>
              <Text style={styles.actionOptionTitle}>Add New Item</Text>
              <Text style={styles.actionOptionDesc}>
                Create a new item entry
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.success} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionCancelButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Text style={styles.actionCancelText}>Cancel</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// Customer Select Modal (Existing Customers)
const CustomerSelectModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelect: (customer: any) => void;
}> = ({ visible, onClose, onSelect }) => {
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredCustomers = MOCK_CUSTOMERS.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.gstin?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Customer</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.modalSearchBar}>
            <Ionicons name="search" size={20} color={COLORS.textTertiary} />
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Search customer..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          
          <FlatList
            data={filteredCustomers}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.customerItem}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
              >
                <View style={styles.customerAvatar}>
                  <Text style={styles.customerAvatarText}>
                    {item.name.substring(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.customerInfo}>
                  <Text style={styles.customerName}>{item.name}</Text>
                  {item.gstin && (
                    <Text style={styles.customerGstin}>GSTIN: {item.gstin}</Text>
                  )}
                  {item.address && (
                    <Text style={styles.customerAddress}>{item.address}</Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No customers found</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
};

// Item Select Modal (Existing Items)
const ItemSelectModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelect: (item: any) => void;
}> = ({ visible, onClose, onSelect }) => {
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredItems = MOCK_ITEMS.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.hsnCode?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Item</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.modalSearchBar}>
            <Ionicons name="search" size={20} color={COLORS.textTertiary} />
            <TextInput
              style={styles.modalSearchInput}
              placeholder="Search item..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          
          <FlatList
            data={filteredItems}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.itemSelectCard}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
              >
                <View style={styles.itemSelectIcon}>
                  <Ionicons name="cube-outline" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.itemSelectInfo}>
                  <Text style={styles.itemSelectName}>{item.name}</Text>
                  {item.description && (
                    <Text style={styles.itemSelectDesc}>{item.description}</Text>
                  )}
                  <View style={styles.itemSelectMeta}>
                    <Text style={styles.itemSelectMetaText}>Rate: {formatCurrency(item.rate)}</Text>
                    <View style={styles.itemSelectDot} />
                    <Text style={styles.itemSelectMetaText}>GST: {item.gst}%</Text>
                    {item.hsnCode && (
                      <>
                        <View style={styles.itemSelectDot} />
                        <Text style={styles.itemSelectMetaText}>HSN: {item.hsnCode}</Text>
                      </>
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No items found</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
};

// Item Card Component
const ItemCard: React.FC<{
  item: QuotationItem;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ item, index, onEdit, onDelete }) => (
  <View style={styles.itemCard}>
    <View style={styles.itemHeader}>
      <View style={styles.itemIndexBadge}>
        <Text style={styles.itemIndex}>{index + 1}</Text>
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.name}</Text>
        {item.description && (
          <Text style={styles.itemDescription}>{item.description}</Text>
        )}
      </View>
      <View style={styles.itemActions}>
        <TouchableOpacity onPress={onEdit} style={styles.iconButton}>
          <Feather name="edit-2" size={16} color={COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.iconButton}>
          <Feather name="trash-2" size={16} color={COLORS.danger} />
        </TouchableOpacity>
      </View>
    </View>
    
    <View style={styles.itemDetails}>
      <View style={styles.itemDetailItem}>
        <Text style={styles.itemDetailLabel}>Qty</Text>
        <Text style={styles.itemDetailValue}>
          {item.quantity} {item.unit}
        </Text>
      </View>
      <View style={styles.itemDetailItem}>
        <Text style={styles.itemDetailLabel}>Rate</Text>
        <Text style={styles.itemDetailValue}>{formatCurrency(item.rate)}</Text>
      </View>
      <View style={styles.itemDetailItem}>
        <Text style={styles.itemDetailLabel}>GST</Text>
        <Text style={styles.itemDetailValue}>{item.gst}%</Text>
      </View>
      <View style={styles.itemDetailItem}>
        <Text style={styles.itemDetailLabel}>Total</Text>
        <Text style={[styles.itemDetailValue, styles.itemAmount]}>
          {formatCurrency(item.amount)}
        </Text>
      </View>
    </View>
  </View>
);

// Success Modal Component
const SuccessModal: React.FC<{
  visible: boolean;
  quotationNumber: string;
  onViewList: () => void;
  onCreateAnother: () => void;
}> = ({ visible, quotationNumber, onViewList, onCreateAnother }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none">
      <Animated.View style={[styles.successModalOverlay, { opacity: fadeAnim }]}>
        <Animated.View
          style={[
            styles.successModalContent,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={styles.successIconContainer}>
            <Ionicons name="checkmark-circle" size={64} color={COLORS.success} />
          </View>
          
          <Text style={styles.successTitle}>Quotation Created!</Text>
          <Text style={styles.successSubtitle}>
            {quotationNumber} has been saved successfully
          </Text>
          
          <View style={styles.successActions}>
            <TouchableOpacity
              style={styles.successPrimaryButton}
              onPress={onViewList}
              activeOpacity={0.8}
            >
              <Ionicons name="list" size={20} color="#FFF" />
              <Text style={styles.successPrimaryButtonText}>View List</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.successSecondaryButton}
              onPress={onCreateAnother}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
              <Text style={styles.successSecondaryButtonText}>Create Another</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// Main Component
export default function NewQuotationScreen() {
  const navigation = useNavigation<RootStackNav>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  
  // Initialize form data
  const [formData, setFormData] = useState<QuotationFormData>(() => {
    const params = route.params;
    
    // If coming from invoice
    if (params?.fromInvoice) {
      return {
        quotationNumber: generateQuotationNumber(),
        date: new Date(),
        validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        customerName: params.customerName || '',
        gstin: params.gstin || '',
        customerAddress: params.customerAddress || '',
        customerPhone: params.customerPhone || '',
        customerEmail: params.customerEmail || '',
        items: params.items || [],
        notes: params.notes || '',
        termsAndConditions: params.termsAndConditions || '',
        subtotal: params.subtotal || 0,
        taxAmount: params.taxAmount || 0,
        discountAmount: params.discountAmount || 0,
        totalAmount: params.totalAmount || 0,
      };
    }
    
    // New quotation
    return {
      quotationNumber: generateQuotationNumber(),
      date: new Date(),
      validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      customerName: '',
      gstin: '',
      customerAddress: '',
      customerPhone: '',
      customerEmail: '',
      items: [],
      notes: '',
      termsAndConditions: 'Standard terms and conditions apply',
      subtotal: 0,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: 0,
    };
  });

  const [showCustomerActionModal, setShowCustomerActionModal] = useState(false);
  const [showCustomerSelectModal, setShowCustomerSelectModal] = useState(false);
  const [showItemActionModal, setShowItemActionModal] = useState(false);
  const [showItemSelectModal, setShowItemSelectModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showValidityPicker, setShowValidityPicker] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Handle return from Parties screen
  useFocusEffect(
    useCallback(() => {
      if (route.params?.selectedCustomer) {
        const customer = route.params.selectedCustomer;
        setFormData(prev => ({
          ...prev,
          customerName: customer.name,
          gstin: customer.gstin || '',
          customerAddress: customer.address || '',
          customerPhone: customer.phone || '',
          customerEmail: customer.email || '',
        }));
        // Clear the param
        navigation.setParams({ selectedCustomer: undefined } as any);
      }

      if (route.params?.selectedItem) {
        const item = route.params.selectedItem;
        const newItem: QuotationItem = {
          id: Date.now().toString(),
          name: item.name,
          description: item.description,
          quantity: 1, // Default quantity
          unit: item.unit || 'Nos',
          rate: item.rate,
          gst: item.gst || 18,
          hsnCode: item.hsnCode,
          amount: item.rate * 1.18, // Calculate with default quantity
        };
        setFormData(prev => ({
          ...prev,
          items: [...prev.items, newItem],
        }));
        // Clear the param
        navigation.setParams({ selectedItem: undefined } as any);
      }
    }, [route.params])
  );

  // Calculate totals
  useEffect(() => {
    const subtotal = formData.items.reduce((sum, item) => {
      const itemSubtotal = item.quantity * item.rate;
      return sum + itemSubtotal;
    }, 0);
    
    const taxAmount = formData.items.reduce((sum, item) => {
      const itemSubtotal = item.quantity * item.rate;
      const itemTax = itemSubtotal * (item.gst / 100);
      return sum + itemTax;
    }, 0);
    
    const totalAmount = subtotal + taxAmount - formData.discountAmount;
    
    setFormData(prev => ({
      ...prev,
      subtotal,
      taxAmount,
      totalAmount,
    }));
  }, [formData.items, formData.discountAmount]);

  const handleBack = () => {
    Alert.alert(
      'Discard Changes?',
      'Are you sure you want to go back? All unsaved changes will be lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
      ]
    );
  };

  const handleSave = () => {
    // Validation
    if (!formData.customerName) {
      Alert.alert('Error', 'Please select a customer');
      return;
    }
    
    if (formData.items.length === 0) {
      Alert.alert('Error', 'Please add at least one item');
      return;
    }
    
    // Show success modal
    setShowSuccessModal(true);
  };

  // ✅ Navigate to QuotationList after successful save
  const handleViewList = () => {
    setShowSuccessModal(false);
    // Reset the navigation stack and go to QuotationList
    navigation.reset({
      index: 0,
      routes: [{ name: 'QuotationList' }],
    });
  };

  // ✅ Create another quotation
  const handleCreateAnother = () => {
    setShowSuccessModal(false);
    // Reset form data
    setFormData({
      quotationNumber: generateQuotationNumber(),
      date: new Date(),
      validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      customerName: '',
      gstin: '',
      customerAddress: '',
      customerPhone: '',
      customerEmail: '',
      items: [],
      notes: '',
      termsAndConditions: 'Standard terms and conditions apply',
      subtotal: 0,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: 0,
    });
  };

  const handleCustomerAction = () => {
    setShowCustomerActionModal(true);
  };

  const handleSelectExistingCustomer = () => {
    setShowCustomerActionModal(false);
    setShowCustomerSelectModal(true);
  };

  const handleAddNewCustomer = () => {
    setShowCustomerActionModal(false);
    // Navigate to Parties screen
    navigation.navigate('Parties', { 
      fromQuotation: true,
      returnTo: 'NewQuotation'
    });
  };

  const handleSelectCustomer = (customer: any) => {
    setFormData({
      ...formData,
      customerName: customer.name,
      gstin: customer.gstin || '',
      customerAddress: customer.address || '',
      customerPhone: customer.phone || '',
      customerEmail: customer.email || '',
    });
  };

  const handleItemAction = () => {
    setShowItemActionModal(true);
  };

  const handleSelectExistingItem = () => {
    setShowItemActionModal(false);
    setShowItemSelectModal(true);
  };

  const handleAddNewItem = () => {
    setShowItemActionModal(false);
    // Navigate to AddItem screen
    navigation.navigate('AddItem', { 
      fromQuotation: true,
      returnTo: 'NewQuotation'
    });
  };

  const handleSelectItem = (item: any) => {
    const newItem: QuotationItem = {
      id: Date.now().toString(),
      name: item.name,
      description: item.description,
      quantity: 1,
      unit: item.unit,
      rate: item.rate,
      gst: item.gst,
      hsnCode: item.hsnCode,
      amount: item.rate * 1.18, // Calculate with GST
    };
    setFormData({
      ...formData,
      items: [...formData.items, newItem],
    });
  };

  const handleDeleteItem = (itemId: string) => {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setFormData({
              ...formData,
              items: formData.items.filter(i => i.id !== itemId),
            });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      
      <Header 
        showBackButton 
        onBackPress={handleBack}
      />
      
      <TouchableOpacity
        style={[styles.floatingSaveBtn, { top: insets.top + 10 }]}
        onPress={handleSave}
        activeOpacity={0.8}
      >
        <Feather name="check" size={20} color="#FFF" />
      </TouchableOpacity>
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 100 }
          ]}
        >
          <View style={styles.pageTitleSection}>
            <Text style={styles.pageTitle}>
              {route.params?.fromInvoice ? 'Create from Invoice' : 'New Quotation'}
            </Text>
            <Text style={styles.pageSubtitle}>Fill in the details below</Text>
          </View>

          {/* Quotation Details */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="document-text-outline" size={16} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Quotation Details</Text>
            </View>
            
            <View style={styles.card}>
              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Quotation No.</Text>
                  <TextInput
                    style={[styles.input, styles.readOnlyInput]}
                    value={formData.quotationNumber}
                    editable={false}
                  />
                </View>
                
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Date</Text>
                  <TouchableOpacity
                    style={styles.dateInput}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Text style={styles.dateText}>
                      {formData.date.toLocaleDateString('en-IN')}
                    </Text>
                    <Ionicons name="calendar-outline" size={18} color={COLORS.textTertiary} />
                  </TouchableOpacity>
                </View>
              </View>
              
              <View style={styles.formGroup}>
                <Text style={styles.label}>Valid Until</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowValidityPicker(true)}
                >
                  <Text style={styles.dateText}>
                    {formData.validUntil.toLocaleDateString('en-IN')}
                  </Text>
                  <Ionicons name="calendar-outline" size={18} color={COLORS.textTertiary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
          
          {/* Customer Details */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="person-outline" size={16} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Customer Details</Text>
            </View>
            
            <TouchableOpacity
              style={styles.customerSelect}
              onPress={handleCustomerAction}
            >
              {formData.customerName ? (
                <View style={styles.selectedCustomer}>
                  <View style={styles.customerAvatar}>
                    <Text style={styles.customerAvatarText}>
                      {formData.customerName.substring(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.customerInfo}>
                    <Text style={styles.customerName}>{formData.customerName}</Text>
                    {formData.gstin && (
                      <Text style={styles.customerGstin}>GSTIN: {formData.gstin}</Text>
                    )}
                    {formData.customerAddress && (
                      <Text style={styles.customerAddress}>{formData.customerAddress}</Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
                </View>
              ) : (
                <View style={styles.customerPlaceholder}>
                  <Ionicons name="person-add-outline" size={20} color={COLORS.textTertiary} />
                  <Text style={styles.customerPlaceholderText}>Select Customer</Text>
                  <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
                </View>
              )}
            </TouchableOpacity>
          </View>
          
          {/* Items */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="cube-outline" size={16} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Items ({formData.items.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={handleItemAction}
              >
                <Ionicons name="add" size={18} color="#FFF" />
                <Text style={styles.addButtonText}>Add</Text>
              </TouchableOpacity>
            </View>
            
            {formData.items.length === 0 ? (
              <View style={styles.noItemsCard}>
                <MaterialCommunityIcons
                  name="package-variant"
                  size={40}
                  color={COLORS.textTertiary}
                />
                <Text style={styles.noItemsText}>No items added yet</Text>
                <TouchableOpacity
                  style={styles.addFirstItemButton}
                  onPress={handleItemAction}
                >
                  <Text style={styles.addFirstItemText}>Add First Item</Text>
                </TouchableOpacity>
              </View>
            ) : (
              formData.items.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  index={index}
                  onEdit={() => {}}
                  onDelete={() => handleDeleteItem(item.id)}
                />
              ))
            )}
          </View>
          
          {/* Amount Summary */}
          {formData.items.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionIcon}>
                  <Ionicons name="calculator-outline" size={16} color={COLORS.primary} />
                </View>
                <Text style={styles.sectionTitle}>Amount Summary</Text>
              </View>
              
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryValue}>
                    {formatCurrency(formData.subtotal)}
                  </Text>
                </View>
                
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Tax (GST)</Text>
                  <Text style={styles.summaryValue}>
                    {formatCurrency(formData.taxAmount)}
                  </Text>
                </View>
                
                <View style={styles.summaryDivider} />
                
                <View style={styles.summaryRow}>
                  <Text style={styles.totalLabel}>Total Amount</Text>
                  <Text style={styles.totalValue}>
                    {formatCurrency(formData.totalAmount)}
                  </Text>
                </View>
              </View>
            </View>
          )}
          
          {/* Additional Details */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="document-text-outline" size={16} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Additional Details</Text>
            </View>
            
            <View style={styles.card}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Notes</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.notes}
                  onChangeText={(text) => setFormData({...formData, notes: text})}
                  placeholder="Add any notes for the customer"
                  multiline
                  numberOfLines={3}
                />
              </View>
              
              <View style={styles.formGroup}>
                <Text style={styles.label}>Terms & Conditions</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.termsAndConditions}
                  onChangeText={(text) => setFormData({...formData, termsAndConditions: text})}
                  placeholder="Enter terms and conditions"
                  multiline
                  numberOfLines={3}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      
      <View style={[styles.bottomActions, { paddingBottom: insets.bottom || 20 }]}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          activeOpacity={0.8}
        >
          <Feather name="check" size={20} color="#FFF" />
          <Text style={styles.saveButtonText}>Save Quotation</Text>
        </TouchableOpacity>
      </View>
      
      {/* Modals */}
      <CustomerActionModal
        visible={showCustomerActionModal}
        onClose={() => setShowCustomerActionModal(false)}
        onSelectExisting={handleSelectExistingCustomer}
        onAddNew={handleAddNewCustomer}
      />

      <CustomerSelectModal
        visible={showCustomerSelectModal}
        onClose={() => setShowCustomerSelectModal(false)}
        onSelect={handleSelectCustomer}
      />

      <ItemActionModal
        visible={showItemActionModal}
        onClose={() => setShowItemActionModal(false)}
        onSelectExisting={handleSelectExistingItem}
        onAddNew={handleAddNewItem}
      />

      <ItemSelectModal
        visible={showItemSelectModal}
        onClose={() => setShowItemSelectModal(false)}
        onSelect={handleSelectItem}
      />

      {/* ✅ Success Modal */}
      <SuccessModal
        visible={showSuccessModal}
        quotationNumber={formData.quotationNumber}
        onViewList={handleViewList}
        onCreateAnother={handleCreateAnother}
      />
      
      {/* Date Pickers */}
      {showDatePicker && (
        <DateTimePicker
          value={formData.date}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowDatePicker(false);
            if (date) {
              setFormData({...formData, date});
            }
          }}
        />
      )}
      
      {showValidityPicker && (
        <DateTimePicker
          value={formData.validUntil}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onChange={(event, date) => {
            setShowValidityPicker(false);
            if (date) {
              setFormData({...formData, validUntil: date});
            }
          }}
        />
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
  floatingSaveBtn: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.medium,
  },
  scrollContent: {
    padding: 16,
  },
  pageTitleSection: {
    marginBottom: 24,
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
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    ...SHADOWS.small,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.text,
  },
  readOnlyInput: {
    backgroundColor: COLORS.borderLight,
    color: COLORS.textSecondary,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.text,
  },
  customerSelect: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    ...SHADOWS.small,
  },
  selectedCustomer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customerPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  customerPlaceholderText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textTertiary,
    marginLeft: 12,
  },
  customerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  customerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  customerGstin: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  customerAddress: {
    fontSize: 12,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  addButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFF',
  },
  noItemsCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  noItemsText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 12,
  },
  addFirstItemButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 8,
  },
  addFirstItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  itemCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    ...SHADOWS.small,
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
  itemActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 4,
  },
  itemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemDetailItem: {
    flex: 1,
  },
  itemDetailLabel: {
    fontSize: 10,
    color: COLORS.textTertiary,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  itemDetailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemAmount: {
    color: COLORS.success,
  },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    ...SHADOWS.small,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.success,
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
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  
  // Action Modal Styles
  actionModalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  actionModalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  actionModalHandle: {
    width: 36,
    height: 4,
    backgroundColor: COLORS.borderLight,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  actionModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  actionModalSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
  },
  actionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  actionOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionOptionContent: {
    flex: 1,
    marginLeft: 12,
  },
  actionOptionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  actionOptionDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actionCancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  actionCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.8,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  modalSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    margin: 16,
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  customerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  
  // Item Select Styles
  itemSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  itemSelectIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemSelectInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemSelectName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemSelectDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemSelectMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  itemSelectMetaText: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  itemSelectDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: COLORS.textTertiary,
    marginHorizontal: 6,
  },

  // Success Modal Styles
  successModalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  successModalContent: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
    ...SHADOWS.large,
  },
  successIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  successActions: {
    width: '100%',
    gap: 12,
  },
  successPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  successPrimaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  successSecondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  successSecondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
});