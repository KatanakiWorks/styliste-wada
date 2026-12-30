import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** A photo ready for storage and Gemini, with its real dimensions so it can be shown whole. */
export type Photo = { uri: string; base64: string; width: number; height: number };

const MAX_SIDE = 1280;

/**
 * Downsizes a photo so its longest side is at most 1280 px, keeping its proportions and the whole frame.
 * A 12 MP shot is ~10× bigger and analyses no better: it only uploads slower and costs more.
 */
export async function shrink(uri: string): Promise<Photo> {
  let image;
  try {
    image = await ImageManipulator.manipulate(uri).renderAsync();
  } catch {
    // typically an iPhone HEIC file opened in a browser that can't decode it
    throw new Error('Cette photo n’est pas lisible ici. Essaie avec un JPEG ou un PNG, ou une capture d’écran de la photo.');
  }
  const k = MAX_SIDE / Math.max(image.width, image.height);
  // both sides are given: in a browser, leaving one out fails
  if (k < 1) image = await ImageManipulator.manipulate(image).resize({ width: Math.round(image.width * k), height: Math.round(image.height * k) }).renderAsync();
  const out = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  if (!out.base64) throw new Error('Image illisible.');
  return { uri: out.uri, base64: out.base64, width: out.width, height: out.height };
}

/** Pick photos from the library, uncropped. Their addresses, or none when cancelled. */
export async function pickPhotos(many: boolean): Promise<string[]> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, allowsMultipleSelection: many, quality: 1 });
  return r.canceled ? [] : r.assets.map((a) => a.uri);
}
