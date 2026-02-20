// ─── navigation/AppNavigator.tsx ─────────────────────────────────────

import React from 'react';
import {
  createNativeStackNavigator,
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import {
  createBottomTabNavigator,
  BottomTabBarProps,
} from '@react-navigation/bottom-tabs';

// Auth Screens
import SplashScreen from '../screens/auth/SplashScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegistrationScreen from '../screens/auth/RegistrationScreen';
import BusinessSetupScreen from '../screens/auth/BusinessSetupScreen';

// Main Screens
import DashboardScreen from '../screens/DashboardScreen';
import SalesScreen from '../screens/SalesScreen';
import InvoiceDetailsScreen from '../screens/InvoiceDetailsScreen';
import NewInvoiceScreen from '../screens/NewInvoiceScreen';
import PurchaseEntryScreen from '../screens/PurchaseEntryScreen';
import ItemsScreen from '../screens/ItemsScreen';
import PartiesScreen from '../screens/PartiesScreen';
// ✅ UPDATED: Stock screens (separated)
import StockListScreen from '../screens/StockListScreen';
import StockDetailScreen from '../screens/StockDetailScreen';
import ReportsScreen from '../screens/ReportsScreen';
import EWayBillScreen from '../screens/EWayBillScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ItemDetailsScreen from '../screens/ItemDetailsScreen';
import PurchaseListScreen from '../screens/PurchaseListScreen';
import SalesListScreen from '../screens/SalesListScreen';
import AddItemScreen from '../screens/AddItemScreen';
import SearchScreen from '../screens/SearchScreen';

// ✅ Quotation Screens
import QuotationListScreen from '../screens/QuotationListScreen';
import QuotationDetailsScreen from '../screens/QuotationDetailsScreen';
import NewQuotationScreen from '../screens/NewQuotationScreen';

// ✅ NEW: Invoice List For Quotation Screen (Create Quotation from Invoice)
import InvoiceListForQuotation from '../screens/InvoiceListForQuotation';

// ✅ Notification Screen
import NotificationScreen from '../screens/NotificationScreen';

import { BottomNavigation } from '../components/common/BottomNavigation';
import type { RootStackParamList, MainTabParamList } from '../types/navigation';
import { colors } from '../theme/colors';
import { useAuth } from '../components/context/AuthContext';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// ======================================================
// CUSTOM TAB BAR
// ======================================================
const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const activeRouteName = state.routeNames[state.index];

  const handleTabPress = (key: string) => {
    if (key === activeRouteName) return;

    const parentNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

    switch (key) {
      case 'Dashboard':
      case 'Sales':
      case 'Reports':
        navigation.navigate(key as keyof MainTabParamList);
        break;

      // ✅ UPDATED: Navigate to StockList instead of Stock
      case 'Stock':
        parentNav?.navigate('StockList');
        break;

      case 'PurchaseEntry':
        parentNav?.navigate('PurchaseEntry');
        break;

      case 'Items':
        parentNav?.navigate('Items');
        break;

      case 'Parties':
        parentNav?.navigate('Parties');
        break;

      case 'Settings':
        parentNav?.navigate('Settings');
        break;

      case 'EWayBill':
        parentNav?.navigate('EWayBill');
        break;
    }
  };

  const handleActionPress = (actionKey: string) => {
    const parentNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

    switch (actionKey) {
      case 'new_invoice':
        parentNav?.navigate('NewInvoice');
        break;

      case 'new_purchase':
        parentNav?.navigate('PurchaseEntry');
        break;

      case 'add_item':
        parentNav?.navigate('AddItem');
        break;

      case 'parties':
        parentNav?.navigate('Parties');
        break;

      case 'settings':
        parentNav?.navigate('Settings');
        break;

      case 'eway_bill':
        parentNav?.navigate('EWayBill');
        break;

      case 'reports':
        navigation.navigate('Reports');
        break;

      // ✅ Quotation actions
      case 'new_quotation':
        parentNav?.navigate('NewQuotation');
        break;

      case 'quotations':
        parentNav?.navigate('QuotationList');
        break;

      // ✅ NEW: Create Quotation from Invoice action
      case 'quotation_from_invoice':
        parentNav?.navigate('InvoiceListForQuotation');
        break;
    }
  };

  return (
    <BottomNavigation
      activeTab={activeRouteName}
      onTabPress={handleTabPress}
      onActionPress={handleActionPress}
    />
  );
};

