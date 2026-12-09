import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Body, Header, Label, Mono, Panel, tap } from '../components/ui';
import { DAYS, TodayCard, WeekStrip } from '../components/week';
import { EX_BY_ID } from '../data/exercises';
import { useNav } from '../nav';
import { useStore } from '../store/store';
import { C, F } from '../theme/tokens';

export function TrainScreen() {
  const { state, setDay } = useStore();
  const nav = useNav();
  const [day, setDaySel] = useState<number | null>(null);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 16 }}>
      <Header jp="週間プラン" title="Plan tygodnia" />
      <WeekStrip selected={day} onSelect={(d) => setDaySel(day === d ? null : d)} />
      {day != null && (
        <Panel variant="raised" padding={12}>
          <Label style={{ marginBottom: 8 }}>{DAYS[day]}: wybierz plan</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[...state.plans.map((p) => ({ id: p.id as string | null, name: p.name })), { id: null, name: 'Wolne' }].map((p) => {
              const on = state.week[day] === p.id;
              return (
                <Pressable
                  key={p.id ?? 'off'}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => { tap(); setDay(day, p.id); setDaySel(null); }}
                  style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: on ? C.magenta : C.ink000, borderWidth: 2, borderColor: on ? C.ink000 : C.lineStrong }}
                >
                  <Text style={{ fontFamily: F.poster, fontSize: 18, color: on ? C.ink000 : C.text, textTransform: 'uppercase' }}>{p.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </Panel>
      )}

      <TodayCard />

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Label>Twoje plany</Label>
          <Pressable onPress={() => nav.push({ name: 'plan', id: null })} accessibilityRole="button" hitSlop={10}>
            <Label style={{ color: C.text }}>+ Nowy plan</Label>
          </Pressable>
        </View>
        {state.plans.map((p) => (
          <Panel key={p.id} onPress={() => nav.push({ name: 'plan', id: p.id })} padding={14}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.poster, fontSize: 24, color: C.text, textTransform: 'uppercase' }}>{p.name}</Text>
                <Body style={{ color: C.textMuted, fontSize: 13 }} numberOfLines={2}>
                  {p.exercises.map((e) => EX_BY_ID[e.exId]?.name).join(' · ') || 'Brak ćwiczeń'}
                </Body>
              </View>
              <Mono size={12} style={{ color: C.textMuted }}>
                {DAYS.filter((_, i) => state.week[i] === p.id).join(' ')}
              </Mono>
            </View>
          </Panel>
        ))}
      </View>

      <View style={{ gap: 4 }}>
        <Label>Historia</Label>
        {state.sessions.length === 0 && <Body style={{ color: C.textMuted }}>Tu pojawią się zakończone treningi.</Body>}
        {[...state.sessions].reverse().slice(0, 15).map((s) => (
          <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderColor: C.line }}>
            <Mono size={12} style={{ color: C.textMuted, width: 52 }}>{new Date(s.date).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })}</Mono>
            <View style={{ flex: 1 }}>
              <Body bold>{s.planName}</Body>
              <Label numberOfLines={1}>{s.entries.map((e) => EX_BY_ID[e.exId]?.name).join(' · ')}</Label>
            </View>
            <Mono size={12} style={{ color: C.textMuted }}>{s.entries.reduce((n, e) => n + e.sets.length, 0)} serii</Mono>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
