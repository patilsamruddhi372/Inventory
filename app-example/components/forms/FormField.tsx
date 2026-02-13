import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Input } from '../common/Input';
import { Typography } from '../common/Typography';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';

interface FormFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  multiline?: boolean;
  numberOfLines?: number;
  editable?: boolean;
  style?: ViewStyle;
}

export const FormField: React.FC<FormFieldProps> = (props) => {
  return (
    <Input
      {...props}
      containerStyle={props.style}
    />
  );
};

interface SelectFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  onPress: () => void;
  error?: string;
  required?: boolean;
  style?: ViewStyle;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  value,
  placeholder = 'Select...',
  onPress,
  error,
  required,
  style,
}) => {
  return (
    <Input
      label={label}
      value={value}
      placeholder={placeholder}
      onPressIn={onPress}
      error={error}
      required={required}
      editable={false}
      containerStyle={style}
      rightIcon={
        <Typography variant="body" color="textSecondary">
          ▼
        </Typography>
      }
      onRightIconPress={onPress}
    />
  );
};

export default FormField;