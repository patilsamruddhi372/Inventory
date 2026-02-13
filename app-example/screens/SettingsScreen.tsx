// app-example/screens/SettingsScreen.tsx
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { Header } from '../components/common/Header';
import { Typography } from '../components/common/Typography';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { useAuth } from '../components/context/AuthContext';

// Mock subscription data
const mockSubscription = {
  plan: 'Professional',
  status: 'active',
  expiryDate: '2024-12-31',
  daysRemaining: 45,
  features: [
    'Unlimited Invoices',
    'Multi-user Access',
    'Advanced Reports',
    'Priority Support',
  ],
  maxUsers: 5,
  currentUsers: 2,
};

// Mock business data
const mockBusinessData = {
  businessName: 'Tech Solutions Pvt Ltd',
  ownerName: 'Rajesh Kumar',
  email: 'contact@techsolutions.com',
  mobile: '+91 9876543210',
  gstin: '24AABCU9603R1ZO',
  pan: 'AABCU9603R',
  address: '123, MG Road, Bangalore',
  city: 'Bangalore',
  state: 'Karnataka',
  pincode: '560001',
  bankName: 'HDFC Bank',
  accountNumber: '50100123456789',
  ifscCode: 'HDFC0001234',
  upiId: 'techsolutions@upi',
};

// Mock multiple businesses
interface Business {
  id: string;
  name: string;
  initials: string;
  type: string;
  gstin?: string;
  isActive: boolean;
  createdAt: string;
}

