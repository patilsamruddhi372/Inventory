// app-example/components/invoice/SortFilterModal.tsx
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '../common/Typography';
import { Button } from '../common/Button';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import type { InvoiceSortOption, DateFilterOption } from '../../types';

interface SortFilterModalProps {
  visible: boolean;
  onClose: () => void;
  sortBy: InvoiceSortOption;
  dateFilter: DateFilterOption;
  onApply: (sortBy: InvoiceSortOption, dateFilter: DateFilterOption) => void;
}

const sortOptions: { key: InvoiceSortOption; label: string; icon: string }[] = [
  { key: 'latest', label: 'Latest First', icon: 'arrow-down-outline' },
  { key: 'oldest', label: 'Oldest First', icon: 'arrow-up-outline' },
  { key: 'amount_high', label: 'Amount (High to Low)', icon: 'trending-up-outline' },
  { key: 'amount_low', label: 'Amount (Low to High)', icon: 'trending-down-outline' },
  { key: 'due_date', label: 'Due Date', icon: 'time-outline' },
];

const dateFilters: { key: DateFilterOption; label: string }[] = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'custom', label: 'Custom Range' },
];

export const SortFilterModal: React.FC<SortFilterModalProps> = ({
  visible,
  onClose,
  sortBy,
  dateFilter,
  onApply,
}) => {
  const [selectedSort, setSelectedSort] = useState<InvoiceSortOption>(sortBy);
  const [selectedDateFilter, setSelectedDateFilter] = useState<DateFilterOption>(dateFilter);

  const handleApply = () => {
    onApply(selectedSort, selectedDateFilter);
    onClose();
  };

  const handleReset = () => {
    setSelectedSort('latest');
    setSelectedDateFilter('all');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              {/* Header */}
              <View style={styles.header}>
                <Typography variant="h4" color="textPrimary">
                  Sort & Filter
                </Typography>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Sort Options */}
                <View style={styles.section}>
                  <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
                    Sort By
                  </Typography>
                  {sortOptions.map((option) => (
                    <TouchableOpacity
                      key={option.key}
                      style={[
                        styles.optionItem,
                        selectedSort === option.key && styles.optionItemActive,
                      ]}
                      onPress={() => setSelectedSort(option.key)}
                    >
                      <View style={styles.optionLeft}>
                        <Ionicons
                          name={option.icon as any}
                          size={20}
                          color={
                            selectedSort === option.key
                              ? colors.primary
                              : colors.textSecondary
                          }
                        />
                        <Typography
                          variant="body"
                          color={selectedSort === option.key ? 'primary' : 'textPrimary'}
                          style={styles.optionLabel}
                        >
                          {option.label}
                        </Typography>
                      </View>
                      {selectedSort === option.key && (
                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Date Filter */}
                <View style={styles.section}>
                  <Typography variant="label" color="textSecondary" style={styles.sectionTitle}>
                    Date Range
                  </Typography>
                  <View style={styles.dateFilterGrid}>
                    {dateFilters.map((filter) => (
                      <TouchableOpacity
                        key={filter.key}
                        style={[
                          styles.dateFilterItem,
                          selectedDateFilter === filter.key && styles.dateFilterItemActive,
                        ]}
                        onPress={() => setSelectedDateFilter(filter.key)}
                      >
                        <Typography
                          variant="labelSmall"
                          color={selectedDateFilter === filter.key ? 'primary' : 'textSecondary'}
                          align="center"
                        >
                          {filter.label}
                        </Typography>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </ScrollView>

              {/* Footer */}
              <View style={styles.footer}>
                <Button
                  title="Reset"
                  onPress={handleReset}
                  variant="ghost"
                  size="large"
                  style={styles.footerButton}
                />
                <Button
                  title="Apply"
                  onPress={handleApply}
                  variant="primary"
                  size="large"
                  style={styles.footerButton}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  closeButton: {
    padding: spacing.xs,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.xs,
  },
  optionItemActive: {
    backgroundColor: colors.primarySoft,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionLabel: {
    marginLeft: spacing.md,
  },
  dateFilterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dateFilterItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardBackground,
  },
  dateFilterItemActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  footerButton: {
    flex: 1,
  },
});

export default SortFilterModal;