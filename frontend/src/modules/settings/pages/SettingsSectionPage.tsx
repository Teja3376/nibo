import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, TextInput } from 'react-native';

import { ChoiceRows, Group, MockNote, Row, ToggleRow } from '@/components/ui/List';
import { Screen } from '@/components/ui/Screen';
import { SECTIONS, type SectionId } from '@/modules/settings/constants/sections';
import { exportData } from '@/services/api';
import { usePreferences, type Preferences } from '@/store/preferencesStore';
import { colors } from '@/theme/tokens';

export const SettingsSectionPage = () => {
  const { section } = useLocalSearchParams<{ section: string }>();
  const prefs = usePreferences();
  const [exportNote, setExportNote] = useState('A file with your conversations and schedule');

  const id: SectionId = section && section in SECTIONS ? (section as SectionId) : 'about';

  const handleExport = async () => {
    setExportNote('Preparing…');
    try {
      await Linking.openURL((await exportData()).url);
      setExportNote('Ready. The link works for ten minutes.');
    } catch {
      setExportNote('Could not export. Check the connection and try again.');
    }
  };

  const toggle = (key: keyof Preferences, title: string, note?: string) => (
    <ToggleRow title={title} note={note} value={Boolean(prefs[key])} onChange={(v) => prefs.set({ [key]: v })} />
  );

  const body = {
    profile: (
      <>
        <TextInput accessibilityLabel="Your name" className="h-12 rounded-md border border-line bg-solid px-4 text-ink" placeholder="What should Nibo call you?" placeholderTextColor={colors.soft} maxLength={24} value={prefs.name} onChangeText={(name) => prefs.set({ name })} />
      </>
    ),
    voice: (
      <>
        <Group>
          {toggle('speak', 'Speak replies aloud', 'Uses this phone’s voice')}
          {toggle('captions', 'Show captions')}
        </Group>
        <Group title="Speed">
          <ChoiceRows options={[{ value: 0.85, title: 'Slower' }, { value: 1, title: 'Normal' }, { value: 1.2, title: 'Faster' }]} value={prefs.rate} onChange={(rate) => prefs.set({ rate })} />
        </Group>
        <MockNote>Nibo cannot hear you yet. Type to talk.</MockNote>
      </>
    ),
    privacy: (
      <>
        <Group>
          {toggle('saveHistory', 'Save conversation history')}
          {toggle('remember', 'Remember things about me')}
        </Group>
        <Group title="Rules Nibo always follows">
          <Row title="No payments or banking" note="Never available" />
          <Row title="Asks first" note="Before calling, sending or deleting" />
        </Group>
        <Group>
          <Row title="See what Nibo remembers" onPress={() => router.push('/memory')} />
          <Row title="See conversations" onPress={() => router.push('/history')} />
          <Row title="Export my data" note={exportNote} onPress={handleExport} />
        </Group>
        <MockNote>Preferences stay on this phone. Conversations, schedule, memories and game scores are saved on the server. Questions Nibo cannot answer itself are sent to Google Gemini.</MockNote>
      </>
    ),
    character: (
      <Group>
        {toggle('greet', 'Greet me when I arrive')}
        {toggle('wander', 'Let Nibo do its own things', 'Sofa, desk and back')}
        <Row title="Reduced motion" note="Follows your phone’s accessibility setting" />
      </Group>
    ),
    about: (
      <>
        <Group>
          <Row title="Nibo" note="Version 1.0.0 (development)" />
                  </Group>
        <Group>
          <Row title="Meet Nibo again" note="Replays the first hello" onPress={() => { prefs.set({ onboarded: false, opened: false, name: '' }); router.dismissAll(); }} />
        </Group>
      </>
    ),
  }[id];

  return <Screen title={SECTIONS[id].title}>{body}</Screen>;
};
