import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { BACK, BodyPart, FRONT, SILHOUETTE } from '../data/bodyPaths';
import type { MuscleId } from '../data/exercises';
import { MuscleResult, RANKS } from '../logic/strength';
import { C } from '../theme/tokens';
import { Label, useSvgId } from './ui';

export function muscleColor(m: MuscleResult | undefined) {
  if (!m || m.rank == null) return C.lum2;
  const i = RANKS.indexOf(m.rank);
  return i === 5 ? C.violet : [C.heat1, C.heat2, C.heat3, C.heat4, C.heat5][i];
}

const SHARDS: [string, number, number, number, number][] = [
  ['125,110 141.8,81 167.8,-0.5 134.3,78', 125, 110, 168, 0],
  ['125,110 151,85.5 192,5.8 139.7,78.2', 125, 110, 192, 6],
  ['125,110 155.2,129.6 242.9,151 159.6,117', 125, 110, 243, 151],
  ['65,110 61.8,74.5 23.3,-5.8 48.7,79.2', 65, 110, 23, -6],
  ['65,110 23.9,89.5 -90.2,70.6 20.2,104.2', 65, 110, -90, 71],
  ['65,110 35.3,124.3 -28.4,178.1 40.8,131.7', 65, 110, -28, 178],
  ['295,110 339.4,104.8 445.7,64.9 336,93.3', 295, 110, 446, 65],
  ['295,110 312,65.4 335.8,-54.4 303.4,63.2', 295, 110, 336, -54],
  ['295,110 317.3,132.8 386.3,175.4 322.3,125.8', 295, 110, 386, 175],
  ['235,110 203,90.2 112,60.6 199.3,99.5', 235, 110, 112, 61],
  ['235,110 211.1,68.8 124.5,-15 200.2,78.4', 235, 110, 125, -15],
  ['235,110 193.5,113.8 92.7,146.4 196,123.7', 235, 110, 93, 146],
];

function stars() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 110 }, () => ({ x: rnd() * 360, y: rnd() * 400, r: 0.4 + rnd() * 0.7, o: 0.25 + rnd() * 0.6 }));
}
const STARS = stars();

/** Warstwa dotyku: każdy mięsień dostaje niewidoczną obwódkę (pad, w jednostkach sylwetki).
 *  Wąskie mięśnie mają szerszą i leżą wyżej, więc kaptur czy bark wygrywają na styku z klatką. */
const PAD: Record<'front' | 'back', Partial<Record<MuscleId, number>>> = {
  front: { traps: 18, biceps: 13, shoulders: 11, forearms: 10, calves: 10, adductors: 8 },
  back: { lowerBack: 13, shoulders: 12, triceps: 11, forearms: 10, calves: 10 },
};
const hitLayer = (parts: BodyPart[], side: 'front' | 'back') =>
  parts
    .map((p) => ({ muscle: p.muscle, d: p.d, pad: PAD[side][p.muscle] ?? 5 }))
    .sort((a, b) => a.pad - b.pad);

const FIG = {
  front: { tx: 95, parts: FRONT, hit: hitLayer(FRONT, 'front') },
  back: { tx: 265, parts: BACK, hit: hitLayer(BACK, 'back') },
};
/** Kadry viewBox: obie sylwetki albo jedna (większa). */
const VIEW = {
  both: { x: 0, y: 0, w: 360, h: 365 },
  front: { x: 12, y: 22, w: 166, h: 336 },
  back: { x: 182, y: 22, w: 166, h: 336 },
} as const;

