import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { ExercisePicker } from '../components/editors';
import { Body, Btn, Chroma, Label, Mono, Panel, Scanlines, Stepper, Tape, Toast, success, tap, wide } from '../components/ui';
import { EX_BY_ID, Exercise } from '../data/exercises';
import { fmtKg, fmtLoad, RANKS } from '../logic/strength';
import { useNav } from '../nav';
import { ActiveEntry, LoggedSet, buildEntry, lastSetsFor, useStore } from '../store/store';
import { C, F } from '../theme/tokens';

const REST_DEFAULT = 120;

const pad2 = (n: number) => String(n).padStart(2, '0');
const mmss = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.max(0, s % 60))}`;

function summarize(ex: Exercise, sets: { kg: number; reps: number }[]) {
  if (!sets.length) return null;
  const same = sets.every((s) => s.kg === sets[0].kg && s.reps === sets[0].reps);
  if (same) return `${sets.length} × ${sets[0].reps} @ ${fmtLoad(ex, sets[0].kg)}`;
  return sets.map((s) => (ex.addedLoad ? `${s.kg ? '+' + fmtKg(s.kg) : 'MC'}×${s.reps}` : `${fmtKg(s.kg)}×${s.reps}`)).join(', ');
}

export function SessionScreen() {
  const nav = useNav();
  const store = useStore();
  const { state, updateActive, cancelSession, finishSession } = store;
  const a = state.active;
  const [cur, setCur] = useState(() => Math.max(0, a?.entries.findIndex((e) => e.sets.some((s) => !s.done)) ?? 0));
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null);
  const [picker, setPicker] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const restLeft = restEnd ? Math.ceil((restEnd - now) / 1000) : null;
  useEffect(() => {
    if (restLeft != null && restLeft <= 0) { success(); setRestEnd(null); }
  }, [restLeft]);

  if (!a) return null;
  const entry: ActiveEntry | undefined = a.entries[Math.min(cur, a.entries.length - 1)];
  const curIdx = Math.min(cur, a.entries.length - 1);
  const elapsed = Math.floor((now - new Date(a.startedAt).getTime()) / 1000);

  const setSets = (ei: number, fn: (s: LoggedSet[]) => LoggedSet[]) =>
    updateActive((x) => ({ ...x, entries: x.entries.map((e, i) => (i === ei ? { ...e, sets: fn(e.sets) } : e)) }));

  const showToast = (text: string, undo: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, undo });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const check = (ei: number, si: number) => {
    const e = a.entries[ei];
    const s = e.sets[si];
    if (s.done) { tap(); setSets(ei, (sets) => sets.map((x, i) => (i === si ? { ...x, done: false } : x))); return; }
    success();
    setSets(ei, (sets) => {
      const next = sets.map((x, i) => (i === si ? { ...x, done: true } : x));
      const n = next.findIndex((x, i) => i > si && !x.done);
      if (n >= 0) next[n] = { ...next[n], kg: s.kg, reps: s.reps };
      return next;
    });
    const allDone = e.sets.every((x, i) => i === si || x.done);
    setRestEnd(Date.now() + REST_DEFAULT * 1000);
    if (allDone) {
      const nextEx = a.entries.findIndex((x, i) => i !== ei && x.sets.some((y) => !y.done));
      if (nextEx >= 0) setTimeout(() => setCur(nextEx), 450);
    }
  };

  const remove = (ei: number, si: number) => {
    const removed = a.entries[ei].sets[si];
    setSets(ei, (sets) => sets.filter((_, i) => i !== si));
    showToast(`Usunięto serię ${pad2(si + 1)}`, () => setSets(ei, (sets) => [...sets.slice(0, si), removed, ...sets.slice(si)]));
  };

  const finish = () => {
    const doneSets = a.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
    if (!doneSets) {
      Alert.alert('Brak zrobionych serii', 'Odrzucić ten trening?', [
        { text: 'Wróć', style: 'cancel' },
        { text: 'Odrzuć', style: 'destructive', onPress: () => { cancelSession(); nav.pop(); } },
      ]);
      return;
    }
    const changes = finishSession();
    nav.replace({ name: 'summary', sessionId: null, changes });
    const up = changes.find((c) => c.oldRank && RANKS.indexOf(c.newRank) > RANKS.indexOf(c.oldRank));
    if (up) nav.push({ name: 'rankup', change: up });
  };

  const quit = () =>
    Alert.alert('Przerwać trening?', 'Zrobione serie przepadną.', [
      { text: 'Wróć', style: 'cancel' },
      { text: 'Przerwij', style: 'destructive', onPress: () => { cancelSession(); nav.pop(); } },
    ]);

  const ex = entry ? EX_BY_ID[entry.exId] : null;
  const last = entry && ex ? summarize(ex, lastSetsFor(state, entry.exId) ?? []) : null;
  const active = entry ? entry.sets.findIndex((s) => !s.done) : -1;

  return (
    <View style={{ flex: 1 }}>
      {/* pasek górny */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, gap: 10 }}>
        <Pressable onPress={nav.pop} accessibilityRole="button" accessibilityLabel="Zminimalizuj trening" hitSlop={10} style={{ minHeight: 40, justifyContent: 'center' }}>
          <Label style={{ color: C.text }}>↓ Ukryj</Label>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Label>{a.planName}</Label>
          <Mono size={15}>{mmss(elapsed)}</Mono>
        </View>
        <Pressable onPress={quit} accessibilityRole="button" accessibilityLabel="Przerwij trening" hitSlop={10} style={{ minHeight: 40, justifyContent: 'center' }}>
          <Label style={{ color: C.danger }}>✕ Przerwij</Label>
        </Pressable>
      </View>

      {/* ćwiczenia */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: 10 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {a.entries.map((e, i) => {
          const on = i === curIdx;
          const d = e.sets.filter((s) => s.done).length;
          const full = d === e.sets.length && d > 0;
          return (
            <Pressable
              key={e.exId + i}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => { tap(); setCur(i); }}
              style={{
                minHeight: 48, paddingHorizontal: 12, justifyContent: 'center',
                backgroundColor: on ? C.magenta : full ? C.ink200 : C.ink100, borderWidth: on ? 3 : 2, borderColor: on ? C.ink000 : full ? C.toxic : C.lineStrong,
              }}
            >
              <Text style={{ fontFamily: F.sansBold, fontSize: 13, color: on ? C.ink000 : C.text }} numberOfLines={1}>{EX_BY_ID[e.exId].name}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: on ? C.ink000 : full ? C.toxic : C.textMuted }}>{full ? '✓ ' : ''}{d}/{e.sets.length}</Text>
            </Pressable>
          );
        })}
        <Pressable onPress={() => setPicker(true)} accessibilityRole="button" style={{ minHeight: 48, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: C.lineStrong }}>
          <Label style={{ color: C.text }}>+ Ćwiczenie</Label>
        </Pressable>
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 200 }} keyboardShouldPersistTaps="handled">
        {!entry || !ex ? (
          <Panel>
            <Body>Dodaj pierwsze ćwiczenie przyciskiem „+ Ćwiczenie”.</Body>
          </Panel>
        ) : (
          <View>
            <Tape color={C.cyan}><Text style={{ fontFamily: F.jp, fontSize: 12, color: C.ink000 }}>{ex.jp} · セット {pad2(Math.max(1, active + 1))}</Text></Tape>
            <View style={{ marginTop: 10 }}>
              <Chroma style={{ fontFamily: F.poster, fontSize: 30, lineHeight: 32, color: C.text, textTransform: 'uppercase' }}>{wide(ex.name)}</Chroma>
            </View>
            <Body style={{ color: C.textMuted, marginTop: 6, marginBottom: 14 }}>{last ? `Ostatnio: ${last}` : 'Pierwszy raz. Ciężar zaproponowany z twojego maksa.'}</Body>

            <Panel padding={0} style={{ overflow: 'hidden' }}>
              <Scanlines />
              <View style={{ paddingHorizontal: 14, paddingVertical: 4 }}>
                {entry.sets.map((s, si) => {
                  const isActive = si === active;
                  const isNext = !s.done && !isActive;
                  const kgTxt = `${fmtLoad(ex, s.kg)} × ${s.reps}`;
                  return (
                    <View
                      key={si}
                      style={[
                        { borderBottomWidth: si === entry.sets.length - 1 ? 0 : 1, borderColor: C.line, paddingVertical: 10 },
                        isActive && { backgroundColor: C.ink200, marginHorizontal: -14, paddingHorizontal: 14, paddingBottom: 14, borderLeftWidth: 3, borderRightWidth: 3, borderLeftColor: C.magenta, borderRightColor: C.cyan },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, marginBottom: isActive ? 10 : 0 }}>
                        <Mono size={13} style={{ width: 24, color: s.done ? C.toxic : isActive ? C.magenta : C.textMuted }}>{pad2(si + 1)}</Mono>
                        {isActive ? (
                          <View style={{ flex: 1 }}>
                            <Label style={{ color: C.magenta }}>Teraz</Label>
                          </View>
                        ) : (
                          <Mono size={17} style={{ flex: 1, color: isNext ? C.textMuted : C.text }}>{kgTxt}</Mono>
                        )}
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Usuń serię ${si + 1}`}
                          onPress={() => remove(curIdx, si)}
                          style={({ pressed }) => ({ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: pressed ? 1 : 0, borderColor: C.danger })}
                        >
                          {({ pressed }) => <Text style={{ fontFamily: F.monoBold, fontSize: 15, color: pressed ? C.danger : C.textFaint }}>✕</Text>}
                        </Pressable>
                        <Pressable
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: s.done }}
                          accessibilityLabel={`Seria ${si + 1}: ${kgTxt}`}
                          onPress={() => check(curIdx, si)}
                          style={{
                            width: 48, height: 48, alignItems: 'center', justifyContent: 'center',
                            backgroundColor: s.done ? C.toxic : 'transparent',
                            borderWidth: 2, borderStyle: s.done ? 'solid' : 'dashed',
                            borderColor: s.done ? C.ink000 : isActive ? C.magenta : C.lineStrong,
                          }}
                        >
                          <Text style={{ fontFamily: F.glitch, fontSize: 24, color: s.done ? C.ink000 : 'transparent' }}>✓</Text>
                        </Pressable>
                      </View>
                      {isActive && (
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <Stepper label={ex.addedLoad ? 'obciążenie' : 'ciężar'} value={s.kg} step={ex.step} unit={ex.addedLoad ? undefined : 'KG'} format={ex.addedLoad ? (v) => (v ? `MC+${fmtKg(v)}` : 'MC') : fmtKg} onChange={(kg) => setSets(curIdx, (sets) => sets.map((x, i) => (i === si ? { ...x, kg } : x)))} />
                          <Stepper label="powtórzenia" value={s.reps} step={1} min={0} max={100} format={(v) => `×${v}`} onChange={(reps) => setSets(curIdx, (sets) => sets.map((x, i) => (i === si ? { ...x, reps } : x)))} />
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </Panel>
            <Btn
              label="+ Seria"
              variant="secondary"
              style={{ marginTop: 14 }}
              onPress={() => setSets(curIdx, (sets) => {
                const l = sets[sets.length - 1] ?? { kg: 20, reps: 8 };
                return [...sets, { kg: l.kg, reps: l.reps, done: false }];
              })}
            />
            <Btn
              label="Usuń ćwiczenie"
              variant="ghost"
              style={{ marginTop: 6 }}
              onPress={() => {
                const removed = a.entries[curIdx];
                const at = curIdx;
                updateActive((x) => ({ ...x, entries: x.entries.filter((_, i) => i !== at) }));
                setCur(Math.max(0, at - 1));
                showToast(`Usunięto ${EX_BY_ID[removed.exId].name}`, () =>
                  updateActive((x) => ({ ...x, entries: [...x.entries.slice(0, at), removed, ...x.entries.slice(at)] })));
              }}
            />
          </View>
        )}
      </ScrollView>

      {/* dół: przerwa + zakończ */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, gap: 10, backgroundColor: C.ink000, borderTopWidth: 2, borderColor: C.line }}>
        {restLeft != null && restLeft > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Label>Przerwa <Text style={{ fontFamily: F.jp, color: C.violet }}>休憩</Text></Label>
              <Text style={{ fontFamily: F.monoBold, fontSize: 30, lineHeight: 36, color: C.cyan }} accessibilityLiveRegion="polite" accessibilityLabel={`Przerwa ${mmss(restLeft)}`}>{mmss(restLeft)}</Text>
            </View>
            <Btn label="+30 s" variant="secondary" small onPress={() => setRestEnd((e) => (e ?? Date.now()) + 30000)} />
            <Btn label="Pomiń" variant="secondary" small onPress={() => setRestEnd(null)} />
          </View>
        )}
        <Btn label="Zakończ trening" onPress={finish} />
      </View>

      {toast && (
        <Toast
          text={toast.text}
          action="COFNIJ"
          bottom={restLeft != null && restLeft > 0 ? 150 : 100}
          onAction={() => { toast.undo(); setToast(null); }}
        />
      )}

      {picker && (
        <ExercisePicker
          exclude={a.entries.map((e) => e.exId)}
          onClose={() => setPicker(false)}
          onPick={(id) => {
            updateActive((x) => ({ ...x, entries: [...x.entries, buildEntry(state, id, 3)] }));
            setCur(a.entries.length);
            setPicker(false);
          }}
        />
      )}
    </View>
  );
}
