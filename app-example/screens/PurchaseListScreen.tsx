// app-example/screens/PurchaseListScreen.tsx
import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Text,
  RefreshControl,
  Alert,
  StatusBar,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Header } from '../components/common/Header';
import { Button } from '../components/common/Button';
import { colors } from '../theme/colors';
import { spacing, shadows } from '../theme/spacing';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export interface Purchase {
  id: string;
  purchaseNumber: string;
  purchaseDate: string;
  supplierInvoiceNo: string;
  supplier: {
    id: string;
    name: string;
    gstin?: string;
  } | null;
  items: {
    id: string;
    itemName: string;
    quantity: number;
    unit: string;
    rate: number;
    total: number;
    gstRate: number;
  }[];
  subtotal: number;
  totalDiscount: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalTax: number;
  grandTotal: number;
  notes: string;
  createdAt: string;
  status: 'completed' | 'pending' | 'cancelled';
}

// Global storage for purchases (in real app, use Context/Redux/AsyncStorage)
export let savedPurchases: Purchase[] = [];

export const addPurchase = (purchase: Purchase) => {
  savedPurchases = [purchase, ...savedPurchases];
};

export const deletePurchase = (purchaseId: string) => {
  savedPurchases = savedPurchases.filter(p => p.id !== purchaseId);
};

export const getPurchases = (): Purchase[] => {
  return savedPurchases;
};

const formatCurrency = (amount: number): string => {
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric' 
  });
};

