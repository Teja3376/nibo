import { Pressable } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Empty, Group, Row, ToggleRow } from '@/components/ui/List';
import { confirmDelete } from '@/components/ui/confirm';
import { Screen } from '@/components/ui/Screen';
import { useMemories, useMemoryActions } from '@/modules/memory/hooks/useMemories';
import { usePreferences } from '@/store/preferencesStore';
import { colors } from '@/theme/tokens';

export const MemoryPage = () => {
  const remember = usePreferences((s) => s.remember);
  const setPreference = usePreferences((s) => s.set);

  const { data = [], isError } = useMemories();
  const { remove, clear } = useMemoryActions();

  const groups = [...new Set(data.map((m) => m.group))];

  const handleClear = () =>
    confirmDelete('Forget everything?', 'Nibo will lose all of these.', 'Forget', () => clear.mutate());

  return (
    <Screen title="What Nibo remembers">
      <Group>
        <ToggleRow title="Remember new things" note="Only what you choose to share" value={remember} onChange={(v) => setPreference({ remember: v })} />
      </Group>
      {isError && <Empty title="Can’t reach the server" note="Check the connection and try again." />}
      {!isError && !data.length && <Empty title="Nothing remembered" note="Say “remember that I like tea” to Nibo." />}
      {groups.map((group) => (
        <Group key={group} title={group}>
          {data.filter((m) => m.group === group).map((m) => (
            <Row
              key={m.id}
              title={m.text}
              note={m.source}
              right={
                <Pressable accessibilityLabel={`Forget: ${m.text}`} hitSlop={10} onPress={() => remove.mutate(m.id)}>
                  <Icon name="trash" color={colors.soft} />
                </Pressable>
              }
            />
          ))}
        </Group>
      ))}
      {!!data.length && (
        <Group>
          <Row title="Forget everything" danger onPress={handleClear} />
        </Group>
      )}
    </Screen>
  );
};
