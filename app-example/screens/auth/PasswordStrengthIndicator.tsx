// components/auth/PasswordStrengthIndicator.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Typography } from '../common/Typography';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

interface PasswordStrength {
  score: number;
  label: string;
  color: string;
  width: string;
}

interface Props {
  password: string;
}

export const PasswordStrengthIndicator: React.FC<Props> = ({ password }) => {
  const getPasswordStrength = (password: string): PasswordStrength => {
    let score = 0;

    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const strengths: PasswordStrength[] = [
      { score: 0, label: '', color: 'transparent', width: '0%' },
      { score: 1, label: 'Very Weak', color: '#EF4444', width: '20%' },
      { score: 2, label: 'Weak', color: '#F59E0B', width: '40%' },
      { score: 3, label: 'Fair', color: '#FBBF24', width: '60%' },
      { score: 4, label: 'Good', color: '#3B82F6', width: '80%' },
      { score: 5, label: 'Strong', color: '#10B981', width: '100%' },
    ];

    return strengths[score];
  };

  if (!password) return null;

  const strength = getPasswordStrength(password);

  return (
    <View style={styles.container}>
      <View style={styles.barContainer}>
        <View
          style={[
            styles.bar,
            {
              width: strength.width,
              backgroundColor: strength.color,
            },
          ]}
        />
      </View>
      {strength.label && (
        <View style={styles.labelContainer}>
          <Typography
            variant="caption"
            style={[styles.label, { color: strength.color }]}
          >
            Password strength: {strength.label}
          </Typography>
          <View style={styles.requirements}>
            <RequirementItem met={password.length >= 8} text="8+ characters" />
            <RequirementItem met={/[A-Z]/.test(password)} text="Uppercase" />
            <RequirementItem met={/[0-9]/.test(password)} text="Number" />
            <RequirementItem met={/[^A-Za-z0-9]/.test(password)} text="Special char" />
          </View>
        </View>
      )}
    </View>
  );
};

const RequirementItem: React.FC<{ met: boolean; text: string }> = ({ met, text }) => (
  <View style={styles.requirement}>
    <View style={[styles.dot, { backgroundColor: met ? '#10B981' : '#E5E7EB' }]} />
    <Typography
      variant="caption"
      style={{ color: met ? '#10B981' : '#9CA3AF' }}
    >
      {text}
    </Typography>
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.sm,
  },
  barContainer: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: 2,
  },
  labelContainer: {
    marginTop: spacing.xs,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  requirements: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});