// app-example/components/common/Header.tsx

import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Platform,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { useGlobalSearchManager } from '../search/GlobalSearchManager';

interface HeaderAction {
  icon: string;
  onPress: () => void;
}

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  onSearchPress?: () => void;
  onNotificationPress?: () => void;
  notificationCount?: number;
  showSettingsIcon?: boolean;
  onSettingsPress?: () => void;
  rightActions?: HeaderAction[] | React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBackButton = false,
  onBackPress,
  onSearchPress,
  onNotificationPress,
  notificationCount = 0,
  showSettingsIcon = true,
  onSettingsPress,
  rightActions,
}) => {
  const navigation = useNavigation();
  const { currentBusiness, isOnline } = useAuth();
  const insets = useSafeAreaInsets();
  
  // ⭐ Add try-catch and detailed logging
  let openSearch: (() => void) | undefined;
  try {
    const searchManager = useGlobalSearchManager();
    console.log('🔍 Header: searchManager =', searchManager);
    openSearch = searchManager?.openSearch;
    console.log('🔍 Header: openSearch function =', openSearch);
  } catch (error) {
    console.error('❌ Header: Error getting useGlobalSearchManager:', error);
  }

  const businessName = currentBusiness?.name || 'My Business';
  const businessInitials = currentBusiness?.initials || 
    businessName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const online = isOnline ?? true;

  const isLongName = businessName.length > 18;

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleSettingsPress = () => {
    if (onSettingsPress) {
      onSettingsPress();
    } else {
      navigation.navigate('Settings' as never);
    }
  };

  const handleSearchPress = () => {
    console.log('🔍 Header: Search clicked');
    console.log('🔍 Header: onSearchPress prop =', onSearchPress);
    console.log('🔍 Header: openSearch function =', openSearch);
    
    if (onSearchPress) {
      console.log('✅ Header: Using custom onSearchPress');
      onSearchPress();
    } else if (openSearch) {
      console.log('✅ Header: Calling global openSearch()');
      try {
        openSearch();
        console.log('✅ Header: openSearch() called successfully');
      } catch (error) {
        console.error('❌ Header: Error calling openSearch:', error);
      }
    } else {
      console.error('❌ Header: No search handler available!');
    }
  };

  const renderCompactLayout = () => (
    <View style={styles.header}>
      <View style={styles.leftSection}>
        {showBackButton && (
          <TouchableOpacity onPress={handleBack} style={styles.backButton} activeOpacity={0.7}>
            <View style={styles.backButtonCircle}>
              <Ionicons name="arrow-back" size={22} color="#1F2937" />
            </View>
          </TouchableOpacity>
        )}

        {!showBackButton && (
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{businessInitials}</Text>
            </View>
            <View style={[styles.avatarStatus, online ? styles.online : styles.offline]} />
          </View>
        )}

        <View style={styles.titleContainer}>
          <Text style={styles.businessNameText} numberOfLines={1}>
            {businessName}
          </Text>

          {title && (
            <View style={styles.subtitleRow}>
              <View style={styles.pageIndicator} />
              <Text style={styles.pageTitleText}>{title}</Text>
              {subtitle && (
                <>
                  <Text style={styles.subtitleSeparator}>•</Text>
                  <Text style={styles.subtitleText}>{subtitle}</Text>
                </>
              )}
              <View style={[styles.statusDot, online ? styles.onlineDot : styles.offlineDot]} />
              <Text style={[styles.statusText, online ? styles.onlineText : styles.offlineText]}>
                {online ? 'Online' : 'Offline'}
              </Text>
            </View>
          )}
        </View>
      </View>

      {renderRightActions()}
    </View>
  );

  const renderExpandedLayout = () => (
    <View style={styles.headerExpanded}>
      <View style={styles.topRow}>
        {showBackButton ? (
          <TouchableOpacity onPress={handleBack} style={styles.backButton} activeOpacity={0.7}>
            <View style={styles.backButtonCircle}>
              <Ionicons name="arrow-back" size={22} color="#1F2937" />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{businessInitials}</Text>
            </View>
            <View style={[styles.avatarStatus, online ? styles.online : styles.offline]} />
          </View>
        )}

        <View style={styles.businessNameExpandedContainer}>
          <Text style={styles.businessNameExpandedText} numberOfLines={2}>
            {businessName}
          </Text>
        </View>

        {renderRightActions()}
      </View>

      {title && (
        <View style={styles.bottomRow}>
          <View style={styles.pageInfoContainer}>
            <View style={styles.pageIndicatorLarge} />
            <Text style={styles.pageTitleExpandedText}>{title}</Text>
            {subtitle && (
              <Text style={styles.subtitleExpandedText}>{subtitle}</Text>
            )}
          </View>
          <View style={[styles.statusPill, online ? styles.statusOnline : styles.statusOffline]}>
            <View style={[styles.statusDotLarge, online ? styles.onlineDot : styles.offlineDot]} />
            <Text style={[styles.statusTextLarge, online ? styles.onlineText : styles.offlineText]}>
              {online ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  const renderRightActions = () => {
    if (rightActions && Array.isArray(rightActions)) {
      return (
        <View style={styles.rightSection} pointerEvents="box-none">
          <TouchableOpacity 
            onPress={handleSearchPress} 
            style={styles.iconButton} 
            activeOpacity={0.7}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <Feather name="search" size={19} color="#374151" />
          </TouchableOpacity>
          
          {rightActions.map((action, index) => (
            <TouchableOpacity
              key={index}
              onPress={action.onPress}
              style={styles.iconButton}
              activeOpacity={0.7}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            >
              <Ionicons 
                name={action.icon as any} 
                size={20} 
                color="#374151" 
              />
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    if (rightActions) {
      return (
        <View style={styles.rightSection} pointerEvents="box-none">
          <TouchableOpacity 
            onPress={handleSearchPress} 
            style={styles.iconButton} 
            activeOpacity={0.7}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <Feather name="search" size={19} color="#374151" />
          </TouchableOpacity>
          {rightActions}
        </View>
      );
    }

    return (
      <View style={styles.rightSection} pointerEvents="box-none">
        <TouchableOpacity 
          onPress={handleSearchPress} 
          style={styles.iconButton} 
          activeOpacity={0.7}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        >
          <Feather name="search" size={19} color="#374151" />
        </TouchableOpacity>

        {onNotificationPress && (
          <TouchableOpacity 
            onPress={onNotificationPress} 
            style={styles.iconButton} 
            activeOpacity={0.7}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <Ionicons name="notifications-outline" size={21} color="#374151" />
            {notificationCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {showSettingsIcon && (
          <TouchableOpacity 
            onPress={handleSettingsPress} 
            style={styles.iconButton} 
            activeOpacity={0.7}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <Ionicons name="settings-outline" size={20} color="#374151" />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={[
      styles.container, 
      { paddingTop: insets.top || (Platform.OS === 'ios' ? 50 : 12) }
    ]} pointerEvents="box-none">
      {isLongName ? renderExpandedLayout() : renderCompactLayout()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  header: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
  },
  businessNameText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.5,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  pageIndicator: {
    width: 3,
    height: 12,
    borderRadius: 2,
    backgroundColor: '#4F46E5',
  },
  pageTitleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  subtitleSeparator: {
    fontSize: 12,
    color: '#9CA3AF',
    marginHorizontal: 2,
  },
  subtitleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  headerExpanded: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  businessNameExpandedContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  businessNameExpandedText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  pageInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageIndicatorLarge: {
    width: 4,
    height: 16,
    borderRadius: 2,
    backgroundColor: '#4F46E5',
  },
  pageTitleExpandedText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  subtitleExpandedText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  statusOnline: {
    backgroundColor: '#ECFDF5',
  },
  statusOffline: {
    backgroundColor: '#FEF2F2',
  },
  statusDotLarge: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusTextLarge: {
    fontSize: 12,
    fontWeight: '600',
  },
  backButton: {
    marginRight: 8,
  },
  backButtonCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  avatarStatus: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  online: {
    backgroundColor: '#10B981',
  },
  offline: {
    backgroundColor: '#EF4444',
  },
  onlineDot: {
    backgroundColor: '#10B981',
  },
  offlineDot: {
    backgroundColor: '#EF4444',
  },
  onlineText: {
    color: '#059669',
  },
  offlineText: {
    color: '#DC2626',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default Header;