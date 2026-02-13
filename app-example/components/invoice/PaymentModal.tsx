// app-example/components/invoice/PaymentModal.tsx
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Card } from '../common/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatCurrency } from '../../utils/invoiceUtils';
import type { Payment } from '../../types';

interface PaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payment: Omit<Payment, 'id' | 'createdAt'>) => void;
  invoiceId: string;
  invoiceNumber: string;
  balance: number;
  grandTotal: number;
}

type PaymentMode = Payment['paymentMode'];

const paymentModes: { key: PaymentMode; label: string; icon: string }[] = [
  { key: 'cash', label: 'Cash', icon: 'cash-outline' },
  { key: 'upi', label: 'UPI', icon: 'phone-portrait-outline' },
  { key: 'bank_transfer', label: 'Bank Transfer', icon: 'business-outline' },
  { key: 'cheque', label: 'Cheque', icon: 'document-text-outline' },
  { key: 'card', label: 'Card', icon: 'card-outline' },
];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  visible,
  onClose,
  onSubmit,
  invoiceId,
  invoiceNumber,
  balance,
  grandTotal,
}) => {
  const [amount, setAmount] = useState(balance.toString());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleAmountChange = (value: string) => {
    // Allow only numbers and decimal
    const cleaned = value.replace(/[^0-9.]/g, '');
    setAmount(cleaned);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: '' }));
    }
  };

  const handleFullPayment = () => {
    setAmount(balance.toString());
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      newErrors.amount = 'Please enter a valid amount';
    } else if (amountNum > balance) {
      newErrors.amount = `Amount cannot exceed balance (${formatCurrency(balance)})`;
    }

    if (paymentMode !== 'cash' && !referenceNumber.trim()) {
      newErrors.referenceNumber = 'Reference number is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    onSubmit({
      invoiceId,
      amount: parseFloat(amount),
      paymentMode,
      paymentDate: new Date().toISOString(),
      referenceNumber: referenceNumber.trim() || undefined,
      notes: notes.trim() || undefined,
    });

    // Reset form
    setAmount(balance.toString());
    setPaymentMode('cash');
    setReferenceNumber('');
    setNotes('');
    setErrors({});
  };

  const handleClose = () => {
    setAmount(balance.toString());
    setPaymentMode('cash');
    setReferenceNumber('');
    setNotes('');
    setErrors({});
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.modalContainer}
            >
              <View style={styles.modalContent}>
                {/* Header */}
                <View style={styles.header}>
                  <View>
                    <Typography variant="h4" color="textPrimary">
                      Record Payment
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {invoiceNumber}
                    </Typography>
                  </View>
                  <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Invoice Summary */}
                  <Card style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                      <Typography variant="body" color="textSecondary">
                        Invoice Total
                      </Typography>
                      <Typography variant="label" color="textPrimary">
                        {formatCurrency(grandTotal)}
                      </Typography>
                    </View>
                    <View style={styles.summaryRow}>
                      <Typography variant="body" color="textSecondary">
                        Amount Paid
                      </Typography>
                      <Typography variant="label" color="success">
                        {formatCurrency(grandTotal - balance)}
                      </Typography>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryRow}>
                      <Typography variant="label" color="textPrimary">
                        Balance Due
                      </Typography>
                      <Typography variant="h4" color="error">
                        {formatCurrency(balance)}
                      </Typography>
                    </View>
                  </Card>

                  {/* Amount Input */}
                  <View style={styles.amountSection}>
                    <View style={styles.amountHeader}>
                      <Typography variant="label" color="textPrimary">
                        Payment Amount
                      </Typography>
                      <TouchableOpacity onPress={handleFullPayment}>
                        <Typography variant="labelSmall" color="primary">
                          Full Payment
                        </Typography>
                      </TouchableOpacity>
                    </View>
                    <Input
                      placeholder="Enter amount"
                      value={amount}
                      onChangeText={handleAmountChange}
                      keyboardType="decimal-pad"
                      error={errors.amount}
                      leftIcon={
                        <Typography variant="h4" color="textSecondary">
                          ₹
                        </Typography>
                      }
                    />
                  </View>

                  {/* Payment Mode */}
                  <View style={styles.section}>
                    <Typography variant="label" color="textPrimary" style={styles.sectionTitle}>
                      Payment Mode
                    </Typography>
                    <View style={styles.paymentModes}>
                      {paymentModes.map((mode) => (
                        <TouchableOpacity
                          key={mode.key}
                          style={[
                            styles.paymentModeItem,
                            paymentMode === mode.key && styles.paymentModeItemActive,
                          ]}
                          onPress={() => setPaymentMode(mode.key)}
                        >
                          <View
                            style={[
                              styles.paymentModeIcon,
                              paymentMode === mode.key && styles.paymentModeIconActive,
                            ]}
                          >
                            <Ionicons
                              name={mode.icon as any}
                              size={20}
                              color={
                                paymentMode === mode.key
                                  ? colors.primary
                                  : colors.textSecondary
                              }
                            />
                          </View>
                          <Typography
                            variant="caption"
                            color={paymentMode === mode.key ? 'primary' : 'textSecondary'}
                          >
                            {mode.label}
                          </Typography>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Reference Number */}
                  {paymentMode !== 'cash' && (
                    <Input
                      label="Reference Number"
                      placeholder={
                        paymentMode === 'upi'
                          ? 'UPI Transaction ID'
                          : paymentMode === 'cheque'
                          ? 'Cheque Number'
                          : 'Transaction Reference'
                      }
                      value={referenceNumber}
                      onChangeText={setReferenceNumber}
                      error={errors.referenceNumber}
                    />
                  )}

                  {/* Notes */}
                  <Input
                    label="Notes (Optional)"
                    placeholder="Add payment notes..."
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    numberOfLines={2}
                  />
                </ScrollView>

                {/* Footer */}
                <View style={styles.footer}>
                  <Button
                    title="Cancel"
                    onPress={handleClose}
                    variant="outline"
                    size="large"
                    style={styles.footerButton}
                  />
                  <Button
                    title="Record Payment"
                    onPress={handleSubmit}
                    variant="primary"
                    size="large"
                    style={styles.footerButton}
                  />
                </View>
              </View>
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    maxHeight: '90%',
  },
  modalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  closeButton: {
    padding: spacing.xs,
  },
  summaryCard: {
    backgroundColor: colors.background,
    marginBottom: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  amountSection: {
    marginBottom: spacing.lg,
  },
  amountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  paymentModes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  paymentModeItem: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardBackground,
    minWidth: 70,
  },
  paymentModeItemActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  paymentModeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  paymentModeIconActive: {
    backgroundColor: colors.cardBackground,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  footerButton: {
    flex: 1,
  },
});

export default PaymentModal;