// app-example/components/dashboard/SalesChart.tsx
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Card } from '../common/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatCurrencyShort } from '../../utils/dashboardUtils';
import type { ChartDataPoint } from '../../types/dashboard';

const { width } = Dimensions.get('window');

interface SalesChartProps {
  data: ChartDataPoint[];
  onViewDetails?: () => void;
}

type ChartPeriod = '7d' | '30d';

export const SalesChart: React.FC<SalesChartProps> = ({ data, onViewDetails }) => {
  const [period, setPeriod] = useState<ChartPeriod>('7d');
  const [showPurchases, setShowPurchases] = useState(true);

  const maxValue = Math.max(...data.map((d) => Math.max(d.sales, d.purchases)));
  const totalSales = data.reduce((sum, d) => sum + d.sales, 0);
  const totalPurchases = data.reduce((sum, d) => sum + d.purchases, 0);

  const getBarHeight = (value: number): number => {
    if (maxValue === 0) return 0;
    return (value / maxValue) * 100;
  };

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <View>
          <Typography variant="label" color="textPrimary">
            Sales & Purchases
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {period === '7d' ? 'Last 7 days' : 'Last 30 days'}
          </Typography>
        </View>
        <View style={styles.periodTabs}>
          <TouchableOpacity
            style={[styles.periodTab, period === '7d' && styles.periodTabActive]}
            onPress={() => setPeriod('7d')}
          >
            <Typography
              variant="caption"
              color={period === '7d' ? 'primary' : 'textSecondary'}
            >
              7D
            </Typography>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.periodTab, period === '30d' && styles.periodTabActive]}
            onPress={() => setPeriod('30d')}
          >
            <Typography
              variant="caption"
              color={period === '30d' ? 'primary' : 'textSecondary'}
            >
              30D
            </Typography>
          </TouchableOpacity>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
          <Typography variant="caption" color="textSecondary">
            Sales:
          </Typography>
          <Typography variant="label" color="primary" style={styles.summaryValue}>
            {formatCurrencyShort(totalSales)}
          </Typography>
        </View>
        <View style={styles.summaryItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.info }]} />
          <Typography variant="caption" color="textSecondary">
            Purchases:
          </Typography>
          <Typography variant="label" color="info" style={styles.summaryValue}>
            {formatCurrencyShort(totalPurchases)}
          </Typography>
        </View>
      </View>

      {/* Chart */}
      <View style={styles.chartContainer}>
        <View style={styles.chartBars}>
          {data.map((item, index) => (
            <View key={index} style={styles.barGroup}>
              <View style={styles.barsWrapper}>
                <View
                  style={[
                    styles.bar,
                    styles.salesBar,
                    { height: `${getBarHeight(item.sales)}%` },
                  ]}
                />
                {showPurchases && (
                  <View
                    style={[
                      styles.bar,
                      styles.purchasesBar,
                      { height: `${getBarHeight(item.purchases)}%` },
                    ]}
                  />
                )}
              </View>
              <Typography variant="caption" color="textTertiary" style={styles.barLabel}>
                {item.label}
              </Typography>
            </View>
          ))}
        </View>
      </View>

      {/* View Details */}
      {onViewDetails && (
        <TouchableOpacity style={styles.viewDetails} onPress={onViewDetails}>
          <Typography variant="labelSmall" color="primary">
            View Detailed Report
          </Typography>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      )}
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
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  periodTabs: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 2,
  },
  periodTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  periodTabActive: {
    backgroundColor: colors.cardBackground,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  summaryValue: {
    marginLeft: spacing.xs,
  },
  chartContainer: {
    height: 140,
    marginTop: spacing.sm,
  },
  chartBars: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingBottom: spacing.lg,
  },
  barGroup: {
    flex: 1,
    alignItems: 'center',
  },
  barsWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 100,
    gap: 2,
  },
  bar: {
    width: 12,
    borderRadius: 4,
    minHeight: 4,
  },
  salesBar: {
    backgroundColor: colors.primary,
  },
  purchasesBar: {
    backgroundColor: colors.info,
  },
  barLabel: {
    marginTop: spacing.xs,
    fontSize: 10,
  },
  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.md,
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default SalesChart;