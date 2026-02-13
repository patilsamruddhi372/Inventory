import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Typography } from './Typography';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';

interface FilterTab {
  key: string;
  label: string;
  count?: number;
}

interface FilterTabsProps {
  tabs: FilterTab[];
  activeTab: string;
  onTabPress: (key: string) => void;
  scrollable?: boolean;
}

export const FilterTabs: React.FC<FilterTabsProps> = ({
  tabs,
  activeTab,
  onTabPress,
  scrollable = false,
}) => {
  const renderTab = (tab: FilterTab) => {
    const isActive = activeTab === tab.key;

    return (
      <TouchableOpacity
        key={tab.key}
        style={[styles.tab, isActive && styles.tabActive]}
        onPress={() => onTabPress(tab.key)}
        activeOpacity={0.7}
      >
        <Typography
          variant="labelSmall"
          color={isActive ? 'textInverse' : 'textSecondary'}
        >
          {tab.label}
        </Typography>
        {tab.count !== undefined && (
          <View style={[styles.countBadge, isActive && styles.countBadgeActive]}>
            <Typography
              variant="caption"
              color={isActive ? 'primary' : 'textTertiary'}
              style={styles.countText}
            >
              {tab.count}
            </Typography>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        {tabs.map(renderTab)}
      </ScrollView>
    );
  }

  return <View style={styles.container}>{tabs.map(renderTab)}</View>;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceLight,
    borderRadius: borderRadius.lg,
    padding: spacing.xs,
  },
  scrollContainer: {
    paddingHorizontal: spacing.base,
    gap: spacing.sm,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.base,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  countBadge: {
    marginLeft: spacing.xs,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  countBadgeActive: {
    backgroundColor: colors.cardBackground,
  },
  countText: {
    fontWeight: '600',
  },
});

export default FilterTabs;