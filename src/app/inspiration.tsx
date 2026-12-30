import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Glow, Lay } from '@/components/lay';
import { Group, Input, Pill, Screen, T } from '@/components/ui';
import { C } from '@/constants/theme';
import type { Outfit } from '@/lib/color';
import { lookbook, NO_KEY } from '@/lib/gemini';
import { pinterestUrl } from '@/lib/inspiration';
import { photoBase64 } from '@/lib/kv';
import { getProfile, useCloset } from '@/lib/store';
import { hexOf } from '@/lib/wada';

export default function InspirationScreen() {
  const { q, ids, context } = useLocalSearchParams<{ q?: string; ids?: string; context?: string }>();
  const items = useCloset();
  const pieces = (ids ?? '').split(',').flatMap((id) => items.filter((i) => i.id === id));
  const pick: Outfit['pick'] = Object.fromEntries(pieces.map((i) => [i.slot, i]));
  const [query, setQuery] = useState(q ?? 'tenue minimaliste');
  const [image, setImage] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const search = () => Linking.openURL(pinterestUrl(query.trim() || 'tenue'));

  async function generate() {
    setBusy(true);
    setError('');
    try {
      const refs = await Promise.all(pieces.map(async (item) => ({ item, base64: await photoBase64(item.photo) })));
      setImage(await lookbook(refs, context ?? 'quotidien', getProfile().body));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg === NO_KEY ? 'Ajoute ta clé Gemini dans les paramètres pour voir la tenue portée.' : `Image impossible : ${msg}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="Des idées" back>
      {pieces.length ? (
        <Group title="La tenue portée">
          <View style={{ aspectRatio: 0.8, borderRadius: 34, overflow: 'hidden', backgroundColor: C.sheet }}>
            {image ? (
              <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityLabel="Tenue portée, image créée par IA" />
            ) : (
              <>
                <Glow color={hexOf(pieces[0].color)} strength={0.5} />
                <Lay pick={pick} style={{ margin: 26 }} />
              </>
            )}
          </View>
          {error ? <T dim>{error}</T> : null}
          <Pill kind="main" label={image ? 'Créer une autre image' : 'Créer l’image'} onPress={generate} busy={busy} />
          <T v="small" dim>
            Image créée par l’IA de Google à partir de tes photos. Chaque image est facturée sur ta clé.
          </T>
        </Group>
      ) : null}
      <Group title="Sur Pinterest">
        <Input value={query} onChangeText={setQuery} returnKeyType="search" onSubmitEditing={search} accessibilityLabel="Recherche Pinterest" />
        <Pill label="Chercher" onPress={search} />
      </Group>
    </Screen>
  );
}
