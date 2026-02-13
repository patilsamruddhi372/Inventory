import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Typography } from './Typography';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';

type BadgeStatus = 'success' | 'warning' | 'error' | 'info' | 'default';
type BadgeSize = 'small' | 'medium' | 'large';

interface StatusBadgeProps {
  status: BadgeStatus;
  label: string;
  size?: BadgeSize;
  style?: ViewStyle;
}

const statusColors: Record<BadgeStatus, { bg: string; text: keyof typeof colors }> = {
  success: { bg: colors.successLight, text: 'success' },
  warning: { bg: colors.warningLight, text: 'textPrimary' },
  error: { bg: colors.errorLight, text: 'error' },
  info: { bg: colors.infoLight, text: 'info' },
  default: { bg: colors.borderLight, text: 'textSecondary' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  size = 'medium',
  style,
}) => {
  const getSizeStyles = (): ViewStyle => {
    switch (size) {
      case 'small':
        return {
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
        };
      case 'large':
        return {
          paddingHorizontal: spacing.base,
          paddingVertical: spacing.md,
        };
      default:
        return {
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 2,
        };
    }
  };

  const { bg, text } = statusColors[status];

  return (
    <View
      style={[
        styles.badge,
        getSizeStyles(),
        { backgroundColor: bg },
        style,
      ]}
    >
      <Typography
        variant={size === 'small' ? 'caption' : 'labelSmall'}
        color={text}
      >
        {label}
      </Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
});

export default StatusBadge;