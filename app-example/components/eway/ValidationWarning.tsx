// components/eway/ValidationWarning.tsx

import React from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';

interface ValidationWarningProps {
  type: 'error' | 'warning' | 'info';
  message: string;
  onDismiss?: () => void;
}

export const ValidationWarning: React.FC<ValidationWarningProps> = ({
  type,
  message,
  onDismiss,
}) => {
  const getConfig = () => {
    switch (type) {
      case 'error':
        return {
          icon: 'alert-circle',
          color: colors.error,
          backgroundColor: colors.errorLight,
        };
      case 'warning':
        return {
          icon: 'warning',
          color: colors.warning,
          backgroundColor: colors.warningLight,
        };
      case 'info':
        return {
          icon: 'information-circle',
          color: colors.info,
          backgroundColor: colors.infoLight,
        };
    }
  };

  const config = getConfig();

  return (
    <View style={[styles.container, { backgroundColor: config.backgroundColor }]}>
      <Ionicons name={config.icon as any} size={20} color={config.color} />
      <Text style={[styles.message, { color: config.color }]}>
        {message}
      </Text>
      {onDismiss && (
        <TouchableOpacity onPress={onDismiss} style={styles.closeIcon}>
          <Ionicons
            name="close"
            size={20}
            color={config.color}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  message: {
    flex: 1,
    marginLeft: spacing.sm,
    fontWeight: '500' as const,
    fontSize: 14,
    lineHeight: 20,
  },
  closeIcon: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
  },
});