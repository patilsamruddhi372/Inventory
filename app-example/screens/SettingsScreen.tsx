// app-example/screens/SettingsScreen.tsx
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Share,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';

import { Header } from '../components/common/Header';
import { Typography } from '../components/common/Typography';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { useAuth } from '../components/context/AuthContext';

// Types
type BackupFrequency = 'daily' | 'weekly' | 'monthly';
type PaperSize = 'thermal' | 'a4' | 'a5';
type Theme = 'light' | 'dark' | 'auto';
type ExportFormat = 'excel' | 'json' | 'pdf';

interface AppSettings {
  appLockEnabled: boolean;
  biometricEnabled: boolean;
  autoBackupEnabled: boolean;
  backupFrequency: BackupFrequency;
  theme: Theme;
  defaultGSTRate: number;
  paperSize: PaperSize;
  currencySymbol: string;
  decimalPlaces: number;
  invoicePrefix: string;
  invoiceStartNumber: number;
  notifyLowStock: boolean;
  notifyPaymentDue: boolean;
  notifyNewOrder: boolean;
}

interface ActiveSession {
  id: string;
  deviceName: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

const mockSessions: ActiveSession[] = [
  {
    id: '1',
    deviceName: 'iPhone 13 Pro',
    location: 'Mumbai, India',
    lastActive: 'Active now',
    isCurrent: true,
  },
  {
    id: '2',
    deviceName: 'MacBook Pro',
    location: 'Mumbai, India',
    lastActive: '2 hours ago',
    isCurrent: false,
  },
  {
    id: '3',
    deviceName: 'iPad Air',
    location: 'Delhi, India',
    lastActive: '1 day ago',
    isCurrent: false,
  },
];

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { logout, user, currentBusiness } = useAuth();

