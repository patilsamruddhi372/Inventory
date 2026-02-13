import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Typography } from '../common/Typography';
import { colors } from '../../theme/colors';
import { spacing, borderRadius, shadows } from '../../theme/spacing';

interface FormSectionProps {
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

export const FormSection: React.FC<FormSectionProps> = ({
  title,
  children,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {title && (
        <View style={styles.header}>
          <Typography variant="label" color="textPrimary">
            {title}
          </Typography>
        </View>
      )}
      <View style={styles.content}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.base,
    ...shadows.base,
  },
  header: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
    paddingBottom: spacing.sm,
  },
  content: {
    padding: spacing.base,
    paddingTop: 0,
  },
});

export default FormSection;