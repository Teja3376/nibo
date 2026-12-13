import { useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';

import { Empty, Group, Row } from '@/components/ui/List';
import { confirmDelete } from '@/components/ui/confirm';
import { Screen } from '@/components/ui/Screen';
import { useConversationActions, useConversations } from '@/modules/history/hooks/useConversations';
import { colors } from '@/theme/tokens';

export const HistoryPage = () => {
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const { data = [], isLoading, isError } = useConversations();
  const { clear } = useConversationActions();

  const needle = search.trim().toLowerCase();
  const shown = data.filter((c) => !needle || c.title.toLowerCase().includes(needle) || c.messages.some((m) => m.text.toLowerCase().includes(needle)));

  const handleClear = () =>
    confirmDelete('Delete all conversations?', 'This cannot be undone.', 'Delete', () => clear.mutate());

  return (
    <Screen title="Conversations">
      <TextInput accessibilityLabel="Search conversations" className="h-12 rounded-md border border-line bg-solid px-4 text-ink" placeholder="Search" placeholderTextColor={colors.soft} value={search} onChangeText={setSearch} />
      {isLoading && <ActivityIndicator color={colors.accent} />}
      {isError && <Empty title="Can’t reach the server" note="Check the connection and try again." />}
      {!isLoading && !isError && !shown.length && <Empty title={needle ? 'No matches' : 'Nothing yet'} note={needle ? 'Try another word.' : 'Talk to Nibo and it will appear here.'} />}
      {shown.map((c) => (
        <Group key={c.id}>
          <Row title={c.title} note={`${c.startedAt} · ${c.messages.length} messages`} onPress={() => setOpenId(openId === c.id ? null : c.id)} />
          {openId === c.id && (
            <View className="gap-2 p-3">
              {c.messages.map((m) => (
                <View key={m.id} className={`max-w-[85%] rounded-md border border-line px-3 py-2 ${m.who === 'me' ? 'self-end bg-line' : 'self-start'}`}>
                  <Text className="text-ink">{m.text}</Text>
                </View>
              ))}
            </View>
          )}
        </Group>
      ))}
      {!!data.length && (
        <Group>
          <Row title="Delete all conversations" danger onPress={handleClear} />
        </Group>
      )}
    </Screen>
  );
};
