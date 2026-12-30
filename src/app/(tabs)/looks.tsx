import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Glow, Lay } from '@/components/lay';
import { Pill, Screen, Sheet, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { lightOf, outfitTitle, type Outfit } from '@/lib/color';
import { removeLook, useCloset, useLooks } from '@/lib/store';
import { COMBOS, hexOf } from '@/lib/wada';

export default function LooksScreen() {
  const looks = useLooks();
  const items = useCloset();
  const [open, setOpen] = useState<number>();

  const cards = looks.map((l) => {
    const pick: Outfit['pick'] = Object.fromEntries(l.ids.flatMap((id) => items.filter((i) => i.id === id)).map((i) => [i.slot, i]));
    const outfit: Outfit = { combo: l.combo, colors: COMBOS.get(l.combo) ?? [], pick };
    return { ...l, outfit, title: outfitTitle(outfit, hexOf), light: outfit.colors.length ? lightOf(outfit, hexOf) : C.line };
  });
  const card = cards.find((c) => c.at === open);

  return (
    <Screen title="Looks">
      {cards.length ? (
        <View style={styles.grid}>
          {cards.map((c) => (
            <Pressable
              key={c.at}
              onPress={() => setOpen(c.at)}
              accessibilityRole="button"
              accessibilityLabel={c.title}
              style={({ pressed }) => [styles.card, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
              <Glow color={c.light} />
              <Lay pick={c.outfit.pick} style={{ margin: 14 }} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ gap: 14, paddingTop: 40 }}>
          <T v="heading">Aucun look gardé</T>
          <T dim>Quand une tenue te plaît, touche le cœur ou glisse-la vers la droite. Elle t’attendra ici.</T>
          <Pill kind="main" label="Voir les tenues" onPress={() => router.navigate('/composer')} />
        </View>
      )}

      <Sheet open={!!card} onClose={() => setOpen(undefined)}>
        {card ? (
          <>
            <View style={styles.big}>
              <Glow color={card.light} />
              <Lay pick={card.outfit.pick} style={{ margin: 22 }} />
            </View>
            <View>
              <T v="heading">{card.title}</T>
              <T dim>{`Gardé le ${new Date(card.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`}</T>
            </View>
            <View style={{ gap: 10 }}>
              <Pill
                kind="main"
                icon="mirror"
                label="Essayer devant le miroir"
                onPress={() => {
                  setOpen(undefined);
                  router.push({ pathname: '/mirror', params: { look: card.ids.join(',') } });
                }}
              />
              <Pill
                label="Retirer ce look"
                onPress={() => {
                  setOpen(undefined);
                  removeLook(card.at);
                }}
              />
            </View>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: '45%', flexGrow: 1, maxWidth: '49%', aspectRatio: 0.68, borderRadius: 28, overflow: 'hidden', backgroundColor: C.sheet },
  big: { height: 380, borderRadius: 28, overflow: 'hidden', backgroundColor: C.bg },
});
