import { router } from 'expo-router';
import { View } from 'react-native';

import { Pill, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { useApiKey } from '@/lib/api-key';

/** Shown where an AI feature is used and no Gemini key is set yet. Renders nothing once a key exists. */
export function KeyNotice({ what }: { what: string }) {
  if (useApiKey().key) return null;
  return (
    <View style={{ backgroundColor: C.sheet, borderRadius: 28, padding: 20, gap: 14 }}>
      <T>{`Ajoute ta clé Gemini pour ${what}.`}</T>
      <Pill label="Ajouter ma clé" onPress={() => router.push('/settings')} />
    </View>
  );
}