  // Modal states
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [showBankDetailsModal, setShowBankDetailsModal] = useState(false);
  const [showSwitchBusinessModal, setShowSwitchBusinessModal] = useState(false);
  const [showInvoiceSettingsModal, setShowInvoiceSettingsModal] = useState(false);
  const [showBackupSettingsModal, setShowBackupSettingsModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showSessionsModal, setShowSessionsModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  // Settings state
  const [settings, setSettings] = useState<AppSettings>({
    appLockEnabled: false,
    biometricEnabled: false,
    autoBackupEnabled: true,
    backupFrequency: 'daily',
    theme: 'light',
    defaultGSTRate: 18,
    paperSize: 'thermal',
    currencySymbol: '₹',
    decimalPlaces: 2,
    invoicePrefix: 'INV',
    invoiceStartNumber: 1,
    notifyLowStock: true,
    notifyPaymentDue: true,
    notifyNewOrder: true,
  });

  const [businessData, setBusinessData] = useState({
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
  });

  const [feedbackText, setFeedbackText] = useState('');
  const [sessions] = useState<ActiveSession[]>(mockSessions);

  // App Lock Toggle
  const handleAppLockToggle = async (value: boolean) => {
    if (value) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware && isEnrolled) {
        Alert.alert(
          'Enable App Lock',
          'Choose authentication method',
          [
            {
              text: 'PIN',
              onPress: () => {
                setSettings({ ...settings, appLockEnabled: true, biometricEnabled: false });
                Alert.alert('Success', 'Set up your 4-digit PIN on next screen');
              },
            },
            {
              text: 'Biometric',
              onPress: () => {
                setSettings({ ...settings, appLockEnabled: true, biometricEnabled: true });
                Alert.alert('Success', 'Biometric authentication enabled');
              },
            },
            {
              text: 'Cancel',
              style: 'cancel',
            },
          ]
        );
      } else {
        Alert.alert(
          'Enable App Lock',
          'Biometric authentication not available. Use PIN instead?',
          [
            {
              text: 'Yes',
              onPress: () => {
                setSettings({ ...settings, appLockEnabled: true, biometricEnabled: false });
                Alert.alert('Success', 'Set up your 4-digit PIN on next screen');
              },
            },
            {
              text: 'Cancel',
              style: 'cancel',
            },
          ]
        );
      }
    } else {
      setSettings({ ...settings, appLockEnabled: false, biometricEnabled: false });
    }
  };

  // Export Data
  const handleExportData = async (format: ExportFormat) => {
    setShowExportModal(false);
    
    Alert.alert(
      'Export Data',
      `Exporting all data as ${format.toUpperCase()}...`,
      [
        {
          text: 'OK',
          onPress: () => {
            // Simulate export
            setTimeout(() => {
              Alert.alert(
                'Export Complete',
                `Data exported successfully!\nFile: BizManager_Export_${new Date().toISOString().split('T')[0]}.${format}`,
                [
                  {
                    text: 'Share',
                    onPress: () => {
                      Share.share({
                        message: 'BizManager Data Export',
                        title: 'Export Data',
                      });
                    },
                  },
                  { text: 'OK' },
                ]
              );
            }, 1500);
          },
        },
      ]
    );
  };

  // Backup Now
  const handleBackupNow = () => {
    Alert.alert('Backing Up...', 'Please wait while we backup your data');
    setTimeout(() => {
      Alert.alert('Success', 'Backup completed successfully!');
    }, 2000);
  };

  // Delete Account
  const handleDeleteAccount = () => {
    Alert.alert(
      '⚠️ Delete Account',
      'This action is permanent and cannot be undone. All your data will be deleted.\n\nAre you absolutely sure?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Final Confirmation',
              'Type "DELETE" to confirm account deletion',
              [
                {
                  text: 'Cancel',
                  style: 'cancel',
                },
                {
                  text: 'Confirm',
                  style: 'destructive',
                  onPress: () => {
                    Alert.alert('Success', 'Account deletion initiated. You will receive a confirmation email.');
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  // Submit Feedback
  const handleSubmitFeedback = () => {
    if (feedbackText.trim()) {
      setShowFeedbackModal(false);
      Alert.alert('Thank You!', 'Your feedback has been submitted successfully.');
      setFeedbackText('');
    } else {
      Alert.alert('Error', 'Please write your feedback');
    }
  };

  // Logout Session
  const handleLogoutSession = (sessionId: string) => {
    Alert.alert(
      'Logout Session',
      'Are you sure you want to logout this device?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => Alert.alert('Success', 'Session logged out successfully'),
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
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
    ]);
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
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
      disabled={!onPress && !customRightContent}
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
        <Typography variant="body" color={danger ? 'error' : 'textPrimary'}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="textSecondary">
            {subtitle}
          </Typography>
        )}
      </View>
      {customRightContent ? (
        customRightContent
      ) : showArrow ? (
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      ) : null}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Header showBackButton onBackPress={handleBack} />

      <View style={styles.content}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Page Title */}
          <View style={styles.pageTitleSection}>
            <Typography variant="h2" color="textPrimary">
              Settings
            </Typography>
            <Typography variant="body" color="textSecondary">
              Manage your account and preferences
            </Typography>
          </View>

          {/* Profile Card */}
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

          {/* Security & Privacy */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            Security & Privacy
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'lock-closed-outline',
              'App Lock',
              settings.appLockEnabled
                ? settings.biometricEnabled
                  ? 'Biometric enabled'
                  : 'PIN enabled'
                : 'Disabled',
              undefined,
              false,
              false,
              <Switch
                value={settings.appLockEnabled}
                onValueChange={handleAppLockToggle}
                trackColor={{ false: colors.borderLight, true: colors.primarySoft }}
                thumbColor={settings.appLockEnabled ? colors.primary : colors.textTertiary}
              />
            )}
            {renderSettingItem(
              'phone-portrait-outline',
              'Active Sessions',
              `${sessions.length} devices`,
              () => setShowSessionsModal(true)
            )}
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
              'swap-horizontal-outline',
              'Switch Business',
              'Manage multiple businesses',
              () => setShowSwitchBusinessModal(true)
            )}
          </Card>

          {/* Invoice & Billing */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            Invoice & Billing
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'document-text-outline',
              'Invoice Format',
              `${settings.invoicePrefix}-${String(settings.invoiceStartNumber).padStart(3, '0')}`,
              () => setShowInvoiceSettingsModal(true)
            )}
            {renderSettingItem(
              'calculator-outline',
              'Default GST Rate',
              `${settings.defaultGSTRate}%`,
              () => {
                Alert.prompt(
                  'Default GST Rate',
                  'Enter default GST rate (%)',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Save',
                      onPress: (value) => {
                        const rate = parseFloat(value || '0');
                        if (rate >= 0 && rate <= 28) {
                          setSettings({ ...settings, defaultGSTRate: rate });
                        } else {
                          Alert.alert('Error', 'GST rate must be between 0-28%');
                        }
                      },
                    },
                  ],
                  'plain-text',
                  settings.defaultGSTRate.toString()
                );
              }
            )}
            {renderSettingItem(
              'print-outline',
              'Print Paper Size',
              settings.paperSize.toUpperCase(),
              () => {
                Alert.alert('Print Paper Size', 'Select paper size', [
                  {
                    text: 'Thermal (58mm)',
                    onPress: () => setSettings({ ...settings, paperSize: 'thermal' }),
                  },
                  {
                    text: 'A4',
                    onPress: () => setSettings({ ...settings, paperSize: 'a4' }),
                  },
                  {
                    text: 'A5',
                    onPress: () => setSettings({ ...settings, paperSize: 'a5' }),
                  },
                  { text: 'Cancel', style: 'cancel' },
                ]);
              }
            )}
            {renderSettingItem(
              'cash-outline',
              'Currency Format',
              `${settings.currencySymbol} (${settings.decimalPlaces} decimals)`,
              () => setShowCurrencyModal(true)
            )}
          </Card>

          {/* Data Management */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            Data Management
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'cloud-upload-outline',
              'Auto Backup',
              settings.autoBackupEnabled ? `Every ${settings.backupFrequency}` : 'Disabled',
              () => setShowBackupSettingsModal(true)
            )}
            {renderSettingItem(
              'download-outline',
              'Export All Data',
              'Excel, JSON, PDF',
              () => setShowExportModal(true)
            )}
          </Card>

          {/* App Preferences */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            App Preferences
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'moon-outline',
              'Theme',
              settings.theme === 'light'
                ? 'Light'
                : settings.theme === 'dark'
                ? 'Dark'
                : 'Auto',
              () => {
                Alert.alert('Choose Theme', '', [
                  {
                    text: 'Light',
                    onPress: () => setSettings({ ...settings, theme: 'light' }),
                  },
                  {
                    text: 'Dark',
                    onPress: () => setSettings({ ...settings, theme: 'dark' }),
                  },
                  {
                    text: 'Auto',
                    onPress: () => setSettings({ ...settings, theme: 'auto' }),
                  },
                  { text: 'Cancel', style: 'cancel' },
                ]);
              }
            )}
            {renderSettingItem(
              'notifications-outline',
              'Notifications',
              'Manage notification preferences',
              () => setShowNotificationModal(true)
            )}
            {renderSettingItem(
              'language-outline',
              'Language',
              'English',
              () => Alert.alert('Coming Soon', 'Language settings coming soon!')
            )}
          </Card>

          {/* Support & Feedback */}
          <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
            Support & Feedback
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'chatbubble-outline',
              'Feedback / Report Bug',
              'Help us improve',
              () => setShowFeedbackModal(true)
            )}
            {renderSettingItem(
              'help-circle-outline',
              'Help & Support',
              undefined,
              () => Alert.alert('Coming Soon', 'Help & Support coming soon!')
            )}
            {renderSettingItem(
              'star-outline',
              'Rate Us',
              'Share your feedback',
              () => Alert.alert('Coming Soon', 'Rating feature coming soon!')
            )}
            {renderSettingItem(
              'information-circle-outline',
              'About',
              'Version 1.0.0',
              () =>
                Alert.alert('About', 'BizManager v1.0.0\nManage your business smartly!')
            )}
          </Card>

          {/* Danger Zone */}
          <Typography variant="label" color="error" style={styles.sectionTitle}>
            Danger Zone
          </Typography>
          <Card style={styles.settingsCard}>
            {renderSettingItem(
              'trash-outline',
              'Delete Account',
              'Permanently delete your account',
              handleDeleteAccount,
              false,
              true
            )}
          </Card>

          {/* Logout */}
          <Card style={styles.settingsCard}>
            {renderSettingItem('log-out-outline', 'Logout', undefined, handleLogout, false, true)}
          </Card>

          <View style={styles.bottomPadding} />
        </ScrollView>
      </View>

      {/* Invoice Settings Modal */}
      <Modal
        visible={showInvoiceSettingsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowInvoiceSettingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Invoice Format
              </Typography>
              <TouchableOpacity onPress={() => setShowInvoiceSettingsModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Invoice Prefix
                </Typography>
                <TextInput
                  style={styles.input}
                  value={settings.invoicePrefix}
                  onChangeText={(text) =>
                    setSettings({ ...settings, invoicePrefix: text.toUpperCase() })
                  }
                  placeholder="INV"
                  placeholderTextColor={colors.textTertiary}
                />
                <Typography variant="caption" color="textSecondary">
                  Examples: INV, SALE, BILL
                </Typography>
              </View>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Starting Number
                </Typography>
                <TextInput
                  style={styles.input}
                  value={settings.invoiceStartNumber.toString()}
                  onChangeText={(text) =>
                    setSettings({ ...settings, invoiceStartNumber: parseInt(text) || 1 })
                  }
                  placeholder="1"
                  keyboardType="numeric"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              <View style={styles.previewBox}>
                <Typography variant="bodySmall" color="textSecondary">
                  Preview
                </Typography>
                <Typography variant="h4" color="primary" style={{ marginTop: 8 }}>
                  {settings.invoicePrefix}-
                  {String(settings.invoiceStartNumber).padStart(3, '0')}
                </Typography>
                <Typography variant="caption" color="textSecondary" style={{ marginTop: 4 }}>
                  Next: {settings.invoicePrefix}-
                  {String(settings.invoiceStartNumber + 1).padStart(3, '0')}
                </Typography>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Cancel"
                onPress={() => setShowInvoiceSettingsModal(false)}
                variant="outline"
                style={styles.modalButton}
              />
              <Button
                title="Save"
                onPress={() => {
                  setShowInvoiceSettingsModal(false);
                  Alert.alert('Success', 'Invoice format updated successfully');
                }}
                variant="primary"
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Backup Settings Modal */}
      <Modal
        visible={showBackupSettingsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBackupSettingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Backup Settings
              </Typography>
              <TouchableOpacity onPress={() => setShowBackupSettingsModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.settingRow}>
                <View style={{ flex: 1 }}>
                  <Typography variant="body" color="textPrimary">
                    Auto Backup
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Automatically backup your data
                  </Typography>
                </View>
                <Switch
                  value={settings.autoBackupEnabled}
                  onValueChange={(value) =>
                    setSettings({ ...settings, autoBackupEnabled: value })
                  }
                  trackColor={{ false: colors.borderLight, true: colors.primarySoft }}
                  thumbColor={settings.autoBackupEnabled ? colors.primary : colors.textTertiary}
                />
              </View>

              {settings.autoBackupEnabled && (
                <View style={styles.inputGroup}>
                  <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                    Backup Frequency
                  </Typography>
                  <View style={styles.frequencyOptions}>
                    {(['daily', 'weekly', 'monthly'] as BackupFrequency[]).map((freq) => (
                      <TouchableOpacity
                        key={freq}
                        style={[
                          styles.frequencyOption,
                          settings.backupFrequency === freq && styles.frequencyOptionActive,
                        ]}
                        onPress={() => setSettings({ ...settings, backupFrequency: freq })}
                      >
                        <Typography
                          variant="body"
                          color={settings.backupFrequency === freq ? 'primary' : 'textSecondary'}
                        >
                          {freq.charAt(0).toUpperCase() + freq.slice(1)}
                        </Typography>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color={colors.info} />
                <Typography variant="caption" color="textSecondary" style={{ marginLeft: 8, flex: 1 }}>
                  Last backup: 2 hours ago
                  {'\n'}Next backup: Tomorrow at 2:00 AM
                </Typography>
              </View>

              <Button
                title="Backup Now"
                onPress={handleBackupNow}
                variant="outline"
                icon="cloud-upload-outline"
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Done"
                onPress={() => setShowBackupSettingsModal(false)}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Export Data Modal */}
      <Modal
        visible={showExportModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowExportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.exportModal}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Export All Data
              </Typography>
              <TouchableOpacity onPress={() => setShowExportModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Typography variant="body" color="textSecondary" style={{ marginBottom: 16 }}>
                Choose export format:
              </Typography>

              <TouchableOpacity
                style={styles.exportOption}
                onPress={() => handleExportData('excel')}
              >
                <View style={styles.exportOptionIcon}>
                  <MaterialCommunityIcons name="file-excel" size={28} color="#107C41" />
                </View>
                <View style={{ flex: 1 }}>
                  <Typography variant="body" color="textPrimary">
                    Excel (.xlsx)
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Best for spreadsheet analysis
                  </Typography>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.exportOption}
                onPress={() => handleExportData('json')}
              >
                <View style={styles.exportOptionIcon}>
                  <MaterialCommunityIcons name="code-json" size={28} color="#F7DF1E" />
                </View>
                <View style={{ flex: 1 }}>
                  <Typography variant="body" color="textPrimary">
                    JSON (.json)
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Best for developers & data migration
                  </Typography>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.exportOption}
                onPress={() => handleExportData('pdf')}
              >
                <View style={styles.exportOptionIcon}>
                  <MaterialCommunityIcons name="file-pdf-box" size={28} color="#F40F02" />
                </View>
                <View style={{ flex: 1 }}>
                  <Typography variant="body" color="textPrimary">
                    PDF (.pdf)
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Best for sharing & printing
                  </Typography>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
              </TouchableOpacity>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={20} color={colors.info} />
                <Typography variant="caption" color="textSecondary" style={{ marginLeft: 8, flex: 1 }}>
                  Export includes all invoices, customers, products, and transactions
                </Typography>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Currency Format Modal */}
      <Modal
        visible={showCurrencyModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Currency Format
              </Typography>
              <TouchableOpacity onPress={() => setShowCurrencyModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Currency Symbol
                </Typography>
                <View style={styles.currencyOptions}>
                  {['₹', '$', '€', '£'].map((symbol) => (
                    <TouchableOpacity
                      key={symbol}
                      style={[
                        styles.currencyOption,
                        settings.currencySymbol === symbol && styles.currencyOptionActive,
                      ]}
                      onPress={() => setSettings({ ...settings, currencySymbol: symbol })}
                    >
                      <Typography
                        variant="h4"
                        color={settings.currencySymbol === symbol ? 'primary' : 'textSecondary'}
                      >
                        {symbol}
                      </Typography>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Decimal Places
                </Typography>
                <View style={styles.currencyOptions}>
                  {[0, 1, 2, 3].map((places) => (
                    <TouchableOpacity
                      key={places}
                      style={[
                        styles.currencyOption,
                        settings.decimalPlaces === places && styles.currencyOptionActive,
                      ]}
                      onPress={() => setSettings({ ...settings, decimalPlaces: places })}
                    >
                      <Typography
                        variant="body"
                        color={settings.decimalPlaces === places ? 'primary' : 'textSecondary'}
                      >
                        {places}
                      </Typography>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.previewBox}>
                <Typography variant="bodySmall" color="textSecondary">
                  Preview
                </Typography>
                <Typography variant="h3" color="primary" style={{ marginTop: 8 }}>
                  {settings.currencySymbol}
                  {(1234.5678).toFixed(settings.decimalPlaces)}
                </Typography>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Done"
                onPress={() => setShowCurrencyModal(false)}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Notification Preferences Modal */}
      <Modal
        visible={showNotificationModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowNotificationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Notification Preferences
              </Typography>
              <TouchableOpacity onPress={() => setShowNotificationModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.settingRow}>
                <View style={{ flex: 1 }}>
                  <Typography variant="body" color="textPrimary">
                    Low Stock Alerts
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Get notified when stock is low
                  </Typography>
                </View>
                <Switch
                  value={settings.notifyLowStock}
                  onValueChange={(value) => setSettings({ ...settings, notifyLowStock: value })}
                  trackColor={{ false: colors.borderLight, true: colors.primarySoft }}
                  thumbColor={settings.notifyLowStock ? colors.primary : colors.textTertiary}
                />
              </View>

              <View style={styles.settingRow}>
                <View style={{ flex: 1 }}>
                  <Typography variant="body" color="textPrimary">
                    Payment Due Reminders
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Remind about upcoming payments
                  </Typography>
                </View>
                <Switch
                  value={settings.notifyPaymentDue}
                  onValueChange={(value) => setSettings({ ...settings, notifyPaymentDue: value })}
                  trackColor={{ false: colors.borderLight, true: colors.primarySoft }}
                  thumbColor={settings.notifyPaymentDue ? colors.primary : colors.textTertiary}
                />
              </View>

              <View style={styles.settingRow}>
                <View style={{ flex: 1 }}>
                  <Typography variant="body" color="textPrimary">
                    New Order Notifications
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Alert on new customer orders
                  </Typography>
                </View>
                <Switch
                  value={settings.notifyNewOrder}
                  onValueChange={(value) => setSettings({ ...settings, notifyNewOrder: value })}
                  trackColor={{ false: colors.borderLight, true: colors.primarySoft }}
                  thumbColor={settings.notifyNewOrder ? colors.primary : colors.textTertiary}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Done"
                onPress={() => setShowNotificationModal(false)}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Active Sessions Modal */}
      <Modal
        visible={showSessionsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSessionsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Active Sessions
              </Typography>
              <TouchableOpacity onPress={() => setShowSessionsModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {sessions.map((session) => (
                <View key={session.id} style={styles.sessionItem}>
                  <View style={styles.sessionIcon}>
                    <Ionicons
                      name={
                        session.deviceName.includes('iPhone') ||
                        session.deviceName.includes('iPad')
                          ? 'phone-portrait'
                          : 'laptop'
                      }
                      size={24}
                      color={session.isCurrent ? colors.primary : colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Typography variant="body" color="textPrimary">
                        {session.deviceName}
                      </Typography>
                      {session.isCurrent && (
                        <View style={styles.currentBadge}>
                          <Typography variant="caption" color="primary">
                            Current
                          </Typography>
                        </View>
                      )}
                    </View>
                    <Typography variant="caption" color="textSecondary">
                      {session.location}
                    </Typography>
                    <Typography variant="caption" color="textTertiary">
                      {session.lastActive}
                    </Typography>
                  </View>
                  {!session.isCurrent && (
                    <TouchableOpacity
                      onPress={() => handleLogoutSession(session.id)}
                      style={styles.logoutSessionButton}
                    >
                      <Typography variant="bodySmall" color="error">
                        Logout
                      </Typography>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Done"
                onPress={() => setShowSessionsModal(false)}
                variant="primary"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Feedback Modal */}
      <Modal
        visible={showFeedbackModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFeedbackModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Typography variant="h4" color="textPrimary">
                Feedback / Report Bug
              </Typography>
              <TouchableOpacity onPress={() => setShowFeedbackModal(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Typography variant="body" color="textSecondary" style={{ marginBottom: 12 }}>
                Help us improve! Share your feedback or report any bugs you've encountered.
              </Typography>

              <View style={styles.inputGroup}>
                <Typography variant="label" color="textSecondary" style={styles.inputLabel}>
                  Your Feedback *
                </Typography>
                <TextInput
                  style={[styles.input, styles.feedbackInput]}
                  value={feedbackText}
                  onChangeText={setFeedbackText}
                  placeholder="Tell us what you think or describe the issue..."
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.infoBox}>
                <Ionicons name="lock-closed" size={16} color={colors.info} />
                <Typography variant="caption" color="textSecondary" style={{ marginLeft: 8, flex: 1 }}>
                  Your feedback is private and helps us serve you better
                </Typography>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Cancel"
                onPress={() => {
                  setShowFeedbackModal(false);
                  setFeedbackText('');
                }}
                variant="outline"
                style={styles.modalButton}
              />
              <Button
                title="Submit"
                onPress={handleSubmitFeedback}
                variant="primary"
                style={styles.modalButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Business Profile & Bank Details Modals - Keep your existing modals */}
      {/* Add your existing Business Profile and Bank Details modals here */}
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
  sectionTitle: {
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    marginTop: spacing.sm,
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
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  bottomPadding: {
    height: 100,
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
  exportModal: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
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
  previewBox: {
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    borderRadius: 12,
    marginTop: spacing.md,
    alignItems: 'center',
  },
  frequencyOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  frequencyOption: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  frequencyOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  exportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.background,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exportOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  currencyOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  currencyOption: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  currencyOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
    borderRadius: 12,
    marginBottom: spacing.sm,
  },
  sessionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  currentBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  logoutSessionButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  feedbackInput: {
    height: 120,
    textAlignVertical: 'top',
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