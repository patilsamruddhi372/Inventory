// app-example/screens/StockScreen.tsx
import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  Text,
  TextInput,
  ScrollView,
  Modal,
  Animated,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '../components/common/Header';
import type { RootStackParamList } from '../types';

type RootStackNav = NativeStackNavigationProp<RootStackParamList>;

// Types
interface StockItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  currentStock: number;
  openingStock: number;
  lowStockThreshold: number;
  salePrice: number;
  purchasePrice: number;
  gstRate: number;
  unit: string;
  image?: string;
  lastUpdated: string;
}

// Mock Data
const mockItems: StockItem[] = [
  {
    id: '1',
    name: 'Laptop - Dell XPS 15',
    sku: 'LAP-001',
    category: 'Electronics',
    currentStock: 25,
    openingStock: 50,
    lowStockThreshold: 10,
    salePrice: 85000,
    purchasePrice: 72000,
    gstRate: 18,
    unit: 'Nos',
    lastUpdated: '2024-01-15',
  },
  {
    id: '2',
    name: 'Wireless Mouse - Logitech MX',
    sku: 'MOU-002',
    category: 'Accessories',
    currentStock: 5,
    openingStock: 100,
    lowStockThreshold: 20,
    salePrice: 1500,
    purchasePrice: 1100,
    gstRate: 18,
    unit: 'Nos',
    lastUpdated: '2024-01-14',
  },
  {
    id: '3',
    name: 'USB-C Hub 7-in-1',
    sku: 'HUB-003',
    category: 'Accessories',
    currentStock: 45,
    openingStock: 50,
    lowStockThreshold: 15,
    salePrice: 2500,
    purchasePrice: 1800,
    gstRate: 18,
    unit: 'Nos',
    lastUpdated: '2024-01-13',
  },
  {
    id: '4',
    name: 'Mechanical Keyboard RGB',
    sku: 'KEY-004',
    category: 'Accessories',
    currentStock: 8,
    openingStock: 30,
    lowStockThreshold: 10,
    salePrice: 4500,
    purchasePrice: 3200,
    gstRate: 18,
    unit: 'Nos',
    lastUpdated: '2024-01-12',
  },
  {
    id: '5',
    name: 'Monitor Stand Adjustable',
    sku: 'STD-005',
    category: 'Furniture',
    currentStock: 30,
    openingStock: 40,
    lowStockThreshold: 10,
    salePrice: 1800,
    purchasePrice: 1200,
    gstRate: 18,
    unit: 'Nos',
    lastUpdated: '2024-01-11',
  },
  {
    id: '6',
    name: 'Webcam HD 1080p',
    sku: 'CAM-006',
    category: 'Electronics',
    currentStock: 0,
    openingStock: 25,
    lowStockThreshold: 5,
    salePrice: 3500,
    purchasePrice: 2500,
    gstRate: 18,
    unit: 'Nos',
    lastUpdated: '2024-01-10',
  },
  {
    id: '7',
    name: 'Laptop Sleeve 15 inch',
    sku: 'SLV-007',
    category: 'Accessories',
    currentStock: 50,
    openingStock: 60,
    lowStockThreshold: 10,
    salePrice: 1200,
    purchasePrice: 800,
    gstRate: 12,
    unit: 'Nos',
    lastUpdated: '2024-01-09',
  },
];

const formatCurrency = (amount: number) => {
  return `₹${amount.toLocaleString('en-IN')}`;
};

// ============ ANIMATED COMPONENTS ============

