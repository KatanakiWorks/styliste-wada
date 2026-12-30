import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Screen, T } from '@/components/ui';
import { basicColorName, hexToLab } from '@/lib/color';
import { colorOf, COMBOS } from '@/lib/wada';

const WEIGHTS = [5, 3.6, 2.4, 1.7];

export default function PaletteScreen() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const colors = (COMBOS.get(Number(no)) ?? []).flatMap((n) => colorOf(n) ?? []);

  return (
    <Screen title={`Palette ${no}`} back>
      {colors.length ? (
        <>
          <View style={{ height: 480, borderRadius: 34, overflow: 'hidden' }}>
            {colors.map((c, i) => {
              const ink = hexToLab(c.hex)[0] > 58 ? '#000' : '#fff';
              return (
                <View key={c.name} style={{ flex: WEIGHTS[i], backgroundColor: c.hex, padding: 20, justifyContent: 'flex-end' }}>
                  <T strong style={{ color: ink }}>
                    {c.name}
                  </T>
                  <T v="small" style={{ color: ink }}>{`${basicColorName(c.hex)}, ${c.hex}`}</T>
                </View>
              );
            })}
          </View>
          <T dim>Pour Wada, la quantité compte autant que la couleur. Porte une couleur en grand, une deuxième pour la soutenir, et les autres par petites touches : chaussures, montre ou ceinture.</T>
        </>
      ) : (
        <T dim>Cette palette n’existe pas.</T>
      )}
    </Screen>
  );
}
