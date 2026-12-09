export type MuscleId =
  | 'chest' | 'shoulders' | 'traps' | 'back' | 'lowerBack' | 'biceps' | 'triceps'
  | 'forearms' | 'abs' | 'quads' | 'adductors' | 'glutes' | 'hamstrings' | 'calves';

export const MUSCLES: Record<MuscleId, { name: string; side: 'front' | 'back' | 'both' }> = {
  chest: { name: 'Klatka', side: 'front' },
  shoulders: { name: 'Barki', side: 'both' },
  traps: { name: 'Kaptury', side: 'both' },
  back: { name: 'Plecy', side: 'back' },
  lowerBack: { name: 'Prostowniki', side: 'back' },
  biceps: { name: 'Biceps', side: 'front' },
  triceps: { name: 'Triceps', side: 'back' },
  forearms: { name: 'Przedramię', side: 'both' },
  abs: { name: 'Brzuch', side: 'front' },
  quads: { name: 'Czworogłowe', side: 'front' },
  adductors: { name: 'Przywodziciele', side: 'front' },
  glutes: { name: 'Pośladki', side: 'back' },
  hamstrings: { name: 'Dwugłowe', side: 'back' },
  calves: { name: 'Łydki', side: 'both' },
};

export const MUSCLE_IDS = Object.keys(MUSCLES) as MuscleId[];

export type Category = 'Klatka' | 'Plecy' | 'Nogi' | 'Barki' | 'Ręce' | 'Brzuch';

export type Exercise = {
  id: string;
  name: string;
  jp: string;
  category: Category;
  /** Udział mięśni (suma ≈ 1). */
  muscles: Partial<Record<MuscleId, number>>;
  /** Progi rang C, B, A, S, S+ jako krotność masy ciała (mężczyzna, 75 kg, 175 cm). Poniżej C = D. */
  standards: [number, number, number, number, number];
  /**
   * Ćwiczenie z masą ciała (podciąganie, dipy): wpisujesz obciążenie dodatkowe (0 = sama masa ciała),
   * a wynik liczy się z całego ciężaru: masa ciała + obciążenie. Max przechowujemy jako obciążenie dodatkowe dla 1 powt.
   */
  addedLoad?: boolean;
  /** Ciężar to jedna hantla. */
  perDumbbell?: boolean;
  step: number; // krok steppera w kg
};

