import { DotGothic16_400Regular } from '@expo-google-fonts/dotgothic16';
import { RubikDirt_400Regular } from '@expo-google-fonts/rubik-dirt';
import { RubikGlitch_400Regular } from '@expo-google-fonts/rubik-glitch';
import { SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, Pressable, Text, View } from 'react-native';
import { CloudProvider, codeFromUrl, useCloud } from './src/cloud/cloud';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap } from './src/components/ui';
import { Nav, NavCtx, Route, Tab } from './src/nav';
import { ExerciseScreen } from './src/screens/Exercise';
import { HomeScreen } from './src/screens/Home';
import { MuscleScreen } from './src/screens/Muscle';
import { Onboarding } from './src/screens/Onboarding';
import { PlanEditor } from './src/screens/PlanEditor';
import { ProfileScreen } from './src/screens/Profile';
import { RankingScreen } from './src/screens/Ranking';
import { RankUpScreen } from './src/screens/RankUp';
import { SessionScreen } from './src/screens/Session';
import { SummaryScreen } from './src/screens/Summary';
import { TrainScreen } from './src/screens/Train';
import { StoreProvider, useStore } from './src/store/store';
import { C, F } from './src/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

const TABS: { id: Tab; label: string; jp: string }[] = [
  { id: 'home', label: 'Start', jp: 'ホーム' },
  { id: 'train', label: 'Trening', jp: 'セット' },
  { id: 'ranking', label: 'Ranking', jp: 'ランク' },
  { id: 'profile', label: 'Profil', jp: 'プロフ' },
];

function Shell() {
  const { state, ready } = useStore();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('home');
  const [stack, setStack] = useState<Route[]>([]);
  const cloud = useCloud();
  const url = Linking.useURL();
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  // link-zaproszenie overload://add/OVL-XXXX
  useEffect(() => {
    const code = codeFromUrl(url);
    if (code) setPendingCode(code);
  }, [url]);
  useEffect(() => {
    if (!pendingCode || !state.onboarded) return;
    if (!cloud.session) {
      setTab('profile');
      Alert.alert('Zaproszenie od znajomego', `Zaloguj się w profilu, a dodam kod ${pendingCode}.`);
      return;
    }
    const code = pendingCode;
    setPendingCode(null);
    cloud.addFriend(code)
      .then((f) => Alert.alert('Dodano znajomego', `${f.name || code} jest teraz w twoim rankingu.`))
      .catch((e) => Alert.alert('Nie udało się dodać', e instanceof Error ? e.message : String(e)));
  }, [pendingCode, cloud.session, state.onboarded]);

  const nav = useMemo<Nav>(
    () => ({
      tab,
      setTab: (t) => { setStack([]); setTab(t); },
      push: (r) => setStack((s) => [...s, r]),
      pop: () => setStack((s) => s.slice(0, -1)),
      replace: (r) => setStack((s) => [...s.slice(0, -1), r]),
    }),
    [tab],
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) { nav.pop(); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [stack, tab]);

  if (!ready) return null;
  if (!state.onboarded) return <Onboarding />;

  const top = stack[stack.length - 1];
  const renderRoute = (r: Route) => {
    switch (r.name) {
      case 'muscle': return <MuscleScreen id={r.id} />;
      case 'exercise': return <ExerciseScreen id={r.id} />;
      case 'plan': return <PlanEditor id={r.id} />;
      case 'session': return <SessionScreen />;
      case 'summary': return <SummaryScreen changes={r.changes} />;
      case 'rankup': return <RankUpScreen change={r.change} />;
    }
  };

  return (
    <NavCtx.Provider value={nav}>
      <View style={{ flex: 1, backgroundColor: C.ink000, paddingTop: insets.top }}>
        <View style={{ flex: 1 }}>
          {tab === 'home' && <HomeScreen />}
          {tab === 'train' && <TrainScreen />}
          {tab === 'ranking' && <RankingScreen />}
          {tab === 'profile' && <ProfileScreen />}
        </View>
        {/* pasek zakładek */}
        <View style={{ flexDirection: 'row', borderTopWidth: 2, borderColor: C.lineStrong, backgroundColor: C.ink100, paddingBottom: insets.bottom }}>
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t.label}
                onPress={() => { tap(); nav.setTab(t.id); }}
                style={{ flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 2 }}
              >
                {on && <View style={{ position: 'absolute', top: -2, left: 10, right: 10, height: 4, backgroundColor: C.magenta }} />}
                {on && <View style={{ position: 'absolute', top: 2, left: 14, right: 6, height: 2, backgroundColor: C.cyan }} />}
                <Text style={{ fontFamily: F.jp, fontSize: 10, color: on ? C.violet : C.textFaint }}>{t.jp}</Text>
                <Text style={{ fontFamily: F.monoBold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', color: on ? C.text : C.textMuted }}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {top && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.ink000, paddingTop: top.name === 'rankup' ? 0 : insets.top, paddingBottom: insets.bottom }}>
            {renderRoute(top)}
          </View>
        )}
      </View>
    </NavCtx.Provider>
  );
}

export default function App() {
  const [loaded] = useFonts({
    RubikDirt_400Regular, RubikGlitch_400Regular, DotGothic16_400Regular,
    SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold, SpaceMono_400Regular, SpaceMono_700Bold,
  });
  const onLayout = useCallback(() => { if (loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <CloudProvider>
          <View style={{ flex: 1, backgroundColor: C.ink000 }} onLayout={onLayout}>
            <StatusBar style="light" />
            <Shell />
          </View>
        </CloudProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
