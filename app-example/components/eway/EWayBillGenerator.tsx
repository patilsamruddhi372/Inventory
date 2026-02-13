// components/eway/EWayBillGenerator.tsx

import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Typography } from '../common/Typography';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { ValidationWarning } from './ValidationWarning';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import {
  isInvoiceEligible,
  getEligibilityMessage,
} from '../../utils/eWayBillUtils';
import type { RootStackParamList } from '../../types';

interface EWayBillGeneratorProps {
  invoice: {
    id: string;
    number: string;
    amount: number;
    party: string;
    hasEWayBill?: boolean;
    eWayBillNumber?: string;
  };
  onGenerate?: () => void;
}

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const EWayBillGenerator: React.FC<EWayBillGeneratorProps> = ({
  invoice,
  onGenerate,
}) => {
  const navigation = useNavigation<NavigationProp>();
  const [showInfo, setShowInfo] = useState(true);
  const isEligible = isInvoiceEligible(invoice.amount);

  const handleGenerate = () => {
    if (!isEligible) {
      Alert.alert(
        'Not Eligible',
        getEligibilityMessage(invoice.amount),
        [{ text: 'OK' }]
      );
      return;
    }

    if (onGenerate) {
      onGenerate();
    } else {
      // Navigate to E-Way Bill screen with pre-filled invoice
      navigation.navigate('EWayBill');
    }
  };

  const handleViewEWayBill = () => {
    navigation.navigate('EWayBill');
  };

  if (invoice.hasEWayBill) {
    // Show existing E-Way Bill info
    return (
      <Card style={styles.card} variant="elevated">
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="document-text" size={24} color={colors.success} />
          </View>
          <View style={styles.headerText}>
            <Typography variant="label" color="textPrimary">
              E-Way Bill Generated
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {invoice.eWayBillNumber}
            </Typography>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Typography variant="caption" color="success">
              Active
            </Typography>
          </View>
        </View>

        <TouchableOpacity style={styles.viewButton} onPress={handleViewEWayBill}>
          <Typography variant="bodySmall" color="primary">
            View E-Way Bill Details
          </Typography>
          <Ionicons name="chevron-forward" size={18} color={colors.primary} />
        </TouchableOpacity>
      </Card>
    );
  }

  return (
    <Card style={styles.card} variant="elevated">
      <View style={styles.header}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: isEligible
                ? colors.primarySoft
                : colors.surfaceLight,
            },
          ]}
        >
          <Ionicons
            name="document-text-outline"
            size={24}
            color={isEligible ? colors.primary : colors.textTertiary}
          />
        </View>
        <View style={styles.headerText}>
          <Typography variant="label" color="textPrimary">
            E-Way Bill
          </Typography>
          <Typography variant="caption" color="textSecondary">
            {isEligible ? 'Required for this invoice' : 'Not required'}
          </Typography>
        </View>
      </View>

      {!isEligible && showInfo && (
        <ValidationWarning
          type="info"
          message={getEligibilityMessage(invoice.amount)}
          onDismiss={() => setShowInfo(false)}
        />
      )}

      {isEligible && showInfo && (
        <ValidationWarning
          type="warning"
          message="E-Way Bill is mandatory for goods movement with this invoice value"
          onDismiss={() => setShowInfo(false)}
        />
      )}

      <View style={styles.infoGrid}>
        <View style={styles.infoItem}>
          <Ionicons name="cash-outline" size={16} color={colors.textTertiary} />
          <View style={styles.infoText}>
            <Typography variant="caption" color="textTertiary">
              Invoice Amount
            </Typography>
            <Typography variant="bodySmall" color="textPrimary">
              ₹{invoice.amount.toLocaleString('en-IN')}
            </Typography>
          </View>
        </View>

        <View style={styles.infoItem}>
          <Ionicons
            name="business-outline"
            size={16}
            color={colors.textTertiary}
          />
          <View style={styles.infoText}>
            <Typography variant="caption" color="textTertiary">
              Party
            </Typography>
            <Typography variant="bodySmall" color="textPrimary" numberOfLines={1}>
              {invoice.party}
            </Typography>
          </View>
        </View>
      </View>

      <Button
        title={isEligible ? 'Generate E-Way Bill' : 'E-Way Bill Not Required'}
        onPress={handleGenerate}
        variant={isEligible ? 'primary' : 'outline'}
        icon="add-circle-outline"
        disabled={!isEligible}
        style={styles.generateButton}
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
    marginRight: spacing.xs,
  },
  infoGrid: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  infoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  infoText: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  generateButton: {
    marginTop: spacing.sm,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primarySoft,
    borderRadius: borderRadius.md,
  },
});