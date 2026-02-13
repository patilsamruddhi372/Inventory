// app-example/contexts/SearchContext.tsx
import React, { createContext, useContext, useState, useCallback } from 'react';

export interface SearchResult {
  id: string;
  type: 'invoice' | 'party' | 'product' | 'expense' | 'purchase' | 'stock';
  title: string;
  subtitle?: string;
  description?: string;
  amount?: number;
  date?: string;
  status?: string;
  icon?: string;
  route?: string;
  params?: any;
}

export interface SearchFilter {
  types: string[];
  dateRange?: { from: Date; to: Date };
  amountRange?: { min: number; max: number };
  status?: string[];
}

interface SearchContextType {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResult[];
  isSearching: boolean;
  recentSearches: string[];
  searchHistory: SearchResult[];
  filters: SearchFilter;
  setFilters: (filters: SearchFilter) => void;
  performSearch: (query: string) => Promise<void>;
  clearSearch: () => void;
  addToHistory: (item: SearchResult) => void;
  clearHistory: () => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export const SearchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchResult[]>([]);
  const [filters, setFilters] = useState<SearchFilter>({
    types: ['invoice', 'party', 'product', 'expense', 'purchase', 'stock'],
  });

  // Mock search data
  const mockData: SearchResult[] = [
    {
      id: '1',
      type: 'invoice',
      title: 'INV-2024-001',
      subtitle: 'ABC Traders',
      description: 'Sales Invoice',
      amount: 125000,
      date: '2024-01-15',
      status: 'paid',
      route: 'InvoiceDetail',
      params: { invoiceId: '1' },
    },
    {
      id: '2',
      type: 'party',
      title: 'ABC Traders',
      subtitle: 'Customer',
      description: '+91 98765 43210',
      route: 'PartyDetail',
      params: { partyId: '1' },
    },
    {
      id: '3',
      type: 'product',
      title: 'Premium Widget',
      subtitle: 'SKU: PRD-001',
      description: 'In Stock: 150 units',
      amount: 1500,
      route: 'ProductDetail',
      params: { productId: '1' },
    },
    {
      id: '4',
      type: 'expense',
      title: 'Office Rent',
      subtitle: 'Monthly Rent',
      amount: 50000,
      date: '2024-01-01',
      status: 'paid',
      route: 'ExpenseDetail',
      params: { expenseId: '1' },
    },
    {
      id: '5',
      type: 'purchase',
      title: 'PO-2024-001',
      subtitle: 'XYZ Suppliers',
      description: 'Purchase Order',
      amount: 75000,
      date: '2024-01-10',
      status: 'pending',
      route: 'PurchaseDetail',
      params: { purchaseId: '1' },
    },
  ];

  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Filter mock data based on query and filters
    const results = mockData.filter(item => {
      const matchesQuery = 
        item.title.toLowerCase().includes(query.toLowerCase()) ||
        item.subtitle?.toLowerCase().includes(query.toLowerCase()) ||
        item.description?.toLowerCase().includes(query.toLowerCase());

      const matchesType = filters.types.includes(item.type);

      return matchesQuery && matchesType;
    });

    setSearchResults(results);
    
    // Add to recent searches
    if (!recentSearches.includes(query)) {
      setRecentSearches([query, ...recentSearches.slice(0, 9)]);
    }

    setIsSearching(false);
  }, [filters, recentSearches]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults([]);
  }, []);

  const addToHistory = useCallback((item: SearchResult) => {
    setSearchHistory(prev => {
      const filtered = prev.filter(h => h.id !== item.id);
      return [item, ...filtered].slice(0, 20);
    });
  }, []);

  const clearHistory = useCallback(() => {
    setSearchHistory([]);
    setRecentSearches([]);
  }, []);

  return (
    <SearchContext.Provider
      value={{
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
        clearHistory,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
};

export const useSearch = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useSearch must be used within SearchProvider');
  }
  return context;
};