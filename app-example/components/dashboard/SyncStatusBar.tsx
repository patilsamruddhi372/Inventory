// app-example/components/dashboard/SyncStatusBar.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatLastSynced } from '../../utils/dashboardUtils';
import type { SyncStatus } from '../../types/dashboard';

interface SyncStatusBarProps {
  status: SyncStatus;
  onSync?: () => void;
}

export const SyncStatusBar: React.FC<SyncStatusBarProps> = ({ status, onSync }) => {
  return (
    <View style={[styles.container, !status.isOnline && styles.offline]}>
      <View style={styles.statusContent}>
        <View style={[styles.statusDot, { backgroundColor: status.isOnline ? colors.success : colors.error }]} />
        <Typography variant="caption" color={status.isOnline ? 'textSecondary' : 'error'}>
          {status.isOnline ? 'Online' : 'Offline'}
        </Typography>
        <View style={styles.divider} />
        <Ionicons name="sync-outline" size={12} color={colors.textTertiary} />
        <Typography variant="caption" color="textTertiary" style={styles.syncText}>
          Last synced: {formatLastSynced(status.lastSynced)}
        </Typography>
        {status.pendingChanges > 0 && (
          <View style={styles.pendingBadge}>
            <Typography variant="caption" style={{ color: colors.warning }}>
              {status.pendingChanges} pending
            </Typography>
          </View>
        )}
      </View>
      {onSync && status.isOnline && (
        <TouchableOpacity onPress={onSync} style={styles.syncButton}>
          <Ionicons name="refresh-outline" size={16} color={colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardBackground,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  offline: {
    backgroundColor: colors.errorLight,
  },
  statusContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs,
  },
  divider: {
    width: 1,
    height: 12,
    backgroundColor: colors.borderLight,
    marginHorizontal: spacing.sm,
  },
  syncText: {
    marginLeft: spacing.xs,
  },
  pendingBadge: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.warningLight,
    borderRadius: 8,
  },
  syncButton: {
    padding: spacing.xs,
  },
});

export default SyncStatusBar;