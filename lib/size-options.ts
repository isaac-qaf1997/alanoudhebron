// "Size options" are a product-level list of sizes the customer can choose from
// (e.g. 38–58) when stock is counted per colour, not per size. A colour that has
// its own size rows (model_sizes) keeps the per-size stock behaviour and ignores
// the product-level list.

export const MAX_SIZE_OPTIONS = 30

const sizeKey = (value: string) => value.normalize('NFKC').trim().toLowerCase()

/**
 * Parse what the owner types into a clean list. Accepts ranges and lists, mixed:
 * "38-58" → 38, 40 … 58 (even sizes step by 2), "1-6" → 1 … 6, "S, M, L", "ون سايز".
 */
export function parseSizeOptions(input: string): string[] {
  const parts = String(input ?? '')
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .split(/[,،;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
  const result: string[] = []
  for (const part of parts) {
    const range = part.match(/^(\d{1,3})\s*(?:-|–|—|إلى|الى|لـ|ل)\s*(\d{1,3})$/)
    if (range) {
      const from = Number(range[1])
      const to = Number(range[2])
      const step = from % 2 === 0 && to % 2 === 0 ? 2 : 1
      const [low, high] = from <= to ? [from, to] : [to, from]
      if ((high - low) / step + 1 > MAX_SIZE_OPTIONS) throw new Error(`عدد المقاسات كبير جداً. الحد الأقصى ${MAX_SIZE_OPTIONS} مقاساً.`)
      for (let size = low; size <= high; size += step) result.push(String(size))
    } else {
      result.push(part.slice(0, 40))
    }
  }
  const seen = new Set<string>()
  const unique = result.filter((size) => {
    const key = sizeKey(size)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (unique.length > MAX_SIZE_OPTIONS) throw new Error(`عدد المقاسات كبير جداً. الحد الأقصى ${MAX_SIZE_OPTIONS} مقاساً.`)
  return unique
}

/** Normalise a stored or submitted list (drops blanks and duplicates, caps the length). */
export function cleanSizeOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const list: string[] = []
  for (const raw of value) {
    if (typeof raw !== 'string') continue
    const size = raw.trim().slice(0, 40)
    const key = sizeKey(size)
    if (!key || seen.has(key)) continue
    seen.add(key)
    list.push(size)
    if (list.length >= MAX_SIZE_OPTIONS) break
  }
  return list
}

/** Short text for the dashboard field: "38-58" when the list is an even/odd run, otherwise "S، M، L". */
export function formatSizeOptions(options: string[]): string {
  if (options.length > 2 && options.every((size) => /^\d{1,3}$/.test(size))) {
    const numbers = options.map(Number)
    const step = numbers[1] - numbers[0]
    if ((step === 1 || step === 2) && numbers.every((n, i) => i === 0 || n - numbers[i - 1] === step)) {
      const evenRun = step === 2 && numbers[0] % 2 === 0
      if (step === 1 || evenRun) return `${numbers[0]}-${numbers[numbers.length - 1]}`
    }
  }
  return options.join('، ')
}

/** True when a chosen size is one of the product's size options. */
export function isSizeOption(options: string[], size: string | null | undefined): boolean {
  return Boolean(size) && options.includes(size!)
}
