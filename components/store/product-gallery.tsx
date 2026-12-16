'use client'

import { useEffect, useRef, useState } from 'react'

// Fired by the colour photos (add-to-cart) to show one of them in the big image.
export const SHOW_IMAGE_EVENT = 'alanoud:show-image'
// Fired by add-to-cart with the chosen colour's photos, so the big versions are fetched ahead of a tap.
export const PRELOAD_IMAGES_EVENT = 'alanoud:preload-images'
import Image from 'next/image'
import imageLoader from '@/lib/image-loader'

const MAIN_SIZES = '(max-width: 1024px) 100vw, 50vw'

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [preload, setPreload] = useState<string[]>([])
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const show = (event: Event) => {
      const url = (event as CustomEvent<{ url?: string }>).detail?.url
      if (!url) return
      setPicked(url)
      const rect = box.current?.getBoundingClientRect()
      if (rect && (rect.top < 0 || rect.bottom > window.innerHeight)) box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    const warm = (event: Event) => setPreload((event as CustomEvent<{ urls?: string[] }>).detail?.urls ?? [])
    window.addEventListener(SHOW_IMAGE_EVENT, show)
    window.addEventListener(PRELOAD_IMAGES_EVENT, warm)
    return () => {
      window.removeEventListener(SHOW_IMAGE_EVENT, show)
      window.removeEventListener(PRELOAD_IMAGES_EVENT, warm)
    }
  }, [])
  const current = picked ?? images[active]
  return (
    <div ref={box} className="min-w-0 scroll-mt-24 space-y-3">
      <div
        className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-gold/20 bg-ink-3 bg-cover bg-center"
        // The small thumbnail is already loaded: show it at once while the big photo arrives.
        style={current ? { backgroundImage: `url("${imageLoader({ src: current, width: 240 })}")` } : undefined}
      >
        {/* Same size hints as the big photo, so the browser caches exactly the file a tap will ask for. */}
        {preload.filter((url) => url !== current).map((url) => (
          <Image key={'warm-' + url} src={url} alt="" aria-hidden fill sizes={MAIN_SIZES} loading="lazy" fetchPriority="low" className="pointer-events-none opacity-0" />
        ))}
        {current
          ? <Image key={current} src={current} alt={name} fill priority sizes={MAIN_SIZES} className="object-cover" />
          : <div className="flex h-full items-center justify-center text-sand">صورة المنتج قريباً</div>}
      </div>
      {images.length > 1 ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="صور المنتج">
          {images.slice(0, 10).map((url, index) => (
            <button key={url} type="button" onClick={() => { setActive(index); setPicked(null) }} aria-label={`عرض الصورة ${index + 1}`} aria-pressed={!picked && active === index} className={`relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border transition sm:w-24 ${!picked && active === index ? 'border-gold' : 'border-gold/15 opacity-70 hover:opacity-100'}`}>
              <Image src={url} alt="" fill sizes="96px" loading="lazy" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
