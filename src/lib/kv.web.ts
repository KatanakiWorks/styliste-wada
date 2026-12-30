// Browser storage: IndexedDB, because photos don't fit in localStorage. Same exports as kv.ts.
// Values are mirrored in memory so the rest of the app can read them synchronously, as on a phone.

const cache = new Map<string, string>();

const db = new Promise<IDBDatabase>((ok, ko) => {
  if (typeof indexedDB === 'undefined') return ko(new Error('IndexedDB indisponible'));
  const r = indexedDB.open('styliste', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
});

export const ready: Promise<void> = db
  .then(
    (d) =>
      new Promise<void>((ok, ko) => {
        const r = d.transaction('kv').objectStore('kv').openCursor();
        r.onsuccess = () => {
          const c = r.result;
          if (!c) return ok();
          cache.set(String(c.key), c.value);
          c.continue();
        };
        r.onerror = () => ko(r.error);
      }),
  )
  .catch(() => {}); // private window: the app works, but forgets on close

export const read = (key: string): string | null => cache.get(key) ?? null;
export function write(key: string, value: string) {
  cache.set(key, value);
  // ask the browser not to evict the closet when space runs low
  navigator.storage?.persist?.().catch(() => {});
  db.then((d) => d.transaction('kv', 'readwrite').objectStore('kv').put(value, key)).catch(() => {});
}

// A browser has no keychain: the key stays in this browser, readable by this site only.
export const readSecret = (name: string): string | null => localStorage.getItem(name);
export async function writeSecret(name: string, value: string | null) {
  if (value) localStorage.setItem(name, value);
  else localStorage.removeItem(name);
}

/** Photos live inside the closet entry itself, as data URLs. */
export async function savePhoto(uri: string, _id: string): Promise<string> {
  if (uri.startsWith('data:')) return uri;
  const blob = await (await fetch(uri)).blob();
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });
}
export function deletePhoto(_uri: string) {}
export const photoBase64 = async (uri: string): Promise<string> => uri.slice(uri.indexOf(',') + 1);
export const writePhoto = async (dataUrl: string, _id: string): Promise<string> => dataUrl;

export async function saveFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export const readFile = async (uri: string): Promise<string> => (await fetch(uri)).text();
