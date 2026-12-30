import { guessSlot, nearestColors, SLOT_LABELS } from '@/lib/color';
import { cutout } from '@/lib/cutout';
import { analyzeGarment } from '@/lib/gemini';
import type { Photo } from '@/lib/pick';
import { addItem } from '@/lib/store';
import { COLORS } from '@/lib/wada';

/** Adds a photo to the closet without asking anything. Whatever is guessed wrong can be changed from the closet. */
export async function intake(photo: Photo) {
  const [cut, seen] = await Promise.all([cutout(photo.uri), analyzeGarment(photo.base64).catch(() => null)]);
  const slot = seen?.slot ?? guessSlot(cut ?? photo);
  const hex = cut?.hex ?? seen?.hex;
  await addItem(
    {
      slot,
      type: (seen?.type || SLOT_LABELS[slot]).toLowerCase(),
      material: seen?.material ?? '',
      color: hex ? nearestColors(hex, COLORS, 1)[0].name : 'Gris chiné',
      measuredHex: hex,
      cut: !!cut,
    },
    cut?.uri ?? photo.uri,
  );
}
