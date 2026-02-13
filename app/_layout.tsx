// app/_layout.tsx
import React, { useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Stack } from 'expo-router';
import { ScrollView, FlatList, ScrollViewProps, FlatListProps } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SearchProvider } from '../app-example/components/context/SearchContext';
import { GlobalSearchProvider } from '../app-example/components/search/GlobalSearchManager';

// ============ AUTO-SCROLL WRAPPERS ============

// 🔥 Auto ScrollView - scrolls to top when screen focuses
export const AutoScrollView = forwardRef<ScrollView, ScrollViewProps>(
  (props, ref) => {
    const innerRef = useRef<ScrollView>(null);
    useImperativeHandle(ref, () => innerRef.current as ScrollView);

    useFocusEffect(
      useCallback(() => {
        const timer = setTimeout(() => {
          innerRef.current?.scrollTo({ y: 0, animated: false });
        }, 50);
        return () => clearTimeout(timer);
      }, [])
    );

    return <ScrollView ref={innerRef} {...props} />;
  }
);
AutoScrollView.displayName = 'AutoScrollView';

// 🔥 Auto FlatList - scrolls to top when screen focuses
function AutoFlatListInner<T>(
  props: FlatListProps<T>,
  ref: React.Ref<FlatList<T>>
) {
  const innerRef = useRef<FlatList<T>>(null);
  useImperativeHandle(ref, () => innerRef.current as FlatList<T>);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        innerRef.current?.scrollToOffset({ offset: 0, animated: false });
      }, 50);
      return () => clearTimeout(timer);
    }, [])
  );

  return <FlatList ref={innerRef} {...props} />;
}

export const AutoFlatList = forwardRef(AutoFlatListInner) as <T>(
  props: FlatListProps<T> & { ref?: React.Ref<FlatList<T>> }
) => React.ReactElement;

// ============ ROOT LAYOUT ============

export default function RootLayout() {
  return (
    <SearchProvider>
      <GlobalSearchProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
      </GlobalSearchProvider>
    </SearchProvider>
  );
}