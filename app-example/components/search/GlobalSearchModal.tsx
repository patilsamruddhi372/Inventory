// app-example/components/search/GlobalSearchModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Modal,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  SectionList,
  Animated,
  Dimensions,
  Text,
  ScrollView, // ← Add this import
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Typography } from '../common/Typography';
import { colors } from '../../theme/colors';
import { spacing, borderRadius } from '../../theme/spacing';
import { useSearch } from '../../components/context/SearchContext';

const { width, height } = Dimensions.get('window');

interface GlobalSearchModalProps {
  visible: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ visible, onClose }) => {
  const navigation = useNavigation();
  const searchInputRef = useRef<TextInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    recentSearches,
    searchHistory,
    filters,
    setFilters,
    performSearch,
    clearSearch,
    addToHistory,
  } = useSearch();

  const [activeTab, setActiveTab] = useState<'all' | 'recent'>('all');
  const [selectedTypes, setSelectedTypes] = useState(filters.types);

  useEffect(() => {
    if (visible) {
      searchInputRef.current?.focus();
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery) {
        performSearch(searchQuery);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, performSearch]);

  const entityTypes = [
    { key: 'all', label: 'All', icon: 'apps' },
    { key: 'invoice', label: 'Invoices', icon: 'file-document' },
    { key: 'party', label: 'Parties', icon: 'account-group' },
    { key: 'product', label: 'Products', icon: 'package-variant' },
    { key: 'expense', label: 'Expenses', icon: 'cash-minus' },
    { key: 'purchase', label: 'Purchases', icon: 'cart' },
    { key: 'stock', label: 'Stock', icon: 'warehouse' },
  ];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'invoice':
        return 'document-text';
      case 'party':
        return 'people';
      case 'product':
        return 'cube';
      case 'expense':
        return 'wallet';
      case 'purchase':
        return 'cart';
      case 'stock':
        return 'layers';
      default:
        return 'document';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'invoice':
        return colors.primary;
      case 'party':
        return colors.success;
      case 'product':
        return colors.warning;
      case 'expense':
        return colors.error;
      case 'purchase':
        return colors.info || colors.primary;
      case 'stock':
        return colors.secondary || colors.primary;
      default:
        return colors.textSecondary;
    }
  };

  const handleResultPress = (result: any) => {
    addToHistory(result);
    clearSearch();
    onClose();
    
    if (result.route) {
      navigation.navigate(result.route as any, result.params);
    }
  };

  const handleTypeFilter = (type: string) => {
    if (type === 'all') {
      setSelectedTypes(['invoice', 'party', 'product', 'expense', 'purchase', 'stock']);
      setFilters({ ...filters, types: ['invoice', 'party', 'product', 'expense', 'purchase', 'stock'] });
    } else {
      const newTypes = selectedTypes.includes(type)
        ? selectedTypes.filter(t => t !== type)
        : [...selectedTypes, type];
      setSelectedTypes(newTypes);
      setFilters({ ...filters, types: newTypes });
    }
  };

  const renderSearchHeader = () => (
    <Animated.View 
      style={[
        styles.header,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.searchBar}>
        <Ionicons name="search" size={22} color={colors.textSecondary} />
        <TextInput
          ref={searchInputRef}
          style={styles.searchInput}
          placeholder="Search invoices, parties, products..."
          placeholderTextColor={colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
            <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
          <Typography variant="body" color="primary">
            <Text>Cancel</Text>
          </Typography>
        </TouchableOpacity>
      </View>

      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filterTabs}
      >
        {entityTypes.map((type) => {
          const isActive = type.key === 'all' 
            ? selectedTypes.length === 6 
            : selectedTypes.includes(type.key);

          return (
            <TouchableOpacity
              key={type.key}
              style={[styles.filterTab, isActive && styles.filterTabActive]}
              onPress={() => handleTypeFilter(type.key)}
            >
              <MaterialCommunityIcons 
                name={type.icon as any} 
                size={16} 
                color={isActive ? colors.primary : colors.textTertiary} 
              />
              <Typography 
                variant="caption" 
                color={isActive ? 'primary' : 'textTertiary'}
                style={styles.filterTabText}
              >
                <Text>{type.label}</Text>
              </Typography>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </Animated.View>
  );

  const renderSearchResult = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.resultItem} 
      onPress={() => handleResultPress(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.resultIcon, { backgroundColor: getTypeColor(item.type) + '20' }]}>
        <Ionicons name={getTypeIcon(item.type) as any} size={20} color={getTypeColor(item.type)} />
      </View>
      
      <View style={styles.resultContent}>
        <Typography variant="body" color="textPrimary" numberOfLines={1}>
          <Text>{item.title}</Text>
        </Typography>
        {item.subtitle && (
          <Typography variant="caption" color="textSecondary" numberOfLines={1}>
            <Text>{item.subtitle}</Text>
          </Typography>
        )}
        <View style={styles.resultMeta}>
          <Typography variant="caption" color="textTertiary">
            <Text>{item.type.charAt(0).toUpperCase() + item.type.slice(1)}</Text>
          </Typography>
          {item.amount && (
            <>
              <Typography variant="caption" color="textTertiary">
                <Text> • </Text>
              </Typography>
              <Typography variant="caption" color="textTertiary">
                <Text>₹{item.amount.toLocaleString('en-IN')}</Text>
              </Typography>
            </>
          )}
          {item.date && (
            <>
              <Typography variant="caption" color="textTertiary">
                <Text> • </Text>
              </Typography>
              <Typography variant="caption" color="textTertiary">
                <Text>{new Date(item.date).toLocaleDateString('en-IN')}</Text>
              </Typography>
            </>
          )}
        </View>
      </View>

      <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
    </TouchableOpacity>
  );

  const renderRecentSearch = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={styles.recentItem}
      onPress={() => setSearchQuery(item)}
    >
      <Ionicons name="time-outline" size={18} color={colors.textTertiary} />
      <Typography variant="body" color="textSecondary" style={styles.recentText}>
        <Text>{item}</Text>
      </Typography>
      <TouchableOpacity>
        <Ionicons name="arrow-up-outline" size={18} color={colors.textTertiary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      {searchQuery ? (
        <>
          <Ionicons name="search" size={48} color={colors.textTertiary} />
          <Typography variant="h4" color="textSecondary" style={styles.emptyTitle}>
            <Text>No results found</Text>
          </Typography>
          <Typography variant="body" color="textTertiary" align="center">
            <Text>Try searching with different keywords</Text>
          </Typography>
        </>
      ) : (
        <>
          <Ionicons name="search" size={48} color={colors.textTertiary} />
          <Typography variant="h4" color="textSecondary" style={styles.emptyTitle}>
            <Text>Start searching</Text>
          </Typography>
          <Typography variant="body" color="textTertiary" align="center">
            <Text>Find invoices, parties, products, and more</Text>
          </Typography>
        </>
      )}
    </View>
  );

  const renderContent = () => {
    if (isSearching) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Typography variant="body" color="textSecondary" style={styles.loadingText}>
            <Text>Searching...</Text>
          </Typography>
        </View>
      );
    }

    if (searchQuery && searchResults.length > 0) {
      // Group results by type
      const groupedResults = searchResults.reduce((acc, item) => {
        if (!acc[item.type]) {
          acc[item.type] = [];
        }
        acc[item.type].push(item);
        return acc;
      }, {} as Record<string, any[]>);

      const sections = Object.entries(groupedResults).map(([type, data]) => ({
        title: type.charAt(0).toUpperCase() + type.slice(1) + 's',
        data,
      }));

      return (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderSearchResult}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Typography variant="label" color="textSecondary">
                <Text>{section.title}</Text>
              </Typography>
              <Typography variant="caption" color="textTertiary">
                <Text>{section.data.length}</Text>
              </Typography>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
        />
      );
    }

    if (!searchQuery && recentSearches.length > 0) {
      return (
        <FlatList
          data={recentSearches}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderRecentSearch}
          ListHeaderComponent={
            <View style={styles.recentHeader}>
              <Typography variant="label" color="textSecondary">
                <Text>Recent Searches</Text>
              </Typography>
              <TouchableOpacity onPress={() => {}}>
                <Typography variant="caption" color="primary">
                  <Text>Clear All</Text>
                </Typography>
              </TouchableOpacity>
            </View>
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      );
    }

    return renderEmptyState();
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          {renderSearchHeader()}
          <View style={styles.content}>
            {renderContent()}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.cardBackground,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? spacing.sm : 0,
  },
  clearButton: {
    padding: spacing.xs,
  },
  cancelButton: {
    paddingLeft: spacing.md,
  },
  filterTabs: {
    paddingHorizontal: spacing.base,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full || 20,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  filterTabActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  filterTabText: {
    marginLeft: spacing.xs,
  },
  content: {
    flex: 1,
  },
  listContent: {
    paddingVertical: spacing.md,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  resultIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  resultContent: {
    flex: 1,
  },
  resultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  recentText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
  },
});