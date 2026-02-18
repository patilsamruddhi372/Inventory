// app-example/components/common/DesktopAppToast.tsx

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface DesktopAppToastProps {
  visible: boolean;
  onClose: () => void;
  onDownload: () => void;
  onLearnMore?: () => void;
  autoHideDuration?: number;
  downloadUrl?: string;
  learnMoreUrl?: string;
}

const DesktopAppToast: React.FC<DesktopAppToastProps> = ({
  visible,
  onClose,
  onDownload,
  onLearnMore,
  autoHideDuration = 15000,
  downloadUrl,
  learnMoreUrl,
}) => {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 65,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      if (autoHideDuration > 0) {
        timerRef.current = setTimeout(() => {
          handleClose();
        }, autoHideDuration);
      }
    } else {
      slideAnim.setValue(-100);
      opacityAnim.setValue(0);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  const handleDownload = () => {
    if (downloadUrl) Linking.openURL(downloadUrl);
    onDownload();
  };

  const handleLearnMore = () => {
    if (learnMoreUrl) Linking.openURL(learnMoreUrl);
    onLearnMore?.();
  };

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          transform: [{ translateX: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      {/* Close Button */}
      <TouchableOpacity
        style={styles.closeBtn}
        onPress={handleClose}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="close" size={12} color="#9CA3AF" />
      </TouchableOpacity>

      {/* Icon + Title Row */}
      <View style={styles.topRow}>
        <View style={styles.iconWrap}>
          <Ionicons name="desktop-outline" size={14} color="#4F46E5" />
        </View>
        <Text style={styles.title}>Desktop App</Text>
      </View>

      {/* Subtitle */}
      <Text style={styles.subtitle}>Try on bigger screen!</Text>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.downloadBtn}
          onPress={handleDownload}
          activeOpacity={0.7}
        >
          <Ionicons name="download-outline" size={11} color="#FFF" />
          <Text style={styles.downloadText}>Download</Text>
        </TouchableOpacity>

        {onLearnMore && (
          <TouchableOpacity
            style={styles.learnBtn}
            onPress={handleLearnMore}
            activeOpacity={0.7}
          >
            <Text style={styles.learnText}>Info</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toast: {
    width: 150,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  closeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
    marginRight: 18, // space for close button
  },
  iconWrap: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '400',
    marginBottom: 8,
    marginLeft: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 3,
    flex: 1,
    justifyContent: 'center',
  },
  downloadText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  learnBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  learnText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#4F46E5',
  },
});

export default DesktopAppToast;