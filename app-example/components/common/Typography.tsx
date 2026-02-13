import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography, TypographyKeys } from '../../theme/typography';

interface TypographyProps {
  variant?: TypographyKeys;
  color?: keyof typeof colors;
  align?: 'left' | 'center' | 'right';
  children: React.ReactNode;
  style?: TextStyle;
  numberOfLines?: number;
}

export const Typography: React.FC<TypographyProps> = ({
  variant = 'body',
  color = 'textPrimary',
  align = 'left',
  children,
  style,
  numberOfLines,
}) => {
  const textStyle: TextStyle = {
    ...typography[variant],
    color: colors[color],
    textAlign: align,
  };

  return (
    <Text style={[textStyle, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
};

// Preset Typography Components
export const PageTitle: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="h2" {...props} />
);

export const SectionTitle: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="h4" {...props} />
);

export const BodyText: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="body" color="textSecondary" {...props} />
);

export const Caption: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="caption" color="textTertiary" {...props} />
);

export const Label: React.FC<Omit<TypographyProps, 'variant'>> = (props) => (
  <Typography variant="label" {...props} />
);

export default Typography;