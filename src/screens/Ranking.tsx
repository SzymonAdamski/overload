import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { RankBadge } from '../components/RankBadge';
import { Body, Btn, Header, Label, Mono, Mosh, Panel, Tape, tap, wide } from '../components/ui';
import { CATEGORIES, Category, EXERCISES } from '../data/exercises';
import { Standing, standings, useStrength } from '../logic/useStrength';
import { useNav } from '../nav';
import { C, F } from '../theme/tokens';

const CAT_JP: Record<Category, string> = {
  Klatka: '胸', Plecy: '背中', Nogi: '脚', Barki: '肩', Ręce: '腕', Brzuch: '腹筋',
};

const score = (b: Standing) => (b.ratio != null ? b.ratio.toFixed(2) + '×' : `poz. ${b.level.toFixed(1)}`);
const pad = (n: number) => String(n).padStart(2, '0');

/* ---------- ogólny: jedyny różowy panel na ekranie ---------- */

function OverallLeader({ b }: { b: Standing }) {
  return (
    <Panel variant="magenta" dots padding={16}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontFamily: F.poster, fontSize: 96, lineHeight: 96, color: C.ink000 }}>1</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Label style={{ color: C.ink000 }}>Top 1</Label>
          <Text style={{ fontFamily: F.poster, fontSize: 30, lineHeight: 32, color: C.ink000, textTransform: 'uppercase' }} numberOfLines={1}>
            {wide(b.name)}
          </Text>
          <Mono size={18} style={{ color: C.ink000 }}>{score(b)}</Mono>
          {b.me && <Tape color={C.orange}>To ty</Tape>}
        </View>
        <View style={{ borderWidth: 3, borderColor: C.ink000 }}>
          <RankBadge rank={b.rank} size="md" stamp />
        </View>
      </View>
    </Panel>
  );
}

/* ---------- wiersz rankingu ---------- */

function Row({ b, pos, last, leader }: { b: Standing; pos: number; last: boolean; leader?: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: leader ? 64 : 52, paddingHorizontal: 14,
        borderBottomWidth: last ? 0 : 1, borderColor: C.line,
        backgroundColor: b.me ? C.ink200 : 'transparent',
      }}
    >
      {leader && <View style={{ position: 'absolute', left: 0, top: 8, bottom: 8, width: 4, backgroundColor: C.magenta }} />}
      {leader ? (
        <Text style={{ width: 28, fontFamily: F.poster, fontSize: 34, lineHeight: 38, color: C.magenta }}>1</Text>
      ) : (
        <Mono size={14} style={{ width: 28, color: C.textMuted }}>{pad(pos)}</Mono>
      )}
      <RankBadge rank={b.rank} size="sm" live={false} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Body bold numberOfLines={1} style={{ fontSize: leader ? 17 : 15 }}>{b.name}</Body>
        {b.me && <Tape color={C.orange} rotate={-4}>Ty</Tape>}
      </View>
      <Mono size={leader ? 18 : 15} style={{ color: leader ? C.magenta : C.text }}>{score(b)}</Mono>
    </View>
  );
}

/** Wybór wierszy: top N + zawsze twój wiersz. */
function pick(rows: Standing[], limit?: number) {
  const all = rows.map((b, i) => ({ b, pos: i + 1 }));
  if (limit == null || all.length <= limit) return all;
  const shown = all.slice(0, limit);
  const me = all.find((r) => r.b.me);
  return me && !shown.includes(me) ? [...shown, me] : shown;
}

/* ---------- karta jednego ćwiczenia ---------- */

function ExerciseCard({ exId, name, jp, rows }: { exId: string; name: string; jp: string; rows: Standing[] }) {
  const nav = useNav();
  const [all, setAll] = useState(false);
  const pos = rows.findIndex((r) => r.me);
  const shown = pick(rows, all ? undefined : 4);
  const top1 = pos === 0;

  return (
    <Panel padding={0}>
      {/* nagłówek karty */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, szczegóły ćwiczenia`}
        onPress={() => nav.push({ name: 'exercise', id: exId })}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, paddingRight: 22, opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.jp, fontSize: 11, color: C.violet }}>{jp}</Text>
          <Text style={{ fontFamily: F.sansBold, fontSize: 19, lineHeight: 24, color: C.text }}>{name} ›</Text>
        </View>
        <View
          style={{
            minWidth: 64, alignItems: 'center', paddingVertical: 4, paddingHorizontal: 8,
            backgroundColor: top1 ? C.toxic : pos >= 0 ? C.ink000 : 'transparent',
            borderWidth: 2, borderColor: top1 ? C.ink000 : C.lineStrong,
          }}
        >
          <Label style={{ color: top1 ? C.ink000 : C.textMuted, fontSize: 9 }}>Ty</Label>
          <Mono size={17} style={{ color: top1 ? C.ink000 : pos >= 0 ? C.text : C.textFaint }}>
            {pos >= 0 ? `#${pos + 1}` : '—'}
            <Text style={{ fontSize: 11, color: top1 ? C.ink000 : C.textMuted }}>/{rows.length}</Text>
          </Mono>
        </View>
      </Pressable>
      <Mosh thin />

      {/* lista */}
      <View>
        {shown.map(({ b, pos: p }, i) => (
          <View key={b.id}>
            {i > 0 && p - shown[i - 1].pos > 1 && <Label style={{ textAlign: 'center', paddingVertical: 2, borderTopWidth: 1, borderColor: C.line }}>· · ·</Label>}
            <Row b={b} pos={p} leader={p === 1} last={i === shown.length - 1} />
          </View>
        ))}
      </View>

      {/* stopka */}
      {(rows.length > 4 || pos < 0) && (
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, paddingTop: 4, borderTopWidth: 1, borderColor: C.line }}>
          {rows.length > 4 && (
            <Btn label={all ? 'Zwiń' : `Wszyscy (${rows.length})`} variant="ghost" small style={{ flex: 1 }} onPress={() => setAll(!all)} />
          )}
          {pos < 0 && <Btn label="+ Twój wynik" variant="secondary" small style={{ flex: 1 }} onPress={() => nav.push({ name: 'exercise', id: exId })} />}
        </View>
      )}
    </Panel>
  );
}

