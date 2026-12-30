import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { KeyNotice } from '@/components/key-notice';
import { goBack, Group, Pill, Round, Sheet, T } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { notify } from '@/lib/dialog';
import { CRITERIA, mirrorCheck, NO_KEY, type MirrorReview } from '@/lib/gemini';
import { pickPhoto, shrink, type Photo } from '@/lib/pick';
import { useCloset } from '@/lib/store';

export default function MirrorScreen() {
  const { look } = useLocalSearchParams<{ look?: string }>();
  const items = useCloset();
  const pieces = (look ?? '').split(',').flatMap((id) => items.filter((i) => i.id === id));
  const [permission, requestPermission] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const [photo, setPhoto] = useState<Photo>();
  const [review, setReview] = useState<MirrorReview>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function judge(pic: Photo) {
    setBusy(true);
    setError('');
    setPhoto(pic);
    try {
      setReview(await mirrorCheck(pic.base64, pieces));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg !== NO_KEY) setError(`Avis impossible : ${msg}`);
    } finally {
      setBusy(false);
    }
  }
  async function shoot() {
    if (!cam.current || busy) return;
    setBusy(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const shot = await cam.current.takePictureAsync({ quality: 0.9 });
      if (!shot?.uri) throw new Error('Aucune image reçue de la caméra.');
      await judge(await shrink(shot.uri, shot.width, shot.height));
    } catch (e) {
      notify('Photo impossible', e);
    } finally {
      setBusy(false);
    }
  }
  async function pick() {
    try {
      const pic = await pickPhoto();
      if (pic) await judge(pic);
    } catch (e) {
      notify('Import impossible', e);
    }
  }
  async function share() {
    try {
      if (!(await Sharing.isAvailableAsync())) return notify('Partage indisponible sur cet appareil');
      await Sharing.shareAsync(photo!.uri, { mimeType: 'image/jpeg', dialogTitle: 'Partager le look' });
    } catch (e) {
      notify('Partage impossible', e);
    }
  }
  function retake() {
    setPhoto(undefined);
    setReview(undefined);
    setError('');
    setOpen(false);
  }

  const overall = review ? CRITERIA.reduce((s, { key }) => s + review[key].score, 0) / CRITERIA.length : 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {photo ? (
        <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit={photo.height > photo.width ? 'cover' : 'contain'} accessibilityLabel="Ta tenue" />
      ) : permission?.granted ? (
        <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="front" mirror />
      ) : null}

      <SafeAreaView style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
        <Round icon="back" label="Retour" size={48} onPress={photo ? retake : goBack} />

        {!photo ? (
          permission?.granted ? (
            <View style={styles.controls}>
              <Round icon="image" label="Choisir une photo" onPress={pick} />
              <Pressable onPress={shoot} disabled={busy} accessibilityRole="button" accessibilityLabel="Prendre la photo" style={styles.shutter}>
                {busy ? <ActivityIndicator color="#000" /> : null}
              </Pressable>
              <View style={{ width: 62 }} />
            </View>
          ) : (
            <View style={{ gap: 14, padding: 10, flex: 1, justifyContent: 'center' }}>
              <T v="title">Montre-moi ta tenue</T>
              <T dim>Je note l’allure, les couleurs et le style, puis je te dis quoi changer avant de sortir. Je regarde les vêtements, jamais la personne.</T>
              <Pill kind="main" icon="camera" label="Autoriser la caméra" onPress={requestPermission} />
              <Pill icon="image" label="Choisir une photo" onPress={pick} />
            </View>
          )
        ) : (
          <View style={styles.panel}>
            {busy ? (
              <View style={styles.line}>
                <ActivityIndicator color={C.text} />
                <T>Je regarde ta tenue…</T>
              </View>
            ) : review ? (
              <>
                <View style={styles.line}>
                  <T style={styles.score}>{overall.toFixed(1).replace('.', ',')}</T>
                  <T style={{ flex: 1 }} numberOfLines={3}>
                    {review.verdict}
                  </T>
                </View>
                <View style={styles.rings}>
                  {CRITERIA.map(({ key, label }) => (
                    <Ring key={key} label={label} score={review[key].score} />
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pill kind="main" label={`Voir les ${review.tips.length} conseils`} onPress={() => setOpen(true)} style={{ flex: 1 }} />
                  <Pill label="Partager" onPress={share} />
                </View>
              </>
            ) : (
              <>
                {error ? <T>{error}</T> : <KeyNotice what="recevoir mon avis" />}
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pill label="Reprendre" onPress={retake} style={{ flex: 1 }} />
                  <Pill kind="main" label="Réessayer" onPress={() => judge(photo)} style={{ flex: 1 }} />
                </View>
              </>
            )}
          </View>
        )}
      </SafeAreaView>

      <Sheet open={open && !!review} onClose={() => setOpen(false)}>
        <Group title="À changer maintenant">
          {review?.tips.map((tip) => (
            <View key={tip.title}>
              <T strong>{tip.title}</T>
              <T dim>{tip.detail}</T>
            </View>
          ))}
        </Group>
        {CRITERIA.map(({ key, label }) => (
          <View key={key}>
            <T v="heading">{`${label} : ${review?.[key].score}/10`}</T>
            <T dim>{review?.[key].comment}</T>
          </View>
        ))}
        <Pill label="Reprendre une photo" onPress={retake} />
      </Sheet>
    </View>
  );
}

const R = 27;
const ROUND = 2 * Math.PI * R;
function Ring({ score, label }: { score: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 6, flex: 1 }} accessible accessibilityLabel={`${label} : ${score} sur 10`}>
      <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={64} height={64} style={StyleSheet.absoluteFill}>
          <Circle cx={32} cy={32} r={R} stroke={C.line} strokeWidth={6} fill="none" />
          {score ? (
            <Circle cx={32} cy={32} r={R} stroke={C.text} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={[(ROUND * score) / 10, ROUND]} transform="rotate(-90 32 32)" />
          ) : null}
        </Svg>
        <T strong style={{ fontSize: 19 }}>
          {score}
        </T>
      </View>
      <T v="small">{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingBottom: 14 },
  shutter: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.text, borderWidth: 5, borderColor: 'rgba(0,0,0,0.28)', alignItems: 'center', justifyContent: 'center' },
  panel: { backgroundColor: 'rgba(12,12,14,0.9)', borderRadius: 34, padding: 20, gap: 18 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  score: { fontFamily: F.semibold, fontSize: 56, lineHeight: 62, letterSpacing: -2 },
  rings: { flexDirection: 'row', justifyContent: 'space-between' },
});
