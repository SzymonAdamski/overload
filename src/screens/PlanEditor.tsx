import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ExercisePicker } from '../components/editors';
import { Body, Btn, Header, Label, Mono, Panel, tap } from '../components/ui';
import { EX_BY_ID } from '../data/exercises';
import { useNav } from '../nav';
import { Plan, uid, useStore } from '../store/store';
import { C, F } from '../theme/tokens';

export function PlanEditor({ id }: { id: string | null }) {
  const nav = useNav();
  const { state, savePlan, deletePlan } = useStore();
  const existing = state.plans.find((p) => p.id === id);
  const [plan, setPlan] = useState<Plan>(existing ?? { id: uid(), name: '', exercises: [] });
  const [picker, setPicker] = useState(false);

  const setSets = (i: number, d: number) =>
    setPlan((p) => ({ ...p, exercises: p.exercises.map((e, j) => (j === i ? { ...e, sets: Math.max(1, Math.min(10, e.sets + d)) } : e)) }));
  const move = (i: number, d: number) =>
    setPlan((p) => {
      const ex = [...p.exercises];
      const j = i + d;
      if (j < 0 || j >= ex.length) return p;
      [ex[i], ex[j]] = [ex[j], ex[i]];
      return { ...p, exercises: ex };
    });

  const small = (label: string, onPress: () => void, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.lineStrong, backgroundColor: pressed ? C.magenta : C.ink000 })}
    >
      <Text style={{ fontFamily: F.monoBold, fontSize: 16, color: C.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }}>
        <Header jp="プラン" title={existing ? 'Edytuj plan' : 'Nowy plan'} onBack={nav.pop} />
        <View style={{ gap: 6 }}>
          <Label>Nazwa</Label>
          <TextInput
            value={plan.name}
            onChangeText={(name) => setPlan((p) => ({ ...p, name }))}
            placeholder="np. PUSH, GÓRA, FBW"
            placeholderTextColor={C.textFaint}
            maxLength={14}
            autoCapitalize="characters"
            style={{ height: 56, borderWidth: 2, borderColor: C.lineStrong, backgroundColor: C.ink100, color: C.text, fontFamily: F.poster, fontSize: 24, paddingHorizontal: 14 }}
          />
        </View>

        <View style={{ gap: 8 }}>
          <Label>Ćwiczenia i liczba serii</Label>
          {plan.exercises.map((e, i) => (
            <Panel key={e.exId} padding={12} cut={12}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Body bold numberOfLines={1}>{EX_BY_ID[e.exId].name}</Body>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                    {small('↑', () => move(i, -1), 'Przesuń wyżej')}
                    {small('↓', () => move(i, 1), 'Przesuń niżej')}
                    {small('✕', () => setPlan((p) => ({ ...p, exercises: p.exercises.filter((_, j) => j !== i) })), 'Usuń z planu')}
                  </View>
                </View>
                {small('−', () => setSets(i, -1), 'Mniej serii')}
                <View style={{ width: 44, alignItems: 'center' }}>
                  <Mono size={20}>{e.sets}</Mono>
                  <Label>serie</Label>
                </View>
                {small('+', () => setSets(i, 1), 'Więcej serii')}
              </View>
            </Panel>
          ))}
          <Btn label="+ Dodaj ćwiczenie" variant="secondary" onPress={() => setPicker(true)} />
        </View>

        {existing && (
          <Btn
            label="× Usuń plan"
            variant="danger"
            onPress={() =>
              Alert.alert('Usunąć plan?', `Plan ${existing.name} zniknie też z dni tygodnia.`, [
                { text: 'Anuluj', style: 'cancel' },
                { text: 'Usuń', style: 'destructive', onPress: () => { deletePlan(existing.id); nav.pop(); } },
              ])
            }
          />
        )}
      </ScrollView>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
        <Btn
          label="Zapisz plan"
          disabled={!plan.name.trim() || !plan.exercises.length}
          onPress={() => { savePlan({ ...plan, name: plan.name.trim() }); nav.pop(); }}
        />
      </View>
      {picker && (
        <ExercisePicker
          exclude={plan.exercises.map((e) => e.exId)}
          onClose={() => setPicker(false)}
          onPick={(exId) => { setPlan((p) => ({ ...p, exercises: [...p.exercises, { exId, sets: 3 }] })); setPicker(false); }}
        />
      )}
    </View>
  );
}
