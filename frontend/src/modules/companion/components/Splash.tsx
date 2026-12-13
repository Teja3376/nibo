import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';

import { colors, space } from '@/theme/tokens';

const Dot = ({ delay }: { delay: number }) => {
  const glow = useSharedValue(0.25);

  const style = useAnimatedStyle(() => ({ opacity: glow.get() }));

  useEffect(() => {
    glow.set(withDelay(delay, withRepeat(withTiming(1, { duration: 600 }), -1, true, undefined, ReduceMotion.System)));
  }, [delay, glow]);

  return <Animated.View style={[styles.dot, style]} />;
};

// A picture of the room itself, framed like the live one, so loading melts into the app.
export const Splash = ({ failed, onRetry }: { failed: boolean; onRetry: () => void }) => (
  <Animated.View testID="waking" exiting={FadeOut.duration(600).reduceMotion(ReduceMotion.System)} style={styles.cover}>
    <Image source={require('@/../assets/images/splash-room.jpg')} contentFit="cover" style={styles.fill} accessibilityLabel="Nibo’s room" onDisplay={() => void SplashScreen.hideAsync()} />
    <View style={styles.words}>
      <Text accessibilityRole="header" className="text-4xl font-bold text-ink">Nibo</Text>
      <Text className="text-base text-soft">{failed ? 'The room didn’t load. Nibo is still napping.' : 'Come on in'}</Text>
      {failed ? (
        <Pressable testID="retry" accessibilityRole="button" onPress={onRetry} className="h-12 justify-center rounded-full bg-accent px-6 active:opacity-70">
          <Text className="text-base font-semibold text-onAccent">Try again</Text>
        </Pressable>
      ) : (
        <View accessibilityLabel="Loading" style={styles.dots}>
          <Dot delay={0} />
          <Dot delay={200} />
          <Dot delay={400} />
        </View>
      )}
    </View>
  </Animated.View>
);

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.night },
  fill: { width: '100%', height: '100%' },
  words: { position: 'absolute', left: 0, right: 0, bottom: 56, alignItems: 'center', gap: space.sm },
  dots: { flexDirection: 'row', gap: space.sm, height: 48, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
});
