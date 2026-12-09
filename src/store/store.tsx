import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { EX_BY_ID } from '../data/exercises';
import { Body, evaluateLift, oneRepMax, RANKS, Rank, repCap, round1, workingWeight } from '../logic/strength';

export type PlanExercise = { exId: string; sets: number };
export type Plan = { id: string; name: string; exercises: PlanExercise[] };
export type LoggedSet = { kg: number; reps: number; done: boolean };
export type ActiveEntry = { exId: string; sets: LoggedSet[] };
export type ActiveSession = { planId: string | null; planName: string; startedAt: string; entries: ActiveEntry[] };
export type Session = {
  id: string;
  date: string;
  planName: string;
  durationMin: number;
  entries: { exId: string; sets: { kg: number; reps: number }[] }[];
};
export type MaxPoint = { date: string; value: number };

export type State = {
  version: 1;
  onboarded: boolean;
  profile: { name: string } & Body;
  maxes: Record<string, number>;
  maxHistory: Record<string, MaxPoint[]>;
  plans: Plan[];
  /** Poniedziałek … niedziela → id planu albo null (wolne). */
  week: (string | null)[];
  sessions: Session[];
  active: ActiveSession | null;
};

export type RankChange = { exId: string; oldLoad: number | null; newLoad: number; oldRank: Rank | null; newRank: Rank };

const KEY = 'overload/state/v1';

const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString();

export const DEFAULT_STATE: State = {
  version: 1,
  onboarded: false,
  profile: { name: '', weight: 75, height: 178, sex: 'm' },
  maxes: {},
  maxHistory: {},
  plans: [
    { id: 'push', name: 'Push', exercises: [{ exId: 'bench', sets: 4 }, { exId: 'ohp', sets: 3 }, { exId: 'incline', sets: 3 }, { exId: 'skull', sets: 3 }] },
    { id: 'pull', name: 'Pull', exercises: [{ exId: 'deadlift', sets: 3 }, { exId: 'row', sets: 4 }, { exId: 'pullup', sets: 3 }, { exId: 'curl', sets: 3 }] },
    { id: 'legs', name: 'Nogi', exercises: [{ exId: 'squat', sets: 4 }, { exId: 'rdl', sets: 3 }, { exId: 'legpress', sets: 3 }, { exId: 'calfraise', sets: 4 }] },
  ],
  week: ['push', null, 'pull', null, 'legs', null, null],
  sessions: [],
  active: null,
};

/** Indeks dnia tygodnia: 0 = poniedziałek. */
export const todayIndex = () => (new Date().getDay() + 6) % 7;

type Ctx = {
  state: State;
  ready: boolean;
  setProfile: (p: Partial<State['profile']>) => void;
  setMax: (exId: string, value: number | null) => void;
  /** Podmiana wszystkich maksów (synchronizacja z kontem). */
  replaceMaxes: (maxes: Record<string, number>) => void;
  finishOnboarding: () => void;
  savePlan: (plan: Plan) => void;
  deletePlan: (id: string) => void;
  setDay: (day: number, planId: string | null) => void;
  startSession: (planId: string | null) => void;
  updateActive: (fn: (a: ActiveSession) => ActiveSession) => void;
  cancelSession: () => void;
  finishSession: () => RankChange[];
  resetAll: () => void;
};

const StoreCtx = createContext<Ctx | null>(null);

export function lastSetsFor(state: State, exId: string): { kg: number; reps: number }[] | null {
  for (let i = state.sessions.length - 1; i >= 0; i--) {
    const e = state.sessions[i].entries.find((x) => x.exId === exId);
    if (e && e.sets.length) return e.sets;
  }
  return null;
}

