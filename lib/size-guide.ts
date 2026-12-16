// Garment measurements from the shop, in cm. chestFlat is measured with the thobe laid flat,
// armpit to armpit; chest and hip are the flat widths doubled, so they read as circumference. Applies to the full-length pieces listed below.
export const SIZE_GUIDE_CATEGORIES = ['أثواب', 'فستان تطريز', 'عبايات']
export const SIZE_GUIDE_LENGTH = 150
export const SIZE_GUIDE_SLEEVE = 'من 59 لـ 62'

export const SIZE_GUIDE: { size: string; chestFlat: string; chest: number; hip: number }[] = [
  { size: '36', chestFlat: '44', chest: 88, hip: 110 },
  { size: '38', chestFlat: '46', chest: 92, hip: 112 },
  { size: '40', chestFlat: '48', chest: 96, hip: 114 },
  { size: '42', chestFlat: '50', chest: 100, hip: 120 },
  { size: '44', chestFlat: '54', chest: 108, hip: 126 },
  { size: '46', chestFlat: '57', chest: 114, hip: 128 },
  { size: '48', chestFlat: '62', chest: 124, hip: 134 },
  { size: '50', chestFlat: '67', chest: 134, hip: 148 },
  { size: '52', chestFlat: '72.5', chest: 145, hip: 156 },
]

/** The guide rows for a product's sizes, or none when the guide does not apply to it. */
export function sizeGuideRows(category: string, sizes: string[]) {
  if (!SIZE_GUIDE_CATEGORIES.includes(category)) return []
  const wanted = new Set(sizes.map((s) => s.trim()))
  return SIZE_GUIDE.filter((row) => wanted.has(row.size))
}
