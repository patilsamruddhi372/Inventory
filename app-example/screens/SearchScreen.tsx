// app-example/screens/SearchScreen.tsx
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Keyboard,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';

// You can replace these with real stores / API
const MOCK_ITEMS = [
  { id: 'i1', name: 'Samsung Galaxy S24 Ultra' },
  { id: 'i2', name: 'iPhone 15 Pro Max 256GB' },
  { id: 'i3', name: 'HP LaserJet Printer' },
  { id: 'i4', name: 'Office Chair - Ergonomic' },
  { id: 'i5', name: 'Lenovo ThinkPad X1' },
];

const MOCK_PARTIES = [
  { id: 'p1', name: 'Rajesh Kumar' },
  { id: 'p2', name: 'Priya Sharma' },
  { id: 'p3', name: 'Metro Distributors' },
  { id: 'p4', name: 'Vikram Industries' },
  { id: 'p5', name: 'Sunshine Enterprises' },
];

const MOCK_INVOICES = [
  { id: 'inv1', number: 'INV-2024-0156', party: 'Rajesh Kumar' },
  { id: 'inv2', number: 'INV-2024-0142', party: 'Priya Sharma' },
  { id: 'inv3', number: 'INV-2024-0158', party: 'Amit Patel' },
];

// For recent searches
const DEFAULT_RECENT = [
  'Rajesh Kumar',
  'Samsung Galaxy',
  'INV-2024-0156',
  'Low stock',
];

const C = {
  bg: '#F9FAFB',
  surface: '#FFFFFF',
  text: '#0F172A',
  textSec: '#475569',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  borderSoft: '#F3F4F6',
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
};

export default function SearchScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>(DEFAULT_RECENT);

  const trimmedQuery = query.trim();

  const results = useMemo(() => {
    if (!trimmedQuery) return { items: [], parties: [], invoices: [] };

    const q = trimmedQuery.toLowerCase();

    const items = MOCK_ITEMS.filter((x) =>
      x.name.toLowerCase().includes(q)
    ).slice(0, 5);

    const parties = MOCK_PARTIES.filter((x) =>
      x.name.toLowerCase().includes(q)
    ).slice(0, 5);

    const invoices = MOCK_INVOICES.filter(
      (x) =>
        x.number.toLowerCase().includes(q) ||
        x.party.toLowerCase().includes(q)
    ).slice(0, 5);

    return { items, parties, invoices };
  }, [trimmedQuery]);

  const hasResults =
    results.items.length || results.parties.length || results.invoices.length;

  const handleSubmit = (text: string) => {
    const q = text.trim();
    if (!q) return;

    setRecent((prev) => {
      const filtered = prev.filter((r) => r.toLowerCase() !== q.toLowerCase());
      return [q, ...filtered].slice(0, 10);
    });

    Keyboard.dismiss();
    // Optionally navigate to some "global results" screen
  };

  const handleRecentPress = (text: string) => {
    setQuery(text);
  };

  const clearRecent = () => {
    setRecent([]);
  };

  const renderSectionHeader = (title: string) => (
    <View style={s.secHeader}>
      <Text style={s.secTitle}>{title}</Text>
    </View>
  );

  const renderEmptyState = () => (
    <View style={s.empty}>
      <Ionicons name="search-outline" size={42} color={C.textMuted} />
      <Text style={s.emptyTitle}>Search anything</Text>
      <Text style={s.emptyText}>
        Try searching for items, customers, invoices, or stock alerts.
      </Text>
    </View>
  );

  return (
    <View style={[s.screen, { paddingTop: insets.top + 4 }]}>
      {/* Header with input */}
      <View style={s.header}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={18} color={C.text} />
        </TouchableOpacity>

        <View style={s.inputWrap}>
          <Feather name="search" size={16} color={C.textMuted} />
          <TextInput
            style={s.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Search items, customers, invoices..."
            placeholderTextColor={C.textMuted}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={(e) => handleSubmit(e.nativeEvent.text)}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.6}>
              <Feather name="x-circle" size={16} color={C.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={s.content}
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* When no query: show recent */}
        {!trimmedQuery && (
          <>
            <View style={s.secHeader}>
              <Text style={s.secTitle}>Recent Searches</Text>
              {recent.length > 0 && (
                <TouchableOpacity
                  onPress={clearRecent}
                  activeOpacity={0.6}
                >
                  <Text style={s.clearText}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>

            {recent.length === 0 ? (
              renderEmptyState()
            ) : (
              <View style={s.chipRow}>
                {recent.map((r, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={s.chip}
                    onPress={() => handleRecentPress(r)}
                    activeOpacity={0.7}
                  >
                    <Feather name="clock" size={12} color={C.textMuted} />
                    <Text style={s.chipText} numberOfLines={1}>
                      {r}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}

        {/* When query: show suggestions */}
        {!!trimmedQuery && (
          <>
            {!hasResults && (
              <View style={s.noRes}>
                <Text style={s.noResTitle}>No results for "{trimmedQuery}"</Text>
                <Text style={s.noResText}>
                  Try a different spelling or search term.
                </Text>
              </View>
            )}

            {results.items.length > 0 && (
              <>
                {renderSectionHeader('Items')}
                {results.items.map((i) => (
                  <TouchableOpacity
                    key={i.id}
                    style={s.row}
                    activeOpacity={0.7}
                  >
                    <View style={s.rowIcon}>
                      <Feather name="package" size={14} color={C.primary} />
                    </View>
                    <Text style={s.rowText} numberOfLines={1}>
                      {i.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {results.parties.length > 0 && (
              <>
                {renderSectionHeader('Customers / Parties')}
                {results.parties.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={s.row}
                    activeOpacity={0.7}
                  >
                    <View style={s.rowIcon}>
                      <Feather name="user" size={14} color={C.info} />
                    </View>
                    <Text style={s.rowText} numberOfLines={1}>
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {results.invoices.length > 0 && (
              <>
                {renderSectionHeader('Invoices')}
                {results.invoices.map((inv) => (
                  <TouchableOpacity
                    key={inv.id}
                    style={s.row}
                    activeOpacity={0.7}
                  >
                    <View style={s.rowIcon}>
                      <Feather name="file-text" size={14} color={C.warning} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.rowText} numberOfLines={1}>
                        {inv.number}
                      </Text>
                      <Text style={s.rowSubText} numberOfLines={1}>
                        {inv.party}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: C.text,
    paddingVertical: 6,
  },
  content: {
    flex: 1,
  },
  secHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    justifyContent: 'space-between',
  },
  secTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: C.textSec,
  },
  clearText: {
    fontSize: 11,
    fontWeight: '600',
    color: C.textMuted,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.borderSoft,
    gap: 6,
  },
  chipText: {
    fontSize: 12,
    color: C.textSec,
    maxWidth: 180,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
    marginTop: 12,
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 13,
    color: C.textSec,
    textAlign: 'center',
  },
  noRes: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  noResTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
    marginBottom: 4,
  },
  noResText: {
    fontSize: 12,
    color: C.textSec,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
  },
  rowIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.borderSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  rowText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
  },
  rowSubText: {
    fontSize: 11,
    color: C.textMuted,
    marginTop: 1,
  },
});