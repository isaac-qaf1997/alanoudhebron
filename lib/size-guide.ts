// Size guide for adult pieces (أثواب، فساتين، عبايات، جاكيت).
// `chest` is the body's chest circumference in cm; the flat width of the piece is half of it.
// Keep these numbers to the store's own measured pieces: an empty list hides the guide.
export type SizeRow = { size: string; letter?: string; chest: number }

export const ADULT_SIZE_CHART: SizeRow[] = []

export function sizeChartFor(sizes: string[]): SizeRow[] {
  if (!ADULT_SIZE_CHART.length || !sizes.length) return []
  const known = new Set(ADULT_SIZE_CHART.map((row) => row.size))
  // Only for products whose sizes are all on the adult chart (girls' sizes 2, 4, 12… are not).
  return sizes.every((size) => known.has(size)) ? ADULT_SIZE_CHART : []
}
