'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { META_PIXEL_ID, pixelAllowed, trackPixel } from '@/lib/meta-pixel'

type FbqStub = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push: unknown }

/** Loads Meta's standard pixel script on store pages and records a PageView on every page change. */
export function MetaPixel() {
  const pathname = usePathname()
  const started = useRef(false)

  useEffect(() => {
    if (!pixelAllowed(pathname)) return
    const w = window as unknown as { fbq?: FbqStub; _fbq?: FbqStub }
    if (!started.current && !w.fbq) {
      // Meta's official base snippet, written out.
      const fbq = function (...args: unknown[]) {
        if (fbq.callMethod) fbq.callMethod(...args)
        else fbq.queue.push(args)
      } as FbqStub
      fbq.queue = []
      fbq.loaded = true
      fbq.version = '2.0'
      fbq.push = fbq
      w.fbq = fbq
      if (!w._fbq) w._fbq = fbq
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://connect.facebook.net/en_US/fbevents.js'
      document.head.appendChild(script)
      fbq('init', META_PIXEL_ID)
    }
    started.current = true
    trackPixel('PageView')
  }, [pathname])

  return null
}

/** Sends ViewContent once for a product page. */
export function PixelViewContent({ id, name, price, category }: { id: number; name: string; price: number; category: string }) {
  useEffect(() => {
    // Let the base script initialise first on a fresh page load.
    const timer = window.setTimeout(() => trackPixel('ViewContent', {
      content_ids: [String(id)], content_type: 'product', content_name: name, content_category: category, value: price, currency: 'ILS',
    }), 50)
    return () => window.clearTimeout(timer)
  }, [id, name, price, category])
  return null
}
