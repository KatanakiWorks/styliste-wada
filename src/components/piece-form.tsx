import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Chip, Group, Input, Pill, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { nearestColors, SLOT_LABELS, type Slot } from '@/lib/color';
import { COLORS, hexOf } from '@/lib/wada';

export type PieceValue = { slot?: Slot; type: string; material: string; color?: string };

/** Category, name, material and colour of a piece. Used to add a piece and to edit one. */
export function PieceForm({ value, onChange, measured, waiting }: { value: PieceValue; onChange: (v: PieceValue) => void; measured?: string; waiting?: boolean }) {
  const [all, setAll] = useState(false);
  const set = (patch: Partial<PieceValue>) => onChange({ ...value, ...patch });
  const near = measured ? nearestColors(measured, COLORS, 6) : [];
  const shown = all || !near.length ? COLORS : near;

  return (
    <>
      <Group title="C’est quoi ?">
        <View style={styles.wrap}>
          {(Object.keys(SLOT_LABELS) as Slot[]).map((s) => (
            <Chip key={s} label={SLOT_LABELS[s]} selected={value.slot === s} onPress={() => set({ slot: s })} />
          ))}
        </View>
        <Input value={value.type} onChangeText={(type) => set({ type })} placeholder="Nom, par exemple chemise en lin" accessibilityLabel="Nom de la pièce" />
        <Input value={value.material} onChangeText={(material) => set({ material })} placeholder="Matière (facultatif)" accessibilityLabel="Matière" />
      </Group>

      {/* nothing to choose from while the colour is being measured */}
      {waiting ? null : (
      <Group title={value.color ? value.color : 'Quelle couleur ?'}>
        {near.length ? (
          <T v="small" dim>
            La lumière trompe parfois l’appareil. Choisis la plus proche du vrai vêtement.
          </T>
        ) : null}
        <View style={styles.wrap}>
          {shown.map((c) => (
            <Pressable
              key={c.name}
              onPress={() => set({ color: c.name })}
              accessibilityRole="radio"
              accessibilityLabel={c.name}
              accessibilityState={{ checked: value.color === c.name }}
              style={[styles.ring, { borderColor: value.color === c.name ? C.text : 'transparent' }]}>
              <View style={[styles.dot, { backgroundColor: hexOf(c.name) }]} />
            </Pressable>
          ))}
        </View>
        {near.length ? <Pill label={all ? 'Voir les plus proches' : 'Voir toutes les couleurs'} onPress={() => setAll(!all)} /> : null}
      </Group>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ring: { borderWidth: 2.5, borderRadius: 26, padding: 3 },
  dot: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
});