export function MuscleMap({
  muscles, selected, onSelect, side = 'both',
}: { muscles: Record<MuscleId, MuscleResult>; selected?: MuscleId | null; onSelect?: (m: MuscleId) => void; side?: 'both' | 'front' | 'back' }) {
  const pre = useSvgId('mm');
  const vb = VIEW[side];
  const sides: ('front' | 'back')[] = side === 'both' ? ['front', 'back'] : [side];
  const strongest = useMemo(() => {
    let best: MuscleResult | null = null;
    for (const m of Object.values(muscles)) if (m.level != null && (!best || m.level > best.level!)) best = m;
    return best?.id ?? null;
  }, [muscles]);
  const hot = selected ?? strongest;

  const figure = (parts: BodyPart[], tx: number, hit: { muscle: MuscleId; d: string; pad: number }[]) => (
    <G transform={`translate(${tx},30) scale(0.8)`}>
      {/* poświata konturu */}
      {SILHOUETTE.map((d, i) => <Path key={'b' + i} d={d} fill="none" stroke={C.lum4} strokeWidth={7} strokeOpacity={0.18} />)}
      {SILHOUETTE.map((d, i) => <Path key={'o' + i} d={d} fill="none" stroke={C.lum4} strokeWidth={2.4} />)}
      {SILHOUETTE.map((d, i) => <Path key={'s' + i} d={d} fill={C.ink000} />)}
      {hot && parts.filter((p) => p.muscle === hot).map((p, i) => (
        <G key={'h' + i}>
          <Path d={p.d} fill="none" stroke={C.violet} strokeWidth={12} strokeOpacity={0.22} strokeLinejoin="round" />
          <Path d={p.d} fill="none" stroke={C.violet} strokeWidth={6} strokeOpacity={0.5} strokeLinejoin="round" />
        </G>
      ))}
      {parts.map((p, i) => (
        <Path
          key={i}
          d={p.d}
          fill={muscleColor(muscles[p.muscle])}
          opacity={selected && selected !== p.muscle ? 0.3 : 1}
          stroke={selected === p.muscle ? C.text : 'none'}
          strokeWidth={selected === p.muscle ? 2.5 : 0}
        />
      ))}
      {hot && parts.filter((p) => p.muscle === hot).map((p, i) => (
        <G key={'m' + i}>
          <Path d={p.d} fill="none" stroke={C.magenta} strokeWidth={1.2} transform="translate(-1.6,0.4)" />
          <Path d={p.d} fill="none" stroke={C.cyan} strokeWidth={1.2} transform="translate(1.6,-0.3)" />
        </G>
      ))}
      {onSelect && hit.map((p, i) => (
        // prawie przezroczyste (nie 0 – zerowa krycie bywa pomijane przy trafianiu na Androidzie)
        <Path
          key={'t' + i}
          d={p.d}
          fill={C.ink000}
          fillOpacity={0.02}
          stroke={C.ink000}
          strokeOpacity={0.02}
          strokeWidth={p.pad}
          strokeLinejoin="round"
          onPress={() => onSelect(p.muscle)}
        />
      ))}
    </G>
  );

  return (
    <View accessibilityLabel="Mapa siły: przód i tył, kolor mięśnia oznacza poziom mocy">
      <View
        accessibilityHint={onSelect ? 'Tapnij mięsień, żeby zobaczyć szczegóły' : undefined}
        style={{ width: '100%', aspectRatio: vb.w / vb.h }}
      >
        <Svg width="100%" height="100%" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}>
          <Defs>
            {SHARDS.map(([, x1, y1, x2, y2], i) => (
              <LinearGradient key={i} id={`${pre}g${i}`} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
                <Stop offset="0" stopColor={C.lum5} stopOpacity={0.5} />
                <Stop offset="0.55" stopColor={C.lum3} stopOpacity={0.18} />
                <Stop offset="1" stopColor={C.lum3} stopOpacity={0} />
              </LinearGradient>
            ))}
            <RadialGradient id={`${pre}aura`} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor={C.violet} stopOpacity={0.22} />
              <Stop offset="1" stopColor={C.violet} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {STARS.map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={C.text} opacity={s.o} />)}
          <Ellipse cx={95} cy={190} rx={80} ry={190} fill={`url(#${pre}aura)`} />
          <Ellipse cx={265} cy={190} rx={80} ry={190} fill={`url(#${pre}aura)`} />
          {SHARDS.map(([pts], i) => <Polygon key={i} points={pts} fill={`url(#${pre}g${i})`} />)}
          {sides.map((sd) => <React.Fragment key={sd}>{figure(FIG[sd].parts, FIG[sd].tx, FIG[sd].hit)}</React.Fragment>)}
        </Svg>
      </View>
      {side === 'both' && (
        <View style={{ flexDirection: 'row', marginTop: -2 }}>
          <Label style={{ flex: 1, textAlign: 'center' }}>Przód</Label>
          <Label style={{ flex: 1, textAlign: 'center' }}>Tył</Label>
        </View>
      )}
    </View>
  );
}

/** Skala kolorów pod mapą. */
export function HeatLegend() {
  const cols = [C.lum2, C.heat1, C.heat2, C.heat3, C.heat4, C.heat5, C.violet];
  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ flexDirection: 'row', gap: 4, height: 10 }}>
        {cols.map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Label>Brak danych</Label>
        <Label>D · C · B · A · S · S+</Label>
      </View>
    </View>
  );
}
