// app-example/components/search/GlobalSearchManager.tsx
import React, { createContext, useContext, useState, useCallback } from 'react';
import { GlobalSearchModal } from './GlobalSearchModal';

interface SearchManagerContextType {
  openSearch: () => void;
  closeSearch: () => void;
  isSearchOpen: boolean;
}

const SearchManagerContext = createContext<SearchManagerContextType | undefined>(undefined);

export const GlobalSearchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const openSearch = useCallback(() => {
    console.log('🔍 GlobalSearchManager: Opening search modal');
    setIsSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    console.log('🔍 GlobalSearchManager: Closing search modal');
    setIsSearchOpen(false);
  }, []);

  console.log('🔍 GlobalSearchManager: isSearchOpen =', isSearchOpen);

  return (
    <SearchManagerContext.Provider value={{ openSearch, closeSearch, isSearchOpen }}>
      {children}
      <GlobalSearchModal visible={isSearchOpen} onClose={closeSearch} />
    </SearchManagerContext.Provider>
  );
};

export const useGlobalSearchManager = () => {
  const context = useContext(SearchManagerContext);
  if (!context) {
    throw new Error('useGlobalSearchManager must be used within GlobalSearchProvider');
  }
  return context;
};

export default GlobalSearchProvider;