const PurchaseCard: React.FC<{
  purchase: Purchase;
  onPress: () => void;
  onDelete: () => void;
}> = ({ purchase, onPress, onDelete }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return { bg: '#ECFDF5', text: '#10B981', label: 'Completed' };
      case 'pending':
        return { bg: '#FEF3C7', text: '#F59E0B', label: 'Pending' };
      case 'cancelled':
        return { bg: '#FEE2E2', text: '#EF4444', label: 'Cancelled' };
      default:
        return { bg: '#F3F4F6', text: '#6B7280', label: 'Unknown' };
    }
  };

  const statusInfo = getStatusColor(purchase.status);

  return (
    <TouchableOpacity
      style={styles.purchaseCard}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.purchaseHeader}>
        <View style={styles.purchaseIcon}>
          <MaterialCommunityIcons name="file-document-outline" size={24} color="#4F46E5" />
        </View>
        <View style={styles.purchaseInfo}>
          <Text style={styles.purchaseNumber}>{purchase.purchaseNumber}</Text>
          <Text style={styles.purchaseSupplier}>{purchase.supplier?.name || 'Unknown Supplier'}</Text>
        </View>
        <TouchableOpacity
          onPress={onDelete}
          style={styles.deleteButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="trash-outline" size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View style={styles.purchaseDetails}>
        <View style={styles.purchaseDetailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={14} color="#6B7280" />
            <Text style={styles.purchaseDetailLabel}>{formatDate(purchase.purchaseDate)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="receipt-outline" size={14} color="#6B7280" />
            <Text style={styles.purchaseDetailLabel}>
              {purchase.supplierInvoiceNo || 'N/A'}
            </Text>
          </View>
        </View>
        <View style={styles.purchaseDetailRow}>
          <View style={styles.detailItem}>
            <MaterialCommunityIcons name="package-variant" size={14} color="#6B7280" />
            <Text style={styles.purchaseDetailLabel}>
              {purchase.items.length} item{purchase.items.length !== 1 ? 's' : ''}
            </Text>
          </View>
          {purchase.supplier?.gstin && (
            <View style={styles.detailItem}>
              <Ionicons name="shield-checkmark-outline" size={14} color="#6B7280" />
              <Text style={styles.purchaseDetailLabel} numberOfLines={1}>
                {purchase.supplier.gstin}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Items Preview */}
      <View style={styles.itemsPreview}>
        <Text style={styles.itemsPreviewTitle}>Items:</Text>
        {purchase.items.slice(0, 2).map((item, index) => (
          <View key={item.id} style={styles.itemPreviewRow}>
            <Text style={styles.itemPreviewName} numberOfLines={1}>
              • {item.itemName}
            </Text>
            <Text style={styles.itemPreviewDetails}>
              {item.quantity} {item.unit} × {formatCurrency(item.rate)}
            </Text>
          </View>
        ))}
        {purchase.items.length > 2 && (
          <Text style={styles.moreItems}>
            +{purchase.items.length - 2} more item{purchase.items.length - 2 !== 1 ? 's' : ''}
          </Text>
        )}
      </View>

      <View style={styles.purchaseFooter}>
        <View>
          <Text style={styles.totalLabel}>Grand Total</Text>
          <Text style={styles.purchaseTotal}>
            {formatCurrency(purchase.grandTotal)}
          </Text>
        </View>
        <View style={[styles.purchaseStatus, { backgroundColor: statusInfo.bg }]}>
          <Text style={[styles.purchaseStatusText, { color: statusInfo.text }]}>
            {statusInfo.label}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export const PurchaseListScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'pending' | 'cancelled'>('all');

  // Load purchases when screen focuses
  useFocusEffect(
    useCallback(() => {
      loadPurchases();
    }, [])
  );

  const loadPurchases = () => {
    setPurchases([...getPurchases()]);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadPurchases();
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const handleNewPurchase = () => {
    navigation.navigate('PurchaseEntry' as never);
  };

  const handleViewPurchase = (purchase: Purchase) => {
    Alert.alert(
      purchase.purchaseNumber,
      `Supplier: ${purchase.supplier?.name}\n` +
      `Date: ${formatDate(purchase.purchaseDate)}\n` +
      `Items: ${purchase.items.length}\n` +
      `Total: ${formatCurrency(purchase.grandTotal)}`,
      [
        {
          text: 'Edit',
          onPress: () => {
            // Navigate to edit (you can implement this)
            console.log('Edit purchase:', purchase.id);
          }
        },
        { text: 'OK' }
      ]
    );
  };

  const handleDeletePurchase = (purchaseId: string, purchaseNumber: string) => {
    Alert.alert(
      'Delete Purchase',
      `Are you sure you want to delete ${purchaseNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deletePurchase(purchaseId);
            loadPurchases();
          }
        }
      ]
    );
  };

  const handleSearchPress = () => {
    console.log('Search pressed');
  };

  const handleNotificationPress = () => {
    console.log('Notification pressed');
  };

  const filteredPurchases = filterStatus === 'all' 
    ? purchases 
    : purchases.filter(p => p.status === filterStatus);

  const stats = {
    total: purchases.length,
    completed: purchases.filter(p => p.status === 'completed').length,
    pending: purchases.filter(p => p.status === 'pending').length,
    totalAmount: purchases.reduce((sum, p) => sum + p.grandTotal, 0),
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <Header
        showBackButton
        onBackPress={() => navigation.goBack()}
        onSearchPress={handleSearchPress}
        onNotificationPress={handleNotificationPress}
        rightActions={
          <Button
            title="+ New"
            onPress={handleNewPurchase}
            variant="primary"
            size="small"
          />
        }
      />

      <View style={styles.content}>
        {/* Page Title */}
        <View style={styles.pageTitleSection}>
          <Text style={styles.pageTitle}>Purchase History</Text>
          <Text style={styles.pageSubtitle}>
            {purchases.length} purchase{purchases.length !== 1 ? 's' : ''} recorded
          </Text>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <MaterialCommunityIcons name="file-document-multiple" size={24} color="#4F46E5" />
            </View>
            <View style={styles.statInfo}>
              <Text style={styles.statValue}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total Purchases</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="cash" size={24} color="#10B981" />
            </View>
            <View style={styles.statInfo}>
              <Text style={styles.statValue}>
                {formatCurrency(stats.totalAmount)}
              </Text>
              <Text style={styles.statLabel}>Total Amount</Text>
            </View>
          </View>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterTab, filterStatus === 'all' && styles.filterTabActive]}
            onPress={() => setFilterStatus('all')}
          >
            <Text style={[styles.filterTabText, filterStatus === 'all' && styles.filterTabTextActive]}>
              All ({stats.total})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filterStatus === 'completed' && styles.filterTabActive]}
            onPress={() => setFilterStatus('completed')}
          >
            <Text style={[styles.filterTabText, filterStatus === 'completed' && styles.filterTabTextActive]}>
              Completed ({stats.completed})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filterStatus === 'pending' && styles.filterTabActive]}
            onPress={() => setFilterStatus('pending')}
          >
            <Text style={[styles.filterTabText, filterStatus === 'pending' && styles.filterTabTextActive]}>
              Pending ({stats.pending})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Purchase List */}
        {filteredPurchases.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBg}>
              <MaterialCommunityIcons name="cart-outline" size={64} color="#9CA3AF" />
            </View>
            <Text style={styles.emptyTitle}>No Purchases Yet</Text>
            <Text style={styles.emptyDesc}>
              Start by creating your first purchase entry to track supplier invoices
            </Text>
            <Button
              title="Create Purchase"
              onPress={handleNewPurchase}
              variant="primary"
              style={styles.emptyButton}
            />
          </View>
        ) : (
          <FlatList
            data={filteredPurchases}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <PurchaseCard
                purchase={item}
                onPress={() => handleViewPurchase(item)}
                onDelete={() => handleDeletePurchase(item.id, item.purchaseNumber)}
              />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#4F46E5']}
                tintColor="#4F46E5"
              />
            }
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.base,
  },

  // Page Title
  pageTitleSection: {
    marginBottom: spacing.lg,
    paddingTop: spacing.sm,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },

  // Stats Cards
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadows.sm,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  statInfo: {
    flex: 1,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },

  // Filters
  filterContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  filterTab: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  filterTabActive: {
    backgroundColor: '#4F46E5',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },

  // Purchase List
  listContent: {
    paddingBottom: 100,
  },
  purchaseCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 18,
    padding: spacing.base,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  purchaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  purchaseIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  purchaseInfo: {
    flex: 1,
  },
  purchaseNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  purchaseSupplier: {
    fontSize: 14,
    color: '#6B7280',
  },
  deleteButton: {
    padding: spacing.xs,
  },
  purchaseDetails: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  purchaseDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  purchaseDetailLabel: {
    fontSize: 12,
    color: '#6B7280',
    flex: 1,
  },

  // Items Preview
  itemsPreview: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  itemsPreviewTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 6,
  },
  itemPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  itemPreviewName: {
    fontSize: 13,
    color: '#374151',
    flex: 1,
    marginRight: 8,
  },
  itemPreviewDetails: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  moreItems: {
    fontSize: 12,
    color: '#4F46E5',
    fontWeight: '600',
    marginTop: 4,
  },

  // Footer
  purchaseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  totalLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  purchaseTotal: {
    fontSize: 20,
    fontWeight: '800',
    color: '#4F46E5',
  },
  purchaseStatus: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 12,
  },
  purchaseStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIconBg: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: spacing.xs,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  emptyButton: {
    minWidth: 180,
  },
});

export default PurchaseListScreen;