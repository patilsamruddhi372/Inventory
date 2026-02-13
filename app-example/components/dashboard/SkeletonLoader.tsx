// app-example/components/dashboard/SkeletonLoader.tsx
import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

const { width } = Dimensions.get('window');

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width: skeletonWidth = '100%',
  height = 20,
  borderRadius = 8,
  style,
}) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: skeletonWidth,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
};

export const StatCardSkeleton: React.FC = () => (
  <View style={styles.statCardSkeleton}>
    <Skeleton width={40} height={40} borderRadius={20} />
    <Skeleton width="60%" height={14} style={{ marginTop: spacing.md }} />
    <Skeleton width="80%" height={24} style={{ marginTop: spacing.sm }} />
    <Skeleton width="40%" height={12} style={{ marginTop: spacing.xs }} />
  </View>
);

export const SummaryBannerSkeleton: React.FC = () => (
  <View style={styles.summaryBannerSkeleton}>
    <View style={styles.summaryItemSkeleton}>
      <Skeleton width={60} height={12} />
      <Skeleton width={80} height={24} style={{ marginTop: spacing.sm }} />
      <Skeleton width={40} height={14} style={{ marginTop: spacing.xs }} />
    </View>
    <View style={styles.summaryDividerSkeleton} />
    <View style={styles.summaryItemSkeleton}>
      <Skeleton width={60} height={12} />
      <Skeleton width={80} height={24} style={{ marginTop: spacing.sm }} />
      <Skeleton width={40} height={14} style={{ marginTop: spacing.xs }} />
    </View>
    <View style={styles.summaryDividerSkeleton} />
    <View style={styles.summaryItemSkeleton}>
      <Skeleton width={60} height={12} />
      <Skeleton width={80} height={24} style={{ marginTop: spacing.sm }} />
      <Skeleton width={40} height={14} style={{ marginTop: spacing.xs }} />
    </View>
  </View>
);

export const ChartSkeleton: React.FC = () => (
  <View style={styles.chartSkeleton}>
    <View style={styles.chartHeader}>
      <Skeleton width={120} height={18} />
      <Skeleton width={80} height={28} borderRadius={14} />
    </View>
    <View style={styles.chartBars}>
      {[...Array(7)].map((_, i) => (
        <View key={i} style={styles.chartBarContainer}>
          <Skeleton
            width={24}
            height={40 + Math.random() * 60}
            borderRadius={4}
          />
          <Skeleton width={24} height={12} style={{ marginTop: spacing.xs }} />
        </View>
      ))}
    </View>
  </View>
);

export const ListItemSkeleton: React.FC = () => (
  <View style={styles.listItemSkeleton}>
    <Skeleton width={40} height={40} borderRadius={20} />
    <View style={styles.listItemContent}>
      <Skeleton width="70%" height={16} />
      <Skeleton width="50%" height={12} style={{ marginTop: spacing.xs }} />
    </View>
    <Skeleton width={60} height={16} />
  </View>
);

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.borderLight,
  },
  statCardSkeleton: {
    width: (width - spacing.base * 2 - spacing.sm) / 2,
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: spacing.md,
    marginHorizontal: spacing.sm / 2,
    marginBottom: spacing.sm,
  },
  summaryBannerSkeleton: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  summaryItemSkeleton: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDividerSkeleton: {
    width: 1,
    backgroundColor: colors.borderLight,
    marginHorizontal: spacing.md,
  },
  chartSkeleton: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
  },
  chartBarContainer: {
    alignItems: 'center',
  },
  listItemSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  listItemContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
});

export default Skeleton;