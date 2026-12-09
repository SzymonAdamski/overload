import * as Haptics from 'expo-haptics';
import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, LayoutChangeEvent, Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextStyle, View, ViewStyle,
} from 'react-native';
import Svg, { Circle, ClipPath, Defs, Line, Pattern, Polygon, Rect } from 'react-native-svg';
import { C, CHROMA_MOSH, CHROMA_SPLIT, F } from '../theme/tokens';

/* ---------------- helpers ---------------- */

export function useSize(): [{ w: number; h: number } | null, (e: LayoutChangeEvent) => void] {
  const [s, set] = useState<{ w: number; h: number } | null>(null);
  return [
    s,
    (e) => {
      const { width, height } = e.nativeEvent.layout;
      if (!s || Math.abs(s.w - width) > 0.5 || Math.abs(s.h - height) > 0.5) set({ w: width, h: height });
    },
  ];
}

/** Unikalne id do <Defs> (bez dwukropków z useId). */
export function useSvgId(prefix: string) {
  return prefix + useId().replace(/[^a-zA-Z0-9]/g, '');
}

export function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setR).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setR);
    return () => sub.remove();
  }, []);
  return r;
}

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
export const success = () => {
  if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};

/* ---------------- typography ---------------- */

/** Rubik Dirt ma bardzo wąską spację – w nagłówkach zamieniamy ją na półfiretową. */
export const wide = (t: string) => t.replace(/ /g, '\u2002');

type TP = { children: React.ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };

export const Poster = ({ size = 34, style, children, numberOfLines }: TP & { size?: number }) => (
  <Text numberOfLines={numberOfLines} style={[{ fontFamily: F.poster, fontSize: size, lineHeight: size * 1.0, color: C.text, textTransform: 'uppercase' }, style]}>
    {typeof children === 'string' ? wide(children) : children}
  </Text>
);
export const Label = ({ style, children, numberOfLines }: TP) => (
  <Text numberOfLines={numberOfLines} style={[st.label, style]}>{children}</Text>
);
export const Mono = ({ size = 15, style, children, numberOfLines }: TP & { size?: number }) => (
  <Text numberOfLines={numberOfLines} style={[{ fontFamily: F.monoBold, fontSize: size, color: C.text, fontVariant: ['tabular-nums'] }, style]}>{children}</Text>
);
export const Jp = ({ style, children }: TP) => <Text style={[st.jp, style]}>{children}</Text>;
export const Body = ({ style, children, numberOfLines, bold }: TP & { bold?: boolean }) => (
  <Text numberOfLines={numberOfLines} style={[{ fontFamily: bold ? F.sansBold : F.sans, fontSize: 15, lineHeight: 22, color: C.text }, style]}>{children}</Text>
);

/**
 * Tekst z aberracją RGB. RN ma jeden cień na tekst, więc kolorowe kopie leżą warstwami pod spodem.
 */
export function Chroma({
  children, style, mode = 'split', numberOfLines,
}: { children: React.ReactNode; style?: StyleProp<TextStyle>; mode?: 'split' | 'mosh'; numberOfLines?: number }) {
  const layers = mode === 'mosh' ? CHROMA_MOSH : CHROMA_SPLIT;
  return (
    <View>
      {layers.map((l, i) => (
        <Text
          key={i}
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          numberOfLines={numberOfLines}
          style={[style, { position: 'absolute', left: l.dx, top: l.dy, right: -l.dx, color: l.color, textShadowColor: 'transparent' }]}
        >
          {children}
        </Text>
      ))}
      <Text numberOfLines={numberOfLines} style={style}>{children}</Text>
    </View>
  );
}

/* ---------------- textures ---------------- */

export function DotsFill({ id, color = C.magenta, size = 7, r = 1.4 }: { id: string; color?: string; size?: number; r?: number }) {
  return (
    <Pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
      <Circle cx={size / 2} cy={size / 2} r={r} fill={color} />
    </Pattern>
  );
}

