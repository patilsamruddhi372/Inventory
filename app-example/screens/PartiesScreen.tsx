// app-example/screens/PartiesScreen.tsx

import React, { useState, useRef, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Dimensions,
  Platform,
  Alert,
  Text,
  Animated,
  Modal,
  KeyboardAvoidingView,
  Keyboard,
  TouchableWithoutFeedback,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Header } from '../components/common/Header';
import { colors } from '../theme/colors';
import { spacing, borderRadius } from '../theme/spacing';
import type { Party } from '../types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface PartiesScreenProps {
  navigation: any;
}

// ─── Mock Data ───────────────────────────────────────────
const mockParties: Party[] = [
  {
    id: '1',
    name: 'ABC Traders',
    type: 'customer',
    gstin: '27AABCU9603R1ZM',
    phone: '+91 98765 43210',
    email: 'abc@traders.com',
    address: 'Shop No 12, Market Road, Mumbai, Maharashtra 400001',
    balance: 25000,
    createdAt: '2024-01-01',
  },
  {
    id: '2',
    name: 'XYZ Enterprises',
    type: 'customer',
    gstin: '29AABCU9603R1ZN',
    phone: '+91 98765 43211',
    email: 'xyz@enterprises.com',
    address: '45, Industrial Area, Bangalore, Karnataka 560001',
    balance: -15000,
    createdAt: '2024-01-02',
  },
  {
    id: '3',
    name: 'Global Suppliers',
    type: 'supplier',
    gstin: '24AABCU9603R1ZO',
    phone: '+91 98765 43212',
    email: 'global@suppliers.com',
    address: 'Plot 7, GIDC, Ahmedabad, Gujarat 380015',
    balance: -45000,
    createdAt: '2024-01-03',
  },
  {
    id: '4',
    name: 'Metro Distributors',
    type: 'supplier',
    gstin: '07AABCU9603R1ZP',
    phone: '+91 98765 43213',
    email: 'metro@dist.com',
    address: 'B-12, Okhla Phase 2, New Delhi 110020',
    balance: 18500,
    createdAt: '2024-01-04',
  },
  {
    id: '5',
    name: 'Prime Electronics',
    type: 'customer',
    gstin: '33AABCU9603R1ZQ',
    phone: '+91 98765 43214',
    email: 'prime@electronics.in',
    address: '23, Anna Nagar, Chennai, Tamil Nadu 600040',
    balance: 67000,
    createdAt: '2024-01-05',
  },
];

type FilterType = 'all' | 'customer' | 'supplier';

// ─── Sub-Components ──────────────────────────────────────

/** Avatar with initials */
const PartyAvatar: React.FC<{ name: string; type: string; size?: number }> = ({
  name,
  type,
  size = 46,
}) => {
  const bgColor = type === 'customer' ? colors.primary + '15' : '#E67E22' + '15';
  const textColor = type === 'customer' ? colors.primary : '#E67E22';
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2.4, backgroundColor: bgColor },
      ]}
    >
      <Text style={[styles.avatarText, { color: textColor, fontSize: size * 0.34 }]}>
        {initials}
      </Text>
    </View>
  );
};

