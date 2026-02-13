// app-example/components/invoice/InvoiceItemRow.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { formatCurrency } from '../../utils/invoiceUtils';
import type { InvoiceItem } from '../../types';

interface InvoiceItemRowProps {
  item: InvoiceItem;
  index: number;
  showTaxDetails?: boolean;
}

export const InvoiceItemRow: React.FC<InvoiceItemRowProps> = ({
  item,
  index,
  showTaxDetails = true,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.indexContainer}>
        <Typography variant="caption" color="textTertiary">
          {index + 1}
        </Typography>
      </View>

      <View style={styles.detailsContainer}>
        <View style={styles.nameRow}>
          <Typography variant="body" color="textPrimary" numberOfLines={2} style={styles.name}>
            {item.itemName}
          </Typography>
          <Typography variant="label" color="textPrimary">
            {formatCurrency(item.total)}
          </Typography>
        </View>

        <View style={styles.metaRow}>
          {item.hsn && (
            <View style={styles.metaItem}>
              <Typography variant="caption" color="textTertiary">
                HSN: {item.hsn}
              </Typography>
            </View>
          )}
          <View style={styles.metaItem}>
            <Typography variant="caption" color="textSecondary">
              {item.quantity} {item.unit} × {formatCurrency(item.rate)}
            </Typography>
          </View>
        </View>

        {item.discount > 0 && (
          <View style={styles.discountRow}>
            <Ionicons name="pricetag-outline" size={12} color={colors.error} />
            <Typography variant="caption" color="error" style={styles.discountText}>
              Discount: {item.discountType === 'percentage'
                ? `${item.discount}%`
                : formatCurrency(item.discount)}
            </Typography>
          </View>
        )}

        {showTaxDetails && (
          <View style={styles.taxRow}>
            <Typography variant="caption" color="textTertiary">
              GST @ {item.gstRate}%
            </Typography>
            {item.cgst > 0 && (
              <Typography variant="caption" color="textTertiary" style={styles.taxDetail}>
                CGST: {formatCurrency(item.cgst)}
              </Typography>
            )}
            {item.sgst > 0 && (
              <Typography variant="caption" color="textTertiary" style={styles.taxDetail}>
                SGST: {formatCurrency(item.sgst)}
              </Typography>
            )}
            {item.igst > 0 && (
              <Typography variant="caption" color="textTertiary" style={styles.taxDetail}>
                IGST: {formatCurrency(item.igst)}
              </Typography>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  indexContainer: {
    width: 28,
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  detailsContainer: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    flex: 1,
    marginRight: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.xs,
  },
  metaItem: {
    marginRight: spacing.md,
  },
  discountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  discountText: {
    marginLeft: spacing.xs,
  },
  taxRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  taxDetail: {
    marginLeft: spacing.md,
  },
});

export default InvoiceItemRow;