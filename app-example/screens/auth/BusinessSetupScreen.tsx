// app-example/screens/onboarding/BusinessSetupScreen.tsx
import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  Text,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../../components/common/Typography';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Card } from '../../components/common/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { useAuth } from '../../components/context/AuthContext';

type BusinessType =
  | 'trading'
  | 'manufacturing'
  | 'service'
  | 'retail'
  | 'wholesale'
  | 'ecommerce'
  | 'restaurant'
  | 'healthcare'
  | 'education'
  | 'construction'
  | 'transport'
  | 'agriculture'
  | 'realestate'
  | 'consulting'
  | 'other';

const businessTypes: {
  key: BusinessType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  hasStock: boolean;
}[] = [
  { key: 'trading', label: 'Trading', icon: 'swap-horizontal-outline', description: 'Buy and sell goods', hasStock: true },
  { key: 'manufacturing', label: 'Manufacturing', icon: 'construct-outline', description: 'Produce goods from raw materials', hasStock: true },
  { key: 'retail', label: 'Retail Store', icon: 'storefront-outline', description: 'Sell products to consumers', hasStock: true },
  { key: 'wholesale', label: 'Wholesale', icon: 'cube-outline', description: 'Bulk selling to retailers', hasStock: true },
  { key: 'ecommerce', label: 'E-Commerce', icon: 'cart-outline', description: 'Online selling platform', hasStock: true },
  { key: 'restaurant', label: 'Restaurant', icon: 'restaurant-outline', description: 'Food & beverage business', hasStock: true },
  { key: 'service', label: 'Service', icon: 'briefcase-outline', description: 'Provide professional services', hasStock: false },
  { key: 'consulting', label: 'Consulting', icon: 'people-outline', description: 'Advisory & consulting services', hasStock: false },
  { key: 'healthcare', label: 'Healthcare', icon: 'medkit-outline', description: 'Medical & health services', hasStock: true },
  { key: 'education', label: 'Education', icon: 'school-outline', description: 'Educational institution', hasStock: false },
  { key: 'construction', label: 'Construction', icon: 'hammer-outline', description: 'Building & construction', hasStock: true },
  { key: 'transport', label: 'Transport', icon: 'bus-outline', description: 'Transportation services', hasStock: false },
  { key: 'agriculture', label: 'Agriculture', icon: 'leaf-outline', description: 'Farming & agriculture', hasStock: true },
  { key: 'realestate', label: 'Real Estate', icon: 'home-outline', description: 'Property dealing & rental', hasStock: false },
  { key: 'other', label: 'Other', icon: 'grid-outline', description: 'Other business type', hasStock: true },
];

const indianStates = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

const financialYearMonths = [
  { value: 'april', label: 'April', description: 'Apr - Mar (Most common in India)' },
  { value: 'january', label: 'January', description: 'Jan - Dec (Calendar year)' },
  { value: 'july', label: 'July', description: 'Jul - Jun' },
  { value: 'october', label: 'October', description: 'Oct - Sep' },
];

