// app-example/components/dashboard/ActivityTimeline.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Card } from '../common/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatTime, formatCurrency } from '../../utils/dashboardUtils';
import type { ActivityItem } from '../../types/dashboard';

interface ActivityTimelineProps {
  activities: ActivityItem[];
  onViewAll?: () => void;
  maxItems?: number;
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({
  activities,
  onViewAll,
  maxItems = 5,
}) => {
  const displayedActivities = activities.slice(0, maxItems);

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="time-outline" size={18} color={colors.primary} />
          <Typography variant="label" color="textPrimary" style={styles.headerTitle}>
            Recent Activity
          </Typography>
        </View>
        {activities.length > maxItems && (
          <TouchableOpacity onPress={onViewAll}>
            <Typography variant="labelSmall" color="primary">
              View All
            </Typography>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.timeline}>
        {displayedActivities.map((activity, index) => (
          <View key={activity.id} style={styles.timelineItem}>
            <View style={styles.timelineLeft}>
              <View style={[styles.iconContainer, { backgroundColor: `${activity.color}15` }]}>
                <Ionicons name={activity.icon as any} size={16} color={activity.color} />
              </View>
              {index < displayedActivities.length - 1 && <View style={styles.timelineLine} />}
            </View>
            <View style={styles.timelineContent}>
              <View style={styles.activityHeader}>
                <Typography variant="body" color="textPrimary" numberOfLines={1} style={styles.activityTitle}>
                  {activity.title}
                </Typography>
                <Typography variant="caption" color="textTertiary">
                  {formatTime(activity.timestamp)}
                </Typography>
              </View>
              <Typography variant="caption" color="textSecondary" numberOfLines={1}>
                {activity.description}
              </Typography>
              {activity.amount && (
                <Typography variant="labelSmall" color="success" style={styles.activityAmount}>
                  {formatCurrency(activity.amount)}
                </Typography>
              )}
            </View>
          </View>
        ))}
      </View>

      {activities.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="document-outline" size={32} color={colors.textTertiary} />
          <Typography variant="body" color="textTertiary" style={styles.emptyText}>
            No recent activity
          </Typography>
        </View>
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
  timeline: {
    paddingLeft: spacing.xs,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: spacing.md,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.borderLight,
    marginTop: spacing.xs,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: spacing.sm,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  activityTitle: {
    flex: 1,
    marginRight: spacing.sm,
  },
  activityAmount: {
    marginTop: spacing.xs,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    marginTop: spacing.sm,
  },
});

export default ActivityTimeline;