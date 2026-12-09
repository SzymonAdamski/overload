import React from 'react';
import { ScrollView, View } from 'react-native';
import { RankBadge } from '../components/RankBadge';
import { Body, Btn, Header, Label, Mono, Mosh, Panel } from '../components/ui';
import { EX_BY_ID } from '../data/exercises';
import { fmtLoad } from '../logic/strength';
import { useNav } from '../nav';
import { RankChange, useStore } from '../store/store';
import { C } from '../theme/tokens';

export function SummaryScreen({ changes }: { changes: RankChange[] }) {
  const nav = useNav();
  const { state } = useStore();
  const s = state.sessions[state.sessions.length - 1];
  const sets = s ? s.entries.reduce((n, e) => n + e.sets.length, 0) : 0;
  const volume = s ? s.entries.reduce((n, e) => n + e.sets.reduce((m, x) => m + x.kg * x.reps, 0), 0) : 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }}>
        <Header jp="お疲れ様" title="Zrobione" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            ['Czas', `${s?.durationMin ?? 0} min`],
            ['Serie', String(sets)],
            ['Objętość', `${Math.round(volume)} kg`],
          ].map(([k, v]) => (
            <Panel key={k} style={{ flex: 1 }} padding={12} cut={12}>
              <Label>{k}</Label>
              <Mono size={18}>{v}</Mono>
            </Panel>
          ))}
        </View>
        <Mosh />
        <Label>{changes.length ? 'Nowe rekordy' : 'Rekordy'}</Label>
        {changes.length === 0 && <Body style={{ color: C.textMuted }}>Tym razem bez rekordu. Trening zaliczony, to się liczy.</Body>}
        {changes.map((c) => {
          const ex = EX_BY_ID[c.exId];
          return (
            <Panel key={c.exId} variant="raised" padding={14} onPress={() => nav.push({ name: 'exercise', id: c.exId })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <RankBadge rank={c.newRank} size="sm" stamp />
                <View style={{ flex: 1 }}>
                  <Body bold>{ex.name}</Body>
                  <Mono size={13} style={{ color: C.toxic }}>
                    {c.oldLoad != null ? `${fmtLoad(ex, c.oldLoad)} → ` : ''}{fmtLoad(ex, c.newLoad)} (1RM)
                  </Mono>
                </View>
                {c.oldRank && c.oldRank !== c.newRank && <Label style={{ color: C.magenta }}>{c.oldRank} → {c.newRank}</Label>}
              </View>
            </Panel>
          );
        })}
      </ScrollView>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
        <Btn label="Gotowe" onPress={nav.pop} />
      </View>
    </View>
  );
}