/* ---------- pas tytułowy grupy (jasny, jak tytuł panelu mangi) ---------- */

function GroupBand({ cat, count }: { cat: Category; count: number }) {
  return (
    <View style={{ marginHorizontal: -16 }}>
      <View style={{ backgroundColor: C.paper, borderTopWidth: 3, borderBottomWidth: 3, borderColor: C.ink000, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 10, alignSelf: 'stretch', backgroundColor: C.magenta }} />
        <Text style={{ flex: 1, fontFamily: F.poster, fontSize: 40, lineHeight: 42, color: C.ink000, textTransform: 'uppercase' }}>{cat}</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: F.jp, fontSize: 16, color: C.ink000 }}>{CAT_JP[cat]}</Text>
          <Label style={{ color: C.ink000 }}>{count} {count === 1 ? 'ćwiczenie' : count < 5 ? 'ćwiczenia' : 'ćwiczeń'}</Label>
        </View>
      </View>
      <View style={{ height: 5, backgroundColor: C.cyan, marginLeft: 22, marginRight: 10 }} />
    </View>
  );
}

/* ---------- ekran ---------- */

export function RankingScreen() {
  const s = useStrength();
  const nav = useNav();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionY = useRef<Partial<Record<Category, number>>>({});

  const groups = CATEGORIES.map((cat) => ({
    cat,
    boards: EXERCISES.filter((e) => e.category === cat)
      .map((e) => ({ ex: e, rows: standings(s.people, e.id) }))
      .filter((x) => x.rows.length > 0),
  })).filter((g) => g.boards.length > 0);

  const board = s.overallBoard;
  const overallRows = pick(board).slice(1);

  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Header jp="ランキング" title="Ranking" right={s.myPos ? <Mono size={22}>#{s.myPos}</Mono> : undefined} />

      {/* ranking ogólny */}
      <View style={{ gap: 12 }}>
        <Label>Ogólny · średni poziom wszystkich partii</Label>
        {board[0] ? <OverallLeader b={board[0]} /> : <Body style={{ color: C.textMuted }}>Brak wyników.</Body>}
        {overallRows.length > 0 && (
          <Panel padding={0} style={{ paddingVertical: 4 }}>
            {overallRows.map(({ b, pos }, i) => <Row key={b.id} b={b} pos={pos} last={i === overallRows.length - 1} />)}
          </Panel>
        )}
        {!board.some((b) => b.me) && (
          <Panel variant="raised" padding={14}>
            <Body>Dodaj maksy w profilu, żeby wejść do rankingu.</Body>
          </Panel>
        )}
      </View>

      {!s.sampleFriends && s.people.length === 1 && (
        <Panel variant="raised" padding={14} style={{ marginTop: 12 }}>
          <Body>Na razie jesteś tu sam. Wyślij znajomym swój kod z profilu albo wpisz ich kod.</Body>
          <Btn label="Dodaj znajomych" variant="secondary" style={{ marginTop: 10 }} onPress={() => nav.setTab('profile')} />
        </Panel>
      )}

      {/* skoki do grup */}
      <View style={{ marginTop: 32, gap: 10 }}>
        <Label>Ranking ćwiczeń · skocz do grupy</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {groups.map((g) => (
            <Pressable
              key={g.cat}
              accessibilityRole="button"
              onPress={() => { tap(); scroll.current?.scrollTo({ y: (sectionY.current[g.cat] ?? 0) - 4, animated: true }); }}
              style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 2, borderColor: C.lineStrong, backgroundColor: pressed ? C.magenta : C.ink100 })}
            >
              <Text style={{ fontFamily: F.monoBold, fontSize: 13, letterSpacing: 1.5, color: C.text, textTransform: 'uppercase' }}>{g.cat}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* grupy mięśniowe */}
      {groups.map((g) => (
        <View key={g.cat} onLayout={(e) => { sectionY.current[g.cat] = e.nativeEvent.layout.y; }} style={{ marginTop: 40, gap: 16 }}>
          <GroupBand cat={g.cat} count={g.boards.length} />
          {g.boards.map(({ ex, rows }) => (
            <ExerciseCard key={ex.id} exId={ex.id} name={ex.name} jp={ex.jp} rows={rows} />
          ))}
        </View>
      ))}

      <View style={{ marginTop: 32, gap: 8 }}>
        <Label style={{ color: C.textFaint }}>
          Kolejność według wyniku skorygowanego o masę ciała, wzrost i płeć. Liczba to krotność masy ciała.
        </Label>
        {s.sampleFriends && <Label style={{ color: C.textFaint }}>To przykładowi znajomi. Zaloguj się w profilu, żeby grać z prawdziwymi.</Label>}
      </View>
    </ScrollView>
  );
}
