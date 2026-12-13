import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Empty, Group, MockNote, Row } from '@/components/ui/List';
import { confirmDelete } from '@/components/ui/confirm';
import { Screen } from '@/components/ui/Screen';
import { useSchedule, useScheduleActions } from '@/modules/schedule/hooks/useSchedule';
import { colors } from '@/theme/tokens';
import type { ScheduleItem } from '@/services/types';

const WHEN = ['In 1 hour', 'This evening', 'Tomorrow, 7 AM'];

export const SchedulePage = () => {
  const [what, setWhat] = useState('');
  const [when, setWhen] = useState(WHEN[1]);

  const { data = [], isLoading, isError } = useSchedule();
  const { add, toggle, remove } = useScheduleActions();

  const upcoming = data.filter((s) => !s.done);
  const done = data.filter((s) => s.done);

  const handleAdd = () => {
    if (!what.trim()) return;
    // the words stay in the box until they are saved
    add.mutate({ kind: 'reminder', what: what.trim(), when }, { onSuccess: () => setWhat('') });
  };
  const handleRemove = (item: ScheduleItem) =>
    confirmDelete('Remove this?', item.what, 'Remove', () => remove.mutate(item.id));

  const renderItem = (item: ScheduleItem) => (
    <Row
      key={item.id}
      title={item.what}
      note={`${item.kind === 'alarm' ? 'Alarm' : 'Reminder'} · ${item.when}`}
      right={
        <View className="flex-row gap-4">
          <Pressable accessibilityLabel={item.done ? `Mark ${item.what} not done` : `Mark ${item.what} done`} hitSlop={10} onPress={() => toggle.mutate(item)}>
            <Icon name="check" color={item.done ? colors.accent : colors.soft} />
          </Pressable>
          <Pressable accessibilityLabel={`Remove ${item.what}`} hitSlop={10} onPress={() => handleRemove(item)}>
            <Icon name="trash" color={colors.soft} />
          </Pressable>
        </View>
      }
    />
  );

  return (
    <Screen title="Schedule">
      <View className="gap-2 rounded-md border border-line bg-solid p-3">
        <TextInput accessibilityLabel="New reminder" className="h-12 rounded-sm border border-line px-3 text-ink" placeholder="Remind me to…" placeholderTextColor={colors.soft} value={what} onChangeText={setWhat} onSubmitEditing={handleAdd} />
        <View className="flex-row flex-wrap gap-2">
          {WHEN.map((w) => (
            <Pressable key={w} accessibilityState={{ selected: when === w }} onPress={() => setWhen(w)} className={`rounded-full border border-line px-3 py-2 ${when === w ? 'bg-accent' : ''}`}>
              <Text className={`text-xs font-semibold ${when === w ? 'text-onAccent' : 'text-ink'}`}>{w}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={handleAdd} className="h-11 items-center justify-center rounded-full bg-accent">
          <Text className="font-semibold text-onAccent">Add reminder</Text>
        </Pressable>
      </View>
      {isLoading && <ActivityIndicator color={colors.accent} />}
      {(isError || add.isError) && <Empty title="Can’t reach the server" note="Check the connection and try again." />}
      {!isLoading && !isError && !upcoming.length && <Empty title="Nothing planned" note="Ask Nibo to remind you of something." />}
      {!!upcoming.length && <Group title="Coming up">{upcoming.map(renderItem)}</Group>}
      {!!done.length && <Group title="Done">{done.map(renderItem)}</Group>}
      <MockNote>These do not ring or notify yet.</MockNote>
    </Screen>
  );
};
