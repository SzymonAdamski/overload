import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { MuscleMap } from '../components/MuscleMap';
import { RankBadge, RankChip } from '../components/RankBadge';
import { Body, Chroma, Jp, Label, Mono, Panel, tap, wide } from '../components/ui';
import { EXERCISES, MUSCLES, MuscleId } from '../data/exercises';
import { evaluateLift, fmtLoad } from '../logic/strength';
import { useStrength } from '../logic/useStrength';
import { useNav } from '../nav';
import { useStore } from '../store/store';
import { C, F } from '../theme/tokens';

/** Kolejność przełączania: od góry ciała w dół. */
const ORDER: MuscleId[] = ['traps', 'shoulders', 'chest', 'back', 'biceps', 'triceps', 'forearms', 'abs', 'lowerBack', 'glutes', 'quads', 'adductors', 'hamstrings', 'calves'];

export function MuscleScreen({ id }: { id: MuscleId }) {
  const nav = useNav();
  const { state } = useStore();
  const s = useStrength();
  const m = s.muscles[id];
  const exs = EXERCISES.filter((e) => e.muscles[id]).sort((a, b) => (b.muscles[id] ?? 0) - (a.muscles[id] ?? 0));
  const chips = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const chipX = useRef<Partial<Record<MuscleId, number>>>({});

  const [side, setSide] = useState<'front' | 'back'>(MUSCLES[id].side === 'back' ? 'back' : 'front');
  // partia z drugiej strony ciała → obróć model
  useEffect(() => {
    const ms = MUSCLES[id].side;
    if (ms !== 'both' && ms !== side) setSide(ms);
  }, [id]);

  const go = (x: MuscleId) => { if (x !== id) { tap(); nav.replace({ name: 'muscle', id: x }); } };
  const step = (d: 1 | -1) => go(ORDER[(ORDER.indexOf(id) + d + ORDER.length) % ORDER.length]);

  // wybrany mięsień zawsze widoczny na pasku
  useEffect(() => {
    const x = chipX.current[id];
    if (x != null) chips.current?.scrollTo({ x: Math.max(0, x - 120), animated: true });
  }, [id]);

  const arrow = (d: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={d < 0 ? 'Poprzednia partia' : 'Następna partia'}
      onPress={() => step(d)}
      style={({ pressed }) => ({ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.lineStrong, backgroundColor: pressed ? C.magenta : C.ink100 })}
    >
      <Text style={{ fontFamily: F.monoBold, fontSize: 22, color: C.text }}>{d < 0 ? '‹' : '›'}</Text>
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }} stickyHeaderIndices={[1]}>
      {/* góra: wróć */}
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <Pressable onPress={nav.pop} accessibilityRole="button" accessibilityLabel="Wróć" hitSlop={12} style={{ alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' }}>
          <Label style={{ color: C.text }}>← Wróć</Label>
        </Pressable>
      </View>

      {/* przyklejony pasek: ‹ nazwa › + wszystkie partie */}
      <View style={{ backgroundColor: C.ink000, paddingTop: 6, paddingBottom: 10, borderBottomWidth: 1, borderColor: C.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
          {arrow(-1)}
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Jp style={{ color: C.violet }}>筋力マップ</Jp>
            <Chroma numberOfLines={1} style={{ fontFamily: F.poster, fontSize: 30, lineHeight: 32, color: C.text, textTransform: 'uppercase', textAlign: 'center' }}>
              {wide(MUSCLES[id].name)}
            </Chroma>
          </View>
          {arrow(1)}
        </View>
        <ScrollView ref={chips} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 6, marginTop: 10 }}>
          {ORDER.map((x) => {
            const on = x === id;
            return (
              <Pressable
                key={x}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onLayout={(e) => { chipX.current[x] = e.nativeEvent.layout.x; }}
                onPress={() => go(x)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingLeft: 6, paddingRight: 10,
                  backgroundColor: on ? C.magenta : C.ink100, borderWidth: 2, borderColor: on ? C.ink000 : C.line,
                }}
              >
                <RankChip rank={s.muscles[x].rank} />
                <Text style={{ fontFamily: F.sansBold, fontSize: 13, color: on ? C.ink000 : C.text }}>{MUSCLES[x].name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={{ padding: 16, gap: 16 }}>
        {/* duży model – tapnij inny mięsień, żeby przeskoczyć */}
        <Panel padding={8} style={{ backgroundColor: C.ink000 }}>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
            {(['front', 'back'] as const).map((sd) => {
              const on = sd === side;
              return (
                <Pressable
                  key={sd}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => { tap(); setSide(sd); }}
                  style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? C.ink000 : C.lineStrong, backgroundColor: on ? C.cyan : C.ink100 }}
                >
                  <Text style={{ fontFamily: F.monoBold, fontSize: 13, letterSpacing: 1.5, color: on ? C.ink000 : C.textMuted }}>{sd === 'front' ? 'PRZÓD' : 'TYŁ'}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ width: '84%', alignSelf: 'center' }}>
            <MuscleMap muscles={s.muscles} selected={id} onSelect={go} side={side} />
          </View>
          <Label style={{ textAlign: 'center', marginTop: 6 }}>Tapnij inny mięsień, żeby przeskoczyć</Label>
        </Panel>

        <Panel variant="raised" padding={14}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {m.rank ? <RankBadge key={id} rank={m.rank} size="lg" stamp tilt={-3} /> : <View style={{ width: 84, height: 84, borderWidth: 2, borderStyle: 'dashed', borderColor: C.lineStrong }} />}
            <View style={{ flex: 1 }}>
              <Label>Poziom partii</Label>
              <Mono size={28}>{m.ratio != null ? m.ratio.toFixed(2) + '×' : '—'}</Mono>
              <Label>{m.rank ? 'Średnia ważona z ćwiczeń poniżej' : 'Dodaj ćwiczenie, które ją trenuje'}</Label>
            </View>
          </View>
        </Panel>

        <View>
          <Label style={{ marginBottom: 4 }}>Ćwiczenia na tę partię</Label>
          {exs.map((e) => {
            const max = state.maxes[e.id];
            const r = max != null ? evaluateLift(e.id, max, s.body) : null;
            return (
              <Pressable
                key={e.id}
                accessibilityRole="button"
                onPress={() => nav.push({ name: 'exercise', id: e.id })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderBottomWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.ink100 : 'transparent' })}
              >
                <RankChip rank={r?.rank ?? null} />
                <View style={{ flex: 1 }}>
                  <Body bold>{e.name}</Body>
                  <Label>udział {Math.round((e.muscles[id] ?? 0) * 100)}%</Label>
                </View>
                <Mono size={13} style={{ color: r ? C.text : C.textMuted }}>
                  {r ? fmtLoad(e, max) : '+ dodaj'}
                </Mono>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}
