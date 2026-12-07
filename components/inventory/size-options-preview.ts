import { parseSizeOptions } from '@/lib/size-options'

/** Helper text under the "available sizes" field: shows exactly what the customer will see. */
export function sizeOptionsPreview(value: string): string {
  if (!value.trim()) return 'اتركيها فارغة إذا كان الموديل بدون مقاسات. الكمية تبقى حسب اللون، والزبونة تختار المقاس من هذه القائمة.'
  try {
    const sizes = parseSizeOptions(value)
    return sizes.length ? `ستظهر للزبونة: ${sizes.join('، ')}` : 'لم يتم التعرف على أي مقاس.'
  } catch (error) {
    return error instanceof Error ? error.message : 'قائمة المقاسات غير صالحة'
  }
}
