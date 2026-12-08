import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/constants'
import { getStoreProducts, isVariantInStock } from '@/lib/queries'

export const dynamic = 'force-dynamic'

// Every published, in-stock product, plus the main store pages, so Google can find them.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getStoreProducts().catch(() => [])
  const now = new Date()
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/policies`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    ...products
      .filter((product) => product.colors.some(isVariantInStock))
      .map((product) => ({
        url: `${SITE_URL}/products/${product.id}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
        images: product.imageUrl ? [product.imageUrl] : undefined,
      })),
  ]
}
