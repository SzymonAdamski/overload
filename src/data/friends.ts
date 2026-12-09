import { Body } from '../logic/strength';

/** Przykładowi znajomi – zastąpi ich prawdziwy ranking w etapie 2 (Supabase). */
export type Friend = { id: string; name: string; body: Body; maxes: Record<string, number> };

export const SAMPLE_FRIENDS: Friend[] = [
  { id: 'f1', name: 'Kuba', body: { weight: 82, height: 183, sex: 'm' },
    maxes: { bench: 120, squat: 150, deadlift: 190, ohp: 65, row: 90, pullup: 25, curl: 50, incline: 95, rdl: 140, skull: 40 } },
  { id: 'f2', name: 'Ola', body: { weight: 60, height: 168, sex: 'f' },
    maxes: { bench: 52.5, squat: 100, deadlift: 120, hipthrust: 150, ohp: 35, row: 45, rdl: 90, legpress: 200 } },
  { id: 'f3', name: 'Wiktor', body: { weight: 95, height: 188, sex: 'm' },
    maxes: { bench: 140, squat: 180, deadlift: 220, ohp: 80, row: 110, shrug: 180, legpress: 320, calfraise: 160 } },
  { id: 'f4', name: 'Maja', body: { weight: 55, height: 162, sex: 'f' },
    maxes: { bench: 40, squat: 80, deadlift: 100, hipthrust: 120, curl: 22.5, rdl: 70, pullup: 5 } },
  { id: 'f5', name: 'Bartek', body: { weight: 70, height: 176, sex: 'm' },
    maxes: { bench: 85, squat: 110, deadlift: 140, ohp: 52.5, pullup: 20, dips: 30, curl: 42.5, row: 70 } },
  { id: 'f6', name: 'Nina', body: { weight: 64, height: 171, sex: 'f' },
    maxes: { bench: 60, squat: 115, deadlift: 145, ohp: 40, rdl: 110, hipthrust: 170, cablecrunch: 40 } },
];
