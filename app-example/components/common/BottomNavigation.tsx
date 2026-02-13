import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Text,
  Dimensions,
  Modal,
  Pressable,
  Animated,
  Easing,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Icon } from './Icons';
import { colors } from '../../theme/colors';
import { spacing, shadows, borderRadius } from '../../theme/spacing';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface NavItem {
  key: string;
  label: string;
  icon: string;
  activeIcon: string;
}

interface QuickAction {
  key: string;
  label: string;
  icon: string;
  color: string;
  route?: string;
  params?: Record<string, any>;
  badge?: 'New' | 'Pro' | 'Hot' | 'Beta';
  navigateTo?: string;
}

interface BottomNavigationProps {
  activeTab: string;
  onTabPress: (key: string) => void;
  onActionPress?: (actionKey: string) => void;
  actions?: QuickAction[];
  onFabPress?: () => void;
  hideFab?: boolean;
}

const navItems: NavItem[] = [
  { key: 'Dashboard', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'Sales', label: 'Sales', icon: 'file-document-outline', activeIcon: 'file-document' },
  { key: 'Stock', label: 'Stock', icon: 'package-variant', activeIcon: 'package-variant-closed' },
  { key: 'Reports', label: 'Reports', icon: 'chart-bar', activeIcon: 'chart-bar' },
];

const defaultActions: QuickAction[] = [
  // Sales Actions
  { 
    key: 'new_invoice', 
    label: 'New Invoice', 
    icon: 'file-document-outline', 
    color: '#4F46E5', 
    route: 'NewInvoice', 
    params: {},
    navigateTo: 'Sales' 
  },
  { 
    key: 'new_purchase', 
    label: 'New Purchase', 
    icon: 'cart-outline', 
    color: '#10B981', 
    route: 'PurchaseEntry', 
    params: {},
    navigateTo: 'PurchaseEntry' 
  },
  
  // Stock Actions
  { 
    key: 'add_item', 
    label: 'Add Item', 
    icon: 'package-variant-plus', 
    color: '#8B5CF6', 
    route: 'Stock', 
    params: { openAddItem: true }, 
    badge: 'Hot',
    navigateTo: 'Stock' 
  },
  { 
    key: 'stock_adjust', 
    label: 'Stock Adjust', 
    icon: 'tune-variant', 
    color: '#FF6B6B', 
    route: 'Stock', 
    params: {},
    navigateTo: 'Stock' 
  },
  { 
    key: 'stock_transfer', 
    label: 'Stock Transfer', 
    icon: 'swap-horizontal', 
    color: '#4ECDC4', 
    route: 'Stock', 
    params: {}, 
    badge: 'New',
    navigateTo: 'Stock' 
  },
  { 
    key: 'low_stock', 
    label: 'Low Stock', 
    icon: 'alert-circle-outline', 
    color: '#FF6347', 
    route: 'Stock', 
    params: {}, 
    badge: 'Beta',
    navigateTo: 'Stock' 
  },
  { 
    key: 'inventory', 
    label: 'Inventory', 
    icon: 'warehouse', 
    color: '#9B59B6', 
    route: 'Stock', 
    params: { openInventory: true },
    navigateTo: 'Stock' 
  },
  { 
    key: 'barcode_scan', 
    label: 'Scan Barcode', 
    icon: 'barcode-scan', 
    color: '#3498DB', 
    route: 'Stock', 
    params: { openBarcodeScanner: true },
    navigateTo: 'Stock' 
  },
  { 
    key: 'stock_report', 
    label: 'Stock Report', 
    icon: 'clipboard-text-clock-outline', 
    color: '#E67E22', 
    route: 'Reports', 
    params: { openStockReport: true },
    navigateTo: 'Reports' 
  },
  
  // Finance Actions
  { 
    key: 'payment_in', 
    label: 'Payment In', 
    icon: 'cash-plus', 
    color: '#22C55E', 
    route: 'Sales', 
    params: { openPaymentIn: true },
    navigateTo: 'Sales' 
  },
  { 
    key: 'payment_out', 
    label: 'Payment Out', 
    icon: 'cash-minus', 
    color: '#EF4444', 
    route: 'Sales', 
    params: { openPaymentOut: true },
    navigateTo: 'Sales' 
  },
  
  // Other Actions
  { 
    key: 'parties', 
    label: 'Parties', 
    icon: 'account-group-outline', 
    color: '#EC4899', 
    route: 'Parties',
    navigateTo: 'Parties' 
  },
  { 
    key: 'eway_bill', 
    label: 'E-Way Bill', 
    icon: 'truck-delivery-outline', 
    color: '#F59E0B', 
    route: 'EWayBill',
    navigateTo: 'EWayBill' 
  },
  { 
    key: 'reports', 
    label: 'Reports', 
    icon: 'chart-box-outline', 
    color: '#6366F1', 
    route: 'Reports',
    navigateTo: 'Reports' 
  },
  { 
    key: 'settings', 
    label: 'Settings', 
    icon: 'cog-outline', 
    color: '#64748B', 
    route: 'Settings',
    navigateTo: 'Settings' 
  },
];

