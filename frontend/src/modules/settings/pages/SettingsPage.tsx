import { router } from 'expo-router';

import { Group, Row } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { LATER, SECTIONS, type SectionId } from '@/modules/settings/constants/sections';
import { usePreferences } from '@/store/preferencesStore';

export const SettingsPage = () => {
  const name = usePreferences((s) => s.name);

  return (
    <Screen title={name ? `${name}'s Nibo` : 'Settings'}>
      <Group>
        <Row title="What Nibo remembers" note="See and delete memories" onPress={() => router.push('/memory')} />
      </Group>
      <Group>
        {(Object.keys(SECTIONS) as SectionId[]).map((id) => (
          <Row key={id} title={SECTIONS[id].title} note={SECTIONS[id].note} onPress={() => router.push({ pathname: '/settings/[section]', params: { section: id } })} />
        ))}
      </Group>
      <Group title="Coming later">
        {LATER.map(([title, note]) => <Row key={title} title={title} note={note} />)}
      </Group>
    </Screen>
  );
};
