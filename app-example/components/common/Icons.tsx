import React from 'react';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme/colors';

interface IconProps {
  name: string;
  size?: number;
  color?: keyof typeof colors | string;
  style?: any;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 24,
  color = 'textPrimary',
  style,
}) => {
  const iconColor = colors[color as keyof typeof colors] || color;
  
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={iconColor}
      style={style}
    />
  );
};