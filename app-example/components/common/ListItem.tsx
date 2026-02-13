import React from 'react';
import { View, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Typography } from './Typography';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';

interface ListItemProps {
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: keyof typeof colors;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  onPress?: () => void;
  showDivider?: boolean;
  style?: ViewStyle;
}

export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  value,
  valueColor = 'textPrimary',
  leftContent,
  rightContent,
  onPress,
  showDivider = true,
  style,
}) => {
  const content = (
    <View style={[styles.container, showDivider && styles.divider, style]}>
      {leftContent && <View style={styles.leftContent}>{leftContent}</View>}
      
      <View style={styles.textContainer}>
        <Typography variant="body" color="textPrimary" numberOfLines={1}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="bodySmall" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </Typography>
        )}
      </View>
      
      <View style={styles.rightSection}>
        {value && (
          <Typography variant="label" color={valueColor}>
            {value}
          </Typography>
        )}
        {rightContent}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  leftContent: {
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
});

export default ListItem;