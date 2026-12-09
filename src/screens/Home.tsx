import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { HeatLegend, MuscleMap } from '../components/MuscleMap';
import { RankBadge, RankChip } from '../components/RankBadge';
import { TodayCard } from '../components/week';
import { Body, Chroma, Jp, Label, Mono, Mosh, Panel, wide } from '../components/ui';
import { MUSCLES, MuscleId } from '../data/exercises';
import { useStrength } from '../logic/useStrength';
import { useNav } from '../nav';
import { useStore } from '../store/store';
import { C, F } from '../theme/tokens';

export function HomeScreen() {
  const { state } = useStore();
  const nav = useNav();
  const s = useStrength();

  const list = (Object.keys(MUSCLES) as MuscleId[])
    .map((id) => s.muscles[id])
    .sort((a, b) => (b.level ?? -1) - (a.level ?? -1));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 18 }}>
      {/* ranga ogólna */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        {s.overallRank ? <RankBadge rank={s.overallRank} size="lg" stamp tilt={-3} /> : <View style={{ width: 84, height: 84, borderWidth: 2, borderStyle: 'dashed', borderColor: C.lineStrong }} />}
        <View style={{ flex: 1 }}>
          <Jp style={{ color: C.violet }}>限界突破</Jp>
          <Chroma style={{ fontFamily: F.poster, fontSize: 30, lineHeight: 32, color: C.text, textTransform: 'uppercase' }} numberOfLines={1}>
            {state.profile.name || 'Overload'}
          </Chroma>
          <Label>
            Ranga ogólna {s.overallRank ?? '—'}
            {s.myPos ? ` · #${s.myPos} wśród znajomych` : ''}
          </Label>
        </View>
      </View>

      <TodayCard />

      <Mosh />

      {/* mapa siły */}
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 }}>
          <View>
            <Jp style={{ color: C.violet }}>筋力マップ</Jp>
            <Chroma style={{ fontFamily: F.poster, fontSize: 34, lineHeight: 36, color: C.text, textTransform: 'uppercase' }}>{wide('Mapa siły')}</Chroma>
          </View>
          <Label>Tapnij mięsień</Label>
        </View>
        <Panel padding={6} style={{ backgroundColor: C.ink000 }}>
          <MuscleMap muscles={s.muscles} onSelect={(id) => nav.push({ name: 'muscle', id })} />
        </Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, marginTop: 12 }}>
          {list.map((m) => (
            <Pressable
              key={m.id}
              accessibilityRole="button"
              onPress={() => nav.push({ name: 'muscle', id: m.id })}
              style={({ pressed }) => ({
                width: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, height: 44,
                borderBottomWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.ink100 : 'transparent',
              })}
            >
              <RankChip rank={m.rank} />
              <Body style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>{MUSCLES[m.id].name}</Body>
              <Mono size={12} style={{ color: C.textMuted }}>{m.ratio != null ? m.ratio.toFixed(2) + '×' : 'dodaj'}</Mono>
            </Pressable>
          ))}
        </View>
        <HeatLegend />
      </View>
    </ScrollView>
  );
}
