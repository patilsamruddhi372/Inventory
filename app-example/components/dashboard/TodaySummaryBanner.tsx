// app-example/components/dashboard/TodaySummaryBanner.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Card } from '../common/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatCurrencyShort, calculateTrend } from '../../utils/dashboardUtils';
import type { TodaySummary } from '../../types/dashboard';

interface TodaySummaryBannerProps {
  data: TodaySummary;
  onSalesPress?: () => void;
  onCollectionsPress?: () => void;
  onExpensesPress?: () => void;
}

export const TodaySummaryBanner: React.FC<TodaySummaryBannerProps> = ({
  data,
  onSalesPress,
  onCollectionsPress,
  onExpensesPress,
}) => {
  const salesTrend = calculateTrend(data.todaySales, data.yesterdaySales);
  const collectionsTrend = calculateTrend(data.todayCollections, data.yesterdayCollections);
  const expensesTrend = calculateTrend(data.todayExpenses, data.yesterdayExpenses);

  const renderSummaryItem = (
    title: string,
    value: number,
    trend: { value: number; isUp: boolean },
    color: string,
    invertTrend: boolean = false,
    onPress?: () => void
  ) => {
    const isPositive = invertTrend ? !trend.isUp : trend.isUp;
    const trendColor = isPositive ? colors.success : colors.error;

    return (
      <TouchableOpacity
        style={styles.summaryItem}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={!onPress}
      >
        <Typography variant="caption" color="textSecondary">
          {title}
        </Typography>
        <Typography variant="h3" style={{ color, marginTop: spacing.xs }}>
          {formatCurrencyShort(value)}
        </Typography>
        {trend.value > 0 && (
          <View style={styles.trendContainer}>
            <Ionicons
              name={trend.isUp ? 'arrow-up' : 'arrow-down'}
              size={12}
              color={trendColor}
            />
            <Typography variant="caption" style={{ color: trendColor, marginLeft: 2 }}>
              {trend.value}%
            </Typography>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="today-outline" size={18} color={colors.primary} />
          <Typography variant="label" color="textPrimary" style={styles.headerTitle}>
            Today's Summary
          </Typography>
        </View>
        <Typography variant="caption" color="textTertiary">
          vs Yesterday
        </Typography>
      </View>

      <View style={styles.content}>
        {renderSummaryItem(
          'Sales',
          data.todaySales,
          salesTrend,
          colors.success,
          false,
          onSalesPress
        )}
        <View style={styles.divider} />
        {renderSummaryItem(
          'Collections',
          data.todayCollections,
          collectionsTrend,
          colors.primary,
          false,
          onCollectionsPress
        )}
        <View style={styles.divider} />
        {renderSummaryItem(
          'Expenses',
          data.todayExpenses,
          expensesTrend,
          colors.error,
          true,
          onExpensesPress
        )}
      </View>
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
  headerTitle: {
    marginLeft: spacing.sm,
  },
  content: {
    flexDirection: 'row',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  divider: {
    width: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
  },
});

export default TodaySummaryBanner;