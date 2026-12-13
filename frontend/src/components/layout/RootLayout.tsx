import '@/global.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from '@/services/queryClient';
import { colors } from '@/theme/tokens';

// keep the system splash until the home screen has drawn its own cover; never longer than four seconds
void SplashScreen.preventAutoHideAsync();
setTimeout(() => void SplashScreen.hideAsync(), 4000);

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.night } };
const sheet = { presentation: 'modal', animation: 'fade_from_bottom' } as const;
// pages opened from inside a sheet are modals too, or Android animates them as a different layer
const inner = { presentation: 'modal', animation: 'slide_from_right' } as const;

export const RootLayout = () => (
  <SafeAreaProvider>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        {/* No tabs: the room stays underneath and everything else slides up over it. */}
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.night } }}>
          <Stack.Screen name="index" />
          {/* modal keeps the room attached underneath (a detached web view rejects updates); no swipe, a drag steers */}
          <Stack.Screen name="game" options={{ presentation: 'modal', animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="history" options={sheet} />
          <Stack.Screen name="schedule" options={sheet} />
          <Stack.Screen name="memory" options={sheet} />
          <Stack.Screen name="settings/index" options={sheet} />
          <Stack.Screen name="settings/[section]" options={inner} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  </SafeAreaProvider>
);
