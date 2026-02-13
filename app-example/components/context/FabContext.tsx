// app-example/components/context/FabContext.tsx
import React, { createContext, useContext, useState, ReactNode } from 'react';

interface FabContextType {
  hideFab: boolean;
  setHideFab: (hide: boolean) => void;
}

const FabContext = createContext<FabContextType | undefined>(undefined);

export const FabProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [hideFab, setHideFab] = useState(false);

  return (
    <FabContext.Provider value={{ hideFab, setHideFab }}>
      {children}
    </FabContext.Provider>
  );
};

export const useFab = () => {
  const context = useContext(FabContext);
  if (!context) {
    throw new Error('useFab must be used within FabProvider');
  }
  return context;
};