// ⭐ Animated Big Stats Card
const BigStatsCard: React.FC<{
  totalValue: number;
  totalItems: number;
  lowStock: number;
  outOfStock: number;
  shouldAnimate: boolean;
}> = ({ totalValue, totalItems, lowStock, outOfStock, shouldAnimate }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (shouldAnimate) {
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);
      
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [shouldAnimate]);

  return (
    <Animated.View
      style={[
        styles.bigStatsCard,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <View style={styles.mainAmountSection}>
        <Text style={styles.mainAmountLabel}>Total Stock Value</Text>
        <Text style={styles.mainAmount}>{formatCurrency(totalValue)}</Text>
        <View style={styles.itemCountBadge}>
          <MaterialCommunityIcons name="package-variant" size={14} color="#4F46E5" />
          <Text style={styles.itemCountText}>{totalItems} Items</Text>
        </View>
      </View>

      <View style={styles.statsDivider} />

      <View style={styles.subStatsRow}>
        <View style={styles.subStatItem}>
          <View style={[styles.subStatIcon, { backgroundColor: '#FEF3C7' }]}>
            <Ionicons name="alert-circle" size={16} color="#F59E0B" />
          </View>
          <View>
            <Text style={styles.subStatLabel}>Low Stock</Text>
            <Text style={[styles.subStatAmount, { color: '#F59E0B' }]}>{lowStock}</Text>
          </View>
        </View>

        <View style={styles.subStatDivider} />

        <View style={styles.subStatItem}>
          <View style={[styles.subStatIcon, { backgroundColor: '#FEE2E2' }]}>
            <Ionicons name="close-circle" size={16} color="#EF4444" />
          </View>
          <View>
            <Text style={styles.subStatLabel}>Out of Stock</Text>
            <Text style={[styles.subStatAmount, { color: '#EF4444' }]}>{outOfStock}</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

// ⭐ Animated Quick Actions
const QuickActions: React.FC<{
  onAddItem: () => void;
  onStockIn: () => void;
  onStockOut: () => void;
  shouldAnimate: boolean;
}> = ({ onAddItem, onStockIn, onStockOut, shouldAnimate }) => {
  const slideAnim1 = useRef(new Animated.Value(50)).current;
  const slideAnim2 = useRef(new Animated.Value(50)).current;
  const slideAnim3 = useRef(new Animated.Value(50)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (shouldAnimate) {
      slideAnim1.setValue(50);
      slideAnim2.setValue(50);
      slideAnim3.setValue(50);
      fadeAnim.setValue(0);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.stagger(100, [
          Animated.spring(slideAnim1, {
            toValue: 0,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim2, {
            toValue: 0,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim3, {
            toValue: 0,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [shouldAnimate]);

  const AnimatedButton = ({ translateY, onPress, icon, label, bgColor }: any) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
      Animated.spring(scaleAnim, {
        toValue: 0.95,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 3,
        useNativeDriver: true,
      }).start();
    };

    return (
      <Animated.View
        style={{
          flex: 1,
          opacity: fadeAnim,
          transform: [{ translateY }, { scale: scaleAnim }],
        }}
      >
        <TouchableOpacity
          style={styles.quickActionBtn}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: bgColor }]}>{icon}</View>
          <Text style={styles.quickActionLabel}>{label}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={styles.quickActionsContainer}>
      <AnimatedButton
        translateY={slideAnim1}
        onPress={onAddItem}
        icon={<Ionicons name="add" size={22} color="#FFFFFF" />}
        label="Add Item"
        bgColor="#4F46E5"
      />
      <AnimatedButton
        translateY={slideAnim2}
        onPress={onStockIn}
        icon={<Ionicons name="arrow-down" size={20} color="#FFFFFF" />}
        label="Stock In"
        bgColor="#8B5CF6"
      />
      <AnimatedButton
        translateY={slideAnim3}
        onPress={onStockOut}
        icon={<Ionicons name="arrow-up" size={20} color="#FFFFFF" />}
        label="Stock Out"
        bgColor="#10B981"
      />
    </View>
  );
};

// ⭐ Status Filters (no change needed - animations on press)
const StatusFilters: React.FC<{
  activeFilter: string;
  counts: {
    all: number;
    electronics: number;
    accessories: number;
    furniture: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
  };
  onFilterChange: (filter: string) => void;
}> = ({ activeFilter, counts, onFilterChange }) => {
  const filters = [
    { key: 'all', label: 'All Items', count: counts.all, color: '#4F46E5' },
    { key: 'inStock', label: 'In Stock', count: counts.inStock, color: '#10B981' },
    { key: 'lowStock', label: 'Low Stock', count: counts.lowStock, color: '#F59E0B' },
    { key: 'outOfStock', label: 'Out of Stock', count: counts.outOfStock, color: '#EF4444' },
    { key: 'electronics', label: 'Electronics', count: counts.electronics, color: '#6366F1' },
    { key: 'accessories', label: 'Accessories', count: counts.accessories, color: '#8B5CF6' },
    { key: 'furniture', label: 'Furniture', count: counts.furniture, color: '#EC4899' },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filtersScrollContent}
    >
      {filters.map((filter) => {
        const isActive = activeFilter === filter.key;
        const scaleAnim = useRef(new Animated.Value(1)).current;

        const handlePress = () => {
          Animated.sequence([
            Animated.spring(scaleAnim, {
              toValue: 0.9,
              useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
              toValue: 1,
              friction: 3,
              useNativeDriver: true,
            }),
          ]).start();
          onFilterChange(filter.key);
        };

        return (
          <Animated.View key={filter.key} style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              style={[
                styles.filterTab,
                isActive && { backgroundColor: filter.color, borderColor: filter.color },
              ]}
              onPress={handlePress}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterTabLabel, isActive && { color: '#FFFFFF' }]}>
                {filter.label}
              </Text>
              <View
                style={[
                  styles.filterTabBadge,
                  isActive && { backgroundColor: 'rgba(255,255,255,0.25)' },
                ]}
              >
                <Text style={[styles.filterTabCount, isActive && { color: '#FFFFFF' }]}>
                  {filter.count}
                </Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
};

// ⭐ Animated Stock Item Card - ADD KEY PROP TO TRIGGER RE-ANIMATION
const StockItemCard: React.FC<{
  item: StockItem;
  onPress: () => void;
  onQuickAction: (type: 'in' | 'out') => void;
  index: number;
  animationKey: number;
}> = ({ item, onPress, onQuickAction, index, animationKey }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, [animationKey]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const getStockStatus = () => {
    if (item.currentStock === 0) {
      return {
        status: 'out' as const,
        label: 'Out of Stock',
        color: '#EF4444',
        bg: '#FEF2F2',
        icon: 'close-circle',
      };
    }
    if (item.currentStock <= item.lowStockThreshold) {
      return {
        status: 'low' as const,
        label: 'Low Stock',
        color: '#F59E0B',
        bg: '#FFFBEB',
        icon: 'alert-circle',
      };
    }
    return {
      status: 'ok' as const,
      label: 'In Stock',
      color: '#10B981',
      bg: '#ECFDF5',
      icon: 'checkmark-circle',
    };
  };

  const status = getStockStatus();
  const stockValue = item.currentStock * item.salePrice;
  const stockPercent =
    item.openingStock > 0 ? Math.min(100, (item.currentStock / item.openingStock) * 100) : 0;

  const initials = item.name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const progressAnim = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: stockPercent,
      duration: 1000,
      delay: 300,
      useNativeDriver: false,
    }).start();
  }, [stockPercent, animationKey]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
      }}
    >
      <TouchableOpacity
        style={styles.itemCard}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={styles.itemHeader}>
          <View style={styles.itemAvatar}>
            <Text style={styles.itemAvatarText}>{initials}</Text>
          </View>

          <View style={styles.itemInfo}>
            <Text style={styles.itemName} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.itemMeta}>
              <Text style={styles.itemSku}>{item.sku}</Text>
              <View style={styles.metaDot} />
              <Text style={styles.itemCategory}>{item.category}</Text>
              <View style={styles.metaDot} />
              <Text style={styles.itemUnit}>{item.unit}</Text>
            </View>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Ionicons name={status.icon as any} size={14} color={status.color} />
            <Text style={[styles.statusLabel, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        <View style={styles.stockSection}>
          <View style={styles.stockRow}>
            <View>
              <Text style={styles.stockLabel}>Current Stock</Text>
              <View style={styles.stockValueRow}>
                <Text style={styles.stockValue}>{item.currentStock}</Text>
                <Text style={styles.stockUnitText}>{item.unit}</Text>
              </View>
            </View>

            <View style={styles.valueSection}>
              <Text style={styles.valueLabel}>Stock Value</Text>
              <Text style={styles.valueAmount}>
                {stockValue >= 100000
                  ? `₹${(stockValue / 100000).toFixed(1)}L`
                  : stockValue >= 1000
                    ? `₹${(stockValue / 1000).toFixed(1)}K`
                    : formatCurrency(stockValue)}
              </Text>
            </View>
          </View>

          <View style={styles.progressSection}>
            <View style={styles.progressBar}>
              <Animated.View
                style={[
                  styles.progressFill,
                  { width: progressWidth, backgroundColor: status.color },
                ]}
              />
            </View>
            <Text style={[styles.progressText, { color: status.color }]}>
              {Math.round(stockPercent)}% of opening
            </Text>
          </View>
        </View>

        {status.status !== 'out' && (
          <View style={styles.cardActions}>
            <TouchableOpacity style={styles.actionBtn} activeOpacity={0.7} onPress={onPress}>
              <Ionicons name="eye-outline" size={18} color="#6B7280" />
              <Text style={styles.actionBtnText}>View</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={() => onQuickAction('in')}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={18} color="#FFFFFF" />
              <Text style={styles.primaryActionBtnText}>Adjust Stock</Text>
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

// ⭐ Item Selection Card (unchanged)
const ItemSelectionCard: React.FC<{
  item: StockItem;
  onSelect: () => void;
}> = ({ item, onSelect }) => {
  const initials = item.name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <TouchableOpacity style={styles.selectionItemCard} onPress={onSelect} activeOpacity={0.7}>
      <View style={styles.selectionItemAvatar}>
        <Text style={styles.selectionItemAvatarText}>{initials}</Text>
      </View>
      <View style={styles.selectionItemInfo}>
        <Text style={styles.selectionItemName}>{item.name}</Text>
        <View style={styles.selectionItemMeta}>
          <Text style={styles.selectionItemSku}>{item.sku}</Text>
          <View style={styles.metaDot} />
          <Text style={styles.selectionItemStock}>
            Stock: {item.currentStock} {item.unit}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );
};

// ⭐ Stock Action Bottom Sheet (unchanged - animations on visibility)
const StockActionSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  type: 'in' | 'out' | 'adjust';
  preSelectedItem?: StockItem;
  onSubmit: (quantity: number, reason: string, remarks: string) => void;
  onAddNewItem: () => void;
}> = ({ visible, onClose, type, preSelectedItem, onSubmit, onAddNewItem }) => {
  const [selectedItem, setSelectedItem] = useState<StockItem | undefined>(preSelectedItem);
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const insets = useSafeAreaInsets();

  const slideAnim = useRef(new Animated.Value(600)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      setSelectedItem(preSelectedItem);
      setQuantity('');
      setReason('');
      setRemarks('');
      setSearchQuery('');

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 600,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, preSelectedItem]);

  const reasons = {
    in: ['Purchase', 'Return', 'Adjustment', 'Opening Stock', 'Transfer In'],
    out: ['Sale', 'Damage', 'Expired', 'Adjustment', 'Transfer Out'],
    adjust: ['Stock Count', 'Correction', 'Audit'],
  };

  const config = {
    in: { title: 'Stock In', icon: 'arrow-down-circle', btnText: 'Add Stock', color: '#8B5CF6' },
    out: {
      title: 'Stock Out',
      icon: 'arrow-up-circle',
      btnText: 'Remove Stock',
      color: '#10B981',
    },
    adjust: { title: 'Adjust Stock', icon: 'swap-horizontal', btnText: 'Adjust', color: '#6366F1' },
  }[type];

  const filteredItems = useMemo(() => {
    if (!searchQuery) return mockItems;
    const query = searchQuery.toLowerCase();
    return mockItems.filter(
      (i) => i.name.toLowerCase().includes(query) || i.sku.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const handleSubmit = () => {
    if (!selectedItem || !quantity || !reason) return;
    onSubmit(parseInt(quantity, 10), reason, remarks);
    setQuantity('');
    setReason('');
    setRemarks('');
    setSelectedItem(undefined);
    onClose();
  };

  const handleItemSelect = (item: StockItem) => {
    setSelectedItem(item);
  };

  const handleBack = () => {
    setSelectedItem(undefined);
    setQuantity('');
    setReason('');
    setRemarks('');
  };

  const incrementQty = () => setQuantity((prev) => ((parseInt(prev, 10) || 0) + 1).toString());
  const decrementQty = () =>
    setQuantity((prev) => Math.max(0, (parseInt(prev, 10) || 0) - 1).toString());

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <Animated.View style={[styles.sheetBackdrop, { opacity: fadeAnim }]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + 20, transform: [{ translateY: slideAnim }] },
          ]}
        >
          <View style={styles.sheetHandle} />

          <View style={styles.sheetHeader}>
            {selectedItem && !preSelectedItem && (
              <TouchableOpacity style={styles.sheetBackBtn} onPress={handleBack}>
                <Ionicons name="arrow-back" size={22} color="#6B7280" />
              </TouchableOpacity>
            )}
            <View style={[styles.sheetHeaderIcon, { backgroundColor: config.color }]}>
              <Ionicons name={config.icon as any} size={24} color="#FFFFFF" />
            </View>
            <View style={styles.sheetHeaderText}>
              <Text style={styles.sheetTitle}>{config.title}</Text>
              {selectedItem && <Text style={styles.sheetSubtitle}>{selectedItem.name}</Text>}
            </View>
            <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {!selectedItem ? (
            <View style={styles.itemSelectionContainer}>
              <View style={styles.sheetSearchBar}>
                <Ionicons name="search" size={20} color="#9CA3AF" />
                <TextInput
                  style={styles.sheetSearchInput}
                  placeholder="Search items..."
                  placeholderTextColor="#9CA3AF"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>

              <TouchableOpacity
                style={styles.addNewItemBtn}
                onPress={() => {
                  onClose();
                  onAddNewItem();
                }}
                activeOpacity={0.7}
              >
                <View style={styles.addNewItemIcon}>
                  <Ionicons name="add-circle" size={24} color="#4F46E5" />
                </View>
                <View style={styles.addNewItemText}>
                  <Text style={styles.addNewItemLabel}>Add New Item</Text>
                  <Text style={styles.addNewItemDesc}>Create a new item and add stock</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </TouchableOpacity>

              <Text style={styles.itemListTitle}>Select from existing items</Text>
              <FlatList
                data={filteredItems}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <ItemSelectionCard item={item} onSelect={() => handleItemSelect(item)} />
                )}
                showsVerticalScrollIndicator={false}
                style={styles.itemSelectionList}
                contentContainerStyle={{ paddingBottom: 10 }}
                ListEmptyComponent={
                  <View style={styles.emptySelection}>
                    <Text style={styles.emptySelectionText}>No items found</Text>
                  </View>
                }
              />
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.currentStockInfo}>
                <View style={styles.currentStockItem}>
                  <Text style={styles.currentStockLabel}>Current</Text>
                  <Text style={styles.currentStockValue}>
                    {selectedItem.currentStock} {selectedItem.unit}
                  </Text>
                </View>
                <View style={styles.currentStockDivider} />
                <View style={styles.currentStockItem}>
                  <Text style={styles.currentStockLabel}>After</Text>
                  <Text
                    style={[
                      styles.currentStockValue,
                      { color: type === 'in' ? '#10B981' : '#EF4444' },
                    ]}
                  >
                    {type === 'in'
                      ? selectedItem.currentStock + (parseInt(quantity, 10) || 0)
                      : Math.max(0, selectedItem.currentStock - (parseInt(quantity, 10) || 0))}{' '}
                    {selectedItem.unit}
                  </Text>
                </View>
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>Quantity *</Text>
                <View style={styles.quantityContainer}>
                  <TouchableOpacity style={styles.qtyBtn} onPress={decrementQty}>
                    <Ionicons name="remove" size={20} color="#4F46E5" />
                  </TouchableOpacity>
                  <TextInput
                    style={styles.qtyInput}
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor="#CBD5E1"
                  />
                  <TouchableOpacity style={styles.qtyBtn} onPress={incrementQty}>
                    <Ionicons name="add" size={20} color="#4F46E5" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>Reason *</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.reasonsContainer}
                >
                  {reasons[type].map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.reasonChip,
                        reason === r && { backgroundColor: config.color, borderColor: config.color },
                      ]}
                      onPress={() => setReason(r)}
                    >
                      <Text style={[styles.reasonChipText, reason === r && { color: '#FFFFFF' }]}>
                        {r}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>Remarks (Optional)</Text>
                <TextInput
                  style={styles.remarksInput}
                  value={remarks}
                  onChangeText={setRemarks}
                  placeholder="Add notes here..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={3}
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  { backgroundColor: config.color },
                  (!quantity || !reason) && styles.submitButtonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={!quantity || !reason}
              >
                <Text style={styles.submitButtonText}>{config.btnText}</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

// ⭐ Animated Empty State
const EmptyState: React.FC<{
  onAction: () => void;
  shouldAnimate: boolean;
}> = ({ onAction, shouldAnimate }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (shouldAnimate) {
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);

      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 40,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [shouldAnimate]);

  return (
    <Animated.View
      style={[styles.emptyState, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}
    >
      <View style={styles.emptyIconBg}>
        <MaterialCommunityIcons name="package-variant-closed-remove" size={48} color="#9CA3AF" />
      </View>
      <Text style={styles.emptyTitle}>No Items in Stock</Text>
      <Text style={styles.emptyDesc}>
        Start adding items to track your inventory and stock levels
      </Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={onAction} activeOpacity={0.8}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.emptyBtnText}>Add First Item</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ⭐ Animated FAB
const AnimatedFAB: React.FC<{ 
  onPress: () => void; 
  bottom: number;
  shouldAnimate: boolean;
}> = ({ onPress, bottom, shouldAnimate }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (shouldAnimate) {
      scaleAnim.setValue(0);
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 5,
        delay: 600,
        useNativeDriver: true,
      }).start();
    }
  }, [shouldAnimate]);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(rotateAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
    onPress();
  };

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '90deg'],
  });

  return (
    <Animated.View
      style={[styles.fab, { bottom, transform: [{ scale: scaleAnim }, { rotate }] }]}
    >
      <TouchableOpacity
        style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </Animated.View>
  );
};

