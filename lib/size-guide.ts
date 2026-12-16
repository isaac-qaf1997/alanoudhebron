// Garment measurements from the shop, in cm. chestFlat is measured with the thobe laid flat,
// armpit to armpit; chest and hip are the flat widths doubled, so they read as circumference.
// The sizes on the site are Gulf sizes (44–60). Each size is also known by a number (0–8),
// a letter (XS–5XL) and a European size (36–52); all of them name the same row.
export const SIZE_GUIDE_CATEGORIES = ['أثواب', 'فستان تطريز', 'عبايات']
export const SIZE_GUIDE_LENGTH = 150
export const SIZE_GUIDE_SLEEVE = 'من 59 لـ 62'

export type SizeGuideRow = { gulf: string; number: string; letter: string; european: string; chestFlat: string; chest: number; hip: number }

export const SIZE_GUIDE: SizeGuideRow[] = [
  { gulf: '44', number: '0', letter: 'XS', european: '36', chestFlat: '44', chest: 88, hip: 110 },
  { gulf: '46', number: '1', letter: 'S', european: '38', chestFlat: '46', chest: 92, hip: 112 },
  { gulf: '48', number: '2', letter: 'M', european: '40', chestFlat: '48', chest: 96, hip: 114 },
  { gulf: '50', number: '3', letter: 'L', european: '42', chestFlat: '50', chest: 100, hip: 120 },
  { gulf: '52', number: '4', letter: 'XL', european: '44', chestFlat: '54', chest: 108, hip: 126 },
  { gulf: '54', number: '5', letter: '2XL', european: '46', chestFlat: '57', chest: 114, hip: 128 },
  { gulf: '56', number: '6', letter: '3XL', european: '48', chestFlat: '62', chest: 124, hip: 134 },
  { gulf: '58', number: '7', letter: '4XL', european: '50', chestFlat: '67', chest: 134, hip: 148 },
  { gulf: '60', number: '8', letter: '5XL', european: '52', chestFlat: '72.5', chest: 145, hip: 156 },
]

/** The full guide, European 38 to 52, for products the guide applies to; none for the others. */
export function sizeGuideRows(category: string, sizes: string[]) {
  if (!SIZE_GUIDE_CATEGORIES.includes(category) || sizes.length === 0) return []
  return SIZE_GUIDE.filter((row) => Number(row.european) >= 38)
}