export default function BusinessSetupScreen() {
  const { setupBusiness, isLoading, user } = useAuth();

  const [step, setStep] = useState(1);
  const [showStateDropdown, setShowStateDropdown] = useState(false);
  const [showFYDropdown, setShowFYDropdown] = useState(false);
  const [stateSearchQuery, setStateSearchQuery] = useState('');

  const scrollViewRef = useRef<ScrollView>(null);
  const stateSearchInputRef = useRef<TextInput>(null);

  const [formData, setFormData] = useState({
    businessName: '',
    businessType: '' as BusinessType,
    address: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
    isGSTRegistered: false,
    gstNumber: '',
    financialYearStart: 'april',
    isStockRequired: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const updateField = (field: string, value: any) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };

      if (field === 'businessType') {
        const selectedType = businessTypes.find((t) => t.key === value);
        if (selectedType) {
          updated.isStockRequired = selectedType.hasStock;
        }
      }

      return updated;
    });

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateStep = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.businessName.trim()) {
        newErrors.businessName = 'Business name is required';
      }
      if (!formData.businessType) {
        newErrors.businessType = 'Please select a business type';
      }
    }

    if (step === 2) {
      if (!formData.address.trim()) {
        newErrors.address = 'Address is required';
      }
      if (!formData.city.trim()) {
        newErrors.city = 'City is required';
      }
      if (!formData.state.trim()) {
        newErrors.state = 'State is required';
      }
      if (!formData.pincode.trim()) {
        newErrors.pincode = 'Pincode is required';
      } else if (!/^\d{6}$/.test(formData.pincode)) {
        newErrors.pincode = 'Pincode must be 6 digits';
      }
    }

    if (step === 3) {
      if (formData.isGSTRegistered && !formData.gstNumber.trim()) {
        newErrors.gstNumber = 'GST number is required';
      } else if (
        formData.isGSTRegistered &&
        !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstNumber)
      ) {
        newErrors.gstNumber = 'Please enter a valid GST number';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    if (step < 4) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;

    try {
      await setupBusiness(formData);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to setup business');
    }
  };

  const handleStateDropdownToggle = () => {
    const newState = !showStateDropdown;
    setShowStateDropdown(newState);
    if (newState) {
      setStateSearchQuery('');
      // Scroll to make dropdown visible
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
        stateSearchInputRef.current?.focus();
      }, 200);
    }
  };

  const handleSelectState = (state: string) => {
    updateField('state', state);
    setShowStateDropdown(false);
    setStateSearchQuery('');
    Keyboard.dismiss();
  };

  const filteredStates = stateSearchQuery.trim()
    ? indianStates.filter((state) =>
        state.toLowerCase().includes(stateSearchQuery.toLowerCase())
      )
    : indianStates;

  // Sort filtered states: exact starts-with matches first, then contains matches
  const sortedFilteredStates = stateSearchQuery.trim()
    ? [...filteredStates].sort((a, b) => {
        const query = stateSearchQuery.toLowerCase();
        const aStartsWith = a.toLowerCase().startsWith(query);
        const bStartsWith = b.toLowerCase().startsWith(query);
        if (aStartsWith && !bStartsWith) return -1;
        if (!aStartsWith && bStartsWith) return 1;
        return a.localeCompare(b);
      })
    : filteredStates;

  const selectedBusinessType = businessTypes.find((t) => t.key === formData.businessType);
  const selectedFY = financialYearMonths.find((m) => m.value === formData.financialYearStart);

  const scrollToInput = (yOffset: number) => {
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: yOffset, animated: true });
    }, 300);
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {[1, 2, 3, 4].map((s) => (
        <View key={s} style={styles.stepRow}>
          <View style={[styles.stepDot, s === step && styles.stepDotActive, s < step && styles.stepDotCompleted]}>
            {s < step ? (
              <Ionicons name="checkmark" size={14} color={colors.cardBackground} />
            ) : (
              <Typography variant="caption" style={{ color: s === step ? colors.cardBackground : colors.textTertiary }}>
                {s}
              </Typography>
            )}
          </View>
          {s < 4 && <View style={[styles.stepLine, s < step && styles.stepLineCompleted]} />}
        </View>
      ))}
    </View>
  );

  // Step 1: Business Name & Type
  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View style={styles.stepIconContainer}>
          <Ionicons name="business-outline" size={28} color={colors.primary} />
        </View>
        <Typography variant="h3" style={[styles.stepTitle, { color: colors.textPrimary }]}>
          Tell us about your business
        </Typography>
        <Typography variant="body" style={[styles.stepDescription, { color: colors.textSecondary }]}>
          This will be displayed on invoices and reports
        </Typography>
      </View>

      <Input
        label="Business Name"
        placeholder="Enter your business name"
        value={formData.businessName}
        onChangeText={(value) => updateField('businessName', value)}
        error={errors.businessName}
        leftIcon={<Ionicons name="business-outline" size={20} color={colors.textTertiary} />}
        required
      />

      <View style={styles.divider} />

      <Typography variant="label" style={[styles.fieldLabel, { color: colors.textPrimary }]}>
        Business Type <Text style={{ color: colors.error }}>*</Text>
      </Typography>
      <View style={styles.optionsGrid}>
        {businessTypes.map((type) => (
          <TouchableOpacity
            key={type.key}
            style={[styles.optionCard, formData.businessType === type.key && styles.optionCardSelected]}
            onPress={() => updateField('businessType', type.key)}
            activeOpacity={0.7}
          >
            <View style={[styles.optionIcon, formData.businessType === type.key && styles.optionIconSelected]}>
              <Ionicons
                name={type.icon}
                size={22}
                color={formData.businessType === type.key ? colors.cardBackground : colors.primary}
              />
            </View>
            <Typography
              variant="labelSmall"
              align="center"
              numberOfLines={1}
              style={[styles.optionLabel, { color: formData.businessType === type.key ? colors.primary : colors.textPrimary }]}
            >
              {type.label}
            </Typography>
          </TouchableOpacity>
        ))}
      </View>

      {errors.businessType && (
        <Typography variant="caption" style={[styles.errorText, { color: colors.error }]}>
          {errors.businessType}
        </Typography>
      )}

      {selectedBusinessType && (
        <Card style={styles.selectedTypeCard}>
          <View style={styles.selectedTypeHeader}>
            <View style={styles.selectedTypeIcon}>
              <Ionicons name={selectedBusinessType.icon} size={24} color={colors.primary} />
            </View>
            <View style={styles.selectedTypeInfo}>
              <Typography variant="label" style={{ color: colors.textPrimary }}>
                {selectedBusinessType.label}
              </Typography>
              <Typography variant="caption" style={{ color: colors.textSecondary }}>
                {selectedBusinessType.description}
              </Typography>
            </View>
            <Ionicons name="checkmark-circle" size={24} color={colors.success} />
          </View>
        </Card>
      )}
    </View>
  );

  // Step 2: Address Details
  const renderStep2 = () => (
    <TouchableWithoutFeedback onPress={() => {
      Keyboard.dismiss();
      if (showStateDropdown) setShowStateDropdown(false);
    }}>
      <View style={styles.stepContent}>
        <View style={styles.stepHeader}>
          <View style={styles.stepIconContainer}>
            <Ionicons name="location-outline" size={28} color={colors.primary} />
          </View>
          <Typography variant="h3" style={[styles.stepTitle, { color: colors.textPrimary }]}>
            Business Address
          </Typography>
          <Typography variant="body" style={[styles.stepDescription, { color: colors.textSecondary }]}>
            This will appear on your invoices
          </Typography>
        </View>

        <Input
          label="Address"
          placeholder="Enter complete address"
          value={formData.address}
          onChangeText={(value) => updateField('address', value)}
          error={errors.address}
          leftIcon={<Ionicons name="home-outline" size={20} color={colors.textTertiary} />}
          multiline
          numberOfLines={3}
          required
          onFocus={() => scrollToInput(100)}
        />

        <View style={styles.inputRow}>
          <View style={styles.inputHalf}>
            <Input
              label="City"
              placeholder="City"
              value={formData.city}
              onChangeText={(value) => updateField('city', value)}
              error={errors.city}
              leftIcon={<Ionicons name="business-outline" size={20} color={colors.textTertiary} />}
              required
              onFocus={() => scrollToInput(200)}
            />
          </View>
          <View style={styles.inputHalf}>
            <Input
              label="Pincode"
              placeholder="000000"
              value={formData.pincode}
              onChangeText={(value) => updateField('pincode', value.replace(/[^0-9]/g, ''))}
              error={errors.pincode}
              keyboardType="numeric"
              maxLength={6}
              leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textTertiary} />}
              required
              onFocus={() => scrollToInput(200)}
            />
          </View>
        </View>

        {/* State Dropdown with Search */}
        <View style={{ zIndex: 10 }}>
          <Typography variant="label" style={[styles.fieldLabel, { color: colors.textPrimary }]}>
            State <Text style={{ color: colors.error }}>*</Text>
          </Typography>
          <TouchableOpacity
            style={[styles.dropdownButton, errors.state && styles.dropdownError]}
            onPress={handleStateDropdownToggle}
            activeOpacity={0.7}
          >
            <Ionicons name="map-outline" size={20} color={colors.textTertiary} />
            <Typography
              variant="body"
              style={[styles.dropdownText, { color: formData.state ? colors.textPrimary : colors.textTertiary }]}
            >
              {formData.state || 'Select State'}
            </Typography>
            <Ionicons name={showStateDropdown ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          {errors.state && (
            <Typography variant="caption" style={[styles.fieldError, { color: colors.error }]}>
              {errors.state}
            </Typography>
          )}

          {showStateDropdown && (
            <View style={styles.stateDropdownContainer}>
              {/* Search Bar */}
              <View style={styles.stateSearchContainer}>
                <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
                <TextInput
                  ref={stateSearchInputRef}
                  style={styles.stateSearchInput}
                  placeholder="Search state..."
                  placeholderTextColor={colors.textTertiary}
                  value={stateSearchQuery}
                  onChangeText={setStateSearchQuery}
                  autoCapitalize="words"
                  autoCorrect={false}
                />
                {stateSearchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setStateSearchQuery('')}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
                  </TouchableOpacity>
                )}
              </View>

              {/* States List */}
              <ScrollView
                style={styles.stateDropdownScroll}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
              >
                {sortedFilteredStates.length > 0 ? (
                  sortedFilteredStates.map((state) => (
                    <TouchableOpacity
                      key={state}
                      style={[styles.dropdownItem, formData.state === state && styles.dropdownItemActive]}
                      onPress={() => handleSelectState(state)}
                      activeOpacity={0.7}
                    >
                      <Typography
                        variant="body"
                        style={{ color: formData.state === state ? colors.primary : colors.textPrimary }}
                      >
                        {state}
                      </Typography>
                      {formData.state === state && (
                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                      )}
                    </TouchableOpacity>
                  ))
                ) : (
                  <View style={styles.noResultsContainer}>
                    <Ionicons name="search-outline" size={24} color={colors.textTertiary} />
                    <Typography variant="body" style={{ color: colors.textTertiary, marginTop: spacing.xs }}>
                      No state found for "{stateSearchQuery}"
                    </Typography>
                  </View>
                )}
              </ScrollView>

              {/* Result count */}
              {stateSearchQuery.length > 0 && sortedFilteredStates.length > 0 && (
                <View style={styles.resultCountContainer}>
                  <Typography variant="caption" style={{ color: colors.textSecondary }}>
                    {sortedFilteredStates.length} state{sortedFilteredStates.length !== 1 ? 's' : ''} found
                  </Typography>
                </View>
              )}
            </View>
          )}
        </View>

        <Input
          label="Country"
          placeholder="Country"
          value={formData.country}
          onChangeText={(value) => updateField('country', value)}
          leftIcon={<Ionicons name="globe-outline" size={20} color={colors.textTertiary} />}
          editable={false}
        />

        {/* Extra padding at bottom for keyboard */}
        <View style={{ height: 100 }} />
      </View>
    </TouchableWithoutFeedback>
  );

  // Step 3: GST Registration
  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View style={styles.stepIconContainer}>
          <Ionicons name="document-text-outline" size={28} color={colors.primary} />
        </View>
        <Typography variant="h3" style={[styles.stepTitle, { color: colors.textPrimary }]}>
          GST Registration
        </Typography>
        <Typography variant="body" style={[styles.stepDescription, { color: colors.textSecondary }]}>
          Is your business registered for GST?
        </Typography>
      </View>

      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[styles.toggleOption, formData.isGSTRegistered && styles.toggleOptionSelected]}
          onPress={() => updateField('isGSTRegistered', true)}
        >
          <Ionicons
            name={formData.isGSTRegistered ? 'checkmark-circle' : 'ellipse-outline'}
            size={24}
            color={formData.isGSTRegistered ? colors.primary : colors.textTertiary}
          />
          <View style={styles.toggleContent}>
            <Typography variant="body" style={{ color: formData.isGSTRegistered ? colors.primary : colors.textPrimary }}>
              Yes, GST Registered
            </Typography>
            <Typography variant="caption" style={{ color: colors.textSecondary }}>
              I have a valid GST number
            </Typography>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleOption, !formData.isGSTRegistered && styles.toggleOptionSelected]}
          onPress={() => {
            updateField('isGSTRegistered', false);
            updateField('gstNumber', '');
          }}
        >
          <Ionicons
            name={!formData.isGSTRegistered ? 'checkmark-circle' : 'ellipse-outline'}
            size={24}
            color={!formData.isGSTRegistered ? colors.primary : colors.textTertiary}
          />
          <View style={styles.toggleContent}>
            <Typography variant="body" style={{ color: !formData.isGSTRegistered ? colors.primary : colors.textPrimary }}>
              No, Not Registered
            </Typography>
            <Typography variant="caption" style={{ color: colors.textSecondary }}>
              I don't have a GST number
            </Typography>
          </View>
        </TouchableOpacity>
      </View>

      {formData.isGSTRegistered && (
        <View style={styles.gstInputContainer}>
          <Input
            label="GST Number (GSTIN)"
            placeholder="Enter 15-digit GST number"
            value={formData.gstNumber}
            onChangeText={(value) => updateField('gstNumber', value.toUpperCase())}
            autoCapitalize="characters"
            maxLength={15}
            error={errors.gstNumber}
            leftIcon={<Ionicons name="document-text-outline" size={20} color={colors.textTertiary} />}
            required
          />
          <Typography variant="caption" style={[styles.helperText, { color: colors.textSecondary }]}>
            Format: 22AAAAA0000A1Z5
          </Typography>
        </View>
      )}

      <Card style={styles.infoCard}>
        <View style={styles.infoIconContainer}>
          <Ionicons name="information-circle-outline" size={24} color={colors.info} />
        </View>
        <View style={styles.infoContent}>
          <Typography variant="label" style={{ color: colors.textPrimary }}>
            {formData.isGSTRegistered ? 'GST Features Enabled' : 'GST Features Disabled'}
          </Typography>
          <Typography variant="caption" style={[styles.infoText, { color: colors.textSecondary }]}>
            {formData.isGSTRegistered
              ? 'You can create GST invoices, generate E-Way bills, and file GST returns.'
              : 'GST features like E-Way Bill will be hidden. You can enable GST later from settings.'}
          </Typography>
        </View>
      </Card>
    </View>
  );

  // Step 4: Financial Year & Stock
  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View style={styles.stepIconContainer}>
          <Ionicons name="calendar-outline" size={28} color={colors.primary} />
        </View>
        <Typography variant="h3" style={[styles.stepTitle, { color: colors.textPrimary }]}>
          Financial Year & Stock
        </Typography>
        <Typography variant="body" style={[styles.stepDescription, { color: colors.textSecondary }]}>
          Set your accounting preferences
        </Typography>
      </View>

      {/* Financial Year Start */}
      <View style={{ position: 'relative', zIndex: 10, marginBottom: spacing.lg }}>
        <Typography variant="label" style={[styles.fieldLabel, { color: colors.textPrimary }]}>
          Financial Year Begins From
        </Typography>
        <TouchableOpacity
          style={styles.dropdownButton}
          onPress={() => setShowFYDropdown(!showFYDropdown)}
          activeOpacity={0.7}
        >
          <Ionicons name="calendar-outline" size={20} color={colors.textTertiary} />
          <View style={{ flex: 1 }}>
            <Typography variant="body" style={{ color: colors.textPrimary }}>
              {selectedFY?.label}
            </Typography>
            <Typography variant="caption" style={{ color: colors.textSecondary }}>
              {selectedFY?.description}
            </Typography>
          </View>
          <Ionicons name={showFYDropdown ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        {showFYDropdown && (
          <View style={styles.dropdownList}>
            {financialYearMonths.map((month) => (
              <TouchableOpacity
                key={month.value}
                style={[styles.dropdownItem, formData.financialYearStart === month.value && styles.dropdownItemActive]}
                onPress={() => {
                  updateField('financialYearStart', month.value);
                  setShowFYDropdown(false);
                }}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  <Typography
                    variant="body"
                    style={{ color: formData.financialYearStart === month.value ? colors.primary : colors.textPrimary }}
                  >
                    {month.label}
                  </Typography>
                  <Typography variant="caption" style={{ color: colors.textSecondary }}>
                    {month.description}
                  </Typography>
                </View>
                {formData.financialYearStart === month.value && (
                  <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <View style={styles.divider} />

      {/* Stock Management */}
      <Typography variant="label" style={[styles.fieldLabel, { color: colors.textPrimary }]}>
        Stock Management
      </Typography>

      {!selectedBusinessType?.hasStock ? (
        <Card style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="information-circle-outline" size={24} color={colors.info} />
          </View>
          <View style={styles.infoContent}>
            <Typography variant="label" style={{ color: colors.textPrimary }}>
              Stock Not Required
            </Typography>
            <Typography variant="caption" style={[styles.infoText, { color: colors.textSecondary }]}>
              Based on your business type ({selectedBusinessType?.label}), stock management is typically not needed.
              You can enable it later from settings if required.
            </Typography>
          </View>
        </Card>
      ) : (
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.toggleOption, formData.isStockRequired && styles.toggleOptionSelected]}
            onPress={() => updateField('isStockRequired', true)}
          >
            <Ionicons
              name={formData.isStockRequired ? 'checkmark-circle' : 'ellipse-outline'}
              size={24}
              color={formData.isStockRequired ? colors.primary : colors.textTertiary}
            />
            <View style={styles.toggleContent}>
              <Typography variant="body" style={{ color: formData.isStockRequired ? colors.primary : colors.textPrimary }}>
                Yes, Track Stock
              </Typography>
              <Typography variant="caption" style={{ color: colors.textSecondary }}>
                Manage inventory levels and get low stock alerts
              </Typography>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleOption, !formData.isStockRequired && styles.toggleOptionSelected]}
            onPress={() => updateField('isStockRequired', false)}
          >
            <Ionicons
              name={!formData.isStockRequired ? 'checkmark-circle' : 'ellipse-outline'}
              size={24}
              color={!formData.isStockRequired ? colors.primary : colors.textTertiary}
            />
            <View style={styles.toggleContent}>
              <Typography variant="body" style={{ color: !formData.isStockRequired ? colors.primary : colors.textPrimary }}>
                No, Skip Stock
              </Typography>
              <Typography variant="caption" style={{ color: colors.textSecondary }}>
                Just create invoices without tracking inventory
              </Typography>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Summary Card */}
      <Card style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Ionicons name="clipboard-outline" size={20} color={colors.primary} />
          <Typography variant="label" style={[styles.summaryTitle, { color: colors.textPrimary }]}>
            Setup Summary
          </Typography>
        </View>

        <View style={styles.summaryDivider} />

        <View style={styles.summaryRow}>
          <View style={styles.summaryLabel}>
            <Ionicons name="business-outline" size={16} color={colors.textSecondary} />
            <Typography variant="body" style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
              Business
            </Typography>
          </View>
          <Typography variant="body" style={[styles.summaryValue, { color: colors.textPrimary }]}>
            {formData.businessName}
          </Typography>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryLabel}>
            <Ionicons name={selectedBusinessType?.icon || 'grid-outline'} size={16} color={colors.textSecondary} />
            <Typography variant="body" style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
              Type
            </Typography>
          </View>
          <Typography variant="body" style={[styles.summaryValue, { color: colors.textPrimary }]}>
            {selectedBusinessType?.label}
          </Typography>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryLabel}>
            <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
            <Typography variant="body" style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
              Location
            </Typography>
          </View>
          <Typography variant="bodySmall" style={[styles.summaryValue, { color: colors.textPrimary }]} numberOfLines={1}>
            {formData.city}, {formData.state}
          </Typography>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryLabel}>
            <Ionicons name="document-text-outline" size={16} color={colors.textSecondary} />
            <Typography variant="body" style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
              GST
            </Typography>
          </View>
          <View style={[styles.summaryBadge, { backgroundColor: formData.isGSTRegistered ? colors.successLight : colors.borderLight }]}>
            <Ionicons
              name={formData.isGSTRegistered ? 'checkmark' : 'close'}
              size={12}
              color={formData.isGSTRegistered ? colors.success : colors.textSecondary}
            />
            <Typography
              variant="caption"
              style={{ color: formData.isGSTRegistered ? colors.success : colors.textSecondary, marginLeft: 4 }}
            >
              {formData.isGSTRegistered ? 'Yes' : 'No'}
            </Typography>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryLabel}>
            <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
            <Typography variant="body" style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
              FY Starts
            </Typography>
          </View>
          <Typography variant="body" style={[styles.summaryValue, { color: colors.textPrimary }]}>
            {selectedFY?.label}
          </Typography>
        </View>

        <View style={[styles.summaryRow, { borderBottomWidth: 0 }]}>
          <View style={styles.summaryLabel}>
            <Ionicons name="cube-outline" size={16} color={colors.textSecondary} />
            <Typography variant="body" style={[styles.summaryLabelText, { color: colors.textSecondary }]}>
              Stock
            </Typography>
          </View>
          <View
            style={[
              styles.summaryBadge,
              { backgroundColor: formData.isStockRequired ? colors.successLight : colors.warningLight },
            ]}
          >
            <Ionicons
              name={formData.isStockRequired ? 'checkmark' : 'close'}
              size={12}
              color={formData.isStockRequired ? colors.success : colors.warning}
            />
            <Typography
              variant="caption"
              style={{ color: formData.isStockRequired ? colors.success : colors.warning, marginLeft: 4 }}
            >
              {formData.isStockRequired ? 'Enabled' : 'Disabled'}
            </Typography>
          </View>
        </View>
      </Card>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.welcomeRow}>
            <View style={styles.welcomeAvatar}>
              <Ionicons name="person-outline" size={20} color={colors.primary} />
            </View>
            <View>
              <Typography variant="h4" style={{ color: colors.textPrimary }}>
                Welcome, {user?.name?.split(' ')[0] || 'User'}
              </Typography>
              <Typography variant="body" style={{ color: colors.textSecondary }}>
                Let's set up your business
              </Typography>
            </View>
          </View>
        </View>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Step Title */}
        <View style={styles.stepTitleContainer}>
          <View style={styles.stepBadge}>
            <Typography variant="caption" style={{ color: colors.primary }}>
              Step {step} of 4
            </Typography>
          </View>
        </View>

        {/* Content */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          {step > 1 && (
            <Button title="Back" onPress={handleBack} variant="outline" size="large" style={styles.footerButton} />
          )}
          <Button
            title={step === 4 ? 'Get Started' : 'Continue'}
            onPress={step === 4 ? handleSubmit : handleNext}
            variant="primary"
            size="large"
            loading={isLoading}
            style={[styles.footerButton, step === 1 && styles.fullWidthButton]}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  welcomeRow: { flexDirection: 'row', alignItems: 'center' },
  welcomeAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  stepIndicator: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  stepDotActive: { backgroundColor: colors.primary },
  stepDotCompleted: { backgroundColor: colors.success },
  stepLine: { width: 40, height: 2, backgroundColor: colors.borderLight, marginHorizontal: spacing.xs },
  stepLineCompleted: { backgroundColor: colors.success },
  stepTitleContainer: { alignItems: 'center', marginBottom: spacing.sm },
  stepBadge: { backgroundColor: colors.primarySoft, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 12 },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  stepContent: { paddingTop: spacing.md },
  stepHeader: { alignItems: 'center', marginBottom: spacing.xl },
  stepIconContainer: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  stepTitle: { marginBottom: spacing.xs, textAlign: 'center' },
  stepDescription: { textAlign: 'center' },

  divider: { height: 1, backgroundColor: colors.borderLight, marginVertical: spacing.lg },
  fieldLabel: { marginBottom: spacing.sm, marginTop: spacing.sm },
  helperText: { marginTop: spacing.xs },

  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: spacing.sm },
  optionCard: { width: '31%', backgroundColor: colors.cardBackground, borderRadius: 12, padding: spacing.sm, alignItems: 'center', marginBottom: spacing.sm, borderWidth: 2, borderColor: colors.border, minHeight: 90 },
  optionCardSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.xs },
  optionIconSelected: { backgroundColor: colors.primary },
  optionLabel: { marginBottom: spacing.xs },

  selectedTypeCard: { marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.successLight, borderWidth: 1, borderColor: colors.success },
  selectedTypeHeader: { flexDirection: 'row', alignItems: 'center' },
  selectedTypeIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.cardBackground, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  selectedTypeInfo: { flex: 1 },

  inputRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  inputHalf: { flex: 1 },

  dropdownButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, gap: spacing.sm },
  dropdownError: { borderColor: colors.error },
  dropdownText: { flex: 1 },
  dropdownList: { position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: colors.cardBackground, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginTop: spacing.xs, maxHeight: 200, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5, zIndex: 1000 },
  dropdownScroll: { maxHeight: 200 },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  dropdownItemActive: { backgroundColor: colors.primarySoft },
  fieldError: { marginTop: spacing.xs },

  // State dropdown with search styles
  stateDropdownContainer: {
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  stateSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  stateSearchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    paddingVertical: Platform.OS === 'ios' ? spacing.xs : 0,
  },
  stateDropdownScroll: {
    maxHeight: 250,
  },
  noResultsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  resultCountContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.background,
  },

  toggleContainer: { gap: spacing.md, marginTop: spacing.sm },
  toggleOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cardBackground, borderRadius: 12, padding: spacing.md, borderWidth: 2, borderColor: colors.border },
  toggleOptionSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  toggleContent: { marginLeft: spacing.md, flex: 1 },

  gstInputContainer: { marginTop: spacing.lg },

  infoCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.infoLight, padding: spacing.md, marginTop: spacing.lg, borderRadius: 12, borderWidth: 1, borderColor: colors.info },
  infoIconContainer: { marginRight: spacing.md },
  infoContent: { flex: 1 },
  infoText: { marginTop: spacing.xs },

  summaryCard: { marginTop: spacing.xl, padding: spacing.md, backgroundColor: colors.cardBackground, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  summaryTitle: { marginLeft: spacing.sm },
  summaryDivider: { height: 1, backgroundColor: colors.borderLight, marginVertical: spacing.md },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  summaryLabel: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  summaryLabelText: { marginLeft: spacing.sm },
  summaryValue: { fontWeight: '600', flex: 1, textAlign: 'right' },
  summaryBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 4 },

  errorText: { marginTop: spacing.sm, textAlign: 'center' },

  footer: { flexDirection: 'row', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.cardBackground, borderTopWidth: 1, borderTopColor: colors.borderLight },
  footerButton: { flex: 1 },
  fullWidthButton: { flex: 1 },
});