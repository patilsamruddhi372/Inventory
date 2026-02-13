// app-example/components/invoice/InvoiceActions.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import type { Invoice } from '../../types';

interface InvoiceActionsProps {
  invoice: Invoice;
  onEdit?: () => void;
  onAddPayment?: () => void;
  onCancel?: () => void;
  onDownloadPDF?: () => void;
  onShareWhatsApp?: () => void;
  onShareEmail?: () => void;
}

export const InvoiceActions: React.FC<InvoiceActionsProps> = ({
  invoice,
  onEdit,
  onAddPayment,
  onCancel,
  onDownloadPDF,
  onShareWhatsApp,
  onShareEmail,
}) => {
  const handleShare = async (type: 'whatsapp' | 'email' | 'general') => {
    const message = `Invoice: ${invoice.invoiceNumber}\nCustomer: ${invoice.partyName}\nAmount: ₹${invoice.grandTotal.toLocaleString('en-IN')}\nBalance: ₹${invoice.balance.toLocaleString('en-IN')}`;

    try {
      if (type === 'whatsapp') {
        // In real app, use Linking to open WhatsApp
        Alert.alert('Share via WhatsApp', 'Opening WhatsApp...');
        onShareWhatsApp?.();
      } else if (type === 'email') {
        // In real app, use Linking to open email
        Alert.alert('Share via Email', 'Opening email app...');
        onShareEmail?.();
      } else {
        await Share.share({
          message,
          title: `Invoice ${invoice.invoiceNumber}`,
        });
      }
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  const actions = [
    {
      id: 'edit',
      icon: 'create-outline',
      label: 'Edit',
      color: colors.primary,
      onPress: onEdit,
      visible: invoice.status !== 'cancelled' && invoice.status !== 'paid',
    },
    {
      id: 'payment',
      icon: 'wallet-outline',
      label: 'Payment',
      color: colors.success,
      onPress: onAddPayment,
      visible: invoice.status !== 'cancelled' && invoice.balance > 0,
    },
    {
      id: 'download',
      icon: 'download-outline',
      label: 'PDF',
      color: colors.info,
      onPress: onDownloadPDF || (() => Alert.alert('Coming Soon', 'PDF download coming soon!')),
      visible: true,
    },
    {
      id: 'whatsapp',
      icon: 'logo-whatsapp',
      label: 'WhatsApp',
      color: '#25D366',
      onPress: () => handleShare('whatsapp'),
      visible: true,
    },
    {
      id: 'email',
      icon: 'mail-outline',
      label: 'Email',
      color: colors.warning,
      onPress: () => handleShare('email'),
      visible: true,
    },
    {
      id: 'cancel',
      icon: 'close-circle-outline',
      label: 'Cancel',
      color: colors.error,
      onPress: onCancel,
      visible: invoice.status !== 'cancelled' && invoice.status !== 'paid',
    },
  ].filter((action) => action.visible);

  return (
    <View style={styles.container}>
      {actions.map((action) => (
        <TouchableOpacity
          key={action.id}
          style={styles.actionButton}
          onPress={action.onPress}
          activeOpacity={0.7}
        >
          <View style={[styles.iconContainer, { backgroundColor: `${action.color}15` }]}>
            <Ionicons name={action.icon as any} size={22} color={action.color} />
          </View>
          <Typography variant="caption" color="textSecondary">
            {action.label}
          </Typography>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderRadius: 12,
  },
  actionButton: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
});

export default InvoiceActions;