// ============ MAIN SCREEN ============

export default function StockScreen() {
  const navigation = useNavigation<RootStackNav>();
  const insets = useSafeAreaInsets();

  const searchInputRef = useRef<TextInput>(null);

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [stockSheet, setStockSheet] = useState<{
    visible: boolean;
    type: 'in' | 'out' | 'adjust';
    item?: StockItem;
  }>({ visible: false, type: 'in' });

  // ⭐ ANIMATION KEY - INCREMENTS EVERY TIME SCREEN FOCUSES
  const [animationKey, setAnimationKey] = useState(0);

  // ⭐ TRIGGER ANIMATIONS ON SCREEN FOCUS
  useFocusEffect(
    useCallback(() => {
      setAnimationKey((prev) => prev + 1);
    }, [])
  );

  const handleSearchPress = () => {
    searchInputRef.current?.focus();
  };

  const handleNotificationPress = () => {
    console.log('Notification pressed - Stock');
  };

  const stats = useMemo(() => {
    const totalItems = mockItems.length;
    const lowStock = mockItems.filter(
      (i) => i.currentStock <= i.lowStockThreshold && i.currentStock > 0
    ).length;
    const outOfStock = mockItems.filter((i) => i.currentStock === 0).length;
    const inStock = mockItems.filter((i) => i.currentStock > i.lowStockThreshold).length;
    const totalValue = mockItems.reduce((sum, i) => sum + i.currentStock * i.salePrice, 0);

    return { totalItems, lowStock, outOfStock, inStock, totalValue };
  }, []);

  const filterCounts = useMemo(() => {
    return {
      all: mockItems.length,
      electronics: mockItems.filter((i) => i.category === 'Electronics').length,
      accessories: mockItems.filter((i) => i.category === 'Accessories').length,
      furniture: mockItems.filter((i) => i.category === 'Furniture').length,
      inStock: stats.inStock,
      lowStock: stats.lowStock,
      outOfStock: stats.outOfStock,
    };
  }, [stats]);

  const filteredItems = useMemo(() => {
    let result = [...mockItems];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (i) => i.name.toLowerCase().includes(query) || i.sku.toLowerCase().includes(query)
      );
    }

    if (activeFilter === 'inStock') {
      result = result.filter((i) => i.currentStock > i.lowStockThreshold);
    } else if (activeFilter === 'lowStock') {
      result = result.filter((i) => i.currentStock <= i.lowStockThreshold && i.currentStock > 0);
    } else if (activeFilter === 'outOfStock') {
      result = result.filter((i) => i.currentStock === 0);
    } else if (activeFilter !== 'all') {
      result = result.filter((i) => i.category.toLowerCase() === activeFilter.toLowerCase());
    }

    result.sort((a, b) => {
      if (a.currentStock === 0 && b.currentStock !== 0) return -1;
      if (b.currentStock === 0 && a.currentStock !== 0) return 1;
      if (a.currentStock <= a.lowStockThreshold && b.currentStock > b.lowStockThreshold) return -1;
      if (b.currentStock <= b.lowStockThreshold && a.currentStock > a.lowStockThreshold) return 1;
      return a.name.localeCompare(b.name);
    });

    return result;
  }, [searchQuery, activeFilter]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  const handleStockAction = (quantity: number, reason: string, remarks: string) => {
    console.log('Stock Action:', {
      type: stockSheet.type,
      item: stockSheet.item,
      quantity,
      reason,
      remarks,
    });
  };

  const handleAddNewItem = () => {
    navigation.navigate('Items');
  };

  const renderHeader = () => (
    <View>
      <View style={styles.pageTitleSection}>
        <Text style={styles.pageTitle}>Stock</Text>
        <Text style={styles.pageSubtitle}>Manage inventory and stock levels</Text>
      </View>

      <BigStatsCard
        totalValue={stats.totalValue}
        totalItems={stats.totalItems}
        lowStock={stats.lowStock}
        outOfStock={stats.outOfStock}
        shouldAnimate={animationKey > 0}
      />

      <QuickActions
        onAddItem={handleAddNewItem}
        onStockIn={() => setStockSheet({ visible: true, type: 'in' })}
        onStockOut={() => setStockSheet({ visible: true, type: 'out' })}
        shouldAnimate={animationKey > 0}
      />

      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search by name or SKU..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <StatusFilters
        activeFilter={activeFilter}
        counts={filterCounts}
        onFilterChange={setActiveFilter}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Stock Items</Text>
        <TouchableOpacity>
          <Text style={styles.viewAllBtn}>View All</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <Header onSearchPress={handleSearchPress} onNotificationPress={handleNotificationPress} />

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <StockItemCard
            item={item}
            onPress={() => navigation.navigate('ItemDetails', { itemId: item.id })}
            onQuickAction={(type) => setStockSheet({ visible: true, type, item })}
            index={index}
            animationKey={animationKey}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<EmptyState onAction={handleAddNewItem} shouldAnimate={animationKey > 0} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4F46E5']}
            tintColor="#4F46E5"
          />
        }
      />

      <AnimatedFAB 
        onPress={handleAddNewItem} 
        bottom={insets.bottom + 80}
        shouldAnimate={animationKey > 0}
      />

      <StockActionSheet
        visible={stockSheet.visible}
        type={stockSheet.type}
        preSelectedItem={stockSheet.item}
        onClose={() => setStockSheet({ ...stockSheet, visible: false })}
        onSubmit={handleStockAction}
        onAddNewItem={handleAddNewItem}
      />
    </View>
  );
}

