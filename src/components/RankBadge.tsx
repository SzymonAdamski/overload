import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, Polygon, RadialGradient, Rect, Stop, Circle } from 'react-native-svg';
import type { Rank } from '../logic/strength';
import { C, CHROMA_MOSH, CHROMA_SPLIT, F } from '../theme/tokens';
import { DotsFill, useReducedMotion, useSvgId } from './ui';

const SIZES = { sm: [34, 18], md: [52, 28], lg: [84, 46], xl: [140, 84] } as const;

export const RANK_BG: Record<Rank, string> = { D: C.heat1, C: C.heat2, B: C.heat3, A: C.heat4, S: C.heat5, 'S+': C.ink000 };
export const RANK_FG: Record<Rank, string> = { D: C.text, C: C.text, B: C.ink000, A: C.ink000, S: C.ink000, 'S+': C.violet };

export function RankBadge({
  rank, size = 'md', stamp = false, delay = 0, live = true, tilt = 0,
}: { rank: Rank; size?: keyof typeof SIZES; stamp?: boolean; delay?: number; live?: boolean; tilt?: number }) {
  const [px, fs] = SIZES[size];
  const reduced = useReducedMotion();
  const clip = useSvgId('rb');
  const dots = useSvgId('rd');
  const halo = useSvgId('rh');
  const plus = rank === 'S+';

  const stampA = useRef(new Animated.Value(stamp && !reduced ? 0 : 1)).current;
  const jitter = useRef(new Animated.Value(0)).current; // 0 = spokój, 1..3 = klatki glitcha
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!stamp || reduced) { stampA.setValue(1); return; }
    stampA.setValue(0);
    Animated.timing(stampA, { toValue: 1, duration: 420, delay, easing: Easing.bezier(0.2, 0.9, 0.3, 1.2), useNativeDriver: true }).start();
  }, [stamp, reduced, rank]);

  useEffect(() => {
    if (reduced || !live || (rank !== 'S' && !plus)) return;
    const period = plus ? 2800 : 3400;
    const frame = (v: number, d: number) => Animated.timing(jitter, { toValue: v, duration: 0, delay: d, useNativeDriver: true });
    const loop = Animated.loop(
      Animated.sequence([frame(0, period * 0.86), frame(1, 0), frame(2, period * 0.02), frame(3, period * 0.02), frame(0, period * 0.02), frame(0, period * 0.08)]),
    );
    const t = setTimeout(() => loop.start(), 600 + delay);
    let p: Animated.CompositeAnimation | null = null;
    if (plus) {
      p = Animated.loop(Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]));
      p.start();
    }
    return () => { clearTimeout(t); loop.stop(); p?.stop(); };
  }, [rank, live, reduced]);

  const w = px, h = px;
  const pts = plus ? `0,0 ${w},0 ${w},${h} 0,${h}` : `${w * 0.06},0 ${w},${h * 0.04} ${w * 0.94},${h} 0,${h * 0.96}`;
  const tx = jitter.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [0, -3, 3, -1] });
  const skew = jitter.interpolate({ inputRange: [0, 1, 2, 3], outputRange: ['0deg', '-10deg', '0deg', '0deg'] });
  const sy = jitter.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [1, 1, 1.08, 1] });
  const glitchOn = jitter.interpolate({ inputRange: [0, 0.5, 1, 3], outputRange: [0, 1, 1, 1] });

  const letterStyle = { fontFamily: F.glitch, fontSize: plus ? fs * 0.82 : fs, lineHeight: fs * 1.15, color: RANK_FG[rank], includeFontPadding: false } as const;
  const layers = plus ? CHROMA_MOSH : CHROMA_SPLIT;

  return (
    <Animated.View
      accessibilityRole="image"
      accessibilityLabel={`Ranga ${rank}`}
      style={{
        width: w, height: h,
        opacity: stampA.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
        transform: [
          { rotate: `${tilt}deg` },
          { scale: stampA.interpolate({ inputRange: [0, 0.55, 0.75, 1], outputRange: [2.4, 0.9, 1.06, 1] }) },
          { rotate: stampA.interpolate({ inputRange: [0, 0.55, 0.75, 1], outputRange: ['-14deg', '3deg', '-1deg', '0deg'] }) },
        ],
      }}
    >
      {plus && (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', left: -w * 0.45, top: -h * 0.45, width: w * 1.9, height: h * 1.9, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id={halo} cx="50%" cy="50%" r="50%">
                <Stop offset="0.45" stopColor={C.violet} stopOpacity={0.9} />
                <Stop offset="1" stopColor={C.violet} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx="50%" cy="50%" r="50%" fill={`url(#${halo})`} />
          </Svg>
        </Animated.View>
      )}
      <Svg style={StyleSheet.absoluteFill} width={w} height={h}>
        <Defs>
          <ClipPath id={clip}><Polygon points={pts} /></ClipPath>
          <DotsFill id={dots} color={plus ? 'rgba(157,123,255,0.35)' : 'rgba(10,9,16,0.28)'} size={5} r={1.1} />
        </Defs>
        <Polygon points={pts} fill={RANK_BG[rank]} />
        <Polygon points={`${w},${h * 0.25} ${w},${h} ${w * 0.25},${h}`} fill={`url(#${dots})`} clipPath={`url(#${clip})`} />
        {plus && <Rect x={1} y={1} width={w - 2} height={h - 2} fill="none" stroke={C.violet} strokeWidth={2} />}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', transform: [{ translateX: tx }, { skewX: skew }, { scaleY: sy }] }]}>
        <View>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: plus ? 1 : glitchOn }]}>
            {layers.map((l, i) => (
              <Text key={i} style={[letterStyle, { position: 'absolute', left: l.dx, top: l.dy, color: l.color }]}>{rank}</Text>
            ))}
          </Animated.View>
          <Text style={letterStyle}>{rank}</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/** Mały kwadrat z literą rangi do list (czytelny w małym rozmiarze). */
export function RankChip({ rank }: { rank: Rank | null }) {
  const bg = rank ? RANK_BG[rank] : C.ink100;
  const fg = rank ? RANK_FG[rank] : C.textMuted;
  return (
    <View
      accessibilityLabel={rank ? `Ranga ${rank}` : 'Brak danych'}
      style={{
        width: 24, height: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: bg,
        borderWidth: rank === 'S+' ? 1.5 : rank ? 0 : 1, borderColor: rank === 'S+' ? C.violet : C.lineStrong,
      }}
    >
      <Text style={{ fontFamily: F.monoBold, fontSize: rank === 'S+' ? 10 : 12, color: fg }}>{rank ?? '?'}</Text>
    </View>
  );
}