// ======================================================
// TABS
// ======================================================
const MainTabs = () => (
  <Tab.Navigator
    screenOptions={{ headerShown: false }}
    tabBar={(props) => <CustomTabBar {...props} />}
  >
    <Tab.Screen name="Dashboard" component={DashboardScreen} />
    <Tab.Screen name="Sales" component={SalesScreen} />
    {/* ✅ UPDATED: Stock tab now points to StockList */}
    <Tab.Screen 
      name="Stock" 
      component={StockListScreen}
      listeners={({ navigation }) => ({
        tabPress: (e) => {
          e.preventDefault();
          const parentNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
          parentNav?.navigate('StockList');
        },
      })}
    />
    <Tab.Screen name="Reports" component={ReportsScreen} />
  </Tab.Navigator>
);

// ======================================================
// AUTH STACK
// ======================================================
const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Registration" component={RegistrationScreen} />
  </Stack.Navigator>
);

// ======================================================
// ONBOARDING
// ======================================================
const OnboardingStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="BusinessSetup" component={BusinessSetupScreen} />
  </Stack.Navigator>
);

// ======================================================
// MAIN STACK
// ======================================================
const MainStack = () => (
  <Stack.Navigator 
    screenOptions={{ 
      headerShown: false,
      animation: 'slide_from_right',
    }}
  >
    {/* ✅ Main Tabs - This is the initial route */}
    <Stack.Screen 
      name="Main" 
      component={MainTabs} 
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* Invoice Screens */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="NewInvoice" 
      component={NewInvoiceScreen}
      options={{ presentation: 'modal' }}
    />
    <Stack.Screen 
      name="InvoiceDetails" 
      component={InvoiceDetailsScreen} 
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* Purchase Screens */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="PurchaseEntry" 
      component={PurchaseEntryScreen}
      options={{ presentation: 'modal' }}
    />
    <Stack.Screen 
      name="PurchaseList" 
      component={PurchaseListScreen} 
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* Sales Screens */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="SalesList" 
      component={SalesListScreen} 
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* ✅ Stock Screens (NEW: Separated List & Detail) */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="StockList" 
      component={StockListScreen}
      options={{ 
        animation: 'slide_from_right',
      }}
    />
    <Stack.Screen 
      name="StockDetail" 
      component={StockDetailScreen}
      options={{ 
        animation: 'slide_from_bottom',
        presentation: 'card',
      }}
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* Item Screens */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="Items" 
      component={ItemsScreen} 
    />
    <Stack.Screen 
      name="ItemDetails" 
      component={ItemDetailsScreen} 
    />
    <Stack.Screen 
      name="AddItem" 
      component={AddItemScreen}
      options={{ 
        presentation: 'modal',
      }}
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* Party & Settings */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="Parties" 
      component={PartiesScreen} 
    />
    <Stack.Screen 
      name="Settings" 
      component={SettingsScreen} 
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* Other Screens */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="EWayBill" 
      component={EWayBillScreen} 
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* ✅ Quotation Screens */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="QuotationList" 
      component={QuotationListScreen} 
    />
    <Stack.Screen 
      name="QuotationDetails" 
      component={QuotationDetailsScreen}
      options={{ 
        animation: 'slide_from_right',
      }}
    />
    <Stack.Screen 
      name="NewQuotation" 
      component={NewQuotationScreen}
      options={{ presentation: 'modal' }}
    />

    {/* ✅ NEW: Invoice List For Quotation (Create Quotation from Invoice) */}
    <Stack.Screen 
      name="InvoiceListForQuotation" 
      component={InvoiceListForQuotation}
      options={{ 
        animation: 'slide_from_right',
      }}
    />

    {/* ═══════════════════════════════════════════════════════════ */}
    {/* ✅ Notification Screen */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="Notifications" 
      component={NotificationScreen}
      options={{ 
        animation: 'slide_from_right',
      }}
    />
    
    {/* ═══════════════════════════════════════════════════════════ */}
    {/* Search Screen */}
    {/* ═══════════════════════════════════════════════════════════ */}
    <Stack.Screen 
      name="Search" 
      component={SearchScreen}
      options={{ animation: 'slide_from_right' }}
    />
  </Stack.Navigator>
);

// ======================================================
// ROOT NAVIGATOR
// ======================================================
export const AppNavigator = () => {
  const { isLoading, isLoggedIn, isFirstLogin } = useAuth();

  if (isLoading) return <SplashScreen />;
  if (!isLoggedIn) return <AuthStack />;
  if (isFirstLogin) return <OnboardingStack />;

  return <MainStack />;
};

export default AppNavigator;