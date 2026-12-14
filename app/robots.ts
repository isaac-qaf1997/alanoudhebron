import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/constants'

// Let search engines crawl the storefront, but keep the staff dashboard, login and
// checkout steps out of search results.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/', '/admin', '/orders', '/inventory', '/coupons', '/ads', '/shipping', '/users',
        '/delivery-sheet', '/staff', '/login', '/setup', '/cart', '/checkout',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
