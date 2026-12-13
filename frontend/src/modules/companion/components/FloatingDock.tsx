import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { colors, motion, radius, space } from '@/theme/tokens';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set while Nibo is busy; tapping the pill then stops it. */
  busy: string | null;
  placeholder: string;
  onSend: (text: string) => void;
  onStop: () => void;
}

// One pill at rest. It grows into the input; there is no separate button to find.
export const FloatingDock = ({ open, onOpenChange, busy, placeholder, onSend, onStop }: Props) => {
  const [text, setText] = useState('');

  const value = text.trim();
  const submit = () => {
    if (!value) return;
    setText('');
    onOpenChange(false);
    onSend(value);
  };

  return (
    <Animated.View layout={LinearTransition.duration(motion.base).reduceMotion(ReduceMotion.System)} style={[styles.dock, open && styles.open]}>
      {open ? (
        <>
          <Pressable testID="dock-close" accessibilityRole="button" accessibilityLabel="Close typing" className="h-12 w-12 items-center justify-center active:opacity-60" onPress={() => onOpenChange(false)}>
            <Icon name="close" color={colors.soft} />
          </Pressable>
          <TextInput
            testID="dock-input"
            autoFocus
            multiline
            submitBehavior="submit"
            accessibilityLabel="Message to Nibo"
            className="max-h-24 min-h-12 flex-1 px-1 py-3 text-base text-ink"
            placeholder={placeholder}
            placeholderTextColor={colors.soft}
            maxLength={240}
            returnKeyType="send"
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
          />
          <Pressable
            testID="dock-send"
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !value }}
            disabled={!value}
            className={`h-12 w-12 items-center justify-center rounded-full ${value ? 'bg-accent active:opacity-70' : 'bg-line'}`}
            onPress={submit}>
            <Icon name="send" color={value ? colors.onAccent : colors.soft} />
          </Pressable>
        </>
      ) : (
        <>
          {/* the pill always opens the input; stopping has its own button */}
          <Pressable testID="dock-pill" accessibilityRole="button" accessibilityLabel={placeholder} className="h-12 flex-1 flex-row items-center gap-3 px-4 active:opacity-60" onPress={() => { onStop(); onOpenChange(true); }}>
            <View className="h-2 w-2 rounded-full bg-accent" />
            <Text numberOfLines={1} className="flex-1 text-base text-soft">{busy ?? placeholder}</Text>
            {!busy && <Icon name="keyboard" color={colors.ink} />}
          </Pressable>
          {!!busy && (
            <Pressable testID="dock-stop" accessibilityRole="button" accessibilityLabel="Stop Nibo talking" className="h-12 w-12 items-center justify-center rounded-full bg-line active:opacity-60" onPress={onStop}>
              <Icon name="stop" />
            </Pressable>
          )}
        </>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  dock: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    alignSelf: 'center',
    gap: space.xs,
    width: '78%',
    padding: 6,
    borderRadius: radius.lg + 6,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.glass,
  },
  open: { width: '94%' },
});
