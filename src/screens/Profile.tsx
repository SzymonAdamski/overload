import React from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { PRIVACY_URL } from '../config';
import { AccountSection } from '../components/account';
import { RankChip } from '../components/RankBadge';
import { Body, Btn, Header, Label, Mono, Stepper, tap } from '../components/ui';
import { CATEGORIES, EXERCISES } from '../data/exercises';
import { evaluateLift, fmtKg, fmtLoad } from '../logic/strength';
import { useNav } from '../nav';
import { useStore } from '../store/store';
import { C, F } from '../theme/tokens';

export function ProfileScreen() {
  const { state, setProfile, resetAll } = useStore();
  const nav = useNav();
  const p = state.profile;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 18 }}>
      <Header jp="プロフィール" title="Profil" />

      <AccountSection />

      <View style={{ gap: 10 }}>
        <Label>Imię lub ksywka</Label>
        <TextInput
          value={p.name}
          onChangeText={(name) => setProfile({ name })}
          placeholder="np. Kuba"
          placeholderTextColor={C.textFaint}
          maxLength={20}
          style={{ height: 52, borderWidth: 2, borderColor: C.lineStrong, backgroundColor: C.ink100, color: C.text, fontFamily: F.sansBold, fontSize: 17, paddingHorizontal: 14 }}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['m', 'f'] as const).map((s) => {
            const on = p.sex === s;
            return (
              <Pressable
                key={s}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => { tap(); setProfile({ sex: s }); }}
                style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? C.ink000 : C.lineStrong, backgroundColor: on ? C.magenta : C.ink100 }}
              >
                <Text style={{ fontFamily: F.monoBold, letterSpacing: 1.5, color: on ? C.ink000 : C.textMuted }}>{s === 'm' ? 'MĘŻCZYZNA' : 'KOBIETA'}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Label>Masa ciała</Label>
            <Stepper label="masa ciała" value={p.weight} onChange={(weight) => setProfile({ weight })} step={0.5} min={30} max={250} unit="KG" format={fmtKg} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Label>Wzrost</Label>
            <Stepper label="wzrost" value={p.height} onChange={(height) => setProfile({ height })} step={1} min={120} max={230} unit="CM" />
          </View>
        </View>
      </View>

      <View>
        <Label style={{ marginBottom: 4 }}>Twoje maksy</Label>
        {CATEGORIES.map((cat) => (
          <View key={cat} style={{ marginTop: 10 }}>
            <Label style={{ color: C.violet }}>{cat}</Label>
            {EXERCISES.filter((e) => e.category === cat).map((e) => {
              const max = state.maxes[e.id];
              const r = max != null ? evaluateLift(e.id, max, p) : null;
              return (
                <Pressable
                  key={e.id}
                  accessibilityRole="button"
                  onPress={() => nav.push({ name: 'exercise', id: e.id })}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.ink100 : 'transparent' })}
                >
                  <RankChip rank={r?.rank ?? null} />
                  <Body style={{ flex: 1 }} numberOfLines={1}>{e.name}</Body>
                  {r ? (
                    <View style={{ alignItems: 'flex-end' }}>
                      <Mono size={14}>{fmtLoad(e, max)}</Mono>
                      <Mono size={11} style={{ color: C.textMuted }}>{r.ratio.toFixed(2)}×</Mono>
                    </View>
                  ) : (
                    <Label>+ dodaj</Label>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <Body style={{ color: C.textFaint, fontSize: 13 }}>
        Jak liczymy rangę: 1RM dzielimy przez masę ciała i korygujemy o masę (lżejsi mają łatwiej), wzrost i płeć. Każde ćwiczenie ma własne progi D → S+.
      </Body>

      <Btn
        label="× Usuń wszystkie dane"
        variant="danger"
        onPress={() =>
          Alert.alert('Usunąć wszystkie dane?', 'Maksy, plany i historia treningów znikną z tego telefonu.', [
            { text: 'Anuluj', style: 'cancel' },
            { text: 'Usuń', style: 'destructive', onPress: resetAll },
          ])
        }
      />
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.mono, color: C.textMuted, fontSize: 12, letterSpacing: 1.2, textDecorationLine: 'underline' }}>Polityka prywatności</Text>
      </Pressable>
    </ScrollView>
  );
}