export function Scanlines({ opacity = 0.05 }: { opacity?: number }) {
  const id = useSvgId('scan');
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern id={id} width={3} height={3} patternUnits="userSpaceOnUse">
          <Rect width={3} height={1} fill={C.text} opacity={opacity} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** Pas datamoshu – separator. */
const MOSH: [string, number][] = [
  [C.magenta, 11], [C.cyan, 6], ['transparent', 6], [C.toxic, 8], [C.violet, 2], ['transparent', 11], [C.orange, 5],
  [C.magenta, 14], ['transparent', 8], [C.cyan, 13], [C.toxic, 2], [C.paper, 5], [C.magenta, 9],
];
export const Mosh = ({ thin, style }: { thin?: boolean; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flexDirection: 'row', height: thin ? 4 : 10 }, style]} aria-hidden>
    {MOSH.map(([c, w], i) => <View key={i} style={{ flex: w, backgroundColor: c }} />)}
  </View>
);

/* ---------------- panel ---------------- */

type PanelVariant = 'dark' | 'paper' | 'magenta' | 'raised';

export function Panel({
  variant = 'dark', cut = 18, dots, dotsColor, children, style, padding = 16, onPress,
}: {
  variant?: PanelVariant; cut?: number; dots?: boolean; dotsColor?: string; children?: React.ReactNode;
  style?: StyleProp<ViewStyle>; padding?: number; onPress?: () => void;
}) {
  const [s, onLayout] = useSize();
  const clipId = useSvgId('pc');
  const dotId = useSvgId('pd');
  const bg = { dark: C.ink100, raised: C.ink200, paper: C.paper, magenta: C.magenta }[variant];
  const border = variant === 'dark' || variant === 'raised' ? C.lineStrong : C.ink000;
  const bw = variant === 'dark' || variant === 'raised' ? 2 : 3;
  const inner = (
    <>
      {s && (
        <Svg style={StyleSheet.absoluteFill} width={s.w} height={s.h} pointerEvents="none">
          {(() => {
            const { w, h } = s;
            const o = bw / 2;
            const pts = `${o},${o} ${w - cut},${o} ${w - o},${cut} ${w - o},${h - o} ${cut},${h - o} ${o},${h - cut}`;
            return (
              <>
                <Defs>
                  <ClipPath id={clipId}><Polygon points={pts} /></ClipPath>
                  {dots && <DotsFill id={dotId} color={dotsColor ?? (variant === 'magenta' ? C.ink000 : C.magenta)} />}
                </Defs>
                <Polygon points={pts} fill={bg} />
                {dots && <Rect x={w * 0.35} y={0} width={w * 0.65} height={h} fill={`url(#${dotId})`} opacity={variant === 'magenta' ? 0.22 : 0.5} clipPath={`url(#${clipId})`} />}
                <Polygon points={pts} fill="none" stroke={border} strokeWidth={bw} />
              </>
            );
          })()}
        </Svg>
      )}
      {children}
    </>
  );
  if (onPress)
    return (
      <Pressable onLayout={onLayout} onPress={onPress} style={({ pressed }) => [{ padding, opacity: pressed ? 0.85 : 1 }, style]}>
        {inner}
      </Pressable>
    );
  return <View onLayout={onLayout} style={[{ padding }, style]}>{inner}</View>;
}

/* ---------------- tape ---------------- */

const TAPE_TOP = [0, 8, 4, 0, 9, 10, 15, 0, 22, 6, 30, 0, 38, 9, 47, 0, 55, 7, 63, 0, 71, 10, 80, 0, 88, 8, 95, 0, 100, 9];
const TAPE_BOT = [100, 92, 96, 100, 90, 90, 83, 100, 75, 92, 66, 100, 58, 91, 49, 100, 41, 92, 32, 100, 24, 90, 16, 100, 9, 92, 3, 100, 0, 91];

export function Tape({
  children, color = C.orange, rotate = -2.5, style,
}: { children: React.ReactNode; color?: string; rotate?: number; style?: StyleProp<ViewStyle> }) {
  const [s, onLayout] = useSize();
  let pts = '';
  if (s) {
    const all = [...TAPE_TOP, ...TAPE_BOT];
    for (let i = 0; i < all.length; i += 2) pts += `${(all[i] / 100) * s.w},${(all[i + 1] / 100) * s.h} `;
  }
  return (
    <View style={[{ alignSelf: 'flex-start', transform: [{ rotate: `${rotate}deg` }] }, style]}>
      <View onLayout={onLayout} style={{ paddingVertical: 3, paddingHorizontal: 12 }}>
        {s && (
          <Svg style={StyleSheet.absoluteFill} width={s.w} height={s.h} pointerEvents="none">
            <Polygon points={pts} fill={color} />
          </Svg>
        )}
        {typeof children === 'string' ? <Label style={{ color: C.ink000 }}>{children}</Label> : children}
      </View>
    </View>
  );
}

