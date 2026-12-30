import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Pill, Round, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { notify } from '@/lib/dialog';
import { pickPhoto, shrink } from '@/lib/pick';
import { setPending } from '@/lib/store';

async function importPhoto() {
  try {
    const pic = await pickPhoto();
    if (!pic) return;
    setPending(pic);
    router.push('/add');
  } catch (e) {
    notify('Import impossible', e);
  }
}

// Camera-first home: shoot a garment, or swipe right for the closet and left for the outfits.
export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(true);
  const [busy, setBusy] = useState(false);
  const cam = useRef<CameraView>(null);

  // only one camera preview may run at a time
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const [swipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderRelease: (_, g) => {
        if (g.dx > 70) router.navigate('/closet');
        else if (g.dx < -70) router.navigate('/composer');
      },
    }),
  );

  async function shoot() {
    if (!cam.current || busy) return;
    setBusy(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const pic = await cam.current.takePictureAsync({ quality: 0.9 });
      if (!pic?.uri) throw new Error('Aucune image reçue de la caméra.');
      setPending(await shrink(pic.uri, pic.width, pic.height));
      router.push('/add');
    } catch (e) {
      notify('Photo impossible', e);
    } finally {
      setBusy(false);
    }
  }

  if (!permission) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!permission.granted)
    return (
      <SafeAreaView style={styles.ask}>
        <T v="title">Photographie ton premier vêtement</T>
        <T dim>Pose-le à plat ou sur un cintre. L’app efface le fond et reconnaît sa couleur.</T>
        <View style={{ gap: 10, marginTop: 10 }}>
          <Pill kind="main" icon="camera" label="Autoriser la caméra" onPress={requestPermission} />
          <Pill icon="image" label="Choisir une photo" onPress={importPhoto} />
        </View>
      </SafeAreaView>
    );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={styles.preview} {...swipe.panHandlers}>
        {/* unmounted when hidden: browsers keep the camera light on otherwise */}
        {focused ? <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" /> : null}
        <SafeAreaView edges={['top']} style={styles.hint} pointerEvents="none">
          <T strong style={styles.shadow}>
            Un vêtement à la fois
          </T>
        </SafeAreaView>
        <View style={styles.controls}>
          <Round icon="image" label="Choisir une photo" onPress={importPhoto} />
          <Pressable
            onPress={shoot}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Prendre la photo"
            style={({ pressed }) => [styles.shutter, { transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
            {busy ? <ActivityIndicator color="#000" /> : null}
          </Pressable>
          <Round icon="mirror" label="Miroir" onPress={() => router.push('/mirror')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 24, gap: 14 },
  preview: { flex: 1, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, overflow: 'hidden', backgroundColor: C.sheet },
  hint: { position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center' },
  shadow: { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 8 },
  controls: { position: 'absolute', left: 0, right: 0, bottom: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  shutter: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.text, borderWidth: 5, borderColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center' },
});
