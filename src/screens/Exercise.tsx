import React from 'react';
import { ScrollView, View } from 'react-native';
import { LiftScoreCard, LineChart } from '../components/blocks';
import { MaxEditor } from '../components/editors';
import { RankChip } from '../components/RankBadge';
import { Body, Btn, Header, Label, Mono, Panel } from '../components/ui';
import { EX_BY_ID, MUSCLES, MuscleId } from '../data/exercises';
import { evaluateLift, RANKS } from '../logic/strength';
import { standings, useStrength } from '../logic/useStrength';
import { useNav } from '../nav';
import { useStore } from '../store/store';
import { C } from '../theme/tokens';

export function ExerciseScreen({ id }: { id: string }) {
  const nav = useNav();
  const { state, setMax } = useStore();
  const s = useStrength();
  const ex = EX_BY_ID[id];
  const max = state.maxes[id];
  const r = max != null ? evaluateLift(id, max, s.body) : null;
  const board = standings(s.people, id);
  const pos = board.findIndex((b) => b.me);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 18 }}>
      <Header jp={ex.jp} title={ex.name} onBack={nav.pop} />

      {r ? (
        <View style={{ paddingTop: 10 }}>
          <LiftScoreCard r={r} top1={s.isTop1(id)} />
          {pos >= 0 && board.length > 1 && (
            <Label style={{ marginTop: 10 }}>#{pos + 1} z {board.length} wśród znajomych</Label>
          )}
        </View>
      ) : (
        <Panel>
          <Body>Nie masz jeszcze wyniku w tym ćwiczeniu. Wpisz go niżej albo zrób je na treningu, a rekord zapisze się sam.</Body>
        </Panel>
      )}

      <View>
        <Label style={{ marginBottom: 8 }}>{max != null ? 'Nowy max' : 'Wpisz max'}</Label>
        <Panel variant="raised" padding={14}>
          <MaxEditor exId={id} body={s.body} initialKg={max} onSave={(v) => setMax(id, v)} />
        </Panel>
      </View>

      <View>
        <Label style={{ marginBottom: 8 }}>{ex.addedLoad ? 'Progi rang (×N = powtórzenia z masą ciała, +kg = obciążenie na 1 powt.)' : 'Progi rang (dla ciebie, kg)'}</Label>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {RANKS.slice(1).map((rk, i) => {
            // ile trzeba na daną rangę przy twojej masie ciała
            const need = (() => {
              let lo = ex.addedLoad ? -s.body.weight : 0, hi = 1000;
              for (let k = 0; k < 40; k++) {
                const mid = (lo + hi) / 2;
                if (evaluateLift(id, mid, s.body).level >= i + 1) hi = mid; else lo = mid;
              }
              return hi;
            })();
            let needTxt = String(Math.ceil(need * 2) / 2);
            if (ex.addedLoad) {
              // z samą masą ciała: ile powtórzeń (Epley odwrotnie), a jak za dużo – obciążenie na 1 powt.
              const bw = s.body.weight;
              const reps = Math.max(1, Math.ceil(30 * ((bw + need) / bw - 1)));
              needTxt = need <= 0 ? '×1' : reps <= 20 ? `×${reps}` : `+${Math.ceil(need * 2) / 2}`;
            }
            return (
              <View key={rk} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderWidth: 1, borderColor: C.line, backgroundColor: r && RANKS.indexOf(r.rank) >= i + 1 ? C.ink200 : 'transparent' }}>
                <RankChip rank={rk} />
                <Mono size={11}>{needTxt}</Mono>
              </View>
            );
          })}
        </View>
      </View>

      <View>
        <Label style={{ marginBottom: 8 }}>Historia maksa</Label>
        <LineChart points={state.maxHistory[id] ?? []} />
      </View>

      <View>
        <Label style={{ marginBottom: 4 }}>Pracujące mięśnie</Label>
        {(Object.entries(ex.muscles) as [MuscleId, number][]).sort((a, b) => b[1] - a[1]).map(([m, w]) => (
          <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 40, borderBottomWidth: 1, borderColor: C.line }}>
            <Body style={{ flex: 1 }}>{MUSCLES[m].name}</Body>
            <View style={{ width: 90, height: 6, backgroundColor: C.ink200 }}>
              <View style={{ width: `${w * 100}%`, height: '100%', backgroundColor: C.magenta }} />
            </View>
            <Mono size={12} style={{ width: 40, textAlign: 'right', color: C.textMuted }}>{Math.round(w * 100)}%</Mono>
          </View>
        ))}
      </View>

      {max != null ? <Btn label="× Usuń wynik" variant="danger" onPress={() => setMax(id, null)} /> : null}
    </ScrollView>
  );
}
