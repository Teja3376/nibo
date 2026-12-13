import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import type { Result } from '@/modules/game/engine/game';
import GameView from '@/modules/game/GameView';
import { feel } from '@/modules/game/haptics';
import { saveRun } from '@/services/api';
import { usePreferences } from '@/store/preferencesStore';

export const GamePage = () => {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(Result & { record: boolean }) | null>(null);
  const best = usePreferences((s) => s.best);
  const sound = usePreferences((s) => s.gameSound);
  const setPreference = usePreferences((s) => s.set);

  const handleOver = (done: Result) => {
    const { best: before, runs, stars, set } = usePreferences.getState();
    set({ best: Math.max(before, done.score), runs: runs + 1, stars: stars + done.stars });
    setResult({ ...done, record: done.score > before });
    // the phone keeps the score either way
    saveRun('space', done).catch((e: unknown) => console.warn('Score not saved to the server:', e instanceof Error ? e.message : 'unknown'));
  };
  const handleAgain = () => {
    setResult(null);
    setRun((n) => n + 1);
  };
  const handleRetry = () => {
    setFailed(false);
    setReady(false);
    setAttempt((n) => n + 1);
  };
  const handleBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  useEffect(() => {
    const watch = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => watch.remove();
  }, []);

  return (
    <View className="flex-1 bg-night">
      <View className="absolute inset-0">
        <GameView
          key={attempt}
          run={run}
          paused={!focused || !active}
          sound={sound}
          onEvent={async (event) => feel(event)}
          onReady={async () => setReady(true)}
          onOver={async (done) => handleOver(done)}
          onError={async (message) => {
            console.warn('The game could not load:', message);
            setFailed(true);
          }}
          dom={{ scrollEnabled: false, style: { flex: 1 } }}
        />
      </View>

      <View style={{ paddingTop: insets.top + 8 }} className="flex-row justify-end gap-2 px-4" pointerEvents="box-none">
        <IconButton testID="game-sound" icon={sound ? 'sound' : 'mute'} label={sound ? 'Mute the game' : 'Turn game sound on'} onPress={() => setPreference({ gameSound: !sound })} />
        <IconButton testID="game-close" icon="close" label="Back to Nibo" onPress={handleBack} />
      </View>

      {(!ready || failed) && (
        <View className="flex-1 items-center justify-center gap-4 px-6" pointerEvents="box-none">
          <Text className="text-center text-base text-soft">{failed ? 'The ship didn’t start.' : 'Nibo is starting the ship…'}</Text>
          {failed && (
            <Pressable accessibilityRole="button" onPress={handleRetry} className="h-12 justify-center rounded-full bg-accent px-6 active:opacity-70">
              <Text className="text-base font-semibold text-onAccent">Try again</Text>
            </Pressable>
          )}
        </View>
      )}

      {result && (
        <View className="flex-1 items-center justify-center px-6" pointerEvents="box-none">
          <View testID="game-over" accessibilityLiveRegion="polite" className="w-full max-w-xs items-center gap-3 rounded-lg border border-line bg-glass p-5">
            <Text className="text-xl font-bold text-ink">{result.record ? 'You lost, with a new best!' : 'You lost!'}</Text>
            <Text className="text-center text-base text-soft">Score {result.score} · Best {best}{'\n'}{result.seconds} s flown · {result.stars} stars</Text>
            <Pressable testID="game-again" accessibilityRole="button" onPress={handleAgain} className="h-12 w-full items-center justify-center rounded-full bg-accent active:opacity-70">
              <Text className="text-base font-semibold text-onAccent">Play again</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={handleBack} className="h-12 w-full items-center justify-center rounded-full border border-line active:opacity-60">
              <Text className="text-base font-semibold text-ink">Back to Nibo</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
};
