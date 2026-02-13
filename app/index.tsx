// app/index.tsx
import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import AppNavigator from '../app-example/navigation/AppNavigator';
import { AuthProvider } from '../app-example/components/context/AuthContext';
import { AppConfigProvider } from '../app-example/components/context/AppConfigContext';
import { SearchProvider } from '../app-example/components/context/SearchContext';
import { GlobalSearchProvider } from '../app-example/components/search/GlobalSearchManager';
import { colors } from '../app-example/theme/colors';

export default function Index() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppConfigProvider>
          <SearchProvider>
            <GlobalSearchProvider>
              <View style={styles.container}>
                <StatusBar
                  barStyle="dark-content"
                  backgroundColor={colors.background}
                  translucent={false}
                />
                <AppNavigator />
              </View>
            </GlobalSearchProvider>
          </SearchProvider>
        </AppConfigProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});