// app-example/components/common/Header.tsx

import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Platform,
  Pressable,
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
  showNotificationIcon?: boolean;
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
  notificationCount = 3,
  showNotificationIcon = true,
  showSettingsIcon = true,
  onSettingsPress,
  rightActions,
}) => {
  const navigation = useNavigation<any>();
  const { currentBusiness, isOnline } = useAuth();
  const insets = useSafeAreaInsets();

  let openSearch: (() => void) | undefined;
  try {
    const searchManager = useGlobalSearchManager();
    openSearch = searchManager?.openSearch;
  } catch (error) {
    // silent
  }

  const businessName = currentBusiness?.name || 'My Business';
  const businessInitials =
    currentBusiness?.initials ||
    businessName
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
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
      try {
        navigation.navigate('Settings');
      } catch (e) {}
    }
  };

  // ✅ Use dedicated Search screen for stable layout
  const handleSearchPress = () => {
    if (onSearchPress) {
      onSearchPress();
      return;
    }

    try {
      navigation.navigate('Search');
    } catch (e) {
      // fallback to global search if Search screen is not registered
      if (openSearch) {
        try {
          openSearch();
        } catch (err) {}
      }
    }
  };

  // ✅ Navigate to Notifications
  const handleNotificationPress = () => {
    try {
      navigation.navigate('Notifications');
    } catch (e1) {
      try {
        navigation.getParent()?.navigate('Notifications');
      } catch (e2) {
        try {
          navigation.reset({
            index: 0,
            routes: [
              { name: 'Main' as never },
              { name: 'Notifications' as never },
            ],
          });
        } catch (e3) {
          if (onNotificationPress) {
            onNotificationPress();
          }
        }
      }
    }
  };

  const renderCompactLayout = () => (
    <View style={styles.header}>
      {/* LEFT SECTION */}
      <View style={styles.leftSection}>
        {showBackButton && (
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backButton}
            activeOpacity={0.7}
          >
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
            <View
              style={[
                styles.avatarStatus,
                online ? styles.online : styles.offline,
              ]}
            />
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
              <View
                style={[
                  styles.statusDot,
                  online ? styles.onlineDot : styles.offlineDot,
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  online ? styles.onlineText : styles.offlineText,
                ]}
              >
                {online ? 'Online' : 'Offline'}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* RIGHT SECTION */}
      <View style={styles.rightSection}>
        {/* Search Button */}
        <Pressable
          onPress={handleSearchPress}
          style={({ pressed }) => [
            styles.iconButton,
            pressed && styles.iconButtonPressed,
          ]}
        >
          <Feather name="search" size={19} color="#374151" />
        </Pressable>

        {/* Notification Button */}
        {showNotificationIcon && (
          <Pressable
            onPress={handleNotificationPress}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <Ionicons name="notifications-outline" size={21} color="#374151" />
            {notificationCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </Pressable>
        )}

        {/* Settings Button */}
        {showSettingsIcon && (
          <Pressable
            onPress={handleSettingsPress}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <Ionicons name="settings-outline" size={20} color="#374151" />
          </Pressable>
        )}

        {/* Custom actions */}
        {rightActions && Array.isArray(rightActions) &&
          rightActions.map((action, index) => (
            <Pressable
              key={index}
              onPress={action.onPress}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.iconButtonPressed,
              ]}
            >
              <Ionicons name={action.icon as any} size={20} color="#374151" />
            </Pressable>
          ))
        }

        {rightActions && !Array.isArray(rightActions) && rightActions}
      </View>
    </View>
  );

  const renderExpandedLayout = () => (
    <View style={styles.headerExpanded}>
      <View style={styles.topRow}>
        {showBackButton ? (
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <View style={styles.backButtonCircle}>
              <Ionicons name="arrow-back" size={22} color="#1F2937" />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{businessInitials}</Text>
            </View>
            <View
              style={[
                styles.avatarStatus,
                online ? styles.online : styles.offline,
              ]}
            />
          </View>
        )}

        <View style={styles.businessNameExpandedContainer}>
          <Text style={styles.businessNameExpandedText} numberOfLines={2}>
            {businessName}
          </Text>
        </View>

        {/* RIGHT SECTION for expanded */}
        <View style={styles.rightSection}>
          <Pressable
            onPress={handleSearchPress}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <Feather name="search" size={19} color="#374151" />
          </Pressable>

          {showNotificationIcon && (
            <Pressable
              onPress={handleNotificationPress}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.iconButtonPressed,
              ]}
            >
              <Ionicons name="notifications-outline" size={21} color="#374151" />
              {notificationCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </Text>
                </View>
              )}
            </Pressable>
          )}

          {showSettingsIcon && (
            <Pressable
              onPress={handleSettingsPress}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.iconButtonPressed,
              ]}
            >
              <Ionicons name="settings-outline" size={20} color="#374151" />
            </Pressable>
          )}
        </View>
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
          <View
            style={[
              styles.statusPill,
              online ? styles.statusOnline : styles.statusOffline,
            ]}
          >
            <View
              style={[
                styles.statusDotLarge,
                online ? styles.onlineDot : styles.offlineDot,
              ]}
            />
            <Text
              style={[
                styles.statusTextLarge,
                online ? styles.onlineText : styles.offlineText,
              ]}
            >
              {online ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top || (Platform.OS === 'ios' ? 50 : 12) },
      ]}
    >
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
    // safer without huge zIndex/position here
    // zIndex: 999,
    // position: 'relative',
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
    marginRight: 12,
    overflow: 'hidden',
  },
  titleContainer: {
    flex: 1,
    marginRight: 4,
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
    zIndex: 10,
    elevation: 6,
    flexShrink: 0,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  iconButtonPressed: {
    backgroundColor: '#E5E7EB',
    transform: [{ scale: 0.95 }],
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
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