/** Stat card */
const StatCard: React.FC<{
  label: string;
  value: string;
  icon: string;
  iconColor: string;
  bgColor: string;
  count: number;
}> = ({ label, value, icon, iconColor, bgColor, count }) => (
  <View style={[styles.statCard, { backgroundColor: bgColor }]}>
    <View style={styles.statCardTop}>
      <View style={[styles.statIconWrap, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={icon as any} size={16} color={iconColor} />
      </View>
      <View style={[styles.statCountBadge, { backgroundColor: iconColor + '18' }]}>
        <Text style={[styles.statCountText, { color: iconColor }]}>{count}</Text>
      </View>
    </View>
    <Text style={[styles.statValue, { color: iconColor }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

/** Filter pill */
const FilterPill: React.FC<{
  label: string;
  active: boolean;
  count: number;
  onPress: () => void;
}> = ({ label, active, count, onPress }) => (
  <TouchableOpacity
    style={[styles.filterPill, active && styles.filterPillActive]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
      {label}
    </Text>
    <View style={[styles.filterPillBadge, active && styles.filterPillBadgeActive]}>
      <Text style={[styles.filterPillBadgeText, active && { color: '#fff' }]}>
        {count}
      </Text>
    </View>
  </TouchableOpacity>
);

/** Form field wrapper */
const FormField: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
  error?: string;
}> = ({ label, required, children, error }) => (
  <View style={styles.formField}>
    <View style={styles.formLabelRow}>
      <Text style={styles.formLabel}>{label}</Text>
      {required && <Text style={styles.formRequired}> *</Text>}
    </View>
    {children}
    {error && (
      <View style={styles.formErrorRow}>
        <Ionicons name="alert-circle" size={12} color={colors.error} />
        <Text style={styles.formErrorText}>{error}</Text>
      </View>
    )}
  </View>
);

/** Quick action button on card */
const QuickAction: React.FC<{
  icon: string;
  color?: string;
  onPress: () => void;
}> = ({ icon, color = colors.primary, onPress }) => (
  <TouchableOpacity
    style={[styles.quickAction, { backgroundColor: color + '10' }]}
    onPress={onPress}
    activeOpacity={0.7}
    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
  >
    <Feather name={icon as any} size={15} color={color} />
  </TouchableOpacity>
);

// ─── Main Component ──────────────────────────────────────

export const PartiesScreen: React.FC<PartiesScreenProps> = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form state
  const [partyName, setPartyName] = useState('');
  const [partyType, setPartyType] = useState<'customer' | 'supplier'>('customer');
  const [partyGstin, setPartyGstin] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [partyEmail, setPartyEmail] = useState('');
  const [partyAddress, setPartyAddress] = useState('');
  const [partyOpeningBalance, setPartyOpeningBalance] = useState('');

  // Validation
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const phoneRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const gstinRef = useRef<TextInput>(null);
  const addressRef = useRef<TextInput>(null);
  const balanceRef = useRef<TextInput>(null);

  // Animate on mount
  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  // ── Derived Data ─────────────────────────────────────
  const counts = useMemo(() => {
    const c = { all: mockParties.length, customer: 0, supplier: 0 };
    mockParties.forEach((p) => c[p.type]++);
    return c;
  }, []);

  const summaryData = useMemo(() => {
    let toReceive = 0;
    let toPay = 0;
    mockParties.forEach((p) => {
      if (p.balance > 0) toReceive += p.balance;
      else toPay += Math.abs(p.balance);
    });
    return {
      toReceive,
      toPay,
      receivableCount: mockParties.filter((p) => p.balance > 0).length,
      payableCount: mockParties.filter((p) => p.balance < 0).length,
    };
  }, []);

  const filteredParties = useMemo(() => {
    return mockParties.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.gstin?.toLowerCase().includes(q) ||
        p.phone?.includes(q) ||
        p.email?.toLowerCase().includes(q);
      const matchFilter = activeFilter === 'all' || p.type === activeFilter;
      return matchSearch && matchFilter;
    });
  }, [searchQuery, activeFilter]);

  // ── Helpers ──────────────────────────────────────────
  const formatCurrency = (n: number) => `₹${Math.abs(n).toLocaleString('en-IN')}`;

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  }, []);

  const resetForm = () => {
    setPartyName('');
    setPartyType('customer');
    setPartyGstin('');
    setPartyPhone('');
    setPartyEmail('');
    setPartyAddress('');
    setPartyOpeningBalance('');
    setFormErrors({});
    setIsEditing(false);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!partyName.trim()) {
      errors.name = 'Party name is required';
    } else if (partyName.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    if (partyPhone && !/^[\+]?[0-9\s\-]{10,15}$/.test(partyPhone.replace(/\s/g, ''))) {
      errors.phone = 'Enter a valid phone number';
    }

    if (partyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partyEmail)) {
      errors.email = 'Enter a valid email address';
    }

    if (partyGstin && partyGstin.length !== 15) {
      errors.gstin = 'GSTIN must be 15 characters';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveParty = () => {
    if (!validateForm()) return;

    const partyData = {
      name: partyName.trim(),
      type: partyType,
      gstin: partyGstin.trim(),
      phone: partyPhone.trim(),
      email: partyEmail.trim(),
      address: partyAddress.trim(),
      openingBalance: parseFloat(partyOpeningBalance) || 0,
    };

    console.log(isEditing ? 'Updating party...' : 'Saving party...', partyData);

    Alert.alert(
      isEditing ? 'Party Updated' : 'Party Added',
      `${partyData.name} has been ${isEditing ? 'updated' : 'added'} successfully.`,
      [{ text: 'OK' }]
    );

    setShowAddModal(false);
    resetForm();
  };

  const handleEditParty = (party: Party) => {
    setIsEditing(true);
    setPartyName(party.name);
    setPartyType(party.type as 'customer' | 'supplier');
    setPartyGstin(party.gstin || '');
    setPartyPhone(party.phone || '');
    setPartyEmail(party.email || '');
    setPartyAddress(party.address || '');
    setPartyOpeningBalance(party.balance?.toString() || '');
    setShowDetailModal(false);
    setShowAddModal(true);
  };

  const handleDeleteParty = (party: Party) => {
    Alert.alert(
      'Delete Party',
      `Are you sure you want to delete "${party.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            console.log('Deleting party:', party.id);
            setShowDetailModal(false);
            Alert.alert('Deleted', `${party.name} has been deleted.`);
          },
        },
      ]
    );
  };

  const handleCall = (phone: string) => {
    const cleaned = phone.replace(/\s/g, '');
    Linking.openURL(`tel:${cleaned}`);
  };

  const handleWhatsApp = (phone: string) => {
    const cleaned = phone.replace(/[\s\+\-]/g, '');
    Linking.openURL(`whatsapp://send?phone=${cleaned}`);
  };

  const handleEmail = (email: string) => {
    Linking.openURL(`mailto:${email}`);
  };

  const openPartyDetail = (party: Party) => {
    setSelectedParty(party);
    setShowDetailModal(true);
  };

  // ─── Render Helpers ────────────────────────────────────

  const renderPartyCard = ({ item, index }: { item: Party; index: number }) => {
    const isPositiveBalance = item.balance > 0;
    const balanceColor = item.balance > 0 ? colors.success : item.balance < 0 ? colors.error : colors.textTertiary;
    const balanceLabel = item.balance > 0 ? 'To Receive' : item.balance < 0 ? 'To Pay' : 'Settled';

    return (
      <TouchableOpacity
        style={styles.partyCard}
        onPress={() => openPartyDetail(item)}
        activeOpacity={0.7}
      >
        <View style={styles.partyCardInner}>
          {/* Header */}
          <View style={styles.partyCardHeader}>
            <PartyAvatar name={item.name} type={item.type} />
            <View style={styles.partyCardInfo}>
              <Text style={styles.partyName} numberOfLines={1}>
                {item.name}
              </Text>
              <View style={styles.partyMetaRow}>
                <View
                  style={[
                    styles.typeBadge,
                    {
                      backgroundColor:
                        item.type === 'customer' ? colors.primary + '12' : '#E67E22' + '12',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBadgeText,
                      { color: item.type === 'customer' ? colors.primary : '#E67E22' },
                    ]}
                  >
                    {item.type === 'customer' ? 'Customer' : 'Supplier'}
                  </Text>
                </View>
                {item.gstin && (
                  <Text style={styles.gstinSmall} numberOfLines={1}>
                    {item.gstin}
                  </Text>
                )}
              </View>
            </View>

            {/* Balance */}
            <View style={styles.balanceWrap}>
              <Text style={[styles.balanceAmount, { color: balanceColor }]}>
                {item.balance !== 0 ? formatCurrency(item.balance) : '₹0'}
              </Text>
              <Text style={[styles.balanceLabel, { color: balanceColor }]}>{balanceLabel}</Text>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={styles.partyCardFooter}>
            <View style={styles.contactInfo}>
              {item.phone && (
                <View style={styles.contactChip}>
                  <Feather name="phone" size={11} color={colors.textTertiary} />
                  <Text style={styles.contactChipText}>{item.phone}</Text>
                </View>
              )}
            </View>
            <View style={styles.partyCardActions}>
              {item.phone && (
                <>
                  <QuickAction
                    icon="phone"
                    color={colors.success}
                    onPress={() => handleCall(item.phone!)}
                  />
                  <QuickAction
                    icon="message-circle"
                    color="#25D366"
                    onPress={() => handleWhatsApp(item.phone!)}
                  />
                </>
              )}
              {item.email && (
                <QuickAction
                  icon="mail"
                  color={colors.primary}
                  onPress={() => handleEmail(item.email!)}
                />
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name="people-outline" size={52} color={colors.textTertiary} />
      </View>
      <Text style={styles.emptyTitle}>
        {searchQuery ? 'No Results Found' : 'No Parties Yet'}
      </Text>
      <Text style={styles.emptyDesc}>
        {searchQuery
          ? 'Try a different search term or filter.'
          : 'Add your first customer or supplier to get started.'}
      </Text>
      {!searchQuery && (
        <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.emptyBtnText}>Add Party</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // ─── Add/Edit Party Modal ──────────────────────────────

  const renderAddModal = () => (
    <Modal visible={showAddModal} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              {/* Drag handle */}
              <View style={styles.dragHandle} />

              {/* Header */}
              <View style={styles.modalHeader}>
                <TouchableOpacity
                  onPress={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>
                  {isEditing ? 'Edit Party' : 'Add New Party'}
                </Text>
                <TouchableOpacity
                  onPress={handleSaveParty}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.modalSaveText}>Save</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.modalBody}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 40 }}
              >
                {/* Party Type Selector */}
                <View style={styles.typeSelector}>
                  <TouchableOpacity
                    style={[
                      styles.typeSelectorOption,
                      partyType === 'customer' && styles.typeSelectorOptionActive,
                    ]}
                    onPress={() => setPartyType('customer')}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.typeSelectorIcon,
                        {
                          backgroundColor:
                            partyType === 'customer' ? colors.primary + '15' : colors.surfaceLight,
                        },
                      ]}
                    >
                      <Ionicons
                        name="person-outline"
                        size={20}
                        color={partyType === 'customer' ? colors.primary : colors.textTertiary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.typeSelectorLabel,
                        partyType === 'customer' && {
                          color: colors.primary,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      Customer
                    </Text>
                    <Text style={styles.typeSelectorDesc}>
                      Buys from you
                    </Text>
                    {partyType === 'customer' && (
                      <View style={styles.typeSelectorCheck}>
                        <Ionicons name="checkmark" size={14} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.typeSelectorOption,
                      partyType === 'supplier' && styles.typeSelectorOptionSupplier,
                    ]}
                    onPress={() => setPartyType('supplier')}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.typeSelectorIcon,
                        {
                          backgroundColor:
                            partyType === 'supplier' ? '#E67E22' + '15' : colors.surfaceLight,
                        },
                      ]}
                    >
                      <Ionicons
                        name="cube-outline"
                        size={20}
                        color={partyType === 'supplier' ? '#E67E22' : colors.textTertiary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.typeSelectorLabel,
                        partyType === 'supplier' && {
                          color: '#E67E22',
                          fontWeight: '600',
                        },
                      ]}
                    >
                      Supplier
                    </Text>
                    <Text style={styles.typeSelectorDesc}>
                      Sells to you
                    </Text>
                    {partyType === 'supplier' && (
                      <View style={[styles.typeSelectorCheck, { backgroundColor: '#E67E22' }]}>
                        <Ionicons name="checkmark" size={14} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Section: Basic Info */}
                <Text style={styles.formSectionTitle}>Basic Information</Text>

                <FormField label="Party Name" required error={formErrors.name}>
                  <View style={[styles.inputRow, formErrors.name ? styles.inputRowError : null]}>
                    <Ionicons name="person-outline" size={18} color={colors.textTertiary} />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter party name"
                      placeholderTextColor={colors.textTertiary}
                      value={partyName}
                      onChangeText={(t) => {
                        setPartyName(t);
                        if (formErrors.name) {
                          setFormErrors((prev) => ({ ...prev, name: '' }));
                        }
                      }}
                      returnKeyType="next"
                      onSubmitEditing={() => phoneRef.current?.focus()}
                      autoFocus={!isEditing}
                    />
                  </View>
                </FormField>

                {/* Section: Contact */}
                <Text style={styles.formSectionTitle}>Contact Details</Text>

                <View style={styles.formRow}>
                  <View style={styles.formHalf}>
                    <FormField label="Phone" error={formErrors.phone}>
                      <View style={[styles.inputRow, formErrors.phone ? styles.inputRowError : null]}>
                        <Ionicons name="call-outline" size={18} color={colors.textTertiary} />
                        <TextInput
                          ref={phoneRef}
                          style={styles.input}
                          placeholder="+91 98765 43210"
                          placeholderTextColor={colors.textTertiary}
                          value={partyPhone}
                          onChangeText={(t) => {
                            setPartyPhone(t);
                            if (formErrors.phone) {
                              setFormErrors((prev) => ({ ...prev, phone: '' }));
                            }
                          }}
                          keyboardType="phone-pad"
                          returnKeyType="next"
                          onSubmitEditing={() => emailRef.current?.focus()}
                        />
                      </View>
                    </FormField>
                  </View>
                  <View style={styles.formHalf}>
                    <FormField label="Email" error={formErrors.email}>
                      <View style={[styles.inputRow, formErrors.email ? styles.inputRowError : null]}>
                        <Ionicons name="mail-outline" size={18} color={colors.textTertiary} />
                        <TextInput
                          ref={emailRef}
                          style={styles.input}
                          placeholder="email@example.com"
                          placeholderTextColor={colors.textTertiary}
                          value={partyEmail}
                          onChangeText={(t) => {
                            setPartyEmail(t);
                            if (formErrors.email) {
                              setFormErrors((prev) => ({ ...prev, email: '' }));
                            }
                          }}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          returnKeyType="next"
                          onSubmitEditing={() => gstinRef.current?.focus()}
                        />
                      </View>
                    </FormField>
                  </View>
                </View>

                {/* Section: Tax & Address */}
                <Text style={styles.formSectionTitle}>Tax & Address</Text>

                <FormField label="GSTIN" error={formErrors.gstin}>
                  <View style={[styles.inputRow, formErrors.gstin ? styles.inputRowError : null]}>
                    <MaterialCommunityIcons
                      name="card-account-details-outline"
                      size={18}
                      color={colors.textTertiary}
                    />
                    <TextInput
                      ref={gstinRef}
                      style={styles.input}
                      placeholder="27AABCU9603R1ZM"
                      placeholderTextColor={colors.textTertiary}
                      value={partyGstin}
                      onChangeText={(t) => {
                        setPartyGstin(t.toUpperCase());
                        if (formErrors.gstin) {
                          setFormErrors((prev) => ({ ...prev, gstin: '' }));
                        }
                      }}
                      autoCapitalize="characters"
                      maxLength={15}
                      returnKeyType="next"
                      onSubmitEditing={() => addressRef.current?.focus()}
                    />
                    {partyGstin.length === 15 && (
                      <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                    )}
                  </View>
                </FormField>

                <FormField label="Address">
                  <View style={[styles.inputRow, { alignItems: 'flex-start', minHeight: 80 }]}>
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color={colors.textTertiary}
                      style={{ marginTop: Platform.OS === 'ios' ? 14 : 12 }}
                    />
                    <TextInput
                      ref={addressRef}
                      style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
                      placeholder="Enter full address"
                      placeholderTextColor={colors.textTertiary}
                      value={partyAddress}
                      onChangeText={setPartyAddress}
                      multiline
                      numberOfLines={3}
                      returnKeyType="next"
                      onSubmitEditing={() => balanceRef.current?.focus()}
                    />
                  </View>
                </FormField>

                {/* Section: Opening Balance */}
                <Text style={styles.formSectionTitle}>Opening Balance</Text>

                <FormField label="Opening Balance (₹)">
                  <View style={styles.inputRow}>
                    <Text style={styles.currencyPrefix}>₹</Text>
                    <TextInput
                      ref={balanceRef}
                      style={styles.input}
                      placeholder="0.00"
                      placeholderTextColor={colors.textTertiary}
                      value={partyOpeningBalance}
                      onChangeText={setPartyOpeningBalance}
                      keyboardType="numeric"
                      returnKeyType="done"
                    />
                  </View>
                </FormField>

                <View style={styles.balanceHint}>
                  <Ionicons name="information-circle" size={14} color={colors.info} />
                  <Text style={styles.balanceHintText}>
                    Positive = they owe you • Negative = you owe them
                  </Text>
                </View>
              </ScrollView>

              {/* Footer */}
              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={handleSaveParty}
                  activeOpacity={0.8}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.saveBtnText}>
                    {isEditing ? 'Update Party' : 'Save Party'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );

  // ─── Party Detail Modal ────────────────────────────────

  const renderDetailModal = () => {
    if (!selectedParty) return null;

    const balanceColor =
      selectedParty.balance > 0
        ? colors.success
        : selectedParty.balance < 0
        ? colors.error
        : colors.textTertiary;

    return (
      <Modal visible={showDetailModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: SCREEN_HEIGHT * 0.85 }]}>
            <View style={styles.dragHandle} />

            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Party Details</Text>
              <TouchableOpacity onPress={() => handleEditParty(selectedParty)}>
                <Feather name="edit-2" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 30 }}
            >
              {/* Profile Section */}
              <View style={styles.detailProfile}>
                <PartyAvatar name={selectedParty.name} type={selectedParty.type} size={64} />
                <Text style={styles.detailName}>{selectedParty.name}</Text>
                <View
                  style={[
                    styles.typeBadge,
                    {
                      backgroundColor:
                        selectedParty.type === 'customer'
                          ? colors.primary + '12'
                          : '#E67E22' + '12',
                      marginTop: 6,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBadgeText,
                      {
                        color:
                          selectedParty.type === 'customer' ? colors.primary : '#E67E22',
                      },
                    ]}
                  >
                    {selectedParty.type === 'customer' ? 'Customer' : 'Supplier'}
                  </Text>
                </View>
              </View>

              {/* Balance Card */}
              <View style={[styles.detailBalanceCard, { borderColor: balanceColor + '30' }]}>
                <Text style={styles.detailBalanceLabel}>
                  {selectedParty.balance > 0
                    ? 'Amount to Receive'
                    : selectedParty.balance < 0
                    ? 'Amount to Pay'
                    : 'Balance Settled'}
                </Text>
                <Text style={[styles.detailBalanceAmount, { color: balanceColor }]}>
                  {selectedParty.balance !== 0 ? formatCurrency(selectedParty.balance) : '₹0'}
                </Text>
              </View>

              {/* Quick Contact */}
              <View style={styles.detailContactRow}>
                {selectedParty.phone && (
                  <>
                    <TouchableOpacity
                      style={styles.detailContactBtn}
                      onPress={() => handleCall(selectedParty.phone!)}
                    >
                      <View style={[styles.detailContactIcon, { backgroundColor: colors.success + '12' }]}>
                        <Feather name="phone" size={18} color={colors.success} />
                      </View>
                      <Text style={styles.detailContactLabel}>Call</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.detailContactBtn}
                      onPress={() => handleWhatsApp(selectedParty.phone!)}
                    >
                      <View style={[styles.detailContactIcon, { backgroundColor: '#25D366' + '12' }]}>
                        <Ionicons name="logo-whatsapp" size={18} color="#25D366" />
                      </View>
                      <Text style={styles.detailContactLabel}>WhatsApp</Text>
                    </TouchableOpacity>
                  </>
                )}
                {selectedParty.email && (
                  <TouchableOpacity
                    style={styles.detailContactBtn}
                    onPress={() => handleEmail(selectedParty.email!)}
                  >
                    <View style={[styles.detailContactIcon, { backgroundColor: colors.primary + '12' }]}>
                      <Feather name="mail" size={18} color={colors.primary} />
                    </View>
                    <Text style={styles.detailContactLabel}>Email</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Info Sections */}
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Contact Information</Text>
                <View style={styles.detailCard}>
                  {selectedParty.phone && (
                    <DetailInfoRow icon="call-outline" label="Phone" value={selectedParty.phone} />
                  )}
                  {selectedParty.email && (
                    <DetailInfoRow icon="mail-outline" label="Email" value={selectedParty.email} />
                  )}
                  {selectedParty.address && (
                    <DetailInfoRow
                      icon="location-outline"
                      label="Address"
                      value={selectedParty.address}
                    />
                  )}
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Tax Information</Text>
                <View style={styles.detailCard}>
                  <DetailInfoRow
                    icon="card-outline"
                    label="GSTIN"
                    value={selectedParty.gstin || 'Not provided'}
                  />
                </View>
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.detailFooter}>
              <TouchableOpacity
                style={styles.detailFooterBtn}
                onPress={() => handleEditParty(selectedParty)}
              >
                <Feather name="edit-2" size={16} color={colors.primary} />
                <Text style={[styles.detailFooterBtnText, { color: colors.primary }]}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.detailFooterBtn, { borderColor: colors.error + '30' }]}
                onPress={() => handleDeleteParty(selectedParty)}
              >
                <Feather name="trash-2" size={16} color={colors.error} />
                <Text style={[styles.detailFooterBtnText, { color: colors.error }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // ─── Main Render ───────────────────────────────────────

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <Header showBackButton onBackPress={() => navigation.goBack()} />

        <FlatList
          data={filteredParties}
          renderItem={renderPartyCard}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <Animated.View style={{ opacity: fadeAnim }}>
              {/* Title Row */}
              <View style={styles.titleSection}>
                <View>
                  <Text style={styles.pageTitle}>Parties</Text>
                  <Text style={styles.pageSubtitle}>Manage customers & suppliers</Text>
                </View>
                <TouchableOpacity
                  style={styles.addHeaderBtn}
                  onPress={() => {
                    resetForm();
                    setShowAddModal(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add" size={18} color="#fff" />
                  <Text style={styles.addHeaderBtnText}>Add Party</Text>
                </TouchableOpacity>
              </View>

              {/* Summary Stats */}
              <View style={styles.statsRow}>
                <StatCard
                  label="To Receive"
                  value={formatCurrency(summaryData.toReceive)}
                  icon="trending-up"
                  iconColor={colors.success}
                  bgColor={colors.success + '0A'}
                  count={summaryData.receivableCount}
                />
                <StatCard
                  label="To Pay"
                  value={formatCurrency(summaryData.toPay)}
                  icon="trending-down"
                  iconColor={colors.error}
                  bgColor={colors.error + '0A'}
                  count={summaryData.payableCount}
                />
              </View>

              {/* Search */}
              <View style={styles.searchContainer}>
                <Feather name="search" size={18} color={colors.textTertiary} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name, GSTIN, phone…"
                  placeholderTextColor={colors.textTertiary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Filter Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterRow}
              >
                <FilterPill
                  label="All"
                  active={activeFilter === 'all'}
                  count={counts.all}
                  onPress={() => setActiveFilter('all')}
                />
                <FilterPill
                  label="Customers"
                  active={activeFilter === 'customer'}
                  count={counts.customer}
                  onPress={() => setActiveFilter('customer')}
                />
                <FilterPill
                  label="Suppliers"
                  active={activeFilter === 'supplier'}
                  count={counts.supplier}
                  onPress={() => setActiveFilter('supplier')}
                />
              </ScrollView>

              {/* List Section Header */}
              <View style={styles.listSectionHeader}>
                <Text style={styles.listSectionTitle}>
                  {activeFilter === 'all'
                    ? 'All Parties'
                    : activeFilter === 'customer'
                    ? 'Customers'
                    : 'Suppliers'}
                </Text>
                <Text style={styles.listSectionCount}>
                  {filteredParties.length}{' '}
                  {filteredParties.length === 1 ? 'party' : 'parties'}
                </Text>
              </View>
            </Animated.View>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={<View style={{ height: 100 }} />}
        />

        {/* FAB */}
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            resetForm();
            setShowAddModal(true);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={26} color="#fff" />
        </TouchableOpacity>

        {/* Modals */}
        {renderAddModal()}
        {renderDetailModal()}
      </View>
    </SafeAreaView>
  );
};

// ─── Detail Info Row ─────────────────────────────────────

const DetailInfoRow: React.FC<{
  icon: string;
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <View style={styles.detailInfoRow}>
    <View style={styles.detailInfoIcon}>
      <Ionicons name={icon as any} size={16} color={colors.textTertiary} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.detailInfoLabel}>{label}</Text>
      <Text style={styles.detailInfoValue}>{value}</Text>
    </View>
  </View>
);

// ─── Styles ──────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.cardBackground,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.base,
  },

  // Title
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  addHeaderBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
  },
  statCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: colors.textPrimary,
  },

  // Filters
  filterRow: {
    paddingBottom: spacing.md,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.cardBackground,
    gap: 6,
  },
  filterPillActive: {
    backgroundColor: colors.primary + '12',
    borderColor: colors.primary,
  },
  filterPillText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  filterPillBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 5,
  },
  filterPillBadgeActive: {
    backgroundColor: colors.primary,
  },
  filterPillBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
  },

  // List section
  listSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  listSectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  listSectionCount: {
    fontSize: 13,
    color: colors.textTertiary,
  },

  // Party Card
  partyCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  partyCardInner: {
    padding: spacing.base,
  },
  partyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontWeight: '700',
  },
  partyCardInfo: {
    flex: 1,
    marginLeft: spacing.sm,
    marginRight: spacing.sm,
  },
  partyName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  partyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  gstinSmall: {
    fontSize: 11,
    color: colors.textTertiary,
    maxWidth: 100,
  },
  balanceWrap: {
    alignItems: 'flex-end',
  },
  balanceAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
  partyCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
  },
  contactInfo: {
    flex: 1,
  },
  contactChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactChipText: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  partyCardActions: {
    flexDirection: 'row',
    gap: 6,
  },
  quickAction: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 14,
    color: colors.textTertiary,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  emptyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 36 : 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },

  // Modal shared
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.92,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalSaveText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  modalBody: {
    paddingHorizontal: spacing.base,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
    gap: spacing.sm,
  },

  // Type selector
  typeSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  typeSelectorOption: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: colors.background,
    position: 'relative',
  },
  typeSelectorOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '06',
  },
  typeSelectorOptionSupplier: {
    borderColor: '#E67E22',
    backgroundColor: '#E67E22' + '06',
  },
  typeSelectorIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  typeSelectorLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  typeSelectorDesc: {
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 2,
  },
  typeSelectorCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Form
  formSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  formField: {
    marginTop: spacing.md,
  },
  formLabelRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  formRequired: {
    fontSize: 13,
    color: colors.error,
  },
  formErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  formErrorText: {
    fontSize: 11,
    color: colors.error,
  },
  formRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  formHalf: {
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  inputRowError: {
    borderColor: colors.error,
    backgroundColor: colors.error + '05',
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    marginLeft: 8,
    fontSize: 15,
    color: colors.textPrimary,
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  balanceHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: 6,
    backgroundColor: colors.info + '0A',
    padding: 12,
    borderRadius: 10,
  },
  balanceHintText: {
    fontSize: 12,
    color: colors.info,
    flex: 1,
  },

  // Footer buttons
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  saveBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.primary,
    gap: 6,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },

  // Detail modal
  detailProfile: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  detailName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  detailBalanceCard: {
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: colors.background,
    marginBottom: spacing.lg,
  },
  detailBalanceLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  detailBalanceAmount: {
    fontSize: 28,
    fontWeight: '800',
  },
  detailContactRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginBottom: spacing.lg,
  },
  detailContactBtn: {
    alignItems: 'center',
    gap: 6,
  },
  detailContactIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailContactLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  detailSection: {
    marginBottom: spacing.lg,
  },
  detailSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  detailCard: {
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 14,
  },
  detailInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  detailInfoIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  detailInfoLabel: {
    fontSize: 11,
    color: colors.textTertiary,
    marginBottom: 1,
  },
  detailInfoValue: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  detailFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
  },
  detailFooterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primary + '30',
    gap: 6,
  },
  detailFooterBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default PartiesScreen;