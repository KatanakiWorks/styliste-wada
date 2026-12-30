import { useSyncExternalStore } from 'react';

import { learnTaste, SLOTS, type Item, type Outfit, type Slot, type Taste } from '@/lib/color';
import type { Cutout } from '@/lib/cutout';
import { deletePhoto, photoBase64, read, savePhoto, write, writePhoto } from '@/lib/kv';
import type { Photo } from '@/lib/pick';

// Everything stays on the device: see kv.ts (phone) and kv.web.ts (browser).

/** A value persisted under `key`, readable from React with `use()`. Read on first use, once storage is ready. */
function persisted<T>(key: string, fallback: T) {
  let value: T = fallback;
  let loaded = false;
  const get = () => {
    if (!loaded) {
      loaded = true;
      try {
        const raw = read(key);
        if (raw) value = JSON.parse(raw) as T;
      } catch {
        // unreadable data: start from the fallback rather than crash
      }
    }
    return value;
  };
  const listeners = new Set<() => void>();
  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  };
  return {
    get,
    set(next: T) {
      loaded = true;
      value = next;
      write(key, JSON.stringify(next));
      listeners.forEach((l) => l());
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}

// ---- closet ----
const closet = persisted<Item[]>('closet', []);
export const useCloset = closet.use;
export const getItem = (id: string) => closet.get().find((i) => i.id === id);

export type ItemDraft = { slot: Slot; type: string; material: string; color: string; measuredHex?: string; cut?: boolean };

export async function addItem(draft: ItemDraft, photoUri: string) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const item: Item = { ...draft, id, photo: await savePhoto(photoUri, id), createdAt: Date.now() };
  closet.set([item, ...closet.get()]);
  return item;
}

/** Swaps an item's photo for its cutout. */
export async function setItemPhoto(id: string, cut: Cutout) {
  const old = getItem(id);
  if (!old) return;
  // a new file name: image caches key on the address
  const photo = await savePhoto(cut.uri, `${id}-${Date.now().toString(36)}`);
  closet.set(closet.get().map((i) => (i.id === id ? { ...i, photo, cut: true } : i)));
  deletePhoto(old.photo);
}

export function updateItem(id: string, patch: Partial<ItemDraft>) {
  closet.set(closet.get().map((i) => (i.id === id ? { ...i, ...patch } : i)));
}

export function removeItem(id: string) {
  const item = getItem(id);
  closet.set(closet.get().filter((i) => i.id !== id));
  looks.set(looks.get().filter((l) => !l.ids.includes(id))); // a look missing a piece can't be shown any more
  if (item) deletePhoto(item.photo);
}

// ---- kept looks ----
export type Look = { ids: string[]; combo: number; occasion: string; at: number };
const looks = persisted<Look[]>('looks', []);
export const useLooks = looks.use;
export const getLooks = looks.get;
export const keepLook = (look: Look) => looks.set([look, ...looks.get()].slice(0, 200));
export const removeLook = (at: number) => looks.set(looks.get().filter((l) => l.at !== at));

// ---- profile & settings ----
export type Body = 'homme' | 'femme';
export type Profile = { body: Body; weather: boolean; onboarded: boolean };
const DEFAULT_PROFILE: Profile = { body: 'homme', weather: true, onboarded: false };
const profile = persisted<Profile>('profile', DEFAULT_PROFILE);
// profiles saved by older versions lack the newer fields
export const useProfile = (): Profile => ({ ...DEFAULT_PROFILE, ...profile.use() });
export const getProfile = (): Profile => ({ ...DEFAULT_PROFILE, ...profile.get() });
export const updateProfile = (patch: Partial<Profile>) => profile.set({ ...getProfile(), ...patch });

// ---- taste learned from swipes ----
const taste = persisted<Taste>('taste', {});
export const getTaste = taste.get;
export const recordSwipe = (o: Outfit, liked: boolean) => taste.set(learnTaste(taste.get(), o, liked));
export const resetTaste = () => taste.set({});

// ---- "Comment le porter" answers, so the same outfit in the same context isn't asked (and paid) twice ----
const howTo = persisted<Record<string, string[]>>('howto', {});
export const howToKey = (ids: string[], context: string) => `${[...ids].sort().join(',')}|${context}`;
export const getHowTo = (key: string) => howTo.get()[key];
export function saveHowTo(key: string, tips: string[]) {
  const entries = Object.entries({ ...howTo.get(), [key]: tips });
  howTo.set(Object.fromEntries(entries.slice(-100))); // keep the 100 most recent
}

// ---- wipe ----
export const clearLooks = () => looks.set([]);
export function clearCloset() {
  for (const i of closet.get()) removeItem(i.id);
}

// ---- several photos to add, or pieces to clean up, for the batch screen ----
export type Job = { uri: string } | { id: string };
let queue: Job[] = [];
export const setQueue = (q: Job[]) => (queue = q);
export const getQueue = () => queue;

// ---- backup: move a closet to another device, or between the web app and the APK ----
type Backup = { app: 'styliste'; items: Item[]; looks: Look[]; taste: Taste };

/** The whole closet in one text, photos included. */
export async function exportCloset(): Promise<string> {
  const items: Item[] = [];
  for (const i of closet.get()) {
    const b64 = await photoBase64(i.photo);
    items.push({ ...i, photo: `data:image/${b64.startsWith('iVBOR') ? 'png' : 'jpeg'};base64,${b64}` });
  }
  return JSON.stringify({ app: 'styliste', items, looks: looks.get(), taste: taste.get() } satisfies Backup);
}

/** Adds a saved closet to this one. Pieces already here are left alone. Returns the ids of the new ones. */
export async function importCloset(text: string): Promise<string[]> {
  let b: Partial<Backup> = {};
  try {
    b = JSON.parse(text);
  } catch {
    // handled just below
  }
  if (b?.app !== 'styliste' || !Array.isArray(b.items)) throw new Error('Ce fichier n’est pas un placard Styliste.');
  const known = new Set(closet.get().map((i) => i.id));
  const fresh: Item[] = [];
  for (const i of b.items) {
    if (known.has(i?.id) || !/^[\w-]+$/.test(i?.id ?? '') || !SLOTS.includes(i.slot) || !/^data:image\/(png|jpeg);base64,/.test(i.photo ?? '')) continue;
    fresh.push({
      id: i.id,
      slot: i.slot,
      type: String(i.type ?? ''),
      material: String(i.material ?? ''),
      color: String(i.color ?? ''),
      measuredHex: i.measuredHex,
      createdAt: Number(i.createdAt) || Date.now(),
      cut: !!i.cut,
      photo: await writePhoto(i.photo, i.id),
    });
  }
  closet.set([...closet.get(), ...fresh]);
  const has = new Set(closet.get().map((i) => i.id));
  const seen = new Set(looks.get().map((l) => l.at));
  looks.set([...looks.get(), ...(b.looks ?? []).filter((l) => !seen.has(l.at) && l.ids.every((id) => has.has(id)))]);
  taste.set({ ...b.taste, ...taste.get() });
  return fresh.map((i) => i.id);
}

// ---- photo handed from the camera to the next screen (base64 is too big for route params) ----
let pending: Photo | null = null;
export const setPending = (p: typeof pending) => (pending = p);
export const getPending = () => pending;
