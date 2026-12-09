import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CountUp, SpeedLines } from '../components/blocks';
import { RankBadge } from '../components/RankBadge';
import { Btn, Chroma, Jp, Label, Mono, Mosh, success, useReducedMotion } from '../components/ui';
import { EX_BY_ID } from '../data/exercises';
import { evaluateLift, fmtLoad } from '../logic/strength';
import { standings, useStrength } from '../logic/useStrength';
import { useNav } from '../nav';
import { RankChange } from '../store/store';
import { C, F } from '../theme/tokens';

/** Klatkowy glitch-cięcie napisu AWANS co ~2,6 s. */
function Sliced({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const f = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const step = (v: number, d: number) => Animated.timing(f, { toValue: v, duration: 0, delay: d, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(0, 2290), step(1, 0), step(2, 52), step(3, 52), step(0, 52), step(0, 150)]));
    loop.start();
    return () => loop.stop();
  }, [reduced]);
  const tx = f.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [0, -6, 7, -3] });
  const skew = f.interpolate({ inputRange: [0, 1, 2, 3], outputRange: ['0deg', '-8deg', '6deg', '0deg'] });
  return <Animated.View style={{ transform: [{ translateX: tx }, { skewX: skew }] }}>{children}</Animated.View>;
}

export function RankUpScreen({ change }: { change: RankChange }) {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const s = useStrength();
  const ex = EX_BY_ID[change.exId];
  const oldRatio = change.oldLoad != null ? evaluateLift(change.exId, change.oldLoad, s.body).ratio : 0;
  const newRatio = evaluateLift(change.exId, change.newLoad, s.body).ratio;
  const [replayKey, setReplayKey] = useState(0);

  // kogo przebito: znajomi z wynikiem między starym a nowym
  const board = standings(s.people, change.exId);
  const oldLv = change.oldLoad != null ? evaluateLift(change.exId, change.oldLoad, s.body).level : 0;
  const passed = board.filter((b) => !b.me && b.level >= oldLv && b.level < evaluateLift(change.exId, change.newLoad, s.body).level);

  useEffect(() => { success(); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: C.ink000 }}>
      <View style={{ height: '46%', overflow: 'hidden' }}>
        <SpeedLines cx={0.5} cy={0.58} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Odtwórz animację" onPress={() => setReplayKey((k) => k + 1)} style={{ borderWidth: 4, borderColor: C.ink000 }}>
            <RankBadge key={replayKey} rank={change.newRank} size="xl" stamp delay={250} />
          </Pressable>
        </View>
      </View>
      <Mosh />
      <Mosh thin style={{ marginTop: 3, transform: [{ scaleX: -1 }] }} />
      <View style={{ flex: 1, padding: 20, paddingBottom: 20 + insets.bottom, justifyContent: 'space-between' }}>
        <View>
          <Jp style={{ color: C.violet }}>限界突破 · ランクアップ</Jp>
          <Sliced>
            <Chroma mode="mosh" style={{ fontFamily: F.poster, fontSize: 64, lineHeight: 66, color: C.text }}>AWANS</Chroma>
          </Sliced>
          <Text style={{ fontFamily: F.sansBold, fontSize: 18, color: C.text, marginTop: 6 }}>{ex.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16, marginTop: 10 }}>
            <View>
              <Label>Ranga</Label>
              <Mono size={22}>{change.oldRank} → <Text style={{ color: C.violet }}>{change.newRank}</Text></Mono>
            </View>
            <View>
              <Label>Wynik</Label>
              <CountUp key={replayKey} from={oldRatio} to={newRatio} suffix="×" style={{ fontFamily: F.monoBold, fontSize: 34, lineHeight: 40, color: C.text }} />
            </View>
          </View>
          <Label style={{ marginTop: 8 }}>
            {fmtLoad(ex, change.newLoad)} · 1RM{passed.length ? ` · wyprzedzasz: ${passed.map((p) => p.name).join(', ')}` : ''}
          </Label>
        </View>
        <View style={{ gap: 8 }}>
          <Btn
            label="Pochwal się"
            onPress={() =>
              Share.share({ message: `OVERLOAD: AWANS ${change.oldRank} → ${change.newRank} w ćwiczeniu ${ex.name}. ${fmtLoad(ex, change.newLoad)}, ${newRatio.toFixed(2)}× masy ciała.` }).catch(() => {})
            }
          />
          <Btn label="Dalej" variant="ghost" onPress={nav.pop} />
        </View>
      </View>
    </View>
  );
}