// ============ STYLES ============
// (All styles remain the same as before)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  listContent: {
    padding: 16,
    paddingBottom: 120,
  },
  pageTitleSection: {
    marginBottom: 20,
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
  bigStatsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  mainAmountSection: {
    alignItems: 'center',
    paddingBottom: 16,
  },
  mainAmountLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 4,
  },
  mainAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -1,
  },
  itemCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 12,
    gap: 6,
  },
  itemCountText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4F46E5',
  },
  statsDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 16,
  },
  subStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  subStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  subStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  subStatAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
  subStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#F3F4F6',
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 10,
  },
  quickActionBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  searchSection: {
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1F2937',
  },
  filtersScrollContent: {
    paddingBottom: 8,
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  filterTabLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  filterTabBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  filterTabCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  viewAllBtn: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4F46E5',
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  itemAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemSku: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 6,
  },
  itemCategory: {
    fontSize: 12,
    color: '#6B7280',
  },
  itemUnit: {
    fontSize: 12,
    color: '#6B7280',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  stockSection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  stockLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  stockValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  stockValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  stockUnitText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  valueSection: {
    alignItems: 'flex-end',
  },
  valueLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  valueAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  progressSection: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  primaryActionBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  primaryActionBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  itemSelectionContainer: {
    maxHeight: 500,
  },
  sheetSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  sheetSearchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1F2937',
  },
  addNewItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  addNewItemIcon: {
    marginRight: 12,
  },
  addNewItemText: {
    flex: 1,
  },
  addNewItemLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#4F46E5',
    marginBottom: 2,
  },
  addNewItemDesc: {
    fontSize: 12,
    color: '#6366F1',
  },
  itemListTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  itemSelectionList: {
    maxHeight: 300,
  },
  selectionItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectionItemAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionItemAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  selectionItemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  selectionItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 3,
  },
  selectionItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectionItemSku: {
    fontSize: 12,
    color: '#6B7280',
  },
  selectionItemStock: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptySelection: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptySelectionText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  emptyBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  sheetHeaderIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  sheetSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentStockInfo: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  currentStockItem: {
    flex: 1,
    alignItems: 'center',
  },
  currentStockLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
  },
  currentStockValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  currentStockDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 14,
  },
  inputSection: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  qtyBtn: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  qtyInput: {
    flex: 1,
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    paddingVertical: 10,
  },
  reasonsContainer: {
    gap: 8,
  },
  reasonChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  reasonChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#374151',
  },
  remarksInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 90,
    textAlignVertical: 'top',
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});