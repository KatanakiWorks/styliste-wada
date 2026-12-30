import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';

import { notify } from '@/lib/dialog';
import { readFile, saveFile } from '@/lib/kv';
import { pickPhotos, shrink } from '@/lib/pick';
import { exportCloset, getItem, importCloset, setPending, setQueue } from '@/lib/store';

/** One photo opens its form; several are added in one go. */
export async function importPhotos() {
  try {
    const uris = await pickPhotos(true);
    if (!uris.length) return;
    if (uris.length === 1) {
      setPending(await shrink(uris[0]));
      router.push('/add');
    } else {
      setQueue(uris.map((uri) => ({ uri })));
      router.push('/batch');
    }
  } catch (e) {
    notify('Import impossible', e);
  }
}

export async function saveBackup() {
  try {
    await saveFile('placard-styliste.json', await exportCloset());
  } catch (e) {
    notify('Sauvegarde impossible', e);
  }
}

/** Reads a saved closet, then removes the backgrounds that are still there. */
export async function restoreBackup() {
  try {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'application/octet-stream', 'text/plain'], copyToCacheDirectory: true });
    if (r.canceled) return;
    const ids = await importCloset(await readFile(r.assets[0].uri));
    if (!ids.length) return notify('Rien à ajouter', 'Toutes ces pièces sont déjà dans ton placard.');
    const raw = ids.filter((id) => !getItem(id)?.cut);
    setQueue(raw.map((id) => ({ id })));
    router.push(raw.length ? '/batch' : '/closet');
  } catch (e) {
    notify('Placard illisible', e);
  }
}
