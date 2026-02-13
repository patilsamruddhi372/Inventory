import React, { createContext, useContext, useState } from 'react';
import type { Business } from '../../types';

type BusinessType = Business['type'];

export interface AppConfig {
  businessName: string;
  businessType: BusinessType;
  gstRegistered: boolean;
  gstNumber?: string;
  trackStock: boolean;
}

interface AppConfigContextValue {
  config: AppConfig | null;
  setConfig: (config: AppConfig) => void;
}

const AppConfigContext = createContext<AppConfigContextValue | undefined>(
  undefined,
);

export const AppConfigProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [config, setConfig] = useState<AppConfig | null>(null);

  return (
    <AppConfigContext.Provider value={{ config, setConfig }}>
      {children}
    </AppConfigContext.Provider>
  );
};

export const useAppConfig = () => {
  const ctx = useContext(AppConfigContext);
  if (!ctx) {
    throw new Error('useAppConfig must be used within AppConfigProvider');
  }
  return ctx;
};