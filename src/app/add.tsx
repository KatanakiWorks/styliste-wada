import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { KeyNotice } from '@/components/key-notice';
import { Tile } from '@/components/lay';
import { PieceForm, type PieceValue } from '@/components/piece-form';
import { Pill, Screen, T } from '@/components/ui';
import { guessSlot, nearestColors, SLOT_LABELS } from '@/lib/color';
import { cutout, type Cutout } from '@/lib/cutout';
import { notify } from '@/lib/dialog';
import { analyzeGarment, NO_KEY } from '@/lib/gemini';
import { addItem, getPending, setPending } from '@/lib/store';
import { COLORS, hexOf } from '@/lib/wada';

export default function AddScreen() {
  const [pending] = useState(getPending);
  const [cut, setCut] = useState<Cutout | null>();
  const [reading, setReading] = useState(true);
  const [error, setError] = useState('');
  const [measured, setMeasured] = useState<string>();
  const [value, setValue] = useState<PieceValue>({ type: '', material: '' });
  const [saving, setSaving] = useState(false);
  const touched = useRef(false); // the person chose the category: no guess replaces it

  useEffect(() => {
    if (!pending) return;
    let live = true;
    // The device measures the colour from the cutout; Gemini names the piece. Whichever comes first
    // fills the form, and nothing the person has already typed or chosen is replaced.
    const colour = (hex: string) => {
      setMeasured(hex);
      setValue((v) => ({ ...v, color: v.color ?? nearestColors(hex, COLORS, 1)[0].name }));
    };
    const cutting = cutout(pending.uri).then((c) => {
      if (!live) return c;
      setCut(c);
      if (c) colour(c.hex);
      setValue((v) => ({ ...v, slot: v.slot ?? guessSlot(c ?? pending) }));
      return c;
    });
    analyzeGarment(pending.base64)
      .then(async (a) => {
        const c = await cutting;
        if (!live) return;
        setValue((v) => ({ ...v, slot: touched.current ? v.slot : a.slot, type: v.type || a.type, material: v.material || a.material }));
        if (!c && a.hex) colour(a.hex);
      })
      .catch((e: Error) => {
        if (live && e.message !== NO_KEY) setError(`Reconnaissance impossible : ${e.message}`);
      })
      .finally(() => live && setReading(false));
    return () => {
      live = false;
    };
  }, [pending]);

  if (!pending) return <Redirect href="/" />;

  const { slot, type, material, color } = value;
  async function save() {
    if (!slot || !color || !pending || saving) return;
    setSaving(true);
    try {
      await addItem({ slot, type: (type.trim() || SLOT_LABELS[slot]).toLowerCase(), material: material.trim().toLowerCase(), color, measuredHex: measured, cut: !!cut }, cut?.uri ?? pending.uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPending(null);
      router.replace('/closet');
    } catch (e) {
      setSaving(false);
      notify('Enregistrement impossible', e);
    }
  }

  const wait = cut === undefined ? 'J’efface le fond…' : reading ? 'Je reconnais la pièce…' : '';
  return (
    <Screen title="Nouvelle pièce" back>
      <View>
        <Tile item={{ photo: cut?.uri ?? pending.uri, cut: !!cut, type: type || 'Nouvelle pièce' }} light={color ? hexOf(color) : undefined} style={{ height: 340 }} />
        {wait ? (
          <View style={{ position: 'absolute', bottom: 14, alignSelf: 'center', flexDirection: 'row', gap: 10, backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 20, paddingHorizontal: 16, height: 40, alignItems: 'center' }}>
            <ActivityIndicator color="#fff" size="small" />
            <T v="small">{wait}</T>
          </View>
        ) : null}
      </View>
      {error ? <T dim>{error}</T> : null}
      <PieceForm
        value={value}
        onChange={(v) => {
          if (v.slot !== value.slot) touched.current = true;
          setValue(v);
        }}
        measured={measured} waiting={cut === undefined} />
      <Pill kind="main" label="Ajouter au placard" onPress={save} busy={saving} disabled={!slot || !color || cut === undefined} />
      <KeyNotice what="que l’app reconnaisse les pièces toute seule" />
    </Screen>
  );
}
