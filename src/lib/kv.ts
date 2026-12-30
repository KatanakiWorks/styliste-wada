import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';

// Device storage. kv.web.ts is the browser twin and must export the same names.

/** Resolves once stored data can be read; the app waits for it before drawing. */
export const ready: Promise<void> = Promise.resolve();
export const read = (key: string): string | null => Storage.getItemSync(key);
export const write = (key: string, value: string) => Storage.setItemSync(key, value);

/** Encrypted by the phone (iOS Keychain / Android Keystore). */
export const readSecret = (name: string): string | null => SecureStore.getItem(name);
export const writeSecret = (name: string, value: string | null) => (value ? SecureStore.setItemAsync(name, value) : SecureStore.deleteItemAsync(name));

/** Copies a photo out of the cache, which the system may clear, and returns its lasting address. */
export async function savePhoto(uri: string, id: string): Promise<string> {
  const dir = new Directory(Paths.document, 'closet');
  if (!dir.exists) dir.create();
  const dest = new File(dir, `${id}${uri.endsWith('.png') ? '.png' : '.jpg'}`);
  await new File(uri).copy(dest);
  return dest.uri;
}
export function deletePhoto(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // already gone: nothing to clean up
  }
}
export const photoBase64 = (uri: string): Promise<string> => new File(uri).base64();
