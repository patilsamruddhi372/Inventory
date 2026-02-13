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

// ✅ FIXED HERE (default import)
import PurchaseEntryScreen from '../screens/PurchaseEntryScreen';

import ItemsScreen from '../screens/ItemsScreen';
import PartiesScreen from '../screens/PartiesScreen';
import StockScreen from '../screens/StockScreen';
import ReportsScreen from '../screens/ReportsScreen';
import EWayBillScreen from '../screens/EWayBillScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ItemDetailsScreen from '../screens/ItemDetailsScreen';
import PurchaseListScreen from '../screens/PurchaseListScreen';
import SalesListScreen from '../screens/SalesListScreen';

import { BottomNavigation } from '../components/common/BottomNavigation';

import type {
  RootStackParamList,
  MainTabParamList,
} from '../types/navigation';

import { colors } from '../theme/colors';

import { useAuth } from '../components/context/AuthContext';

const Stack = createNativeStackNavigator<RootStackParamList>();

const Tab = createBottomTabNavigator<MainTabParamList>();

// ======================================================
// CUSTOM TAB BAR
// ======================================================

const CustomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation,
}) => {

  const activeRouteName =
    state.routeNames[state.index];

  const handleTabPress = (key: string) => {

    if (key === activeRouteName) return;

    const parentNav =
      navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

    switch (key) {

      case 'Dashboard':
      case 'Sales':
      case 'Stock':
      case 'Reports':
        navigation.navigate(key as keyof MainTabParamList);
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

    const parentNav =
      navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

    switch (actionKey) {

      case 'new_invoice':
        parentNav?.navigate('NewInvoice');
        break;

      case 'new_purchase':
        parentNav?.navigate('PurchaseEntry');
        break;

      case 'add_item':
        navigation.navigate('Stock');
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

    <Tab.Screen
      name="Dashboard"
      component={DashboardScreen}
    />

    <Tab.Screen
      name="Sales"
      component={SalesScreen}
    />

    <Tab.Screen
      name="Stock"
      component={StockScreen}
    />

    <Tab.Screen
      name="Reports"
      component={ReportsScreen}
    />

  </Tab.Navigator>

);

// ======================================================
// AUTH STACK
// ======================================================

const AuthStack = () => (

  <Stack.Navigator screenOptions={{ headerShown: false }}>

    <Stack.Screen
      name="Login"
      component={LoginScreen}
    />

    <Stack.Screen
      name="Registration"
      component={RegistrationScreen}
    />

  </Stack.Navigator>

);

// ======================================================
// ONBOARDING
// ======================================================

const OnboardingStack = () => (

  <Stack.Navigator screenOptions={{ headerShown: false }}>

    <Stack.Screen
      name="BusinessSetup"
      component={BusinessSetupScreen}
    />

  </Stack.Navigator>

);

// ======================================================
// MAIN STACK
// ======================================================

const MainStack = () => (

  <Stack.Navigator screenOptions={{ headerShown: false }}>

    <Stack.Screen
      name="Main"
      component={MainTabs}
    />

    <Stack.Screen
      name="NewInvoice"
      component={NewInvoiceScreen}
    />

    <Stack.Screen
      name="InvoiceDetails"
      component={InvoiceDetailsScreen}
    />

    <Stack.Screen
      name="PurchaseEntry"
      component={PurchaseEntryScreen}
    />

    <Stack.Screen
      name="Items"
      component={ItemsScreen}
    />

    <Stack.Screen
      name="ItemDetails"
      component={ItemDetailsScreen}
    />

    <Stack.Screen
      name="Parties"
      component={PartiesScreen}
    />

    <Stack.Screen
      name="Settings"
      component={SettingsScreen}
    />

    <Stack.Screen
      name="EWayBill"
      component={EWayBillScreen}
    />

    <Stack.Screen
      name="PurchaseList"
      component={PurchaseListScreen}
    />

    <Stack.Screen
      name="SalesList"
      component={SalesListScreen}
    />

  </Stack.Navigator>

);

// ======================================================
// ROOT NAVIGATOR
// ======================================================

export const AppNavigator = () => {

  const {
    isLoading,
    isLoggedIn,
    isFirstLogin,
  } = useAuth();

  if (isLoading)
    return <SplashScreen />;

  if (!isLoggedIn)
    return <AuthStack />;

  if (isFirstLogin)
    return <OnboardingStack />;

  return <MainStack />;
};

export default AppNavigator;
