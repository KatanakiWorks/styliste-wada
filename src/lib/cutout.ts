import { requireOptionalNativeModule } from 'expo-modules-core';

/** A garment lifted from its background and trimmed to its outline, with its main colour. */
export type Cutout = {
  uri: string;
  width: number;
  height: number;
  hex: string;
  /** How empty the bottom middle is, 0 to 1: the space between two trouser legs. */
  gap: number;
  /** Width of the lower part over the upper part: small when sleeves are spread. */
  taper: number;
};

// Local module (modules/cutout). Absent in Expo Go and on iOS: photos are then kept as taken.
const native = requireOptionalNativeModule<{ cut(uri: string): Promise<Cutout> }>('Cutout');

/** null when nothing stands out from the background, or when the device can't do it. */
export async function cutout(uri: string): Promise<Cutout | null> {
  try {
    return native ? await native.cut(uri) : null;
  } catch {
    return null;
  }
}
