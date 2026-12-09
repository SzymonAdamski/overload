// Tokeny przeniesione z overload-design-system/tokens.json (motyw "void").
export const C = {
  ink000: '#0a0910',
  ink100: '#14121c',
  ink200: '#201c2b',
  paper: '#efedf5',
  line: '#2e2a3a',
  lineStrong: '#4a4560',
  text: '#f2f0f8',
  textMuted: '#a7a0bb',
  textFaint: '#6d6683',
  magenta: '#ff2d8a',
  cyan: '#1ec8e8',
  orange: '#ff9b3d',
  violet: '#9d7bff',
  toxic: '#8dff3a',
  danger: '#ff4646',
  heat0: '#241f33',
  heat1: '#4b2d9e',
  heat2: '#b03adb',
  heat3: '#ff2d8a',
  heat4: '#ff9b3d',
  heat5: '#8dff3a',
  lum0: '#16131f',
  lum1: '#3a3449',
  lum2: '#615a75',
  lum3: '#948ca8',
  lum4: '#c9c3da',
  lum5: '#f2f0f8',
} as const;

export const HEAT = [C.heat0, C.heat1, C.heat2, C.heat3, C.heat4, C.heat5] as const;

export const S = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 12: 48 } as const;

export const F = {
  poster: 'RubikDirt_400Regular',
  glitch: 'RubikGlitch_400Regular',
  jp: 'DotGothic16_400Regular',
  sans: 'SpaceGrotesk_400Regular',
  sansMedium: 'SpaceGrotesk_500Medium',
  sansBold: 'SpaceGrotesk_700Bold',
  mono: 'SpaceMono_400Regular',
  monoBold: 'SpaceMono_700Bold',
} as const;

// Przesunięcia warstw dla efektów "chroma" (RN ma jeden cień na tekst, więc robimy to warstwami).
export const CHROMA_SPLIT = [
  { dx: -3, dy: 0, color: C.magenta },
  { dx: 3, dy: 0, color: C.cyan },
];
export const CHROMA_MOSH = [
  { dx: -4, dy: 0, color: C.magenta },
  { dx: 4, dy: 1, color: C.cyan },
  { dx: 0, dy: -2, color: C.toxic },
];
