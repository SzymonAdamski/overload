import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpeedLines } from '../components/blocks';
import { MaxEditor } from '../components/editors';
import { RankBadge } from '../components/RankBadge';
import { Body, Btn, Chroma, Header, Jp, Label, Mono, Mosh, Panel, Scanlines, Stepper, Tape, tap } from '../components/ui';
import { EX_BY_ID } from '../data/exercises';
import { evaluateLift, fmtKg, fmtLoad } from '../logic/strength';
import { useStore } from '../store/store';
import { C, F } from '../theme/tokens';

const STARTER = ['bench', 'squat', 'deadlift', 'ohp', 'row', 'pullup'];

export function Onboarding() {
  const insets = useSafeAreaInsets();
  const { state, setProfile, setMax, finishOnboarding } = useStore();
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState<string | null>('bench');
  const p = state.profile;

  if (step === 0)
    return (
      <View style={{ flex: 1, backgroundColor: C.ink000 }}>
        <View style={{ height: '52%', overflow: 'hidden' }}>
          <SpeedLines cx={0.5} cy={0.62} />
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 26 }}>
            <View style={{ borderWidth: 4, borderColor: C.ink000 }}>
              <RankBadge rank="S+" size="xl" stamp delay={200} />
            </View>
          </View>
        </View>
        <Mosh />
        <View style={{ flex: 1, padding: 20, paddingBottom: 20 + insets.bottom, justifyContent: 'space-between' }}>
          <Scanlines />
          <View>
            <Jp style={{ color: C.violet }}>限界突破 · ランク</Jp>
            <Chroma mode="mosh" style={{ fontFamily: F.poster, fontSize: 60, lineHeight: 62, color: C.text }}>OVERLOAD</Chroma>
            <Body style={{ color: C.textMuted, marginTop: 8 }}>
              Wpisz maksy, dostań rangę i prześcignij znajomych. Trening zapisujesz jedną ręką, seria po serii.
            </Body>
          </View>
          <Btn label="Zaczynamy" onPress={() => setStep(1)} />
        </View>
      </View>
    );

  if (step === 1)
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.ink000 }} contentContainerStyle={{ padding: 16, paddingTop: 16 + insets.top, paddingBottom: 24 + insets.bottom, gap: 16 }}>
        <Tape color={C.cyan}>Krok 1 / 2</Tape>
        <Header jp="プロフィール" title="Twoje ciało" />
        <Body style={{ color: C.textMuted }}>Masa ciała i wzrost korygują wynik, żeby lekki i ciężki zawodnik grali na równych zasadach.</Body>
        <View style={{ gap: 6 }}>
          <Label>Imię lub ksywka</Label>
          <TextInput
            value={p.name}
            onChangeText={(name) => setProfile({ name })}
            placeholder="np. Kuba"
            placeholderTextColor={C.textFaint}
            maxLength={20}
            style={{ height: 52, borderWidth: 2, borderColor: C.lineStrong, backgroundColor: C.ink100, color: C.text, fontFamily: F.sansBold, fontSize: 17, paddingHorizontal: 14 }}
          />
        </View>
        <View style={{ gap: 6 }}>
          <Label>Płeć (progi rang)</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['m', 'f'] as const).map((s) => {
              const on = p.sex === s;
              return (
                <Pressable
                  key={s}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => { tap(); setProfile({ sex: s }); }}
                  style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 3 : 2, borderColor: on ? C.ink000 : C.lineStrong, backgroundColor: on ? C.magenta : C.ink100 }}
                >
                  <Text style={{ fontFamily: F.monoBold, letterSpacing: 1.5, color: on ? C.ink000 : C.textMuted }}>{s === 'm' ? 'MĘŻCZYZNA' : 'KOBIETA'}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Label>Masa ciała</Label>
          <Stepper label="masa ciała" value={p.weight} onChange={(weight) => setProfile({ weight })} step={0.5} min={30} max={250} unit="KG" format={fmtKg} />
        </View>
        <View style={{ gap: 6 }}>
          <Label>Wzrost</Label>
          <Stepper label="wzrost" value={p.height} onChange={(height) => setProfile({ height })} step={1} min={120} max={230} unit="CM" />
        </View>
        <Btn label="Dalej" onPress={() => setStep(2)} style={{ marginTop: 8 }} />
      </ScrollView>
    );

  return (
    <View style={{ flex: 1, backgroundColor: C.ink000 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 16 + insets.top, paddingBottom: 120, gap: 12 }}>
        <Tape color={C.cyan}>Krok 2 / 2</Tape>
        <Header jp="ランク" title="Twoje maksy" onBack={() => setStep(1)} />
        <Body style={{ color: C.textMuted }}>
          Wpisz najlepszy ciężar. Nie znasz 1RM? Podaj ciężar i liczbę powtórzeń, policzę go sam. Resztę ćwiczeń dodasz później.
        </Body>
        {STARTER.map((id) => {
          const ex = EX_BY_ID[id];
          const max = state.maxes[id];
          const r = max != null ? evaluateLift(id, max, p) : null;
          const isOpen = open === id;
          return (
            <Panel key={id} variant={isOpen ? 'raised' : 'dark'} padding={14}>
              <Pressable accessibilityRole="button" onPress={() => setOpen(isOpen ? null : id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 }}>
                {r ? <RankBadge rank={r.rank} size="sm" stamp /> : <View style={{ width: 34, height: 34, borderWidth: 2, borderStyle: 'dashed', borderColor: C.lineStrong }} />}
                <View style={{ flex: 1 }}>
                  <Body bold>{ex.name}</Body>
                  {r ? <Mono size={12} style={{ color: C.textMuted }}>{fmtLoad(ex, max)} · {r.ratio.toFixed(2)}×</Mono> : <Label>Nie wpisano</Label>}
                </View>
                <Label style={{ color: C.text }}>{isOpen ? '−' : r ? 'Zmień' : '+ Dodaj'}</Label>
              </Pressable>
              {isOpen && (
                <View style={{ marginTop: 12 }}>
                  <MaxEditor
                    exId={id}
                    body={p}
                    initialKg={max}
                    onSave={(v) => {
                      setMax(id, v);
                      const next = STARTER.find((x) => x !== id && state.maxes[x] == null);
                      setOpen(next ?? null);
                    }}
                  />
                </View>
              )}
            </Panel>
          );
        })}
      </ScrollView>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 + insets.bottom }}>
        <Btn label={Object.keys(state.maxes).length ? 'Pokaż rangę' : 'Pomiń na razie'} onPress={finishOnboarding} />
      </View>
    </View>
  );
}
