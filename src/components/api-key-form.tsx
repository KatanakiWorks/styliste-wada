import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Input, Pill, T } from '@/components/ui';
import { deleteApiKey, maskKey, saveApiKey, testApiKey, useApiKey } from '@/lib/api-key';
import { confirm } from '@/lib/dialog';

/** Paste, check, save or delete the user's own Gemini key. Used in the settings and the welcome flow. */
export function ApiKeyForm() {
  const { key, source } = useApiKey();
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function save() {
    const value = draft.trim();
    if (!value) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await testApiKey(value);
      if (result === 'invalid') {
        setMessage('Google refuse cette clé. Vérifie qu’elle est copiée en entier, sans espace.');
        return;
      }
      await saveApiKey(value);
      setDraft('');
      setMessage(result === 'ok' ? 'Clé vérifiée et enregistrée.' : 'Clé enregistrée, mais pas vérifiée : pas de connexion.');
    } catch (e) {
      setMessage(`Enregistrement impossible : ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    if (!key) return;
    setBusy(true);
    const result = await testApiKey(key);
    setBusy(false);
    setMessage(result === 'ok' ? 'La clé fonctionne.' : result === 'invalid' ? 'Google refuse cette clé. Remplace-la.' : 'Pas de connexion : réessaie plus tard.');
  }

  return (
    <View style={{ gap: 12 }}>
      {key ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T strong>{maskKey(key)}</T>
            <T v="small" dim>
              {source === 'device' ? 'Enregistrée sur cet appareil' : 'Clé de développement'}
            </T>
          </View>
          <Pill label="Tester" onPress={check} disabled={busy} style={{ height: 44 }} />
        </View>
      ) : null}
      <Input
        value={draft}
        onChangeText={setDraft}
        placeholder={key ? 'Coller une nouvelle clé' : 'Coller ta clé'}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Clé Gemini"
      />
      {draft.trim() ? <Pill kind="main" label="Vérifier et enregistrer" onPress={save} busy={busy} /> : null}
      {message ? <T v="small">{message}</T> : null}
      <Pill label="Obtenir une clé gratuite" onPress={() => Linking.openURL('https://aistudio.google.com/apikey')} />
      {source === 'device' ? (
        <Pill
          kind="plain"
          label="Supprimer la clé"
          onPress={() =>
            confirm('Supprimer ta clé ?', 'Les fonctions IA seront désactivées jusqu’à ce que tu en ajoutes une.', () => {
              deleteApiKey().then(() => setMessage('Clé supprimée.'));
            })
          }
        />
      ) : null}
      <T v="small" dim>
        Ta clé reste sur cet appareil et n’est envoyée qu’à Google. Les images de lookbook demandent un compte Google AI Studio avec facturation.
      </T>
    </View>
  );
}
