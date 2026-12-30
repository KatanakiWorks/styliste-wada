import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Pill, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { cutout } from '@/lib/cutout';
import { intake } from '@/lib/intake';
import { shrink } from '@/lib/pick';
import { getItem, getQueue, setItemPhoto, setQueue } from '@/lib/store';

/** Works through several photos, or through imported pieces whose background is still there. */
export default function BatchScreen() {
  const [queue] = useState(getQueue);
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (!queue.length || started.current) return;
    started.current = true;
    (async () => {
      for (const job of queue) {
        try {
          if ('uri' in job) await intake(await shrink(job.uri));
          else {
            const item = getItem(job.id);
            const cut = item && !item.cut ? await cutout(item.photo) : null;
            if (cut) await setItemPhoto(job.id, cut);
          }
        } catch {
          setFailed((n) => n + 1); // one unreadable photo doesn't stop the others
        }
        setDone((n) => n + 1);
      }
      setQueue([]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    })();
  }, [queue]);

  if (!queue.length) return <Redirect href="/closet" />;
  const over = done === queue.length;
  const job = queue[Math.min(done, queue.length - 1)];
  const photo = 'uri' in job ? job.uri : getItem(job.id)?.photo;
  const ok = queue.length - failed;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center', gap: 18 }}>
      <View style={{ height: 300, borderRadius: 34, overflow: 'hidden', backgroundColor: C.sheet }}>
        {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} accessibilityLabel="Photo en cours" /> : null}
      </View>
      <T v="title">{over ? (ok ? 'Ton placard est prêt' : 'Aucune photo lisible') : `Pièce ${done + 1} sur ${queue.length}`}</T>
      <T dim>
        {over
          ? failed
            ? `${failed} photo${failed > 1 ? 's' : ''} sur ${queue.length} n’${failed > 1 ? 'ont' : 'a'} pas pu être lue${failed > 1 ? 's' : ''}. Essaie avec un JPEG ou un PNG.`
            : 'Touche une pièce dans le placard pour corriger son nom, sa catégorie ou sa couleur.'
          : 'J’efface les fonds et je lis les couleurs. Laisse l’app ouverte.'}
      </T>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: C.raised, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: queue.length, now: done }}>
        <View style={{ height: 6, width: `${(done / queue.length) * 100}%`, backgroundColor: C.text }} />
      </View>
      {over ? (
        <View style={{ gap: 10 }}>
          <Pill kind="main" label="Voir mes tenues" onPress={() => router.replace('/composer')} />
          <Pill label="Voir le placard" onPress={() => router.replace('/closet')} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}
