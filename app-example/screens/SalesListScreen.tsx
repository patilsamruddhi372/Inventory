// app-example/screens/SalesListScreen.tsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Text,
  RefreshControl,
  Alert,
  StatusBar,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { Header } from '../components/common/Header';
import { Button } from '../components/common/Button';
import { colors } from '../theme/colors';
import { spacing, shadows } from '../theme/spacing';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// ✅ Wrap FlatList for native-driver scroll animation
const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

export interface Sale {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  customer: {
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
  amountPaid: number;
  balance: number;
  notes: string;
  createdAt: string;
  status: 'paid' | 'partial' | 'pending' | 'overdue';
}

// Global storage for sales
export let savedSales: Sale[] = [];

export const addSale = (sale: Sale) => {
  savedSales = [sale, ...savedSales];
};

export const deleteSale = (saleId: string) => {
  savedSales = savedSales.filter(s => s.id !== saleId);
};

export const getSales = (): Sale[] => {
  return savedSales;
};

const formatCurrency = (amount: number): string => {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

// ─── Animated Sale Card ────────────────────────────────────────────
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const SaleCard: React.FC<{
  sale: Sale;
  onPress: () => void;
  onDelete: () => void;
  index: number;
  scrollY: Animated.Value;
}> = ({ sale, onPress, onDelete, index }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const deleteAnim = useRef(new Animated.Value(1)).current;
  const entranceAnim = useRef(new Animated.Value(0)).current;
  const slideX = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    const delay = index * 80;
    Animated.parallel([
      Animated.timing(entranceAnim, {
        toValue: 1,
        duration: 500,
        delay,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(slideX, {
        toValue: 0,
        duration: 450,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 150,
      useNativeDriver: true,
    }).start();
  };

  const handleDelete = () => {
    Animated.parallel([
      Animated.timing(deleteAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideX, {
        toValue: SCREEN_WIDTH,
        duration: 350,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDelete();
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return { bg: '#ECFDF5', text: '#10B981', label: 'Paid' };
      case 'partial':
        return { bg: '#FEF3C7', text: '#F59E0B', label: 'Partial' };
      case 'pending':
        return { bg: '#EEF2FF', text: '#6366F1', label: 'Pending' };
      case 'overdue':
        return { bg: '#FEE2E2', text: '#EF4444', label: 'Overdue' };
      default:
        return { bg: '#F3F4F6', text: '#6B7280', label: 'Unknown' };
    }
  };

  const statusInfo = getStatusColor(sale.status);
  const paidPercentage =
    sale.grandTotal > 0 ? (sale.amountPaid / sale.grandTotal) * 100 : 0;

  const progressWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (sale.status === 'partial') {
      Animated.timing(progressWidth, {
        toValue: paidPercentage,
        duration: 1000,
        delay: index * 80 + 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [paidPercentage, sale.status, index, progressWidth]);

  return (
    <AnimatedTouchable
      style={[
        styles.saleCard,
        {
          opacity: Animated.multiply(entranceAnim, deleteAnim),
          transform: [
            { scale: Animated.multiply(scaleAnim, deleteAnim) },
            { translateX: slideX },
          ],
        },
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={1}
    >
      <View style={styles.saleHeader}>
        <View style={styles.saleIcon}>
          <MaterialCommunityIcons
            name="receipt-text-outline"
            size={24}
            color="#4F46E5"
          />
        </View>
        <View style={styles.saleInfo}>
          <Text style={styles.invoiceNumber}>{sale.invoiceNumber}</Text>
          <Text style={styles.customerName}>
            {sale.customer?.name || 'Walk-in Customer'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleDelete}
          style={styles.deleteButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="trash-outline" size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View style={styles.saleDetails}>
        <View style={styles.saleDetailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={14} color="#6B7280" />
            <Text style={styles.saleDetailLabel}>
              {formatDate(sale.invoiceDate)}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <MaterialCommunityIcons
              name="package-variant"
              size={14}
              color="#6B7280"
            />
            <Text style={styles.saleDetailLabel}>
              {sale.items.length} item{sale.items.length !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>
        <View style={styles.saleDetailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="time-outline" size={14} color="#6B7280" />
            <Text style={styles.saleDetailLabel}>
              Due: {formatDate(sale.dueDate)}
            </Text>
          </View>
          {sale.customer?.gstin && (
            <View style={styles.detailItem}>
              <Ionicons
                name="shield-checkmark-outline"
                size={14}
                color="#6B7280"
              />
              <Text style={styles.saleDetailLabel} numberOfLines={1}>
                {sale.customer.gstin}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Items Preview */}
      <View style={styles.itemsPreview}>
        <Text style={styles.itemsPreviewTitle}>Items:</Text>
        {sale.items.slice(0, 2).map((item) => (
          <View key={item.id} style={styles.itemPreviewRow}>
            <Text style={styles.itemPreviewName} numberOfLines={1}>
              • {item.itemName}
            </Text>
            <Text style={styles.itemPreviewDetails}>
              {item.quantity} {item.unit} × {formatCurrency(item.rate)}
            </Text>
          </View>
        ))}
        {sale.items.length > 2 && (
          <Text style={styles.moreItems}>
            +{sale.items.length - 2} more item
            {sale.items.length - 2 !== 1 ? 's' : ''}
          </Text>
        )}
      </View>

      {/* Animated Progress Bar for Partial Payment */}
      {sale.status === 'partial' && (
        <View style={styles.progressSection}>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressWidth.interpolate({
                    inputRange: [0, 100],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(paidPercentage)}% paid
          </Text>
        </View>
      )}

      <View style={styles.saleFooter}>
        <View>
          <Text style={styles.totalLabel}>Grand Total</Text>
          <Text style={styles.saleTotal}>
            {formatCurrency(sale.grandTotal)}
          </Text>
          {sale.balance > 0 && (
            <Text style={styles.balanceText}>
              Balance: {formatCurrency(sale.balance)}
            </Text>
          )}
        </View>
        <View
          style={[
            styles.saleStatus,
            { backgroundColor: statusInfo.bg },
          ]}
        >
          <Text
            style={[
              styles.saleStatusText,
              { color: statusInfo.text },
            ]}
          >
            {statusInfo.label}
          </Text>
        </View>
      </View>
    </AnimatedTouchable>
  );
};

// ─── Main Screen ───────────────────────────────────────────────────
export const SalesListScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [sales, setSales] = useState<Sale[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [listKey, setListKey] = useState(0);

  // Screen-level entrance animations
  const headerAnim = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleSlideY = useRef(new Animated.Value(30)).current;
  const quickActionsAnim = useRef(new Animated.Value(0)).current;
  const quickActionsSlideY = useRef(new Animated.Value(30)).current;
  const stat1Anim = useRef(new Animated.Value(0)).current;
  const stat1SlideY = useRef(new Animated.Value(40)).current;
  const stat2Anim = useRef(new Animated.Value(0)).current;
  const stat2SlideY = useRef(new Animated.Value(40)).current;
  const secondaryStatAnim = useRef(new Animated.Value(0)).current;
  const secondaryStatSlideY = useRef(new Animated.Value(40)).current;
  const listAnim = useRef(new Animated.Value(0)).current;
  const emptyAnim = useRef(new Animated.Value(0)).current;
  const emptyScale = useRef(new Animated.Value(0.8)).current;
  const emptyBounce = useRef(new Animated.Value(0)).current;
  const fabAnim = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(new Animated.Value(0)).current;

  const runEntranceAnimations = useCallback(() => {
    headerAnim.setValue(0);
    titleOpacity.setValue(0);
    titleSlideY.setValue(30);
    quickActionsAnim.setValue(0);
    quickActionsSlideY.setValue(30);
    stat1Anim.setValue(0);
    stat1SlideY.setValue(40);
    stat2Anim.setValue(0);
    stat2SlideY.setValue(40);
    secondaryStatAnim.setValue(0);
    secondaryStatSlideY.setValue(40);
    listAnim.setValue(0);
    emptyAnim.setValue(0);
    emptyScale.setValue(0.8);
    emptyBounce.setValue(0);
    fabAnim.setValue(0);

    Animated.stagger(100, [
      // 1. Header
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      // 2. Page title
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(titleSlideY, {
          toValue: 0,
          friction: 8,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),

      // 3. Quick Actions (NEW)
      Animated.parallel([
        Animated.timing(quickActionsAnim, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(quickActionsSlideY, {
          toValue: 0,
          friction: 7,
          tension: 70,
          useNativeDriver: true,
        }),
      ]),

      // 4. Stat 1
      Animated.parallel([
        Animated.timing(stat1Anim, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(stat1SlideY, {
          toValue: 0,
          friction: 7,
          tension: 70,
          useNativeDriver: true,
        }),
      ]),

      // 5. Stat 2
      Animated.parallel([
        Animated.timing(stat2Anim, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(stat2SlideY, {
          toValue: 0,
          friction: 7,
          tension: 70,
          useNativeDriver: true,
        }),
      ]),

      // 6. Secondary stats
      Animated.parallel([
        Animated.timing(secondaryStatAnim, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(secondaryStatSlideY, {
          toValue: 0,
          friction: 7,
          tension: 70,
          useNativeDriver: true,
        }),
      ]),

      // 7. List / Empty
      Animated.parallel([
        Animated.timing(listAnim, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(emptyAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(emptyScale, {
          toValue: 1,
          friction: 6,
          tension: 60,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      if (sales.length === 0) {
        Animated.loop(
          Animated.sequence([
            Animated.timing(emptyBounce, {
              toValue: -10,
              duration: 1500,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(emptyBounce, {
              toValue: 0,
              duration: 1500,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        ).start();
      }
    });

    Animated.spring(fabAnim, {
      toValue: 1,
      delay: 800,
      friction: 5,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [sales.length]);

  useFocusEffect(
    useCallback(() => {
      loadSales();
      setListKey(prev => prev + 1);
      const timer = setTimeout(() => {
        runEntranceAnimations();
      }, 50);
      return () => clearTimeout(timer);
    }, [runEntranceAnimations])
  );

  useEffect(() => {
    runEntranceAnimations();
  }, [sales.length, runEntranceAnimations]);

  const loadSales = () => {
    setSales([...getSales()]);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSales();
    setListKey(prev => prev + 1);
    setTimeout(() => {
      setRefreshing(false);
      runEntranceAnimations();
    }, 500);
  }, [runEntranceAnimations]);

  const handleNewInvoice = () => {
    navigation.navigate('NewInvoice' as never);
  };

  const handleQuotations = () => {
    navigation.navigate('QuotationList' as never);
  };

  const handleNewQuotation = () => {
    navigation.navigate('NewQuotation' as never);
  };

  const handlePurchaseList = () => {
    navigation.navigate('PurchaseList' as never);
  };

  const handleViewSale = (sale: Sale) => {
    Alert.alert(
      sale.invoiceNumber,
      `Customer: ${sale.customer?.name || 'Walk-in'}\n` +
        `Date: ${formatDate(sale.invoiceDate)}\n` +
        `Items: ${sale.items.length}\n` +
        `Total: ${formatCurrency(sale.grandTotal)}\n` +
        `Status: ${sale.status}`,
      [
        {
          text: 'Edit',
          onPress: () => {
            console.log('Edit sale:', sale.id);
          },
        },
        { text: 'OK' },
      ]
    );
  };

  const handleDeleteSale = (saleId: string, invoiceNumber: string) => {
    Alert.alert(
      'Delete Invoice',
      `Are you sure you want to delete ${invoiceNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSale(saleId);
            loadSales();
          },
        },
      ]
    );
  };

  const handleSearchPress = () => {
    console.log('Search pressed');
  };

  const handleNotificationPress = () => {
    console.log('Notification pressed');
  };

  const stats = {
    total: sales.length,
    paid: sales.filter(s => s.status === 'paid').length,
    pending: sales.filter(s => s.status === 'pending').length,
    totalAmount: sales.reduce((sum, s) => sum + s.grandTotal, 0),
    totalCollected: sales.reduce((sum, s) => sum + s.amountPaid, 0),
    totalPending: sales.reduce((sum, s) => sum + s.balance, 0),
  };

  const AnimatedStatValue: React.FC<{
    value: number;
    isCurrency?: boolean;
    color?: string;
    fontSize?: number;
  }> = ({ value, isCurrency = false, color = '#111827', fontSize = 18 }) => {
    const animValue = useRef(new Animated.Value(0)).current;
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
      animValue.setValue(0);
      Animated.timing(animValue, {
        toValue: value,
        duration: 1200,
        delay: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();

      const listener = animValue.addListener(({ value: v }) => {
        setDisplayValue(Math.round(v * 100) / 100);
      });

      return () => animValue.removeListener(listener);
    }, [value, animValue]);

    return (
      <Text style={[styles.statValue, { color, fontSize }]}>
        {isCurrency ? formatCurrency(displayValue) : displayValue}
      </Text>
    );
  };

  const QuickActionButton: React.FC<{
    icon: React.ReactNode;
    label: string;
    sublabel: string;
    onPress: () => void;
    bgColor: string;
    iconBgColor: string;
  }> = ({ icon, label, sublabel, onPress, bgColor, iconBgColor }) => {
    const btnScale = useRef(new Animated.Value(1)).current;

    return (
      <Animated.View style={{ flex: 1, transform: [{ scale: btnScale }] }}>
        <TouchableOpacity
          style={[styles.quickActionBtn, { backgroundColor: bgColor }]}
          onPress={onPress}
          onPressIn={() =>
            Animated.spring(btnScale, {
              toValue: 0.95,
              friction: 8,
              tension: 200,
              useNativeDriver: true,
            }).start()
          }
          onPressOut={() =>
            Animated.spring(btnScale, {
              toValue: 1,
              friction: 5,
              tension: 150,
              useNativeDriver: true,
            }).start()
          }
          activeOpacity={1}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: iconBgColor }]}>
            {icon}
          </View>
          <Text style={styles.quickActionLabel}>{label}</Text>
          <Text style={styles.quickActionSublabel}>{sublabel}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <Animated.View
        style={{
          opacity: headerAnim,
          transform: [
            {
              translateY: headerAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-20, 0],
              }),
            },
          ],
        }}
      >
        <Header
          showBackButton
          onBackPress={() => navigation.goBack()}
          onSearchPress={handleSearchPress}
          onNotificationPress={handleNotificationPress}
          rightActions={
            <Button
              title="+ New"
              onPress={handleNewInvoice}
              variant="primary"
              size="small"
            />
          }
        />
      </Animated.View>

      <AnimatedFlatList
        key={listKey}
        data={sales}
        keyExtractor={item => item.id}
        ListHeaderComponent={
          <View style={styles.content}>
            {/* Page Title */}
            <Animated.View
              style={[
                styles.pageTitleSection,
                {
                  opacity: titleOpacity,
                  transform: [{ translateY: titleSlideY }],
                },
              ]}
            >
              <Text style={styles.pageTitle}>Sales & Billing</Text>
              <Text style={styles.pageSubtitle}>
                {sales.length} invoice{sales.length !== 1 ? 's' : ''} recorded
              </Text>
            </Animated.View>

            {/* Quick Actions Row */}
            <Animated.View
              style={[
                styles.quickActionsContainer,
                {
                  opacity: quickActionsAnim,
                  transform: [{ translateY: quickActionsSlideY }],
                },
              ]}
            >
              <Text style={styles.quickActionsTitle}>Quick Actions</Text>
              <View style={styles.quickActionsRow}>
                <QuickActionButton
                  icon={<Feather name="file-plus" size={20} color="#4F46E5" />}
                  label="New Invoice"
                  sublabel="Create sale"
                  onPress={handleNewInvoice}
                  bgColor="#EEF2FF"
                  iconBgColor="#FFFFFF"
                />
                <QuickActionButton
                  icon={
                    <MaterialCommunityIcons
                      name="file-document-edit-outline"
                      size={20}
                      color="#8B5CF6"
                    />
                  }
                  label="Quotations"
                  sublabel="View all"
                  onPress={handleQuotations}
                  bgColor="#F5F3FF"
                  iconBgColor="#FFFFFF"
                />
                <QuickActionButton
                  icon={<Feather name="file-text" size={20} color="#059669" />}
                  label="New Quote"
                  sublabel="Send proposal"
                  onPress={handleNewQuotation}
                  bgColor="#ECFDF5"
                  iconBgColor="#FFFFFF"
                />
                <QuickActionButton
                  icon={
                    <MaterialCommunityIcons
                      name="cart-outline"
                      size={20}
                      color="#D97706"
                    />
                  }
                  label="Purchases"
                  sublabel="View list"
                  onPress={handlePurchaseList}
                  bgColor="#FFFBEB"
                  iconBgColor="#FFFFFF"
                />
              </View>
            </Animated.View>

            {/* Stats Row 1 */}
            <View style={styles.statsRow}>
              <Animated.View
                style={[
                  styles.statCard,
                  {
                    opacity: stat1Anim,
                    transform: [
                      { translateY: stat1SlideY },
                      {
                        scale: stat1Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.9, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.statIconContainer}>
                  <MaterialCommunityIcons
                    name="receipt-text"
                    size={24}
                    color="#4F46E5"
                  />
                </View>
                <View style={styles.statInfo}>
                  <AnimatedStatValue value={stats.total} />
                  <Text style={styles.statLabel}>Total Invoices</Text>
                </View>
              </Animated.View>

              <Animated.View
                style={[
                  styles.statCard,
                  {
                    opacity: stat2Anim,
                    transform: [
                      { translateY: stat2SlideY },
                      {
                        scale: stat2Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.9, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View
                  style={[
                    styles.statIconContainer,
                    { backgroundColor: '#ECFDF5' },
                  ]}
                >
                  <Ionicons name="cash" size={24} color="#10B981" />
                </View>
                <View style={styles.statInfo}>
                  <AnimatedStatValue value={stats.totalAmount} isCurrency />
                  <Text style={styles.statLabel}>Total Sales</Text>
                </View>
              </Animated.View>
            </View>

            {/* Stats Row 2 */}
            <Animated.View
              style={[
                styles.statsRow,
                {
                  opacity: secondaryStatAnim,
                  transform: [{ translateY: secondaryStatSlideY }],
                },
              ]}
            >
              <View style={[styles.statCard, styles.smallStatCard]}>
                <AnimatedStatValue
                  value={stats.totalCollected}
                  isCurrency
                  color="#10B981"
                />
                <Text style={styles.statLabel}>Collected</Text>
              </View>
              <View style={[styles.statCard, styles.smallStatCard]}>
                <AnimatedStatValue
                  value={stats.totalPending}
                  isCurrency
                  color="#F59E0B"
                />
                <Text style={styles.statLabel}>Pending</Text>
              </View>
            </Animated.View>

            {/* Section Title for Invoices */}
            {sales.length > 0 && (
              <Animated.View
                style={[
                  styles.sectionTitleRow,
                  { opacity: listAnim },
                ]}
              >
                <Text style={styles.sectionTitle}>Recent Invoices</Text>
                <Text style={styles.sectionCount}>{sales.length}</Text>
              </Animated.View>
            )}
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={{ paddingHorizontal: spacing.base }}>
            <SaleCard
              sale={item}
              onPress={() => handleViewSale(item)}
              onDelete={() =>
                handleDeleteSale(item.id, item.invoiceNumber)
              }
              index={index}
              scrollY={scrollY}
            />
          </View>
        )}
        ListEmptyComponent={
          <Animated.View
            style={[
              styles.emptyState,
              {
                opacity: emptyAnim,
                transform: [{ scale: emptyScale }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.emptyIconBg,
                {
                  transform: [{ translateY: emptyBounce }],
                },
              ]}
            >
              <MaterialCommunityIcons
                name="receipt-text-outline"
                size={64}
                color="#9CA3AF"
              />
            </Animated.View>
            <Text style={styles.emptyTitle}>No Invoices Yet</Text>
            <Text style={styles.emptyDesc}>
              Start creating invoices to track your sales and payments
            </Text>
            <Animated.View
              style={{
                transform: [
                  {
                    scale: emptyAnim.interpolate({
                      inputRange: [0, 0.8, 1],
                      outputRange: [0.5, 1.05, 1],
                    }),
                  },
                ],
              }}
            >
              <View style={styles.emptyButtonsRow}>
                <Button
                  title="Create Invoice"
                  onPress={handleNewInvoice}
                  variant="primary"
                  style={styles.emptyButton}
                />
                <TouchableOpacity
                  style={styles.emptyQuotationBtn}
                  onPress={handleQuotations}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons
                    name="file-document-edit-outline"
                    size={18}
                    color="#4F46E5"
                  />
                  <Text style={styles.emptyQuotationBtnText}>
                    View Quotations
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Animated.View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        // ✅ now valid: AnimatedFlatList + useNativeDriver: true
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4F46E5']}
            tintColor="#4F46E5"
          />
        }
      />

      {/* Multi-action FAB */}
      {sales.length > 0 && (
        <Animated.View
          style={[
            styles.fabContainer,
            {
              transform: [{ scale: fabAnim }],
              opacity: fabAnim,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.fabSecondary}
            onPress={handleQuotations}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="file-document-edit-outline"
              size={22}
              color="#4F46E5"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.fabButton}
            onPress={handleNewInvoice}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    paddingHorizontal: spacing.base,
  },

  // Page Title
  pageTitleSection: {
    marginBottom: spacing.md,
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

  // Quick Actions
  quickActionsContainer: {
    marginBottom: spacing.md,
  },
  quickActionsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: spacing.sm,
    letterSpacing: -0.2,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickActionBtn: {
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    ...shadows.sm,
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    ...shadows.sm,
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 2,
  },
  quickActionSublabel: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
  },

  // Section Title
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.2,
  },
  sectionCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },

  // Stats Cards
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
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
  smallStatCard: {
    flexDirection: 'column',
    alignItems: 'flex-start',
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

  // List
  listContent: {
    paddingBottom: 100,
  },
  saleCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 18,
    padding: spacing.base,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  saleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  saleIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  saleInfo: {
    flex: 1,
  },
  invoiceNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  customerName: {
    fontSize: 14,
    color: '#6B7280',
  },
  deleteButton: {
    padding: spacing.xs,
  },
  saleDetails: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  saleDetailRow: {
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
  saleDetailLabel: {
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

  // Progress Section
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: spacing.sm,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },

  // Footer
  saleFooter: {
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
  saleTotal: {
    fontSize: 20,
    fontWeight: '800',
    color: '#4F46E5',
  },
  balanceText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
    marginTop: 2,
  },
  saleStatus: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 12,
  },
  saleStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: spacing.base,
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
  emptyButtonsRow: {
    alignItems: 'center',
    gap: 12,
  },
  emptyQuotationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#4F46E5',
    backgroundColor: '#EEF2FF',
  },
  emptyQuotationBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4F46E5',
  },

  // FAB container
  fabContainer: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    alignItems: 'center',
    gap: 12,
  },
  fabSecondary: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    borderWidth: 1.5,
    borderColor: '#EEF2FF',
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
});

export default SalesListScreen;