// app-example/components/dashboard/PendingPaymentsCard.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatCurrency, formatCurrencyShort } from '../../utils/dashboardUtils';
import type { PendingPayment } from '../../types/dashboard';

interface PendingPaymentsCardProps {
  totalPending: number;
  overdueAmount: number;
  topOverdueCustomers: PendingPayment[];
  onViewAll?: () => void;
  onCollectPayment?: (customerId: string) => void;
}

export const PendingPaymentsCard: React.FC<PendingPaymentsCardProps> = ({
  totalPending,
  overdueAmount,
  topOverdueCustomers,
  onViewAll,
  onCollectPayment,
}) => {
  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="wallet-outline" size={20} color={colors.warning} />
        </View>
        <View style={styles.headerContent}>
          <Typography variant="label" color="textPrimary">
            Pending Payments
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {topOverdueCustomers.length} customers with overdue
          </Typography>
        </View>
        <TouchableOpacity onPress={onViewAll}>
          <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      {/* Amount Summary */}
      <View style={styles.amountSummary}>
        <View style={styles.amountItem}>
          <Typography variant="caption" color="textSecondary">
            Total Pending
          </Typography>
          <Typography variant="h3" color="warning">
            {formatCurrencyShort(totalPending)}
          </Typography>
        </View>
        <View style={styles.amountDivider} />
        <View style={styles.amountItem}>
          <Typography variant="caption" color="textSecondary">
            Overdue
          </Typography>
          <Typography variant="h3" color="error">
            {formatCurrencyShort(overdueAmount)}
          </Typography>
        </View>
      </View>

      {/* Top Overdue Customers */}
      {topOverdueCustomers.length > 0 && (
        <View style={styles.customersList}>
          <Typography variant="labelSmall" color="textTertiary" style={styles.listTitle}>
            Top Overdue
          </Typography>
          {topOverdueCustomers.slice(0, 3).map((customer, index) => (
            <View key={customer.id} style={styles.customerItem}>
              <View style={styles.customerAvatar}>
                <Typography variant="caption" style={{ color: colors.primary }}>
                  {customer.partyName.substring(0, 2).toUpperCase()}
                </Typography>
              </View>
              <View style={styles.customerInfo}>
                <Typography variant="body" color="textPrimary" numberOfLines={1}>
                  {customer.partyName}
                </Typography>
                <View style={styles.customerMeta}>
                  <Typography variant="caption" color="error">
                    {customer.daysOverdue}d overdue
                  </Typography>
                  <View style={styles.metaDot} />
                  <Typography variant="caption" color="textTertiary">
                    {customer.invoiceCount} invoice{customer.invoiceCount > 1 ? 's' : ''}
                  </Typography>
                </View>
              </View>
              <View style={styles.customerAmount}>
                <Typography variant="label" color="error">
                  {formatCurrencyShort(customer.amount)}
                </Typography>
                <TouchableOpacity
                  style={styles.collectButton}
                  onPress={() => onCollectPayment?.(customer.partyId)}
                >
                  <Typography variant="caption" color="primary">
                    Collect
                  </Typography>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* View All Button */}
      <Button
        title="View All Pending"
        onPress={onViewAll}
        variant="outline"
        size="small"
        style={styles.viewAllButton}
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  headerContent: {
    flex: 1,
  },
  amountSummary: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  amountItem: {
    flex: 1,
    alignItems: 'center',
  },
  amountDivider: {
    width: 1,
    backgroundColor: colors.borderLight,
    marginHorizontal: spacing.md,
  },
  customersList: {
    marginBottom: spacing.md,
  },
  listTitle: {
    marginBottom: spacing.sm,
  },
  customerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  customerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  customerInfo: {
    flex: 1,
  },
  customerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.textTertiary,
    marginHorizontal: spacing.xs,
  },
  customerAmount: {
    alignItems: 'flex-end',
  },
  collectButton: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.primarySoft,
    borderRadius: 4,
  },
  viewAllButton: {
    marginTop: spacing.sm,
  },
});

export default PendingPaymentsCard;