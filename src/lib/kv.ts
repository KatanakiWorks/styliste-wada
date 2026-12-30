import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import * as Sharing from 'expo-sharing';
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

/** Stores a photo given as a data URL (from a backup). */
export async function writePhoto(dataUrl: string, id: string): Promise<string> {
  const dir = new Directory(Paths.document, 'closet');
  if (!dir.exists) dir.create();
  const dest = new File(dir, `${id}${dataUrl.startsWith('data:image/png') ? '.png' : '.jpg'}`);
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  await dest.write(bytes);
  return dest.uri;
}

/** Hands a text file to the share sheet, to keep it or send it to another device. */
export async function saveFile(name: string, text: string) {
  const file = new File(Paths.cache, name);
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: name });
}
export const readFile = (uri: string): Promise<string> => new File(uri).text();
