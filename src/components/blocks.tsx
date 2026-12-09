import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';
import { LiftResult, fmtKg, fmtLoad } from '../logic/strength';
import { C, CHROMA_SPLIT, F } from '../theme/tokens';
import { RankBadge } from './RankBadge';
import { Bar, Body, Chroma, Label, Mono, Mosh, Panel, Tape, useReducedMotion, useSize } from './ui';

/* ---------- liczba nabijana z mieszającymi się cyframi ---------- */

const GLYPHS = '0123456789#%&@$×/\\';

export function CountUp({
  to, from = 0, decimals = 2, suffix = '', duration = 1100, style, chroma = true,
}: { to: number; from?: number; decimals?: number; suffix?: string; duration?: number; style?: StyleProp<TextStyle>; chroma?: boolean }) {
  const reduced = useReducedMotion();
  const fmt = (v: number) => v.toFixed(decimals);
  const [txt, setTxt] = useState(fmt(reduced ? to : from) + suffix);
  const flash = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) { setTxt(fmt(to) + suffix); return; }
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      let s = fmt(from + (to - from) * e);
      if (p < 1) {
        s = s.split('').map((ch, i) => (/\d/.test(ch) && i >= s.length - decimals && Math.random() < 0.55 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ch)).join('');
        setTxt(s + suffix);
        raf = requestAnimationFrame(tick);
      } else {
        setTxt(fmt(to) + suffix);
        flash.setValue(1);
        Animated.timing(flash, { toValue: 0, duration: 500, useNativeDriver: true }).start();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, from, reduced]);
  const scale = flash.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      {chroma ? (
        <View>
          {CHROMA_SPLIT.map((l, i) => (
            <Animated.Text
              key={i}
              aria-hidden
              style={[style, { position: 'absolute', color: l.color, transform: [{ translateX: flash.interpolate({ inputRange: [0, 1], outputRange: [l.dx, l.dx * 2] }) }] }]}
            >
              {txt}
            </Animated.Text>
          ))}
          <Text style={style}>{txt}</Text>
        </View>
      ) : (
        <Text style={style}>{txt}</Text>
      )}
    </Animated.View>
  );
}

/* ---------- linie skupienia (manga) ---------- */

export function SpeedLines({ cx = 0.5, cy = 0.5, bg = C.paper, ink = C.ink000 }: { cx?: number; cy?: number; bg?: string; ink?: string }) {
  const [s, onLayout] = useSize();
  let polys: string[] = [];
  if (s) {
    const X = s.w * cx, Y = s.h * cy, R = Math.hypot(s.w, s.h);
    for (let a = 3; a < 363; a += 7) {
      const a1 = (a * Math.PI) / 180, a2 = ((a + 1.6) * Math.PI) / 180;
      polys.push(`${X},${Y} ${X + Math.cos(a1) * R},${Y + Math.sin(a1) * R} ${X + Math.cos(a2) * R},${Y + Math.sin(a2) * R}`);
    }
  }
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: bg }]} onLayout={onLayout} pointerEvents="none">
      {s && (
        <Svg width={s.w} height={s.h}>
          {polys.map((p, i) => <Polygon key={i} points={p} fill={ink} />)}
        </Svg>
      )}
    </View>
  );
}

/* ---------- karta wyniku ćwiczenia ---------- */

