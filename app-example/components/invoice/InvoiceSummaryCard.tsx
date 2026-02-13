// app-example/components/invoice/InvoiceSummaryCard.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Card } from '../common/Card';
import { StatusBadge } from '../common/StatusBadge';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatCurrency, formatDate, getDueDays, isOverdue } from '../../utils/invoiceUtils';
import type { Invoice } from '../../types';

interface InvoiceSummaryCardProps {
  invoice: Invoice;
  onPress?: () => void;
  showActions?: boolean;
}

export const InvoiceSummaryCard: React.FC<InvoiceSummaryCardProps> = ({
  invoice,
  onPress,
  showActions = false,
}) => {
  const getStatusConfig = (status: Invoice['status']) => {
    const config: Record<Invoice['status'], { status: any; label: string }> = {
      paid: { status: 'success', label: 'Paid' },
      pending: { status: 'warning', label: 'Pending' },
      partial: { status: 'info', label: 'Partial' },
      overdue: { status: 'error', label: 'Overdue' },
      draft: { status: 'default', label: 'Draft' },
      cancelled: { status: 'default', label: 'Cancelled' },
    };
    return config[status];
  };

  const statusConfig = getStatusConfig(invoice.status);
  const dueDays = getDueDays(invoice.dueDate);
  const isInvoiceOverdue = isOverdue(invoice.dueDate, invoice.balance);

  return (
    <Card
      style={[
        styles.container,
        isInvoiceOverdue && styles.overdueContainer,
      ]}
      onPress={onPress}
      variant="elevated"
    >
      {/* Overdue Indicator */}
      {isInvoiceOverdue && <View style={styles.overdueIndicator} />}

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.invoiceInfo}>
          <View style={styles.invoiceNumberRow}>
            <Ionicons name="document-text-outline" size={16} color={colors.primary} />
            <Typography variant="label" color="textPrimary" style={styles.invoiceNumber}>
              {invoice.invoiceNumber}
            </Typography>
          </View>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={12} color={colors.textTertiary} />
            <Typography variant="caption" color="textSecondary" style={styles.dateText}>
              {formatDate(invoice.date)}
            </Typography>
            {invoice.dueDate && (
              <>
                <View style={styles.dateSeparator} />
                <Ionicons
                  name="time-outline"
                  size={12}
                  color={isInvoiceOverdue ? colors.error : colors.textTertiary}
                />
                <Typography
                  variant="caption"
                  color={isInvoiceOverdue ? 'error' : 'textSecondary'}
                  style={styles.dateText}
                >
                  Due: {formatDate(invoice.dueDate)}
                </Typography>
              </>
            )}
          </View>
        </View>
        <View style={styles.statusContainer}>
          <StatusBadge status={statusConfig.status} label={statusConfig.label} size="small" />
          {dueDays && invoice.balance > 0 && (
            <Typography
              variant="caption"
              color={dueDays.isOverdue ? 'error' : 'textSecondary'}
              style={styles.dueDaysText}
            >
              {dueDays.isOverdue
                ? `${dueDays.days}d overdue`
                : `${dueDays.days}d left`}
            </Typography>
          )}
        </View>
      </View>

      <View style={styles.divider} />

      {/* Party Info */}
      <View style={styles.partySection}>
        <View style={styles.partyAvatar}>
          <Typography variant="labelSmall" style={{ color: colors.primary }}>
            {invoice.partyName.substring(0, 2).toUpperCase()}
          </Typography>
        </View>
        <View style={styles.partyDetails}>
          <Typography variant="body" color="textPrimary" numberOfLines={1}>
            {invoice.partyName}
          </Typography>
          <View style={styles.partyMeta}>
            <Typography variant="caption" color="textTertiary">
              Customer
            </Typography>
            {invoice.partyGstin && (
              <>
                <View style={styles.metaSeparator} />
                <Typography variant="caption" color="textTertiary">
                  GSTIN: {invoice.partyGstin}
                </Typography>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Amount Section */}
      <View style={styles.amountSection}>
        <View style={styles.amountRow}>
          <Typography variant="caption" color="textSecondary">
            Total Amount
          </Typography>
          <Typography variant="h4" color="textPrimary">
            {formatCurrency(invoice.grandTotal)}
          </Typography>
        </View>

        {invoice.balance > 0 && invoice.balance < invoice.grandTotal && (
          <View style={styles.paymentProgress}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${((invoice.grandTotal - invoice.balance) / invoice.grandTotal) * 100}%`,
                  },
                ]}
              />
            </View>
            <View style={styles.paymentDetails}>
              <View style={styles.paymentItem}>
                <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                <Typography variant="caption" color="success" style={styles.paymentText}>
                  Paid: {formatCurrency(invoice.grandTotal - invoice.balance)}
                </Typography>
              </View>
              <View style={styles.paymentItem}>
                <Ionicons name="alert-circle" size={12} color={colors.warning} />
                <Typography variant="caption" color="warning" style={styles.paymentText}>
                  Due: {formatCurrency(invoice.balance)}
                </Typography>
              </View>
            </View>
          </View>
        )}

        {invoice.balance === invoice.grandTotal && (
          <View style={styles.balanceRow}>
            <Ionicons name="alert-circle" size={14} color={colors.warning} />
            <Typography variant="body" color="warning" style={styles.balanceText}>
              Balance Due: {formatCurrency(invoice.balance)}
            </Typography>
          </View>
        )}
      </View>

      {/* E-Way Bill Indicator */}
      {invoice.eWayBillNumber && (
        <View style={styles.eWayBillBadge}>
          <Ionicons name="car-outline" size={12} color={colors.info} />
          <Typography variant="caption" style={{ color: colors.info, marginLeft: 4 }}>
            E-Way Bill: {invoice.eWayBillNumber}
          </Typography>
        </View>
      )}

      {/* Items Count */}
      <View style={styles.footer}>
        <View style={styles.itemsCount}>
          <Ionicons name="cube-outline" size={14} color={colors.textTertiary} />
          <Typography variant="caption" color="textTertiary" style={styles.itemsText}>
            {invoice.items.length} item{invoice.items.length !== 1 ? 's' : ''}
          </Typography>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  overdueContainer: {
    borderLeftWidth: 3,
    borderLeftColor: colors.error,
  },
  overdueIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.error,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  invoiceInfo: {
    flex: 1,
  },
  invoiceNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  invoiceNumber: {
    marginLeft: spacing.xs,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  dateText: {
    marginLeft: spacing.xs,
  },
  dateSeparator: {
    width: 1,
    height: 10,
    backgroundColor: colors.border,
    marginHorizontal: spacing.sm,
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  dueDaysText: {
    marginTop: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  partySection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  partyAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  partyDetails: {
    flex: 1,
  },
  partyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  metaSeparator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textTertiary,
    marginHorizontal: spacing.sm,
  },
  amountSection: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentProgress: {
    marginTop: spacing.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 3,
  },
  paymentDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentText: {
    marginLeft: spacing.xs,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  balanceText: {
    marginLeft: spacing.xs,
  },
  eWayBillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.infoLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  itemsCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemsText: {
    marginLeft: spacing.xs,
  },
});

export default InvoiceSummaryCard;