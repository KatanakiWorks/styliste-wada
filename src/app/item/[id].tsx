import * as Haptics from 'expo-haptics';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Tile } from '@/components/lay';
import { PieceForm, type PieceValue } from '@/components/piece-form';
import { goBack, Pill, Screen } from '@/components/ui';
import { cutout } from '@/lib/cutout';
import { confirm, notify } from '@/lib/dialog';
import { removeItem, setItemPhoto, updateItem, useCloset } from '@/lib/store';
import { hexOf } from '@/lib/wada';

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useCloset().find((i) => i.id === id);
  const [value, setValue] = useState<PieceValue>(() => ({ slot: item?.slot, type: item?.type ?? '', material: item?.material ?? '', color: item?.color }));
  const [cutting, setCutting] = useState(false);

  if (!item) return <Redirect href="/closet" />;
  const { slot, type, material, color } = value;
  const changed = slot !== item.slot || type !== item.type || material !== item.material || color !== item.color;

  function save() {
    if (!slot || !color || !type.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateItem(id, { slot, type: type.trim().toLowerCase(), material: material.trim().toLowerCase(), color });
    goBack();
  }
  async function cut() {
    setCutting(true);
    const c = await cutout(item!.photo);
    if (c) await setItemPhoto(id, c);
    else notify('Fond non effacé', 'Le vêtement ne se détache pas assez du fond. Reprends la photo sur un fond uni.');
    setCutting(false);
  }

  return (
    <Screen title={item.type} back>
      <Tile item={item} light={hexOf(color ?? item.color)} style={{ height: 340 }} />
      <View style={{ gap: 10 }}>
        <Pill kind="main" label="Voir des tenues avec" onPress={() => router.push({ pathname: '/composer', params: { anchor: id } })} />
        {!item.cut ? <Pill label="Effacer le fond" onPress={cut} busy={cutting} /> : null}
      </View>
      <PieceForm value={value} onChange={setValue} measured={item.measuredHex} />
      <View style={{ gap: 10 }}>
        <Pill kind={changed ? 'main' : 'raised'} label="Enregistrer" onPress={save} disabled={!changed || !slot || !color || !type.trim()} />
        <Pill
          kind="plain"
          label="Supprimer du placard"
          onPress={() =>
            confirm('Supprimer cette pièce ?', 'Sa photo et les looks qui la contiennent seront supprimés aussi.', () => {
              goBack();
              removeItem(id);
            })
          }
        />
      </View>
    </Screen>
  );
}