export const EXERCISES: Exercise[] = [
  // KLATKA
  { id: 'bench', name: 'Wyciskanie leżąc', jp: 'ベンチプレス', category: 'Klatka', step: 2.5,
    muscles: { chest: 0.6, triceps: 0.25, shoulders: 0.15 }, standards: [0.6, 0.9, 1.2, 1.5, 2.1] },
  { id: 'incline', name: 'Wyciskanie skośne', jp: 'インクライン', category: 'Klatka', step: 2.5,
    muscles: { chest: 0.55, shoulders: 0.3, triceps: 0.15 }, standards: [0.5, 0.75, 1.0, 1.3, 1.8] },
  { id: 'dbbench', name: 'Wyciskanie hantlami', jp: 'ダンベルベンチ', category: 'Klatka', step: 2.5, perDumbbell: true,
    muscles: { chest: 0.65, triceps: 0.2, shoulders: 0.15 }, standards: [0.22, 0.33, 0.45, 0.57, 0.8] },
  { id: 'dips', name: 'Dipy', jp: 'ディップス', category: 'Klatka', step: 2.5, addedLoad: true,
    muscles: { chest: 0.45, triceps: 0.4, shoulders: 0.15 }, standards: [1.05, 1.25, 1.5, 1.8, 2.15] },
  // PLECY
  { id: 'deadlift', name: 'Martwy ciąg', jp: 'デッドリフト', category: 'Plecy', step: 2.5,
    muscles: { lowerBack: 0.3, glutes: 0.25, hamstrings: 0.2, traps: 0.1, forearms: 0.1, quads: 0.05 },
    standards: [1.0, 1.4, 1.8, 2.3, 3.0] },
  { id: 'row', name: 'Wiosłowanie sztangą', jp: 'バーベルロウ', category: 'Plecy', step: 2.5,
    muscles: { back: 0.6, biceps: 0.15, traps: 0.15, forearms: 0.1 }, standards: [0.5, 0.75, 1.0, 1.25, 1.6] },
  { id: 'pullup', name: 'Podciąganie', jp: '懸垂', category: 'Plecy', step: 2.5, addedLoad: true,
    muscles: { back: 0.65, biceps: 0.25, forearms: 0.1 }, standards: [1.0, 1.15, 1.35, 1.6, 1.9] },
  { id: 'shrug', name: 'Szrugsy', jp: 'シュラッグ', category: 'Plecy', step: 2.5,
    muscles: { traps: 0.85, forearms: 0.15 }, standards: [0.6, 1.0, 1.4, 1.8, 2.4] },
  // NOGI
  { id: 'squat', name: 'Przysiad', jp: 'スクワット', category: 'Nogi', step: 2.5,
    muscles: { quads: 0.5, glutes: 0.25, adductors: 0.15, lowerBack: 0.1 }, standards: [0.8, 1.2, 1.5, 2.0, 2.6] },
  { id: 'rdl', name: 'Martwy ciąg rumuński', jp: 'ルーマニアン', category: 'Nogi', step: 2.5,
    muscles: { hamstrings: 0.55, glutes: 0.3, lowerBack: 0.15 }, standards: [0.7, 1.0, 1.4, 1.8, 2.3] },
  { id: 'legpress', name: 'Wypychanie nogami', jp: 'レッグプレス', category: 'Nogi', step: 5,
    muscles: { quads: 0.65, glutes: 0.2, adductors: 0.15 }, standards: [1.5, 2.2, 3.0, 3.8, 5.0] },
  { id: 'hipthrust', name: 'Hip thrust', jp: 'ヒップスラスト', category: 'Nogi', step: 2.5,
    muscles: { glutes: 0.75, hamstrings: 0.25 }, standards: [0.8, 1.2, 1.7, 2.2, 3.0] },
  { id: 'calfraise', name: 'Wspięcia na palce', jp: 'カーフレイズ', category: 'Nogi', step: 5,
    muscles: { calves: 1 }, standards: [0.6, 1.0, 1.4, 1.9, 2.5] },
  // BARKI
  { id: 'ohp', name: 'Wyciskanie nad głowę', jp: 'ショルダープレス', category: 'Barki', step: 2.5,
    muscles: { shoulders: 0.7, triceps: 0.2, traps: 0.1 }, standards: [0.4, 0.55, 0.75, 0.95, 1.25] },
  { id: 'dbpress', name: 'Wyciskanie hantli siedząc', jp: 'ダンベルプレス', category: 'Barki', step: 2.5, perDumbbell: true,
    muscles: { shoulders: 0.75, triceps: 0.25 }, standards: [0.15, 0.22, 0.3, 0.38, 0.5] },
  // RĘCE
  { id: 'curl', name: 'Uginanie ze sztangą', jp: 'バーベルカール', category: 'Ręce', step: 2.5,
    muscles: { biceps: 0.8, forearms: 0.2 }, standards: [0.3, 0.45, 0.6, 0.75, 0.95] },
  { id: 'skull', name: 'Wyciskanie francuskie', jp: 'フレンチプレス', category: 'Ręce', step: 2.5,
    muscles: { triceps: 1 }, standards: [0.25, 0.4, 0.55, 0.7, 0.9] },
  // BRZUCH
  { id: 'cablecrunch', name: 'Spięcia na wyciągu', jp: 'ケーブルクランチ', category: 'Brzuch', step: 5,
    muscles: { abs: 1 }, standards: [0.3, 0.5, 0.7, 0.9, 1.2] },
];

export const EX_BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export const CATEGORIES: Category[] = ['Klatka', 'Plecy', 'Nogi', 'Barki', 'Ręce', 'Brzuch'];
