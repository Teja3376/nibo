import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { googleAvailable, signInWithGoogle } from '@/services/api';
import { queryClient } from '@/services/queryClient';
import { usePreferences } from '@/store/preferencesStore';
import { colors } from '@/theme/tokens';

const STEPS = ['signin', 'name', 'age', 'languages', 'permissions'] as const;
const LANGUAGES = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam'];
// nothing is requested from the phone yet; this says what will be, and why
const PERMISSIONS = [
  ['Internet', 'To save your chats and answer questions', 'In use'],
  ['Notifications', 'So reminders can ring', 'Asked when reminders can ring'],
  ['Microphone', 'So you can talk to Nibo', 'Asked when Nibo can hear'],
] as const;
const TITLES = { signin: 'Sign in to keep your memories', name: 'What should Nibo call you?', age: 'How old are you?', languages: 'Which languages do you like?', permissions: 'What Nibo may ask for' };

// The first meeting, one small question at a time, with Nibo still in view.
export const Onboarding = ({ onDone }: { onDone: (name: string) => void }) => {
  const [index, setIndex] = useState(0);
  const [google, setGoogle] = useState(false);
  const [problem, setProblem] = useState('');
  const { name, age, languages, set } = usePreferences();

  const step = STEPS[index];
  const badAge = step === 'age' && !!age && !(Number(age) >= 1 && Number(age) <= 120);
  const last = index === STEPS.length - 1;

  const handleNext = () => (last ? onDone(usePreferences.getState().name.trim()) : setIndex(index + 1));
  const handleSkip = () => {
    if (step === 'name') set({ name: '' });
    if (step === 'age') set({ age: '' });
    handleNext();
  };
  const handleGoogle = async () => {
    setProblem('');
    try {
      const first = await signInWithGoogle();
      if (first === null) return;
      if (first) set({ name: first });
      await queryClient.invalidateQueries();
      setIndex(1);
    } catch (e) {
      console.warn('Google sign-in failed:', e instanceof Error ? e.message : 'unknown');
      setProblem('Sign-in did not work. Try again, or skip for now.');
    }
  };
  const toggleLanguage = (language: string) =>
    set({ languages: languages.includes(language) ? languages.filter((l) => l !== language) : [...languages, language] });

  useEffect(() => {
    // an unreachable or unconfigured server just means no button
    googleAvailable().then(setGoogle, () => setGoogle(false));
  }, []);

  return (
    <View testID="onboarding" className="mx-4 gap-3 rounded-lg border border-line bg-solid p-4">
      <Text className="text-xs text-soft">Step {index + 1} of {STEPS.length}</Text>
      <Text accessibilityRole="header" className="text-xl font-bold text-ink">{TITLES[step]}</Text>

      {step === 'signin' && (
        <>
          {google ? (
            <Pressable testID="google" accessibilityRole="button" onPress={handleGoogle} className="h-12 items-center justify-center rounded-full bg-ink active:opacity-70">
              <Text className="text-base font-semibold text-night">Continue with Google</Text>
            </Pressable>
          ) : (
            <Text className="text-sm text-soft">Google sign-in is not set up on this server yet.</Text>
          )}
          {!!problem && <Text accessibilityLiveRegion="polite" className="text-sm text-danger">{problem}</Text>}
        </>
      )}

      {step === 'name' && (
        <TextInput accessibilityLabel="Your name" testID="onboarding-name" className="h-12 rounded-sm border border-line px-3 text-ink" placeholder="Your name" placeholderTextColor={colors.soft} maxLength={24} value={name} onChangeText={(v) => set({ name: v })} onSubmitEditing={handleNext} />
      )}

      {step === 'age' && (
        <>
          <TextInput accessibilityLabel="Your age" testID="onboarding-age" className="h-12 rounded-sm border border-line px-3 text-ink" placeholder="Age" placeholderTextColor={colors.soft} keyboardType="number-pad" maxLength={3} value={age} onChangeText={(v) => set({ age: v.replace(/\D/g, '') })} />
          <Text className="text-xs text-soft">{badAge ? 'Enter an age from 1 to 120.' : 'Stays on this phone.'}</Text>
        </>
      )}

      {step === 'languages' && (
        <>
          <View className="flex-row flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <Pressable key={l} accessibilityRole="checkbox" accessibilityState={{ checked: languages.includes(l) }} onPress={() => toggleLanguage(l)} className={`min-h-12 justify-center rounded-full border border-line px-4 ${languages.includes(l) ? 'bg-accent' : ''}`}>
                <Text className={`text-sm font-semibold ${languages.includes(l) ? 'text-onAccent' : 'text-ink'}`}>{l}</Text>
              </Pressable>
            ))}
          </View>
          <Text className="text-xs text-soft">Nibo speaks English for now. Your choice is saved for later.</Text>
        </>
      )}

      {step === 'permissions' && (
        <ScrollView className="max-h-56">
          {PERMISSIONS.map(([title, why, status]) => (
            <View key={title} className="border-b border-line py-2">
              <Text className="text-base text-ink">{title}</Text>
              <Text className="text-xs text-soft">{why} · {status}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      <View className="flex-row justify-end gap-2">
        {!last && (
          <Pressable testID="chip-Skip" accessibilityRole="button" onPress={handleSkip} className="min-h-12 justify-center rounded-full border border-line px-5 active:opacity-60">
            <Text className="text-sm font-semibold text-ink">Skip</Text>
          </Pressable>
        )}
        {step !== 'signin' && (
          <Pressable testID="onboarding-next" accessibilityRole="button" accessibilityState={{ disabled: badAge }} disabled={badAge} onPress={handleNext} className={`min-h-12 justify-center rounded-full bg-accent px-6 active:opacity-70 ${badAge ? 'opacity-40' : ''}`}>
            <Text className="text-sm font-semibold text-onAccent">{last ? 'Meet Nibo' : 'Continue'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};
