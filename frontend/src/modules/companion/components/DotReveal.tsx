import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '@/theme/tokens';

const DOT = 24;

// A dot in the middle of the screen grows until it is the whole screen: the way into a game.
export const DotReveal = ({ onFull }: { onFull: () => void }) => {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(0);
  const full = Math.hypot(width, height) / DOT + 1;

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  useEffect(() => {
    scale.set(withTiming(full, { duration: 700, easing: Easing.in(Easing.cubic), reduceMotion: ReduceMotion.System }, (done) => {
      if (done) runOnJS(onFull)();
    }));
    // runs once, when the dot appears
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.cover}>
      <Animated.View testID="dot-reveal" style={[styles.dot, style]} />
    </View>
  );
};

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: colors.night },
});
