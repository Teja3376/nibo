import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';

// Every page opened over the room: a title, a close button and a scrolling body.
export const Screen = ({ title, children }: { title: string; children: ReactNode }) => {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-night" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center justify-between px-4 pb-2">
        <Text accessibilityRole="header" className="text-2xl font-bold text-ink">{title}</Text>
        <IconButton icon="close" label="Back to Nibo" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <ScrollView contentContainerStyle={{ gap: 18, padding: 16, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </View>
  );
};
