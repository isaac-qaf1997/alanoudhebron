// Meta (Facebook/Instagram) pixel "متجر العنود - الموقع", connected to ad account "العنود للزي شرعي".
// Only shopping events with product ids and prices are sent; never names, phones or addresses.
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || '992647523566769'

// Fire only on the live store, never on previews, local tests or the dashboard.
// NEXT_PUBLIC_META_PIXEL_HOSTS (comma separated) replaces the list, e.g. for a new domain.
const LIVE_HOSTS = (process.env.NEXT_PUBLIC_META_PIXEL_HOSTS || 'alanoudhebron.vercel.app,project-mohamd5.vercel.app,alanoudhebron.ps,www.alanoudhebron.ps')
  .split(',').map((host) => host.trim()).filter(Boolean)
const PRIVATE_PATHS = ['/admin', '/orders', '/inventory', '/shipping', '/coupons', '/ads', '/users', '/delivery-sheet', '/staff', '/login', '/setup', '/api']

export function pixelAllowed(pathname = typeof window === 'undefined' ? '' : window.location.pathname) {
  if (typeof window === 'undefined') return false
  if (!LIVE_HOSTS.includes(window.location.hostname)) return false
  return !PRIVATE_PATHS.some((path) => pathname === path || pathname.startsWith(path + '/'))
}

type Fbq = (...args: unknown[]) => void

export function trackPixel(event: 'PageView' | 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase', params?: Record<string, unknown>, eventId?: string) {
  if (!pixelAllowed()) return
  const fbq = (window as unknown as { fbq?: Fbq }).fbq
  if (!fbq) return
  if (eventId) fbq('track', event, params ?? {}, { eventID: eventId })
  else if (params) fbq('track', event, params)
  else fbq('track', event)
}