/* ---------------- buttons ---------------- */

type BtnVariant = 'primary' | 'toxic' | 'secondary' | 'ghost' | 'danger';

export function Btn({
  label, onPress, variant = 'primary', disabled, style, small, accessibilityLabel,
}: {
  label: string; onPress?: () => void; variant?: BtnVariant; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
  accessibilityLabel?: string;
}) {
  const big = variant === 'primary' || variant === 'toxic';
  if (big) {
    const fill = variant === 'toxic' ? C.toxic : C.magenta;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        disabled={disabled}
        onPress={() => { tap(); onPress?.(); }}
        style={[{ paddingRight: 5, paddingBottom: 5 }, style]}
      >
        {({ pressed }) => (
          <View>
            {!pressed && !disabled && <View style={[StyleSheet.absoluteFill, { backgroundColor: C.cyan, top: 5, left: 5, right: -5, bottom: -5 }]} />}
            <View
              style={{
                minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24,
                backgroundColor: disabled ? C.ink200 : fill, borderWidth: 3, borderColor: disabled ? 'transparent' : C.ink000,
                transform: pressed ? [{ translateX: 5 }, { translateY: 5 }] : [],
              }}
            >
              <Text style={{ fontFamily: F.poster, fontSize: 22, color: disabled ? C.textFaint : C.ink000, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                {wide(label)}
              </Text>
            </View>
          </View>
        )}
      </Pressable>
    );
  }
  const colors = {
    secondary: { bg: C.ink000, fg: C.text, border: C.text },
    ghost: { bg: 'transparent', fg: C.textMuted, border: 'transparent' },
    danger: { bg: 'transparent', fg: C.danger, border: C.danger },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={() => { tap(); onPress?.(); }}
      style={({ pressed }) => [
        {
          minHeight: small ? 40 : 48, paddingHorizontal: small ? 12 : 24, alignItems: 'center', justifyContent: 'center',
          backgroundColor: pressed && variant !== 'ghost' ? C.ink200 : colors.bg, borderWidth: 2, borderColor: colors.border,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      <Text style={{ fontFamily: F.monoBold, fontSize: 13, letterSpacing: 1.5, color: colors.fg, textTransform: 'uppercase' }}>{label}</Text>
    </Pressable>
  );
}

/* ---------------- progress bar ---------------- */

export function Bar({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(reduced ? value : 0)).current;
  const id = useSvgId('bar');
  useEffect(() => {
    Animated.timing(anim, { toValue: value, duration: reduced ? 0 : 1100, useNativeDriver: false }).start();
  }, [value, reduced]);
  return (
    <View style={[{ height: 10, backgroundColor: C.ink200, borderWidth: 1, borderColor: C.lineStrong }, style]}>
      <Animated.View style={{ height: '100%', overflow: 'hidden', width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}>
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id={id} width={7} height={8} patternUnits="userSpaceOnUse">
              <Rect width={7} height={8} fill={C.cyan} />
              <Line x1={0} y1={8} x2={4} y2={0} stroke={C.ink000} strokeOpacity={0.35} strokeWidth={2} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/* ---------------- stepper ---------------- */

export function Stepper({
  value, onChange, step, min = 0, max = 1000, unit, format, style, label,
}: {
  value: number; onChange: (v: number) => void; step: number; min?: number; max?: number; unit?: string;
  format?: (v: number) => string; style?: StyleProp<ViewStyle>; label?: string;
}) {
  const valRef = useRef(value);
  valRef.current = value;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bump = (dir: 1 | -1) => {
    const next = Math.min(max, Math.max(min, Math.round((valRef.current + dir * step) * 100) / 100));
    if (next !== valRef.current) { valRef.current = next; onChange(next); }
  };
  const startRepeat = (dir: 1 | -1) => {
    const loop = (delay: number) => {
      timer.current = setTimeout(() => { bump(dir); loop(Math.max(50, delay * 0.8)); }, delay);
    };
    loop(420);
  };
  const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => stop, []);
  // stuknięcie w liczbę = wpisanie z klawiatury
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft == null) return;
    const n = parseFloat(draft.replace(',', '.'));
    setDraft(null);
    if (!Number.isFinite(n)) return;
    const next = Math.min(max, Math.max(min, Math.round(n * 100) / 100));
    if (next !== valRef.current) { valRef.current = next; onChange(next); }
  };
  const btn = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dir > 0 ? 'Zwiększ' : 'Zmniejsz'} ${label ?? ''} o ${step}`}
      onPress={() => { tap(); bump(dir); }}
      onLongPress={() => startRepeat(dir)}
      delayLongPress={300}
      onPressOut={stop}
      style={({ pressed }) => ({ width: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.magenta : 'transparent' })}
    >
      {({ pressed }) => <Text style={{ fontFamily: F.monoBold, fontSize: 20, color: pressed ? C.ink000 : C.textMuted }}>{dir > 0 ? '+' : '−'}</Text>}
    </Pressable>
  );
  return (
    <View style={[{ flex: 1, minWidth: 0, flexDirection: 'row', height: 48, borderWidth: 2, borderColor: C.lineStrong, backgroundColor: C.ink000 }, style]}>
      {btn(-1)}
      {draft != null ? (
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.magenta, backgroundColor: C.ink100 }}>
          <TextInput
            autoFocus
            value={draft}
            onChangeText={(t) => setDraft(t.replace(/[^0-9.,]/g, ''))}
            onSubmitEditing={commit}
            onBlur={commit}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={6}
            accessibilityLabel={`Wpisz ${label ?? 'wartość'}`}
            style={{ minWidth: 40, padding: 0, textAlign: 'center', fontFamily: F.monoBold, fontSize: 20, color: C.toxic }}
          />
          {unit ? <Mono size={10} style={{ color: C.textMuted, letterSpacing: 0.8 }}>{unit}</Mono> : null}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label ?? ''} ${format ? format(value) : value} ${unit ?? ''}. Stuknij, aby wpisać`}
          onPress={() => { tap(); setDraft(String(value)); }}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', paddingTop: 11, gap: 4, borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.ink100 : 'transparent' })}
        >
          <Mono size={20}>{format ? format(value) : String(value)}</Mono>
          {unit ? <Mono size={10} style={{ color: C.textMuted, letterSpacing: 0.8 }}>{unit}</Mono> : null}
        </Pressable>
      )}
      {btn(1)}
    </View>
  );
}