export function LiftScoreCard({ r, top1, onPress, animate = true }: { r: LiftResult; top1?: boolean; onPress?: () => void; animate?: boolean }) {
  const loadTxt = fmtLoad(r.ex, r.load);
  const content = (
    <View style={{ borderWidth: 3, borderColor: C.ink000, backgroundColor: C.paper }}>
      <View style={{ height: 120, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 14 }}>
        <SpeedLines cx={0.2} cy={0.5} />
        <View style={{ borderWidth: 3, borderColor: C.ink000 }}>
          <RankBadge rank={r.rank} size="lg" stamp={animate} delay={1000} tilt={-4} />
        </View>
        <View style={{ flex: 1, backgroundColor: C.paper, padding: 8, borderWidth: 2, borderColor: C.ink000 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 17, color: C.ink000 }} numberOfLines={2}>{r.ex.name}</Text>
          <Label style={{ color: C.ink000, marginTop: 2 }}>1RM {loadTxt}</Label>
        </View>
      </View>
      <View style={{ backgroundColor: C.ink000, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Label>Krotność masy ciała</Label>
          {animate ? (
            <CountUp to={r.ratio} suffix="×" style={{ fontFamily: F.monoBold, fontSize: 52, lineHeight: 60, color: C.text }} />
          ) : (
            <Chroma style={{ fontFamily: F.monoBold, fontSize: 52, lineHeight: 60, color: C.text }}>{r.ratio.toFixed(2)}×</Chroma>
          )}
        </View>
        {top1 && (
          <View style={{ transform: [{ rotate: '-6deg' }], marginBottom: 10 }}>
            <Tape color={C.magenta} rotate={0}><Text style={{ fontFamily: F.poster, fontSize: 24, color: C.ink000 }}>TOP 1</Text></Tape>
          </View>
        )}
      </View>
      <Mosh thin />
      <View style={{ backgroundColor: C.ink100, padding: 14, gap: 8 }}>
        {r.nextRank ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>Do rangi {r.nextRank}</Label>
            <Mono size={13} style={{ color: C.cyan }}>+{fmtKg(r.toNext ?? 0)} kg</Mono>
          </View>
        ) : (
          <Label style={{ color: C.violet }}>Maksymalna ranga. 限界突破</Label>
        )}
        <Bar value={r.nextRank ? r.progress : 1} />
      </View>
    </View>
  );
  return (
    <View>
      <View style={{ position: 'absolute', zIndex: 2, top: -10, left: 12 }}>
        <Tape><Text style={{ fontFamily: F.jp, fontSize: 12, color: C.ink000, letterSpacing: 1 }}>{r.ex.jp}</Text></Tape>
      </View>
      {onPress ? <Pressable accessibilityRole="button" onPress={onPress}>{content}</Pressable> : content}
    </View>
  );
}

/* ---------- wykres postępu ---------- */

export function LineChart({ points, unit = 'kg' }: { points: { date: string; value: number }[]; unit?: string }) {
  const [s, onLayout] = useSize();
  if (points.length < 2)
    return (
      <Panel>
        <Body style={{ color: C.textMuted }}>Wykres pojawi się po drugim wpisie. Każdy nowy rekord z treningu dopisuje punkt.</Body>
      </Panel>
    );
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals), max = Math.max(...vals);
  const pad = (max - min) * 0.15 || 5;
  const lo = min - pad, hi = max + pad;
  const H = 150;
  const pts = s
    ? points.map((p, i) => ({ x: 10 + (i / (points.length - 1)) * (s.w - 20), y: 10 + (1 - (p.value - lo) / (hi - lo)) * (H - 20) }))
    : [];
  return (
    <Panel padding={12}>
      <View onLayout={onLayout} style={{ height: H }}>
        {s && (
          <Svg width={s.w} height={H}>
            {[0.25, 0.5, 0.75].map((f) => <Line key={f} x1={0} x2={s.w} y1={H * f} y2={H * f} stroke={C.line} strokeWidth={1} />)}
            <Polyline points={pts.map((p) => `${p.x + 2},${p.y + 1}`).join(' ')} fill="none" stroke={C.cyan} strokeWidth={2} />
            <Polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={C.magenta} strokeWidth={2.5} />
            {pts.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={i === pts.length - 1 ? 5 : 3} fill={i === pts.length - 1 ? C.toxic : C.text} />)}
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Label>{new Date(points[0].date).toLocaleDateString('pl-PL')}</Label>
        <Mono size={12} style={{ color: C.textMuted }}>{fmtKg(min)} → {fmtKg(max)} {unit}</Mono>
        <Label>{new Date(points[points.length - 1].date).toLocaleDateString('pl-PL')}</Label>
      </View>
    </Panel>
  );
}