const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 85 : 65;
const FAB_SIZE = 56;

const hexToRgba = (hex: string, alpha = 0.15) => {
  const h = hex.replace('#', '');
  const bigint = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const TabItem: React.FC<{
  item: NavItem;
  isActive: boolean;
  onPress: () => void;
}> = ({ item, isActive, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity 
      style={styles.tabItem} 
      onPress={onPress} 
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      activeOpacity={0.7}
    >
      <Animated.View style={[styles.iconContainer, isActive && styles.iconContainerActive, { transform: [{ scale }] }]}>
        <Icon
          name={isActive ? item.activeIcon : item.icon}
          size={24}
          color={isActive ? colors.primary : colors.textSecondary}
        />
      </Animated.View>
      <Text style={[styles.label, isActive && styles.labelActive]}>{item.label}</Text>
      {isActive && <View style={styles.indicator} />}
    </TouchableOpacity>
  );
};

const ActionTile: React.FC<{
  action: QuickAction;
  onPress: () => void;
}> = ({ action, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={[styles.actionTile, { transform: [{ scale }] }]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        activeOpacity={0.9}
        style={styles.actionTileInner}
      >
        {action.badge && (
          <View style={[styles.badgePill, { backgroundColor: hexToRgba(action.color, 0.15), borderColor: action.color }]}>
            <Text style={[styles.badgePillText, { color: action.color }]}>{action.badge}</Text>
          </View>
        )}
        <View style={[styles.actionIconBg, { backgroundColor: hexToRgba(action.color, 0.12), borderColor: hexToRgba(action.color, 0.25) }]}>
          <View style={[styles.actionIconCircle, { backgroundColor: action.color }]}>
            <Icon name={action.icon} size={20} color={colors.textInverse} />
          </View>
        </View>
        <Text numberOfLines={2} style={styles.actionLabel}>{action.label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ActionSheet: React.FC<{
  visible: boolean;
  actions: QuickAction[];
  onClose: () => void;
  onAction: (a: QuickAction) => void;
  title?: string;
  subtitle?: string;
}> = ({ visible, actions, onClose, onAction, title = 'Quick Actions', subtitle = 'Choose an action to continue' }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, damping: 14, stiffness: 120, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 150, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 40, duration: 150, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  // Split actions into sections for better organization
  const salesActions = actions.filter(a => ['new_invoice', 'new_purchase'].includes(a.key));
  const stockActions = actions.filter(a => ['add_item', 'stock_adjust', 'stock_transfer', 'low_stock', 'inventory', 'barcode_scan', 'stock_report'].includes(a.key));
  const financeActions = actions.filter(a => ['payment_in', 'payment_out'].includes(a.key));
  const otherActions = actions.filter(a => ['parties', 'eway_bill', 'reports', 'settings'].includes(a.key));

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <Animated.View style={[styles.sheet, { opacity, transform: [{ translateY }] }]}>
        <View style={styles.sheetHandle} />
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Text style={styles.sheetSubtitle}>{subtitle}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.sheetCloseBtn} activeOpacity={0.7}>
            <Icon name="close" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Sales Section */}
          {salesActions.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Sales & Purchase</Text>
              <View style={styles.actionsGrid}>
                {salesActions.map((a) => (
                  <ActionTile key={a.key} action={a} onPress={() => onAction(a)} />
                ))}
              </View>
            </>
          )}

          {/* Stock Section */}
          {stockActions.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Stock Management</Text>
              <View style={styles.actionsGrid}>
                {stockActions.map((a) => (
                  <ActionTile key={a.key} action={a} onPress={() => onAction(a)} />
                ))}
              </View>
            </>
          )}

          {/* Finance Section */}
          {financeActions.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Finance</Text>
              <View style={styles.actionsGrid}>
                {financeActions.map((a) => (
                  <ActionTile key={a.key} action={a} onPress={() => onAction(a)} />
                ))}
              </View>
            </>
          )}

          {/* Others Section */}
          {otherActions.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Others</Text>
              <View style={styles.actionsGrid}>
                {otherActions.map((a) => (
                  <ActionTile key={a.key} action={a} onPress={() => onAction(a)} />
                ))}
              </View>
            </>
          )}
        </ScrollView>

        <View style={styles.sheetFooter}>
          <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={styles.dismissBtn}>
            <Text style={styles.dismissText}>Close</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
};