const mockBusinesses: Business[] = [
  {
    id: '1',
    name: 'Tech Solutions Pvt Ltd',
    initials: 'TS',
    type: 'Technology',
    gstin: '24AABCU9603R1ZO',
    isActive: true,
    createdAt: '2023-01-15',
  },
  {
    id: '2',
    name: 'Retail Mart',
    initials: 'RM',
    type: 'Retail',
    gstin: '27AABCU9603R1ZP',
    isActive: false,
    createdAt: '2023-06-20',
  },
  {
    id: '3',
    name: 'Food Express',
    initials: 'FE',
    type: 'Food & Beverage',
    gstin: '29AABCU9603R1ZR',
    isActive: false,
    createdAt: '2023-09-10',
  },
];

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { logout, user, currentBusiness } = useAuth();

  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [showBankDetailsModal, setShowBankDetailsModal] = useState(false);
  const [showSwitchBusinessModal, setShowSwitchBusinessModal] = useState(false);
  const [businessData, setBusinessData] = useState(mockBusinessData);
  const [businesses, setBusinesses] = useState<Business[]>(mockBusinesses);
  const [selectedBusinessId, setSelectedBusinessId] = useState('1');

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleUpgradePlan = () => {
    Alert.alert(
      'Upgrade Plan',
      'Choose your plan to unlock more features',
      [
        {
          text: 'View Plans',
          onPress: () => Alert.alert('Coming Soon', 'Subscription plans coming soon!'),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const handleManageSubscription = () => {
    Alert.alert(
      'Manage Subscription',
      'Manage your subscription details',
      [
        {
          text: 'Renew',
          onPress: () => Alert.alert('Coming Soon', 'Renewal feature coming soon!'),
        },
        {
          text: 'Cancel Subscription',
          style: 'destructive',
          onPress: () => Alert.alert('Coming Soon', 'Cancellation feature coming soon!'),
        },
        {
          text: 'Close',
          style: 'cancel',
        },
      ]
    );
  };

  const handleSaveBusinessProfile = () => {
    setShowBusinessModal(false);
    Alert.alert('Success', 'Business profile updated successfully!');
  };

  const handleSaveBankDetails = () => {
    setShowBankDetailsModal(false);
    Alert.alert('Success', 'Bank details updated successfully!');
  };

  const handleSwitchBusiness = (businessId: string) => {
    const business = businesses.find(b => b.id === businessId);
    if (business) {
      setBusinesses(businesses.map(b => ({
        ...b,
        isActive: b.id === businessId
      })));
      setSelectedBusinessId(businessId);
      setShowSwitchBusinessModal(false);
      
      Alert.alert(
        'Business Switched',
        `You are now managing ${business.name}`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleAddNewBusiness = () => {
    setShowSwitchBusinessModal(false);
    Alert.alert('Coming Soon', 'Add new business feature coming soon!');
  };

  const getSubscriptionStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return colors.success;
      case 'trial':
        return colors.warning;
      case 'expired':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const getSubscriptionStatusBg = (status: string) => {
    switch (status) {
      case 'active':
        return '#ECFDF5';
      case 'trial':
        return '#FEF3C7';
      case 'expired':
        return '#FEE2E2';
      default:
        return colors.borderLight;
    }
  };

  const renderSettingItem = (
    icon: string,
    title: string,
    subtitle?: string,
    onPress?: () => void,
    showArrow: boolean = true,
    danger: boolean = false,
    customRightContent?: React.ReactNode
  ) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.settingIcon,
          { backgroundColor: danger ? colors.errorLight : colors.primarySoft },
        ]}
      >
        <Ionicons
          name={icon as any}
          size={22}
          color={danger ? colors.error : colors.primary}
        />
      </View>
      <View style={styles.settingContent}>
        <Typography
          variant="body"
          color={danger ? 'error' : 'textPrimary'}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="textSecondary">
            {subtitle}
          </Typography>
        )}
      </View>
      {customRightContent ? customRightContent : (
        showArrow && (
          <Ionicons
            name="chevron-forward"
            size={20}
            color={colors.textTertiary}
          />
        )
      )}
    </TouchableOpacity>
  );

  const activeBusiness = businesses.find(b => b.isActive);

  return (
    <View style={styles.container}>
      <Header
        showBackButton
        onBackPress={handleBack}
      />

      <View style={styles.content}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Page Title Section */}
          <View style={styles.pageTitleSection}>
            <Typography variant="h2" color="textPrimary">
              Settings
            </Typography>
            <Typography variant="body" color="textSecondary">
              Manage your account and preferences
            </Typography>
          </View>

          {/* Profile Section */}
          <Card style={styles.profileCard}>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}>
                <Typography variant="h3" style={{ color: colors.primary }}>
                  {user?.name?.substring(0, 2).toUpperCase() || 'U'}
                </Typography>
              </View>
              <View style={styles.profileInfo}>
                <Typography variant="h4" color="textPrimary">
                  {user?.name || 'User'}
                </Typography>
                <Typography variant="body" color="textSecondary">
                  {user?.email || user?.mobile || ''}
                </Typography>
                {currentBusiness && (
                  <View style={styles.businessBadge}>
                    <Typography variant="caption" color="primary">
                      {currentBusiness.name}
                    </Typography>
                  </View>
                )}
              </View>
            </View>
          </Card>

          {/* Current Business Card */}
          <Card style={styles.currentBusinessCard}>
            <View style={styles.currentBusinessHeader}>
              <View style={styles.businessAvatarLarge}>
                <Typography variant="h3" style={{ color: colors.primary }}>
                  {activeBusiness?.initials || 'TS'}
                </Typography>
              </View>
              <View style={styles.currentBusinessInfo}>
                <Typography variant="caption" color="textSecondary">
                  Active Business
                </Typography>
                <Typography variant="h4" color="textPrimary">
                  {activeBusiness?.name || 'Tech Solutions Pvt Ltd'}
                </Typography>
                <Typography variant="bodySmall" color="textSecondary">
                  {activeBusiness?.type || 'Technology'}
                </Typography>
              </View>
            </View>
            
            <TouchableOpacity
              style={styles.switchBusinessButton}
              onPress={() => setShowSwitchBusinessModal(true)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="swap-horizontal" size={18} color={colors.primary} />
              <Typography variant="body" color="primary" style={{ fontWeight: '600', marginLeft: 6 }}>
                Switch Business
              </Typography>
            </TouchableOpacity>
          </Card>

          {/* Subscription Section */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            Subscription
          </Typography>
          <Card style={styles.subscriptionCard}>
            <View style={styles.subscriptionHeader}>
              <View style={styles.planBadge}>
                <Ionicons name="star" size={16} color="#F59E0B" />
                <Typography variant="label" style={styles.planText}>
                  {mockSubscription.plan}
                </Typography>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getSubscriptionStatusBg(mockSubscription.status) },
                ]}
              >
                <Typography
                  variant="caption"
                  style={{ color: getSubscriptionStatusColor(mockSubscription.status), fontWeight: '600' }}
                >
                  {mockSubscription.status.toUpperCase()}
                </Typography>
              </View>
            </View>

            <View style={styles.subscriptionDetails}>
              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                  <Typography variant="bodySmall" color="textSecondary" style={styles.detailLabel}>
                    Expires on
                  </Typography>
                </View>
                <Typography variant="body" color="textPrimary" style={{ fontWeight: '600' }}>
                  {new Date(mockSubscription.expiryDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Typography>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                  <Typography variant="bodySmall" color="textSecondary" style={styles.detailLabel}>
                    Days remaining
                  </Typography>
                </View>
                <Typography variant="body" color="textPrimary" style={{ fontWeight: '600' }}>
                  {mockSubscription.daysRemaining} days
                </Typography>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                  <Typography variant="bodySmall" color="textSecondary" style={styles.detailLabel}>
                    Users
                  </Typography>
                </View>
                <Typography variant="body" color="textPrimary" style={{ fontWeight: '600' }}>
                  {mockSubscription.currentUsers} / {mockSubscription.maxUsers}
                </Typography>
              </View>
            </View>

            <View style={styles.divider} />

            <Typography variant="bodySmall" color="textSecondary" style={styles.featuresTitle}>
              Plan Features
            </Typography>
            <View style={styles.featuresList}>
              {mockSubscription.features.map((feature, index) => (
                <View key={index} style={styles.featureItem}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Typography variant="bodySmall" color="textPrimary" style={styles.featureText}>
                    {feature}
                  </Typography>
                </View>
              ))}
            </View>

            <View style={styles.subscriptionActions}>
              <TouchableOpacity
                style={styles.upgradeButton}
                onPress={handleUpgradePlan}
                activeOpacity={0.8}
              >
                <Ionicons name="rocket" size={18} color="#FFFFFF" />
                <Typography variant="body" style={styles.upgradeButtonText}>
                  Upgrade Plan
                </Typography>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.manageButton}
                onPress={handleManageSubscription}
                activeOpacity={0.8}
              >
                <Typography variant="body" color="primary" style={{ fontWeight: '600' }}>
                  Manage
                </Typography>
              </TouchableOpacity>
            </View>
          </Card>

          {/* Business Settings */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            Business
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'business-outline',
              'Business Profile',
              businessData.businessName,
              () => setShowBusinessModal(true)
            )}
            {renderSettingItem(
              'card-outline',
              'Bank Details',
              businessData.bankName,
              () => setShowBankDetailsModal(true)
            )}
            {renderSettingItem(
              'document-text-outline',
              'Invoice Settings',
              'Customize invoice format',
              () => Alert.alert('Coming Soon', 'Invoice settings coming soon!')
            )}
            {currentBusiness?.isGSTRegistered && renderSettingItem(
              'receipt-outline',
              'GST Settings',
              `GSTIN: ${businessData.gstin}`,
              () => Alert.alert('GST Settings', `GSTIN: ${businessData.gstin}\nPAN: ${businessData.pan}`)
            )}
            {renderSettingItem(
              'share-outline',
              'Share Business Card',
              'Share your business details',
              () => Alert.alert('Coming Soon', 'Business card sharing coming soon!')
            )}
          </Card>

          {/* App Settings */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            App Settings
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'notifications-outline',
              'Notifications',
              'Manage notifications',
              () => Alert.alert('Coming Soon', 'Notification settings coming soon!')
            )}
            {renderSettingItem(
              'moon-outline',
              'Appearance',
              'Theme & display',
              () => Alert.alert('Coming Soon', 'Appearance settings coming soon!')
            )}
            {renderSettingItem(
              'language-outline',
              'Language',
              'English',
              () => Alert.alert('Coming Soon', 'Language settings coming soon!')
            )}
            {renderSettingItem(
              'cloud-download-outline',
              'Data Backup',
              'Backup & restore data',
              () => Alert.alert('Coming Soon', 'Backup feature coming soon!')
            )}
          </Card>

          {/* Support */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            Support
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'help-circle-outline',
              'Help & Support',
              undefined,
              () => Alert.alert('Coming Soon', 'Help & Support coming soon!')
            )}
            {renderSettingItem(
              'information-circle-outline',
              'About',
              'Version 1.0.0',
              () => Alert.alert('About', 'BizManager v1.0.0\nManage your business smartly!')
            )}
            {renderSettingItem(
              'star-outline',
              'Rate Us',
              'Share your feedback',
              () => Alert.alert('Coming Soon', 'Rating feature coming soon!')
            )}
          </Card>

          {/* Logout */}
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'log-out-outline',
              'Logout',
              undefined,
              handleLogout,
              false,
              true
            )}
          </Card>

          <View style={styles.bottomPadding} />
        </ScrollView>
      </View>

      {/* Switch Business Modal */}
      <Modal
        visible={showSwitchBusinessModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSwitchBusinessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.switchBusinessModal}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Switch Business
              </Typography>
              <TouchableOpacity onPress={() => setShowSwitchBusinessModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.businessListContainer}>
              {businesses.map((business) => (
                <TouchableOpacity
                  key={business.id}
                  style={[
                    styles.businessItem,
                    business.isActive && styles.businessItemActive
                  ]}
                  onPress={() => handleSwitchBusiness(business.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.businessItemLeft}>
                    <View
                      style={[
                        styles.businessAvatar,
                        business.isActive && styles.businessAvatarActive
                      ]}
                    >
                      <Typography
                        variant="h4"
                        style={{ color: business.isActive ? '#FFFFFF' : colors.primary }}
                      >
                        {business.initials}
                      </Typography>
                    </View>
                    <View style={styles.businessItemInfo}>
                      <Typography variant="body" color="textPrimary" style={{ fontWeight: '600' }}>
                        {business.name}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {business.type}
                      </Typography>
                      {business.gstin && (
                        <Typography variant="caption" color="textTertiary">
                          GSTIN: {business.gstin}
                        </Typography>
                      )}
                    </View>
                  </View>
                  {business.isActive && (
                    <View style={styles.activeBadge}>
                      <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={styles.addBusinessButton}
                onPress={handleAddNewBusiness}
                activeOpacity={0.7}
              >
                <View style={styles.addBusinessIcon}>
                  <Ionicons name="add" size={24} color={colors.primary} />
                </View>
                <Typography variant="body" color="primary" style={{ fontWeight: '600' }}>
                  Add New Business
                </Typography>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Business Profile Modal */}
      <Modal
        visible={showBusinessModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBusinessModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Business Profile
              </Typography>
              <TouchableOpacity onPress={() => setShowBusinessModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Business Name *
                </Typography>
                <TextInput
                  style={styles.input}
                  value={businessData.businessName}
                  onChangeText={(text) => setBusinessData({ ...businessData, businessName: text })}
                  placeholder="Enter business name"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Owner Name *
                </Typography>
                <TextInput
                  style={styles.input}
                  value={businessData.ownerName}
                  onChangeText={(text) => setBusinessData({ ...businessData, ownerName: text })}
                  placeholder="Enter owner name"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputHalf}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    Email
                  </Typography>
                  <TextInput
                    style={styles.input}
                    value={businessData.email}
                    onChangeText={(text) => setBusinessData({ ...businessData, email: text })}
                    placeholder="email@example.com"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="email-address"
                  />
                </View>
                <View style={styles.inputHalf}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    Mobile *
                  </Typography>
                  <TextInput
                    style={styles.input}
                    value={businessData.mobile}
                    onChangeText={(text) => setBusinessData({ ...businessData, mobile: text })}
                    placeholder="+91 9876543210"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputHalf}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    GSTIN
                  </Typography>
                  <TextInput
                    style={styles.input}
                    value={businessData.gstin}
                    onChangeText={(text) => setBusinessData({ ...businessData, gstin: text })}
                    placeholder="24AABCU9603R1ZO"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>
                <View style={styles.inputHalf}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    PAN
                  </Typography>
                  <TextInput
                    style={styles.input}
                    value={businessData.pan}
                    onChangeText={(text) => setBusinessData({ ...businessData, pan: text })}
                    placeholder="AABCU9603R"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Address
                </Typography>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={businessData.address}
                  onChangeText={(text) => setBusinessData({ ...businessData, address: text })}
                  placeholder="Enter business address"
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputThird}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    City
                  </Typography>
                  <TextInput
                    style={styles.input}
                    value={businessData.city}
                    onChangeText={(text) => setBusinessData({ ...businessData, city: text })}
                    placeholder="City"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>
                <View style={styles.inputThird}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    State
                  </Typography>
                  <TextInput
                    style={styles.input}
                    value={businessData.state}
                    onChangeText={(text) => setBusinessData({ ...businessData, state: text })}
                    placeholder="State"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>
                <View style={styles.inputThird}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    Pincode
                  </Typography>
                  <TextInput
                    style={styles.input}
                    value={businessData.pincode}
                    onChangeText={(text) => setBusinessData({ ...businessData, pincode: text })}
                    placeholder="560001"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Cancel"
                onPress={() => setShowBusinessModal(false)}
                variant="outline"
                style={styles.modalButton}
              />
              <Button
                title="Save"
                onPress={handleSaveBusinessProfile}
                variant="primary"
                style={styles.modalButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Bank Details Modal */}
      <Modal
        visible={showBankDetailsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBankDetailsModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Bank Details
              </Typography>
              <TouchableOpacity onPress={() => setShowBankDetailsModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Bank Name *
                </Typography>
                <TextInput
                  style={styles.input}
                  value={businessData.bankName}
                  onChangeText={(text) => setBusinessData({ ...businessData, bankName: text })}
                  placeholder="Enter bank name"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Account Number *
                </Typography>
                <TextInput
                  style={styles.input}
                  value={businessData.accountNumber}
                  onChangeText={(text) => setBusinessData({ ...businessData, accountNumber: text })}
                  placeholder="Enter account number"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  IFSC Code *
                </Typography>
                <TextInput
                  style={styles.input}
                  value={businessData.ifscCode}
                  onChangeText={(text) => setBusinessData({ ...businessData, ifscCode: text })}
                  placeholder="HDFC0001234"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  UPI ID
                </Typography>
                <TextInput
                  style={styles.input}
                  value={businessData.upiId}
                  onChangeText={(text) => setBusinessData({ ...businessData, upiId: text })}
                  placeholder="yourname@upi"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color={colors.info} />
                <Typography variant="caption" color="textSecondary" style={{ marginLeft: 8, flex: 1 }}>
                  This information will be displayed on your invoices and used for payment collection
                </Typography>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Cancel"
                onPress={() => setShowBankDetailsModal(false)}
                variant="outline"
                style={styles.modalButton}
              />
              <Button
                title="Save"
                onPress={handleSaveBankDetails}
                variant="primary"
                style={styles.modalButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.base,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  pageTitleSection: {
    paddingVertical: spacing.lg,
  },
  profileCard: {
    marginBottom: spacing.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  profileInfo: {
    flex: 1,
  },
  businessBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
  },
  currentBusinessCard: {
    marginBottom: spacing.lg,
    padding: spacing.base,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  currentBusinessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  businessAvatarLarge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  currentBusinessInfo: {
    flex: 1,
  },
  switchBusinessButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    paddingVertical: spacing.sm,
    borderRadius: 12,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  subscriptionCard: {
    marginBottom: spacing.lg,
    padding: spacing.base,
  },
  subscriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    gap: 4,
  },
  planText: {
    color: '#F59E0B',
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  subscriptionDetails: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailLabel: {
    marginLeft: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  featuresTitle: {
    marginBottom: spacing.sm,
    fontWeight: '600',
  },
  featuresList: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    flex: 1,
  },
  subscriptionActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  upgradeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    borderRadius: 12,
    gap: 6,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  manageButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsCard: {
    marginBottom: spacing.lg,
    padding: 0,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  bottomPadding: {
    height: 100,
  },
  switchBusinessModal: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    marginTop: 'auto',
  },
  businessListContainer: {
    padding: spacing.base,
  },
  businessItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  businessItemActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderWidth: 2,
  },
  businessItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  businessAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  businessAvatarActive: {
    backgroundColor: colors.primary,
  },
  businessItemInfo: {
    flex: 1,
  },
  activeBadge: {
    marginLeft: spacing.sm,
  },
  addBusinessButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    marginTop: spacing.sm,
  },
  addBusinessIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalBody: {
    padding: spacing.base,
    maxHeight: '70%',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: spacing.base,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  modalButton: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.sm,
    fontSize: 15,
    color: colors.textPrimary,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  inputHalf: {
    flex: 1,
  },
  inputThird: {
    flex: 1,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#EEF2FF',
    padding: spacing.sm,
    borderRadius: 8,
    marginTop: spacing.md,
    alignItems: 'flex-start',
  },
});

export default SettingsScreen;