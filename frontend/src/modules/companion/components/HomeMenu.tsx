import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, ReduceMotion } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/ui/Icon';
import { colors, motion, radius, space } from '@/theme/tokens';

interface Props {
  pending: number;
  onClose: () => void;
}

// Everything that is not talking to Nibo, behind one control.
export const HomeMenu = ({ pending, onClose }: Props) => {
  const go = (path: '/game' | '/schedule' | '/history' | '/settings') => () => {
    onClose();
    router.navigate(path); // navigate, so a double tap cannot stack the same page twice
  };
  const items: [string, IconName, string, () => void][] = [
    ['menu-play', 'play', 'Play', go('/game')],
    ['menu-schedule', 'calendar', pending ? `Schedule · ${pending}` : 'Schedule', go('/schedule')],
    ['menu-history', 'chat', 'Conversations', go('/history')],
    ['menu-settings', 'user', 'Settings', go('/settings')],
  ];

  return (
    <Animated.View entering={FadeInUp.duration(motion.base).reduceMotion(ReduceMotion.System)} style={styles.menu}>
      {items.map(([id, icon, label, onPress]) => (
        <Pressable key={id} testID={id} accessibilityRole="button" onPress={onPress} className="min-h-12 flex-row items-center gap-3 px-4 active:bg-line">
          <Icon name={icon} size={20} />
          <Text className="text-base text-ink">{label}</Text>
        </Pressable>
      ))}
      <View />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  menu: { alignSelf: 'flex-end', minWidth: 220, marginRight: space.lg, paddingVertical: space.xs, overflow: 'hidden', borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.solid },
});
