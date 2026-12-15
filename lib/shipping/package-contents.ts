// Builds the "package contents" text the courier sees, e.g.
// "شال مخمل – أحمر – عدد 5، ثوب تطريز – ذهبي – مقاسات 38×2، 42، 44 – عدد 4".
export type ContentsLine = { name: string; color?: string | null; size?: string | null; quantity: number }

/** One entry per model and colour; its sizes are listed together so a big order stays short. */
function describeGroup(name: string, color: string, lines: ContentsLine[]) {
  const parts = [name]
  if (color) parts.push(color)
  const sizes = new Map<string, number>()
  for (const line of lines) {
    const size = line.size?.trim()
    if (size) sizes.set(size, (sizes.get(size) ?? 0) + line.quantity)
  }
  if (sizes.size) {
    const list = [...sizes].map(([size, qty]) => (qty > 1 ? `${size}×${qty}` : size)).join('، ')
    parts.push(`${sizes.size > 1 ? 'مقاسات' : 'مقاس'} ${list}`)
  }
  parts.push(`عدد ${lines.reduce((sum, line) => sum + line.quantity, 0)}`)
  return parts.join(' – ')
}

function describeAll(lines: ContentsLine[]) {
  const groups = new Map<string, { name: string; color: string; lines: ContentsLine[] }>()
  for (const line of lines) {
    const name = line.name?.trim()
    if (!name || line.quantity <= 0) continue
    const color = line.color?.trim() ?? ''
    const key = `${name}\u0000${color}`
    const group = groups.get(key) ?? { name, color, lines: [] }
    group.lines.push(line)
    groups.set(key, group)
  }
  return [...groups.values()].map((group) => describeGroup(group.name, group.color, group.lines))
}

/** returns are the pieces the courier collects from the customer on an exchange. */
export function buildPackageContents(items: ContentsLine[], exchanges: ContentsLine[] = [], returns: ContentsLine[] = []) {
  const parts = describeAll(items)
  const swaps = describeAll(exchanges)
  if (swaps.length) parts.push(`تبديل: ${swaps.join('، ')}`)
  const collect = describeAll(returns)
  if (collect.length) parts.push(`استلام قطع مرجعة من الزبونة: ${collect.join('، ')}`)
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
