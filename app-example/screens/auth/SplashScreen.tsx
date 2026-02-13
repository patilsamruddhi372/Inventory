// app-example/screens/auth/SplashScreen.tsx
import React, { useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Typography } from '../../components/common/Typography';
import { colors } from '../../theme/colors';
import { useAuth } from '../../components/context/AuthContext';

export default function SplashScreen() {
  const { isLoading } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <Typography variant="h1" style={styles.logoText}>
            📊
          </Typography>
        </View>
        <Typography variant="h2" color="textInverse" style={styles.appName}>
          BizManager
        </Typography>
        <Typography variant="body" style={styles.tagline}>
          Manage your business smartly
        </Typography>
      </View>

      {isLoading && (
        <ActivityIndicator size="large" color={colors.cardBackground} style={styles.loader} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoText: {
    fontSize: 50,
  },
  appName: {
    color: colors.cardBackground,
    marginBottom: 8,
  },
  tagline: {
    color: 'rgba(255,255,255,0.8)',
  },
  loader: {
    position: 'absolute',
    bottom: 100,
  },
});