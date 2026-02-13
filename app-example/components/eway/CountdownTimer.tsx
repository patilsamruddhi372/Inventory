// components/eway/CountdownTimer.tsx

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { getRemainingTime, getWarningLevel } from '../../utils/eWayBillUtils';

interface CountdownTimerProps {
  expiryDate: string | Date;
  onExpire?: () => void;
  compact?: boolean;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  expiryDate,
  onExpire,
  compact = false,
}) => {
  const [timeLeft, setTimeLeft] = useState(getRemainingTime(expiryDate));

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = getRemainingTime(expiryDate);
      setTimeLeft(remaining);

      if (remaining.isExpired && onExpire) {
        onExpire();
        clearInterval(interval);
      }
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [expiryDate, onExpire]);

  if (timeLeft.isExpired) {
    return (
      <View style={[styles.container, styles.expired]}>
        <Ionicons name="alert-circle" size={16} color={colors.error} />
        <Text style={[styles.text, { color: colors.error }]}>
          Expired
        </Text>
      </View>
    );
  }

  const warningLevel = getWarningLevel(expiryDate);
  
  const getColor = () => {
    switch (warningLevel) {
      case 'critical':
        return colors.error;
      case 'warning':
        return colors.warning;
      case 'info':
        return colors.info;
      default:
        return colors.success;
    }
  };

  const getBackgroundColor = () => {
    switch (warningLevel) {
      case 'critical':
        return colors.errorLight;
      case 'warning':
        return colors.warningLight;
      case 'info':
        return colors.infoLight;
      default:
        return colors.successLight;
    }
  };

  const getIcon = () => {
    switch (warningLevel) {
      case 'critical':
      case 'warning':
        return 'alert-circle';
      default:
        return 'time-outline';
    }
  };

  const formatTime = () => {
    if (compact) {
      if (timeLeft.days > 0) return `${timeLeft.days}d ${timeLeft.hours}h`;
      if (timeLeft.hours > 0) return `${timeLeft.hours}h ${timeLeft.minutes}m`;
      return `${timeLeft.minutes}m`;
    }

    const parts = [];
    if (timeLeft.days > 0) parts.push(`${timeLeft.days}d`);
    if (timeLeft.hours > 0) parts.push(`${timeLeft.hours}h`);
    if (timeLeft.days === 0) parts.push(`${timeLeft.minutes}m`);
    return parts.join(' ') + ' remaining';
  };

  const currentColor = getColor();
  const backgroundColor = getBackgroundColor();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor },
        compact && styles.compact,
      ]}
    >
      <Ionicons 
        name={getIcon()} 
        size={compact ? 14 : 16} 
        color={currentColor} 
      />
      <Text style={[styles.text, { color: currentColor }]}>
        {formatTime()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  compact: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  expired: {
    backgroundColor: colors.errorLight,
  },
  text: {
    marginLeft: spacing.xs,
    fontWeight: '600' as const,
    fontSize: 12,
  },
});