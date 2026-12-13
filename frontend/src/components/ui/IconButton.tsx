import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { colors, radius } from '@/theme/tokens';

// NativeWind drops a function `style` on Pressable, so the pressed look uses `active:`.
export const IconButton = ({ icon, label, onPress, dot, testID }: { icon: IconName; label: string; onPress: () => void; dot?: boolean; testID?: string }) => (
  <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} className="active:opacity-60" style={styles.button}>
    <Icon name={icon} />
    {dot && <View className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-accent" />}
  </Pressable>
);

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, backgroundColor: colors.glass },
});
