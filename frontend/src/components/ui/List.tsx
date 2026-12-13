import type { ReactNode } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { colors } from '@/theme/tokens';

export const Group = ({ title, children }: { title?: string; children: ReactNode }) => (
  <View className="gap-1.5">
    {!!title && <Text className="px-1 text-xs font-semibold text-soft">{title}</Text>}
    <View className="overflow-hidden rounded-md border border-line bg-solid">{children}</View>
  </View>
);

interface RowProps {
  title: string;
  note?: string;
  onPress?: () => void;
  right?: ReactNode;
  danger?: boolean;
}

export const Row = ({ title, note, onPress, right, danger }: RowProps) => (
  <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 py-3">
    <View className="flex-1">
      <Text className={`text-base ${danger ? 'text-danger' : 'text-ink'}`}>{title}</Text>
      {!!note && <Text className="text-xs text-soft">{note}</Text>}
    </View>
    {right ?? (onPress ? <Icon name="next" size={18} color={colors.soft} /> : null)}
  </Pressable>
);

export const ToggleRow = ({ title, note, value, onChange }: { title: string; note?: string; value: boolean; onChange: (v: boolean) => void }) => (
  <Row
    title={title}
    note={note}
    right={<Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.line }} thumbColor={colors.ink} />}
  />
);

export const ChoiceRows = <T extends string | number>({ options, value, onChange }: { options: { value: T; title: string; note?: string }[]; value: T; onChange: (v: T) => void }) => (
  <>
    {options.map((o) => (
      <Row key={o.value} title={o.title} note={o.note} onPress={() => onChange(o.value)} right={o.value === value ? <Icon name="check" size={18} color={colors.accent} /> : <View className="w-[18px]" />} />
    ))}
  </>
);

export const Empty = ({ title, note }: { title: string; note: string }) => (
  <View className="items-center gap-1 py-10">
    <Text className="text-base font-semibold text-ink">{title}</Text>
    <Text className="text-center text-soft">{note}</Text>
  </View>
);

export const MockNote = ({ children }: { children: string }) => (
  <Text className="px-1 text-xs text-soft">{children}</Text>
);
