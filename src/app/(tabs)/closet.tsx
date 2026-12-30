import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Tile } from '@/components/lay';
import { Chip, Chips, Pill, Round, Screen, T } from '@/components/ui';
import type { Slot } from '@/lib/color';
import { useCloset } from '@/lib/store';
import { importPhotos, restoreBackup } from '@/lib/transfer';

const FILTERS: [Slot | 'all', string][] = [
  ['all', 'Tout'],
  ['top', 'Hauts'],
  ['bottom', 'Bas'],
  ['shoes', 'Chaussures'],
  ['accessory', 'Accessoires'],
];

export default function ClosetScreen() {
  const items = useCloset();
  const [filter, setFilter] = useState<Slot | 'all'>('all');
  const shown = items.filter((i) => filter === 'all' || i.slot === filter);

  return (
    <Screen title="Placard" right={<Round icon="settings" label="Paramètres" size={48} onPress={() => router.push('/settings')} />}>
      {items.length ? (
        <>
          <Chips>
            {FILTERS.map(([k, label]) => (
              <Chip key={k} label={label} selected={filter === k} onPress={() => setFilter(k)} />
            ))}
          </Chips>
          <View style={styles.grid}>
            {shown.map((i) => (
              <Pressable
                key={i.id}
                onPress={() => router.push(`/item/${i.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`Voir ${i.type}`}
                style={({ pressed }) => [styles.cell, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                <Tile item={i} style={{ width: '100%', aspectRatio: 0.88 }} />
              </Pressable>
            ))}
            <Pressable onPress={() => router.navigate('/')} accessibilityRole="button" accessibilityLabel="Ajouter une pièce" style={[styles.cell, styles.add]}>
              <Round icon="plus" label="Ajouter une pièce" main onPress={() => router.navigate('/')} />
            </Pressable>
          </View>
        </>
      ) : (
        <View style={{ gap: 14, paddingTop: 40 }}>
          <T v="heading">Rien ici pour l’instant</T>
          <T dim>Commence par trois hauts, deux bas et une paire de chaussures : ça suffit pour recevoir de belles tenues.</T>
          <Pill kind="main" icon="image" label="Choisir des photos" onPress={importPhotos} />
          <Pill icon="camera" label="Prendre une photo" onPress={() => router.navigate('/')} />
          <Pill label="Reprendre un placard sauvegardé" onPress={restoreBackup} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { flexBasis: '45%', flexGrow: 1, maxWidth: '49%' },
  add: { aspectRatio: 0.88, alignItems: 'center', justifyContent: 'center' },
});
