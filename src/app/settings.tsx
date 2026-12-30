import Constants from 'expo-constants';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ApiKeyForm } from '@/components/api-key-form';
import { Chip, Group, Pill, Screen, T } from '@/components/ui';
import { confirm } from '@/lib/dialog';
import { clearCloset, clearLooks, resetTaste, updateProfile, useCloset, useLooks, useProfile } from '@/lib/store';
import { restoreBackup, saveBackup } from '@/lib/transfer';

export default function SettingsScreen() {
  const profile = useProfile();
  const items = useCloset();
  const looks = useLooks();

  return (
    <Screen title="Paramètres" back>
      <Group title="Clé Gemini">
        <T dim>Elle sert à reconnaître les pièces, donner des conseils et noter tes tenues.</T>
        <ApiKeyForm />
      </Group>

      <Group title="Lookbook porté par">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Un homme" selected={profile.body === 'homme'} onPress={() => updateProfile({ body: 'homme' })} />
          <Chip label="Une femme" selected={profile.body === 'femme'} onPress={() => updateProfile({ body: 'femme' })} />
        </View>
      </Group>

      <Group title="Météo">
        <T dim>Adapter les tenues au temps qu’il fait. Ta position est arrondie à un kilomètre.</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Oui" selected={profile.weather} onPress={() => updateProfile({ weather: true })} />
          <Chip label="Non" selected={!profile.weather} onPress={() => updateProfile({ weather: false })} />
        </View>
      </Group>

      <Group title="Tes données">
        <T dim>Ton placard et tes looks restent sur cet appareil. Seules les photos que tu fais analyser partent chez Google.</T>
        <Pill label="Sauvegarder mon placard" disabled={!items.length} onPress={saveBackup} />
        <Pill label="Reprendre un placard sauvegardé" onPress={restoreBackup} />
        <Pill label="Oublier mes goûts" onPress={() => confirm('Oublier tes goûts ?', 'Les tenues ne seront plus triées selon tes choix passés.', resetTaste)} />
        <Pill label="Effacer mes looks" disabled={!looks.length} onPress={() => confirm('Effacer tous tes looks ?', 'Tes pièces restent dans le placard.', clearLooks)} />
        <Pill label="Vider le placard" disabled={!items.length} onPress={() => confirm('Vider le placard ?', 'Toutes tes pièces, leurs photos et tes looks seront supprimés définitivement.', clearCloset)} />
      </Group>

      <Group title="À propos">
        <T v="small" dim>
          {`Version ${Constants.expoConfig?.version ?? ''}. Palettes : A Dictionary of Color Combinations, Sanzo Wada. Données de Matt DesLauriers, licence MIT. Détourage : U²-Net, licence Apache 2.0.`}
        </T>
        <Pill
          label="Revoir l’accueil"
          onPress={() => {
            updateProfile({ onboarded: false });
            router.replace('/welcome');
          }}
        />
      </Group>
    </Screen>
  );
}
