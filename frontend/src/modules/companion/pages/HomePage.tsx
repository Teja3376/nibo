import { router, useIsFocused } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { BackHandler, Image, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { FloatingDock } from '@/modules/companion/components/FloatingDock';
import { DotReveal } from '@/modules/companion/components/DotReveal';
import { HomeMenu } from '@/modules/companion/components/HomeMenu';
import { Onboarding } from '@/modules/companion/components/Onboarding';
import { Splash } from '@/modules/companion/components/Splash';
import { useKeyboardHeight } from '@/modules/companion/hooks/useKeyboardHeight';
import { useLife } from '@/modules/companion/hooks/useLife';
import { useRoomTaps } from '@/modules/companion/hooks/useRoomTaps';
import { useConversation } from '@/modules/conversation/hooks/useConversation';
import { SUGGESTIONS } from '@/modules/conversation/welcome';
import { GAMES, type GameId } from '@/modules/game/constants/games';
import RoomView from '@/modules/room/RoomView';
import { useSchedule } from '@/modules/schedule/hooks/useSchedule';
import { useCompanionStore } from '@/store/companionStore';
import { usePreferences } from '@/store/preferencesStore';
import { colors } from '@/theme/tokens';
import type { FurnitureThing, RoomThing } from '@/types/character';

const BUSY = { idle: null, greeting: 'Nibo noticed you…', listening: 'Listening', thinking: 'Nibo is thinking…', speaking: 'Nibo is talking' } as const;

export const HomePage = () => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const focused = useIsFocused();
  const [panel, setPanel] = useState(false);
  const [notice, setNotice] = useState('');
  const [typing, setTyping] = useState(false);
  const [suggest, setSuggest] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [fetching, setFetching] = useState<GameId | null>(null); // Nibo is going for a game card
  const [picked, setPicked] = useState(false);
  // first install only; a retry or a later launch goes straight to the room
  const [intro, setIntro] = useState(() => !usePreferences.getState().onboarded && !usePreferences.getState().opened);
  const [played, setPlayed] = useState(false);
  const [slow, setSlow] = useState(false);
  const { state, activity, emotion, lights, speech, you, says, asking, together, set } = useCompanionStore();
  const { onboarded, captions } = usePreferences();

  const meeting = !onboarded;
  const opened = ready && (!intro || played); // the app's own controls may appear
  const pending = useSchedule().data?.filter((s) => !s.done).length ?? 0;
  const { send, greet, interrupt, meet, call, askSeries, remark } = useConversation();
  useLife(opened && focused && !panel && !typing && !meeting && !together && !fetching, askSeries, remark);

  const tapThing = useRoomTaps(setNotice);

  const handleSend = (text: string) => {
    setFetching(null); // talking to Nibo calls it away from a game card
    setSuggest(false);
    send(text);
  };
  const handleMet = (name: string) => {
    setSuggest(true); // offer ideas once, right after the first meeting
    meet(name);
  };
  const handleThing = (thing: RoomThing) => {
    const game = GAMES.find((g) => thing === `game:${g.id}`);
    if (!game) return tapThing(thing as FurnitureThing);
    interrupt();
    set({ activity: 'idle', together: false, asking: false, you: '', says: '' });
    setNotice(`${game.title}!`);
    setFetching(game.id);
  };
  const handleEnter = () => {
    const game = GAMES.find((g) => g.id === fetching);
    if (game) router.navigate(game.route);
    // once the game has faded in, put the room back for when you return
    setTimeout(() => { setPicked(false); setFetching(null); }, 800);
  };
  const handleOpened = () => {
    usePreferences.getState().set({ opened: true });
    setPlayed(true);
  };
  const handleRetry = () => {
    setIntro(false);
    setSlow(false);
    setFailed('');
    setReady(false);
    setAttempt((n) => n + 1);
  };

  useEffect(() => {
    // a very slow or stuck load gets a way out, while it keeps loading
    if (ready) return;
    const timer = setTimeout(() => setSlow(true), 40_000);
    return () => clearTimeout(timer);
  }, [ready, attempt]);

  useEffect(() => {
    if (opened && (meeting || usePreferences.getState().greet)) greet();
    // greet once each time the room is built
  }, [opened]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // ideas are a one-time nudge, not a fixture
    if (!suggest || state !== 'idle') return;
    const timer = setTimeout(() => setSuggest(false), 12_000);
    return () => clearTimeout(timer);
  }, [suggest, state]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 1800);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    // Android back closes what is open before it leaves the app
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!focused || (!panel && !typing)) return false;
      setPanel(false);
      setTyping(false);
      return true;
    });
    return () => back.remove();
  }, [focused, panel, typing]);

  return (
    <View className="flex-1 bg-night">
      <View className="absolute inset-0">
        <RoomView
          key={attempt}
          state={state}
          activity={activity}
          emotion={emotion}
          lights={lights}
          speech={speech}
          paused={!focused}
          together={together}
          fetching={fetching}
          opening={intro}
          onOpened={async () => handleOpened()}
          onPicked={async () => setPicked(true)}
          lift={keyboard / height}
          onReady={async () => setReady(true)}
          onPreview={async () => {}}
          onError={async (message) => {
            console.warn('Nibo could not load:', message);
            if (attempt === 0) return handleRetry(); // one quiet second try
            setFailed(message);
          }}
          onTapNibo={async () => { if (meeting) return; setFetching(null); call(); }}
          onTapThing={async (thing) => { if (!meeting) handleThing(thing); }}
          dom={{ scrollEnabled: false, style: { flex: 1 } }}
        />
      </View>

      {!ready && (intro && !failed && !slow ? (
        // the same picture as the system splash, so there is no blank frame before the dark room
        <View testID="waking" style={styles.launch} onLayout={() => void SplashScreen.hideAsync()}>
          <Image source={require('@/../assets/images/splash-icon.png')} style={styles.launchIcon} />
        </View>
      ) : (
        <Splash failed={!!failed || slow} onRetry={handleRetry} />
      ))}

      {picked && <DotReveal onFull={handleEnter} />}

      {opened && (
        <KeyboardAvoidingView behavior="padding" className="flex-1 justify-between" pointerEvents="box-none">
          <View style={{ paddingTop: insets.top + 8 }} className="gap-2" pointerEvents="box-none">
            {!meeting && (
              <View className="flex-row justify-end px-4" pointerEvents="box-none">
                <IconButton testID="menu" icon={panel ? 'close' : 'menu'} label={panel ? 'Close menu' : 'Menu'} dot={!panel && pending > 0} onPress={() => setPanel(!panel)} />
              </View>
            )}
            {panel && <HomeMenu pending={pending} onClose={() => setPanel(false)} />}
            {!!notice && !panel && (
              <View testID="notice" className="self-center rounded-full border border-line bg-glass px-4 py-2">
                <Text className="text-sm font-semibold text-ink">{notice}</Text>
              </View>
            )}
          </View>

          <View style={{ paddingBottom: keyboard ? 8 : insets.bottom + 12 }} className="gap-2.5" pointerEvents="box-none">
            {(captions || meeting) && !!(you || says) && !panel && (
              <View testID="caption" accessibilityLiveRegion="polite" className="mx-5 max-h-32 rounded-lg border border-line bg-glass px-4 py-3">
                <ScrollView>
                  {!!you && <Text numberOfLines={2} className="text-center text-xs text-soft">{you}</Text>}
                  {!!says && <Text className="text-center text-base font-semibold text-ink">{says}</Text>}
                </ScrollView>
              </View>
            )}
            {!meeting && (asking || (suggest && state !== 'thinking')) && !typing && (
              <View className="flex-row flex-wrap justify-center gap-2 px-4" pointerEvents="box-none">
                {(asking ? ['Ok, go and watch', 'Stay with me'] : SUGGESTIONS).map((label) => (
                  <Pressable key={label} testID={`chip-${label}`} accessibilityRole="button" onPress={() => handleSend(label)} className="min-h-12 justify-center rounded-full border border-line bg-glass px-4 active:opacity-60">
                    <Text className="text-sm font-semibold text-ink">{label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {!meeting && !typing && activity === 'watch' && state === 'idle' && (
              <Pressable testID="together" accessibilityRole="button" onPress={() => set({ together: !together })} className="min-h-12 justify-center self-center rounded-full border border-line bg-glass px-5 active:opacity-60">
                <Text className="text-sm font-semibold text-ink">{together ? 'Back to room' : 'Sit with Nibo'}</Text>
              </Pressable>
            )}
            {meeting ? (
              <Onboarding onDone={handleMet} />
            ) : (
              <FloatingDock
                open={typing}
                onOpenChange={(open) => { setTyping(open); if (open) setPanel(false); else Keyboard.dismiss(); }}
                busy={BUSY[state]}
                placeholder="Say something to Nibo"
                onSend={handleSend}
                onStop={interrupt}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  launch: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.night },
  launchIcon: { width: 200, height: 200 },
});
