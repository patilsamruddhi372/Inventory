import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from './Typography';
import { Button } from './Button';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface EmptyStateProps {
  icon?: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  iconName,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        {icon ? (
          <Typography variant="h1" style={styles.emoji}>
            {icon}
          </Typography>
        ) : iconName ? (
          <Ionicons name={iconName} size={64} color={colors.textTertiary} />
        ) : (
          <Ionicons name="document-outline" size={64} color={colors.textTertiary} />
        )}
      </View>

      <Typography variant="h4" color="textPrimary" align="center">
        {title}
      </Typography>

      {description && (
        <Typography
          variant="body"
          color="textSecondary"
          align="center"
          style={styles.description}
        >
          {description}
        </Typography>
      )}

      {actionLabel && onAction && (
        <Button
          title={actionLabel}
          onPress={onAction}
          variant="primary"
          style={styles.button}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
  },
  iconContainer: {
    marginBottom: spacing.lg,
  },
  emoji: {
    fontSize: 64,
  },
  description: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  button: {
    marginTop: spacing.md,
  },
});

export default EmptyState;