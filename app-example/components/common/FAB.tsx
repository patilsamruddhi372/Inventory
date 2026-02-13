import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Typography } from './Typography';
import { colors } from '../../theme/colors';
import { shadows } from '../../theme/spacing';

interface FABProps {
  onPress: () => void;
  icon?: string;
  style?: ViewStyle;
  size?: 'small' | 'medium' | 'large';
}

export const FAB: React.FC<FABProps> = ({
  onPress,
  icon = '+',
  style,
  size = 'medium',
}) => {
  const getSizeStyle = (): ViewStyle => {
    switch (size) {
      case 'small':
        return { width: 44, height: 44, borderRadius: 22 };
      case 'large':
        return { width: 64, height: 64, borderRadius: 32 };
      default:
        return { width: 56, height: 56, borderRadius: 28 };
    }
  };

  return (
    <TouchableOpacity
      style={[styles.fab, getSizeStyle(), style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Typography variant="h3" color="textInverse">
        {icon}
      </Typography>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});

export default FAB;