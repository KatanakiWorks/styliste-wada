import { Image } from 'expo-image';
import { useId, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { C } from '@/constants/theme';
import { SLOT_LABELS, type Item, type Outfit, type Slot } from '@/lib/color';

/** A soft light in the palette's colour, behind the clothes. */
export function Glow({ color, strength = 0.62, style }: { color: string; strength?: number; style?: StyleProp<ViewStyle> }) {
  const id = `g${useId().replace(/\W/g, '')}`;
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="42%" rx="105%" ry="56%">
            <Stop offset="0" stopColor={color} stopOpacity={strength} />
            <Stop offset="0.55" stopColor={color} stopOpacity={strength * 0.42} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Where each piece lies on a 280 × 400 board, worn order from back to front.
const BOARD = { w: 280, h: 400 };
const PLACES: [Slot, { x: number; y: number; w: number; h: number; turn: number; at: 'top' | 'bottom' | 'center' }][] = [
  ['bottom', { x: 62, y: 158, w: 156, h: 240, turn: -1.5, at: 'top' }],
  ['top', { x: 2, y: 0, w: 276, h: 200, turn: -2.5, at: 'bottom' }],
  ['shoes', { x: 172, y: 304, w: 108, h: 92, turn: 6, at: 'bottom' }],
  ['accessory', { x: 4, y: 214, w: 62, h: 100, turn: -10, at: 'center' }],
];

// Uncut photos would hide each other: top and bottom sit one under the other.
const FRAMES: Partial<Record<Slot, { x: number; y: number; w: number; h: number }>> = { top: { x: 40, y: 0, w: 200, h: 196 }, bottom: { x: 40, y: 204, w: 200, h: 194 } };

/** The outfit laid out as on a bed. Photos that couldn't be cut out sit in rounded frames instead. */
export function Lay({ pick, style }: { pick: Outfit['pick']; style?: StyleProp<ViewStyle> }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const k = Math.min(box.w / BOARD.w, box.h / BOARD.h);
  const left = (box.w - BOARD.w * k) / 2;
  const top = (box.h - BOARD.h * k) / 2;
  return (
    <View style={[{ flex: 1 }, style]} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {k > 0
        ? PLACES.map(([slot, p]) => {
            const item = pick[slot];
            if (!item) return null;
            const place = { position: 'absolute' as const, left: left + p.x * k, top: top + p.y * k, width: p.w * k, height: p.h * k };
            return item.cut ? (
              <Image
                key={slot}
                source={{ uri: item.photo }}
                accessibilityLabel={`${SLOT_LABELS[slot]} : ${item.type}`}
                contentFit="contain"
                contentPosition={p.at}
                style={[place, { transform: [{ rotate: `${p.turn}deg` }] }]}
              />
            ) : (
              <View key={slot} style={[place, styles.frame, FRAMES[slot] && { left: left + FRAMES[slot].x * k, top: top + FRAMES[slot].y * k, width: FRAMES[slot].w * k, height: FRAMES[slot].h * k }]}>
                <Image source={{ uri: item.photo }} accessibilityLabel={`${SLOT_LABELS[slot]} : ${item.type}`} contentFit="cover" style={StyleSheet.absoluteFill} />
              </View>
            );
          })
        : null}
    </View>
  );
}

/** One garment on a lit tile. */
export function Tile({ item, light, style }: { item: Pick<Item, 'photo' | 'cut' | 'type'>; light?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.tile, style]}>
      {item.cut ? <Glow color={light ?? '#8a8a93'} strength={light ? 0.6 : 0.42} /> : null}
      <Image source={{ uri: item.photo }} accessibilityLabel={item.type} contentFit={item.cut ? 'contain' : 'cover'} style={item.cut ? styles.inset : StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 22, overflow: 'hidden', backgroundColor: C.raised, borderWidth: 3, borderColor: C.bg },
  tile: { borderRadius: 28, overflow: 'hidden', backgroundColor: C.sheet },
  inset: { position: 'absolute', top: '11%', left: '11%', right: '11%', bottom: '11%' },
});