// Enhanced FAB Component
const FABButton: React.FC<{ 
  onPress: () => void; 
  isActive: boolean;
  hidden?: boolean;
}> = ({ onPress, isActive, hidden }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  // Pulse animation
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseScale, {
          toValue: 1.3,
          duration: 1500,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(pulseScale, {
          toValue: 1,
          duration: 1500,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Rotation animation when active
  useEffect(() => {
    Animated.timing(rotate, {
      toValue: isActive ? 1 : 0,
      duration: 200,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();
  }, [isActive]);

  // Hide/show animation
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: hidden ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [hidden]);

  const onPressIn = () => {
    Animated.spring(scale, { 
      toValue: 0.9, 
      speed: 100,
      useNativeDriver: true 
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, { 
      toValue: 1, 
      friction: 4,
      tension: 40,
      useNativeDriver: true 
    }).start();
  };

  const rotateInterpolate = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  if (hidden) return null;

  return (
    <>
      {/* Pulse Background */}
      <Animated.View 
        style={[
          styles.fabPulse,
          {
            transform: [{ scale: pulseScale }],
            opacity: opacity.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.15],
            }),
          },
        ]}
      />
      
      {/* Main FAB Button */}
      <Animated.View
        style={[
          styles.fab,
          {
            transform: [{ scale }],
            opacity,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.fabTouchable}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          activeOpacity={0.9}
        >
          <View style={styles.fabInner}>
            <View style={styles.fabGradient}>
              <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
                <Icon name="plus" size={28} color={colors.textInverse} />
              </Animated.View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </>
  );
};

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onTabPress,
  onActionPress,
  actions,
  onFabPress,
  hideFab = false,
}) => {
  const navigation = useNavigation<any>();
  const [showActions, setShowActions] = useState(false);
  const [lastActiveTab, setLastActiveTab] = useState(activeTab);

  // Store the last active tab when FAB is opened
  useEffect(() => {
    if (showActions) {
      setLastActiveTab(activeTab);
    }
  }, [showActions]);

  const finalActions = useMemo(() => actions || defaultActions, [actions]);

  const openActions = () => {
    if (onFabPress) {
      onFabPress();
    } else {
      setShowActions(true);
    }
  };
  
  const closeActions = () => setShowActions(false);

  const handleActionPress = (action: QuickAction) => {
    closeActions();
    
    // If custom handler provided, use it
    if (onActionPress) {
      onActionPress(action.key);
      return;
    }
    
    // Otherwise use default navigation with slide animation
    try {
      // Get the parent navigator if exists
      const parentNav = navigation.getParent?.() || navigation;
      
      // Navigate with proper animation and params
      if (action.route) {
        console.log('Navigating to:', action.route, 'with params:', action.params);
        console.log('Current active tab:', activeTab);
        console.log('Last active tab:', lastActiveTab);
        
        // Determine target tab based on navigateTo
        const targetTab = action.navigateTo || lastActiveTab;
        
        // Special handling for different routes
        if (action.route === 'StockAdjustment') {
          // Navigate to Stock Adjustment screen
          parentNav.navigate('StockAdjustment', action.params || {});
          // Don't change tab, stay on current/FAB context
        } else if (action.route === 'StockTransfer') {
          // Navigate to Stock Transfer screen
          parentNav.navigate('StockTransfer', action.params || {});
          // Don't change tab, stay on current/FAB context
        } else if (action.route === 'LowStock') {
          // Navigate to Low Stock screen
          parentNav.navigate('LowStock', action.params || {});
          // Don't change tab, stay on current/FAB context
        } else if (action.route === 'Stock') {
          // Navigate to Stock screen with params
          parentNav.navigate('Stock', action.params || {});
          // Update tab to Stock
          if (targetTab === 'Stock') {
            onTabPress('Stock');
          }
        } else if (action.route === 'Sales') {
          // Navigate to Sales screen with params
          parentNav.navigate('Sales', action.params || {});
          // Update tab to Sales
          if (targetTab === 'Sales') {
            onTabPress('Sales');
          }
        } else if (action.route === 'Reports') {
          // Navigate to Reports screen with params
          parentNav.navigate('Reports', action.params || {});
          // Update tab to Reports
          if (targetTab === 'Reports') {
            onTabPress('Reports');
          }
        } else if (['NewInvoice', 'PurchaseEntry'].includes(action.route)) {
          // Direct navigation for forms - keep current tab
          parentNav.navigate(action.route as never, (action.params || {}) as never);
          // Don't change tab
        } else if (['Parties', 'EWayBill', 'Settings'].includes(action.route)) {
          // Direct navigation for other screens - keep current tab
          parentNav.navigate(action.route as never, (action.params || {}) as never);
          // Don't change tab
        } else {
          // Default navigation - keep current tab
          parentNav.navigate(action.route as never, (action.params || {}) as never);
        }
      }
    } catch (error) {
      console.log('Navigation error:', error);
      // Fallback - try to navigate to tab if route navigation fails
      if (action.navigateTo && ['Dashboard', 'Sales', 'Stock', 'Reports'].includes(action.navigateTo)) {
        onTabPress(action.navigateTo);
      }
    }
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.notchContainer}>
        <View style={styles.notch} />
      </View>

      <View style={styles.container}>
        {navItems.slice(0, 2).map((item) => (
          <TabItem
            key={item.key}
            item={item}
            isActive={activeTab === item.key}
            onPress={() => onTabPress(item.key)}
          />
        ))}

        <View style={styles.fabSpace} />

        {navItems.slice(2).map((item) => (
          <TabItem
            key={item.key}
            item={item}
            isActive={activeTab === item.key}
            onPress={() => onTabPress(item.key)}
          />
        ))}
      </View>

      {/* Enhanced FAB Button */}
      {!hideFab && (
        <FABButton 
          onPress={openActions} 
          isActive={showActions}
          hidden={hideFab}
        />
      )}

      <ActionSheet
        visible={showActions}
        actions={finalActions}
        onClose={closeActions}
        onAction={handleActionPress}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { 
    position: 'absolute', 
    bottom: 0, 
    left: 0, 
    right: 0 
  },
  notchContainer: { 
    position: 'absolute', 
    top: -15, 
    left: 0, 
    right: 0, 
    alignItems: 'center', 
    zIndex: 1 
  },
  notch: {
    width: 75, 
    height: 32, 
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: 40, 
    borderTopRightRadius: 40,
  },
  container: {
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-around',
    height: TAB_BAR_HEIGHT, 
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl, 
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: Platform.OS === 'ios' ? 20 : 5, 
    paddingTop: 5, 
    ...shadows.lg,
    borderTopWidth: 1, 
    borderLeftWidth: 1, 
    borderRightWidth: 1, 
    borderColor: colors.border,
  },
  tabItem: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    paddingVertical: spacing.sm 
  },
  iconContainer: {
    width: 50, 
    height: 32, 
    alignItems: 'center', 
    justifyContent: 'center',
    borderRadius: borderRadius.lg, 
    marginBottom: spacing.xs,
  },
  iconContainerActive: { 
    backgroundColor: `${colors.primary}15` 
  },
  label: { 
    fontSize: 11, 
    fontWeight: '500', 
    color: colors.textSecondary, 
    marginTop: 2 
  },
  labelActive: { 
    color: colors.primary, 
    fontWeight: '600' 
  },
  indicator: {
    position: 'absolute', 
    bottom: Platform.OS === 'ios' ? 8 : 4,
    width: 5, 
    height: 5, 
    borderRadius: 2.5, 
    backgroundColor: colors.primary,
  },
  fabSpace: { 
    width: FAB_SIZE + 20 
  },
  
  // FAB Styles
  fabPulse: {
    position: 'absolute',
    top: -28,
    left: SCREEN_WIDTH / 2 - FAB_SIZE / 2,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.primary,
    zIndex: 9,
  },
  fab: {
    position: 'absolute', 
    top: -28, 
    left: SCREEN_WIDTH / 2 - FAB_SIZE / 2,
    width: FAB_SIZE, 
    height: FAB_SIZE, 
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center', 
    justifyContent: 'center', 
    zIndex: 10,
  },
  fabTouchable: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.xl,
    borderWidth: 4, 
    borderColor: colors.cardBackground,
  },
  fabInner: {
    width: FAB_SIZE - 8, 
    height: FAB_SIZE - 8, 
    borderRadius: (FAB_SIZE - 8) / 2,
    alignItems: 'center', 
    justifyContent: 'center',
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: (FAB_SIZE - 8) / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },

  // Sheet Styles
  backdrop: { 
    flex: 1, 
    backgroundColor: 'rgba(17, 24, 39, 0.35)' 
  },
  sheet: {
    position: 'absolute', 
    left: 12, 
    right: 12, 
    bottom: TAB_BAR_HEIGHT + 14,
    backgroundColor: colors.cardBackground, 
    borderRadius: 20, 
    padding: 16,
    paddingBottom: 8,
    maxHeight: '70%',
    ...shadows.xl, 
    borderWidth: 1, 
    borderColor: colors.border,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    marginBottom: 12, 
    paddingHorizontal: 2 
  },
  sheetTitle: { 
    fontSize: 17, 
    fontWeight: '800', 
    color: colors.textPrimary 
  },
  sheetSubtitle: { 
    fontSize: 13, 
    fontWeight: '600', 
    color: colors.textSecondary, 
    marginTop: 2 
  },
  sheetCloseBtn: {
    width: 34, 
    height: 34, 
    borderRadius: 17, 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor: colors.surfaceLight,
  },
  scrollView: {
    maxHeight: 400,
  },
  scrollContent: {
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  actionsGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    marginHorizontal: -4,
    marginBottom: 4,
  },
  actionTile: { 
    width: (SCREEN_WIDTH - 24 - 32) / 3, 
    padding: 4,
  },
  actionTileInner: {
    alignItems: 'center', 
    backgroundColor: colors.background, 
    borderRadius: 16, 
    paddingVertical: 10, 
    paddingHorizontal: 6,
    borderWidth: 1, 
    borderColor: colors.border, 
    ...shadows.sm,
  },
  actionIconBg: {
    width: 56, 
    height: 56, 
    borderRadius: 14, 
    alignItems: 'center', 
    justifyContent: 'center',
    marginBottom: 8, 
    borderWidth: 1,
  },
  actionIconCircle: { 
    width: 42, 
    height: 42, 
    borderRadius: 11, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  actionLabel: { 
    fontSize: 11, 
    fontWeight: '700', 
    color: colors.textPrimary, 
    textAlign: 'center',
    lineHeight: 14,
  },
  sheetFooter: { 
    paddingTop: 12,
    paddingBottom: 8, 
    alignItems: 'center' 
  },
  dismissBtn: {
    paddingHorizontal: 24, 
    paddingVertical: 10, 
    borderRadius: 12,
    backgroundColor: colors.surfaceLight,
  },
  dismissText: { 
    fontSize: 13, 
    fontWeight: '700', 
    color: colors.textSecondary 
  },
  badgePill: {
    position: 'absolute', 
    top: -4, 
    right: -4, 
    paddingHorizontal: 5, 
    paddingVertical: 2,
    borderRadius: 8, 
    borderWidth: 1,
    zIndex: 1,
  },
  badgePillText: { 
    fontSize: 9, 
    fontWeight: '800' 
  },
});

export default BottomNavigation;