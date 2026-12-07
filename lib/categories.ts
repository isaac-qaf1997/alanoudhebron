export const PRODUCT_CATEGORIES = ['أثواب', 'فستان تطريز', 'أثواب بناتي', 'عبايات', 'شالات تطريز', 'جاكيت تطريز', 'تشكيلات أخرى'] as const
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]
export function isProductCategory(value: unknown): value is ProductCategory {
  return typeof value === 'string' && (PRODUCT_CATEGORIES as readonly string[]).includes(value)
}

/** Customer-facing names. Stored values stay unchanged so existing products keep their category. */
export const CATEGORY_LABELS: Record<string, string> = {
  'أثواب': 'ثوب تطريز',
  'أثواب بناتي': 'ثوب بناتي',
}
export function categoryLabel(value: string) {
  return CATEGORY_LABELS[value] ?? value
}
