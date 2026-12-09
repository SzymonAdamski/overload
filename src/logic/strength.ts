import { EXERCISES, EX_BY_ID, Exercise, MUSCLE_IDS, MuscleId } from '../data/exercises';

export type Sex = 'm' | 'f';
export type Body = { weight: number; height: number; sex: Sex };

export const RANKS = ['D', 'C', 'B', 'A', 'S', 'S+'] as const;
export type Rank = (typeof RANKS)[number];

/** 1RM ze wzoru Epleya. Przy 1 powtórzeniu zwraca sam ciężar. */
export function epley(weight: number, reps: number): number {
  if (reps <= 1) return weight;
  return weight * (1 + reps / 30);
}

/** Ćwiczenia z masą ciała: cały podnoszony ciężar = masa ciała + obciążenie. */
export function totalLoad(ex: Exercise, load: number, bw: number) {
  return ex.addedLoad ? bw + load : load;
}

/** 1RM z serii. Dla ćwiczeń z masą ciała zwraca obciążenie dodatkowe dla 1 powt. (może wyjść 0). */
export function oneRepMax(ex: Exercise, kg: number, reps: number, bw: number) {
  if (!ex.addedLoad) return epley(kg, reps);
  return Math.max(0, epley(bw + kg, reps) - bw);
}

/** Maksymalna liczba powtórzeń brana pod uwagę przy liczeniu 1RM. */
export const repCap = (ex: Exercise) => (ex.addedLoad ? 20 : 12);

/** Czy jest wpisany max (0 kg przy podciąganiu też się liczy). */
export const hasMax = (maxes: Record<string, number>, id: string) => maxes[id] != null;

/** Tekst ciężaru: „80 kg”, a przy masie ciała „MC” albo „MC + 10 kg”. */
export function fmtLoad(ex: Exercise, kg: number) {
  if (!ex.addedLoad) return `${fmtKg(kg)} kg`;
  return kg > 0 ? `MC + ${fmtKg(kg)} kg` : 'MC';
}

export function round1(n: number) {
  return Math.round(n * 10) / 10;
}

/** Wyświetlana krotność masy ciała: 100 kg / 50 kg = 2.00 */
export function bodyweightRatio(load: number, bw: number) {
  return bw > 0 ? Math.round((load / bw) * 100) / 100 : 0;
}

const UPPER: Exercise['category'][] = ['Klatka', 'Plecy', 'Barki', 'Ręce', 'Brzuch'];

/**
 * Mnożnik korekty: krotność masy ciała faworyzuje lekkich, więc skalujemy allometrycznie (masa^1/3),
 * wyższe osoby mają dłuższe dźwignie (wzrost^0.5), kobiety mają niższe progi.
 */
export function correction(ex: Exercise, body: Body) {
  const bw = (body.weight / 75) ** (1 / 3);
  const h = (body.height / 175) ** 0.5;
  const sex = body.sex === 'f' ? (UPPER.includes(ex.category) && ex.id !== 'deadlift' ? 1 / 0.62 : 1 / 0.72) : 1;
  return bw * h * sex;
}

export function adjustedScore(ex: Exercise, load: number, body: Body) {
  return (totalLoad(ex, load, body.weight) / body.weight) * correction(ex, body);
}

/** Poziom ciągły 0..5.99: część całkowita = indeks rangi (0 = D … 5 = S+). */
export function levelFromScore(ex: Exercise, score: number) {
  const t = ex.standards;
  if (score < t[0]) return Math.max(0, score / t[0]) * 0.999;
  for (let i = 1; i < t.length; i++) {
    if (score < t[i]) return i + (score - t[i - 1]) / (t[i] - t[i - 1]);
  }
  const over = (score - t[4]) / (t[4] - t[3]);
  return Math.min(5.99, 5 + over * 0.99);
}

export function rankOf(level: number): Rank {
  return RANKS[Math.max(0, Math.min(5, Math.floor(level)))];
}

export type LiftResult = {
  ex: Exercise;
  load: number;
  ratio: number;
  level: number;
  rank: Rank;
  /** Ile kg do następnej rangi (null przy S+). */
  toNext: number | null;
  nextRank: Rank | null;
  /** Postęp w obrębie obecnej rangi 0..1. */
  progress: number;
};

export function evaluateLift(exId: string, load: number, body: Body): LiftResult {
  const ex = EX_BY_ID[exId];
  const score = adjustedScore(ex, load, body);
  const level = levelFromScore(ex, score);
  const idx = Math.floor(level);
  let toNext: number | null = null;
  let nextRank: Rank | null = null;
  if (idx < 5) {
    const needScore = ex.standards[idx];
    const needLoad = (needScore * body.weight) / correction(ex, body) - (ex.addedLoad ? body.weight : 0);
    toNext = Math.max(0, Math.ceil((needLoad - load) * 2) / 2);
    nextRank = RANKS[idx + 1];
  }
  return { ex, load, ratio: bodyweightRatio(totalLoad(ex, load, body.weight), body.weight), level, rank: rankOf(level), toNext, nextRank, progress: level - idx };
}

export type MuscleResult = {
  id: MuscleId;
  level: number | null;
  rank: Rank | null;
  /** Krotność z głównego ćwiczenia tej partii. */
  ratio: number | null;
  mainExercise: string | null;
};

export function evaluateMuscles(maxes: Record<string, number>, body: Body): Record<MuscleId, MuscleResult> {
  const acc: Record<string, { w: number; lv: number; best: { w: number; ex: string; ratio: number } | null }> = {};
  for (const m of MUSCLE_IDS) acc[m] = { w: 0, lv: 0, best: null };
  for (const ex of EXERCISES) {
    const load = maxes[ex.id];
    if (load == null || (load <= 0 && !ex.addedLoad)) continue;
    const r = evaluateLift(ex.id, load, body);
    for (const [m, w] of Object.entries(ex.muscles) as [MuscleId, number][]) {
      acc[m].w += w;
      acc[m].lv += w * r.level;
      const pw = w;
      if (!acc[m].best || pw > acc[m].best!.w) acc[m].best = { w: pw, ex: ex.id, ratio: r.ratio };
    }
  }
  const out = {} as Record<MuscleId, MuscleResult>;
  for (const m of MUSCLE_IDS) {
    const a = acc[m];
    // Partia liczy się dopiero, gdy ma sensowny udział w zrobionych ćwiczeniach.
    if (a.w < 0.15) out[m] = { id: m, level: null, rank: null, ratio: null, mainExercise: null };
    else {
      const level = a.lv / a.w;
      out[m] = { id: m, level, rank: rankOf(level), ratio: a.best!.ratio, mainExercise: a.best!.ex };
    }
  }
  return out;
}

export function overallLevel(muscles: Record<MuscleId, MuscleResult>): number | null {
  const lv = Object.values(muscles).map((m) => m.level).filter((l): l is number => l != null);
  if (!lv.length) return null;
  return lv.reduce((a, b) => a + b, 0) / lv.length;
}

/** Proponowany ciężar roboczy na 8 powtórzeń z 1RM (~75%), zaokrąglony do kroku. */
export function workingWeight(oneRm: number, step: number) {
  const w = oneRm * 0.75;
  return Math.max(0, Math.round(w / step) * step);
}

export function fmtKg(n: number) {
  return (Math.round(n * 10) / 10).toString().replace('.', ',');
}
export function fmtRatio(n: number) {
  return n.toFixed(2) + '×';
}