/* ---------------- toast ---------------- */

export function Toast({ text, action, onAction, bottom = 16 }: { text: string; action?: string; onAction?: () => void; bottom?: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: 1, useNativeDriver: true, friction: 5, tension: 160 }).start();
  }, []);
  return (
    <Animated.View
      style={{
        position: 'absolute', left: 16, right: 16, bottom, zIndex: 20,
        transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1.6, 1] }) }], opacity: a,
      }}
    >
      <View style={{ position: 'absolute', top: 5, left: 5, right: -5, bottom: -5, backgroundColor: C.cyan }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingLeft: 14, paddingRight: 6, backgroundColor: C.paper, borderWidth: 3, borderColor: C.ink000 }}>
        <Text style={{ flex: 1, fontFamily: F.sansBold, color: C.ink000, fontSize: 14 }}>{text}</Text>
        {action && (
          <Pressable onPress={onAction} accessibilityRole="button" style={{ minHeight: 36, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: C.ink000 }}>
            <Text style={{ fontFamily: F.monoBold, color: C.toxic, letterSpacing: 1.5, fontSize: 13 }}>{action}</Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

/* ---------------- misc ---------------- */

export const Row = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }, style]}>{children}</View>
);

export function Header({ jp, title, right, onBack }: { jp?: string; title: string; right?: React.ReactNode; onBack?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
      <View style={{ flex: 1 }}>
        {onBack && (
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Wróć" hitSlop={12} style={{ marginBottom: 8, alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
            <Label style={{ color: C.text }}>← Wróć</Label>
          </Pressable>
        )}
        {jp ? <Jp style={{ color: C.violet }}>{jp}</Jp> : null}
        <Chroma style={{ fontFamily: F.poster, fontSize: 34, lineHeight: 36, color: C.text, textTransform: 'uppercase' }}>{wide(title)}</Chroma>
      </View>
      {right}
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: F.monoBold, fontSize: 11, lineHeight: 14, letterSpacing: 1.5, textTransform: 'uppercase', color: C.textMuted },
  jp: { fontFamily: F.jp, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, color: C.textMuted },
});
