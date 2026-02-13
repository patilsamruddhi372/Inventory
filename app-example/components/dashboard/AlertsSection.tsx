// app-example/components/dashboard/AlertsSection.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Card } from '../common/Card';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { getAlertPriorityColor } from '../../utils/dashboardUtils';
import type { Alert } from '../../types/dashboard';

interface AlertsSectionProps {
  alerts: Alert[];
  onAlertPress?: (alert: Alert) => void;
  onDismiss?: (alertId: string) => void;
}

const getAlertIcon = (type: Alert['type']): string => {
  const icons: Record<Alert['type'], string> = {
    overdue_invoice: 'alert-circle-outline',
    low_stock: 'cube-outline',
    gst_due: 'document-text-outline',
    payment_reminder: 'wallet-outline',
  };
  return icons[type];
};

export const AlertsSection: React.FC<AlertsSectionProps> = ({
  alerts,
  onAlertPress,
  onDismiss,
}) => {
  if (alerts.length === 0) return null;

  // Sort by priority
  const sortedAlerts = [...alerts].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return (
    <View style={styles.container}>
      {sortedAlerts.map((alert) => {
        const priorityColor = getAlertPriorityColor(alert.priority);

        return (
          <Card
            key={alert.id}
            style={[
              styles.alertCard,
              { borderLeftColor: priorityColor },
              alert.priority === 'high' && { backgroundColor: `${priorityColor}08` },
            ]}
            onPress={() => onAlertPress?.(alert)}
          >
            <View style={styles.alertContent}>
              <View style={[styles.alertIcon, { backgroundColor: `${priorityColor}15` }]}>
                <Ionicons
                  name={getAlertIcon(alert.type) as any}
                  size={20}
                  color={priorityColor}
                />
              </View>
              <View style={styles.alertText}>
                <View style={styles.alertHeader}>
                  <Typography variant="label" color="textPrimary">
                    {alert.title}
                  </Typography>
                  {alert.count && (
                    <View style={[styles.countBadge, { backgroundColor: priorityColor }]}>
                      <Typography variant="caption" style={{ color: '#fff' }}>
                        {alert.count}
                      </Typography>
                    </View>
                  )}
                </View>
                <Typography variant="caption" color="textSecondary" numberOfLines={2}>
                  {alert.description}
                </Typography>
              </View>
              {onDismiss && (
                <TouchableOpacity
                  style={styles.dismissButton}
                  onPress={() => onDismiss(alert.id)}
                >
                  <Ionicons name="close" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>
            {alert.actionLabel && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => onAlertPress?.(alert)}
              >
                <Typography variant="labelSmall" color="primary">
                  {alert.actionLabel}
                </Typography>
                <Ionicons name="chevron-forward" size={14} color={colors.primary} />
              </TouchableOpacity>
            )}
          </Card>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  alertCard: {
    marginBottom: spacing.sm,
    borderLeftWidth: 4,
  },
  alertContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  alertIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  alertText: {
    flex: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  countBadge: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
  },
  dismissButton: {
    padding: spacing.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default AlertsSection;