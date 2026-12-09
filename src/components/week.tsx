import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNav } from '../nav';
import { State, todayIndex, useStore } from '../store/store';
import { C, F } from '../theme/tokens';
import { Btn, Jp, Label, Panel, tap } from './ui';

const INK = { color: C.ink000 };

export const DAYS = ['PN', 'WT', 'ŚR', 'CZ', 'PT', 'SB', 'ND'];

/** Dni bieżącego tygodnia (0 = pon), w które zapisano trening. */
export function doneDays(state: State): Set<number> {
  const now = new Date();
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() - todayIndex());
  const out = new Set<number>();
  for (const s of state.sessions) {
    const d = new Date(s.date);
    if (d >= monday) out.add((d.getDay() + 6) % 7);
  }
  return out;
}

export function WeekStrip({ selected, onSelect }: { selected?: number | null; onSelect?: (d: number) => void }) {
  const { state } = useStore();
  const t = todayIndex();
  const done = doneDays(state);
  return (
    <View style={{ flexDirection: 'row', gap: 5, paddingVertical: 6 }}>
      {DAYS.map((d, i) => {
        const plan = state.plans.find((p) => p.id === state.week[i]);
        const isToday = i === t;
        const isDone = done.has(i);
        const sel = selected === i;
        return (
          <Pressable
            key={d}
            accessibilityRole="button"
            accessibilityLabel={`${d}: ${plan ? plan.name : 'wolne'}${isDone ? ', zrobione' : ''}`}
            onPress={onSelect ? () => { tap(); onSelect(i); } : undefined}
            style={{
              flex: 1, height: 72, alignItems: 'center', justifyContent: 'center', gap: 4,
              backgroundColor: isToday ? C.magenta : isDone ? C.ink200 : C.ink100,
              borderWidth: isToday ? 3 : 2,
              borderColor: sel ? C.cyan : isToday ? C.ink000 : plan ? C.lineStrong : C.line,
              transform: isToday ? [{ rotate: '-3deg' }, { scale: 1.08 }] : [],
              zIndex: isToday ? 1 : 0,
            }}
          >
            {isToday && <View style={{ position: 'absolute', top: 5, left: 5, right: -5, bottom: -5, backgroundColor: C.cyan, zIndex: -1 }} />}
            <Text style={{ fontFamily: F.monoBold, fontSize: 11, letterSpacing: 1, color: isToday ? C.ink000 : C.textMuted }}>{d}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.poster, fontSize: 13, color: isToday ? C.ink000 : plan ? C.text : C.textFaint, textTransform: 'uppercase' }}>
              {plan ? plan.name.slice(0, 4) : '—'}
            </Text>
            {isDone && (
              <Text style={{ position: 'absolute', fontFamily: F.poster, fontSize: 40, color: C.magenta, opacity: 0.45 }}>✕</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Karta „Dziś” + przycisk startu. */
export function TodayCard() {
  const { state, startSession } = useStore();
  const nav = useNav();
  const plan = state.plans.find((p) => p.id === state.week[todayIndex()]);
  const done = doneDays(state).has(todayIndex());

  if (state.active)
    return (
      <View style={{ gap: 10 }}>
        <Panel variant="magenta" dots>
          <Label style={INK}>Trwa trening</Label>
          <Text style={{ fontFamily: F.poster, fontSize: 48, lineHeight: 50, color: C.ink000, textTransform: 'uppercase' }}>{state.active.planName}</Text>
          <Label style={INK}>
            {state.active.entries.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)} z{' '}
            {state.active.entries.reduce((a, e) => a + e.sets.length, 0)} serii
          </Label>
        </Panel>
        <Btn label="Wróć do treningu" variant="toxic" onPress={() => nav.push({ name: 'session' })} />
      </View>
    );

  const sets = plan?.exercises.reduce((a, e) => a + e.sets, 0) ?? 0;
  return (
    <View style={{ gap: 10 }}>
      <Panel variant="magenta" dots>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label style={INK}>Dziś · {DAYS[todayIndex()]}</Label>
          <Jp style={{ color: C.ink000 }}>今日</Jp>
        </View>
        <Text style={{ fontFamily: F.poster, fontSize: 56, lineHeight: 58, color: C.ink000, textTransform: 'uppercase' }} numberOfLines={1} adjustsFontSizeToFit>
          {plan ? plan.name : 'Wolne'}
        </Text>
        <Label style={INK}>
          {plan ? `${plan.exercises.length} ćwiczenia · ${sets} serii · ~${Math.round(sets * 2.8)} min` : done ? 'Zrobione. Regeneracja.' : 'Odpoczynek albo wolny trening'}
        </Label>
      </Panel>
      <Btn
        label={plan ? 'Start treningu' : 'Wolny trening'}
        variant="toxic"
        onPress={() => { startSession(plan?.id ?? null); nav.push({ name: 'session' }); }}
      />
    </View>
  );
}
