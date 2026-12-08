// Builds the "package contents" text the courier sees, e.g.
// "شال مخمل – أحمر – عدد 5، ثوب تطريز – أسود – مقاس L – عدد 1".
export type ContentsLine = { name: string; color?: string | null; size?: string | null; quantity: number }

export function describeLine(line: ContentsLine) {
  const parts = [line.name.trim()]
  if (line.color?.trim()) parts.push(line.color.trim())
  if (line.size?.trim()) parts.push(`مقاس ${line.size.trim()}`)
  parts.push(`عدد ${line.quantity}`)
  return parts.join(' – ')
}

export function buildPackageContents(items: ContentsLine[], exchanges: ContentsLine[] = []) {
  const parts = items.filter((i) => i.name && i.quantity > 0).map(describeLine)
  const swaps = exchanges.filter((i) => i.name && i.quantity > 0).map(describeLine)
  if (swaps.length) parts.push(`تبديل: ${swaps.join('، ')}`)
  return parts.join('، ')
}

// Notes written automatically by the store checkout are for us, not for the courier.
const INTERNAL_NOTES = new Set(['طلب من المتجر الإلكتروني'])

/** Contents first, then the delivery note typed by the team (e.g. "تستلم الساعة 12"). */
export function courierDescription(contents: string, notes: string | null | undefined, max = 480) {
  const note = notes?.trim() && !INTERNAL_NOTES.has(notes.trim()) ? notes.trim() : ''
  const text = [contents || 'ملابس', note ? `ملاحظة: ${note}` : ''].filter(Boolean).join(' | ')
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}
