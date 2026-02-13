// app-example/components/dashboard/GSTSnapshotCard.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Card } from '../common/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatCurrency, formatCurrencyShort } from '../../utils/dashboardUtils';
import type { GSTSnapshot } from '../../types/dashboard';

interface GSTSnapshotCardProps {
  data: GSTSnapshot;
  onPress?: () => void;
}

export const GSTSnapshotCard: React.FC<GSTSnapshotCardProps> = ({ data, onPress }) => {
  const daysUntilDue = Math.ceil(
    (new Date(data.nextDueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );
  const isUrgent = daysUntilDue <= 5;

  return (
    <Card style={styles.container} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.headerIcon, isUrgent && styles.headerIconUrgent]}>
            <Ionicons
              name="document-text-outline"
              size={18}
              color={isUrgent ? colors.error : colors.info}
            />
          </View>
          <View>
            <Typography variant="label" color="textPrimary">
              GST Summary
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {data.period}
            </Typography>
          </View>
        </View>
        {isUrgent && (
          <View style={styles.urgentBadge}>
            <Ionicons name="warning-outline" size={12} color={colors.error} />
            <Typography variant="caption" color="error" style={styles.urgentText}>
              Due in {daysUntilDue}d
            </Typography>
          </View>
        )}
      </View>

      <View style={styles.gstGrid}>
        <View style={styles.gstItem}>
          <Typography variant="caption" color="textSecondary">
            Output GST
          </Typography>
          <Typography variant="h4" color="success">
            {formatCurrencyShort(data.outputGST)}
          </Typography>
        </View>
        <View style={styles.gstOperator}>
          <Typography variant="body" color="textTertiary">
            −
          </Typography>
        </View>
        <View style={styles.gstItem}>
          <Typography variant="caption" color="textSecondary">
            Input GST (ITC)
          </Typography>
          <Typography variant="h4" color="info">
            {formatCurrencyShort(data.inputGST)}
          </Typography>
        </View>
        <View style={styles.gstOperator}>
          <Typography variant="body" color="textTertiary">
            =
          </Typography>
        </View>
        <View style={styles.gstItem}>
          <Typography variant="caption" color="textSecondary">
            Net Payable
          </Typography>
          <Typography
            variant="h4"
            color={data.netPayable >= 0 ? 'error' : 'success'}
          >
            {formatCurrencyShort(Math.abs(data.netPayable))}
          </Typography>
          {data.netPayable < 0 && (
            <Typography variant="caption" color="success">
              (Credit)
            </Typography>
          )}
        </View>
      </View>

      <TouchableOpacity style={styles.footer} onPress={onPress}>
        <Typography variant="labelSmall" color="primary">
          View GST Reports
        </Typography>
        <Ionicons name="chevron-forward" size={16} color={colors.primary} />
      </TouchableOpacity>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.infoLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  headerIconUrgent: {
    backgroundColor: colors.errorLight,
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  urgentText: {
    marginLeft: spacing.xs,
  },
  gstGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  gstItem: {
    alignItems: 'center',
    flex: 1,
  },
  gstOperator: {
    paddingHorizontal: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default GSTSnapshotCard;