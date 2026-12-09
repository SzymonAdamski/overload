import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES, EXERCISES, EX_BY_ID } from '../data/exercises';
import { Body as BodyT, evaluateLift, fmtKg, fmtLoad, oneRepMax, repCap, round1 } from '../logic/strength';
import { C } from '../theme/tokens';
import { RankChip } from './RankBadge';
import { Body, Btn, Header, Label, Mono, Stepper } from './ui';

/** Wpisanie maksa: ciężar × powtórzenia → 1RM (Epley) i podgląd rangi na żywo. */
export function MaxEditor({
  exId, body, initialKg, onSave, saveLabel = 'Zapisz',
}: { exId: string; body: BodyT; initialKg?: number; onSave: (oneRm: number) => void; saveLabel?: string }) {
  const ex = EX_BY_ID[exId];
  const [kg, setKg] = useState(ex.addedLoad ? 0 : initialKg ?? 40);
  const [reps, setReps] = useState(ex.addedLoad ? 5 : 1);
  const oneRm = round1(oneRepMax(ex, kg, reps, body.weight));
  const valid = ex.addedLoad || oneRm > 0;
  const r = valid ? evaluateLift(exId, oneRm, body) : null;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stepper label={ex.addedLoad ? 'obciążenie' : 'ciężar'} value={kg} onChange={setKg} step={ex.step} unit={ex.addedLoad ? undefined : 'KG'} format={ex.addedLoad ? (v) => (v ? `MC+${fmtKg(v)}` : 'MC') : fmtKg} style={{ flex: 1.4 }} />
        <Stepper label="powtórzenia" value={reps} onChange={setReps} step={1} min={1} max={repCap(ex)} format={(v) => `×${v}`} style={{ flex: 1 }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <RankChip rank={r?.rank ?? null} />
        <View style={{ flex: 1 }}>
          <Mono size={14}>
            {reps > 1 ? '1RM ≈ ' : '1RM '}
            {fmtLoad(ex, oneRm)}
          </Mono>
          <Label>{r ? `${r.ratio.toFixed(2)}× masy ciała` : 'Wpisz ciężar'}</Label>
        </View>
        <Btn label={saveLabel} variant="secondary" small onPress={() => onSave(oneRm)} disabled={!valid} />
      </View>
      {ex.addedLoad && <Label>MC = masa ciała. Liczy się cały ciężar: twoja masa + obciążenie (pas, kamizelka). Wpisz ile powtórzeń robisz.</Label>}
      {ex.perDumbbell && <Label>Ciężar jednej hantli.</Label>}
    </View>
  );
}

/** Pełnoekranowy wybór ćwiczenia, pogrupowany według partii. */
export function ExercisePicker({ onPick, onClose, exclude = [] }: { onPick: (id: string) => void; onClose: () => void; exclude?: string[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.ink000, zIndex: 30, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Header jp="エクササイズ" title="Ćwiczenie" onBack={onClose} />
        {CATEGORIES.map((cat) => (
          <View key={cat} style={{ marginBottom: 16 }}>
            <Label style={{ color: C.violet, marginBottom: 4 }}>{cat}</Label>
            {EXERCISES.filter((e) => e.category === cat).map((e) => {
              const off = exclude.includes(e.id);
              return (
                <Pressable
                  key={e.id}
                  disabled={off}
                  accessibilityRole="button"
                  onPress={() => onPick(e.id)}
                  style={({ pressed }) => ({
                    minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line,
                    backgroundColor: pressed ? C.ink200 : 'transparent', opacity: off ? 0.35 : 1, paddingHorizontal: 4,
                  })}
                >
                  <Body style={{ flex: 1 }}>{e.name}</Body>
                  <Label>{off ? 'Już jest' : '+ Dodaj'}</Label>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