function buildEntry(state: State, exId: string, setsCount: number): ActiveEntry {
  const last = lastSetsFor(state, exId);
  const ex = EX_BY_ID[exId];
  let sets: LoggedSet[];
  if (last) {
    sets = Array.from({ length: Math.max(setsCount, last.length) }, (_, i) => {
      const s = last[Math.min(i, last.length - 1)];
      return { kg: s.kg, reps: s.reps, done: false };
    });
  } else {
    const max = state.maxes[exId];
    const kg = ex.addedLoad ? 0 : max != null ? workingWeight(max, ex.step) : 20;
    sets = Array.from({ length: setsCount }, () => ({ kg, reps: ex.addedLoad ? 5 : 8, done: false }));
  }
  return { exId, sets };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 250);
  }, [state, ready]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const setMax = useCallback((exId: string, value: number | null) => {
    setState((s) => {
      const maxes = { ...s.maxes };
      const maxHistory = { ...s.maxHistory };
      if (value == null || (value <= 0 && !EX_BY_ID[exId]?.addedLoad)) delete maxes[exId];
      else {
        maxes[exId] = round1(value);
        maxHistory[exId] = [...(maxHistory[exId] ?? []), { date: today(), value: round1(value) }];
      }
      return { ...s, maxes, maxHistory };
    });
  }, []);

  const finishSession = useCallback((): RankChange[] => {
    const s = stateRef.current;
    const a = s.active;
    if (!a) return [];
    const changes: RankChange[] = [];
    const maxes = { ...s.maxes };
    const maxHistory = { ...s.maxHistory };
    const entries = a.entries
      .map((e) => ({ exId: e.exId, sets: e.sets.filter((x) => x.done).map(({ kg, reps }) => ({ kg, reps })) }))
      .filter((e) => e.sets.length);
    for (const e of entries) {
      const ex = EX_BY_ID[e.exId];
      const valid = e.sets.filter((x) => x.reps > 0 && x.reps <= repCap(ex));
      if (!valid.length) continue;
      const best = Math.max(...valid.map((x) => oneRepMax(ex, x.kg, x.reps, s.profile.weight)));
      const had = maxes[e.exId] != null;
      const old = maxes[e.exId] ?? 0;
      if (!had || best > old + 0.01) {
        const newLoad = round1(best);
        const oldRank = had ? evaluateLift(e.exId, old, s.profile).rank : null;
        const newRank = evaluateLift(e.exId, newLoad, s.profile).rank;
        maxes[e.exId] = newLoad;
        maxHistory[e.exId] = [...(maxHistory[e.exId] ?? []), { date: today(), value: newLoad }];
        changes.push({ exId: e.exId, oldLoad: had ? old : null, newLoad, oldRank, newRank });
      }
    }
    const session: Session = {
      id: uid(),
      date: today(),
      planName: a.planName,
      durationMin: Math.max(1, Math.round((Date.now() - new Date(a.startedAt).getTime()) / 60000)),
      entries,
    };
    setState((st) => ({ ...st, maxes, maxHistory, active: null, sessions: entries.length ? [...st.sessions, session] : st.sessions }));
    // Największy awans na początek.
    const jump = (c: RankChange) => RANKS.indexOf(c.newRank) - (c.oldRank ? RANKS.indexOf(c.oldRank) : -1);
    return changes.sort((x, y) => jump(y) - jump(x));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      state,
      ready,
      setProfile: (p) => setState((s) => ({ ...s, profile: { ...s.profile, ...p } })),
      setMax,
      replaceMaxes: (maxes) => setState((s) => ({ ...s, maxes })),
      finishOnboarding: () => setState((s) => ({ ...s, onboarded: true })),
      savePlan: (plan) =>
        setState((s) => {
          const exists = s.plans.some((p) => p.id === plan.id);
          return { ...s, plans: exists ? s.plans.map((p) => (p.id === plan.id ? plan : p)) : [...s.plans, plan] };
        }),
      deletePlan: (id) =>
        setState((s) => ({ ...s, plans: s.plans.filter((p) => p.id !== id), week: s.week.map((d) => (d === id ? null : d)) })),
      setDay: (day, planId) => setState((s) => ({ ...s, week: s.week.map((d, i) => (i === day ? planId : d)) })),
      startSession: (planId) =>
        setState((s) => {
          const plan = s.plans.find((p) => p.id === planId);
          return {
            ...s,
            active: {
              planId,
              planName: plan?.name ?? 'Wolny trening',
              startedAt: today(),
              entries: plan ? plan.exercises.map((pe) => buildEntry(s, pe.exId, pe.sets)) : [],
            },
          };
        }),
      updateActive: (fn) => setState((s) => (s.active ? { ...s, active: fn(s.active) } : s)),
      cancelSession: () => setState((s) => ({ ...s, active: null })),
      finishSession,
      resetAll: () => setState({ ...DEFAULT_STATE }),
    }),
    [state, ready, setMax, finishSession],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore poza StoreProvider');
  return c;
}

export { buildEntry, uid };
