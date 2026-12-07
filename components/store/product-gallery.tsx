'use client'

import { useState } from 'react'
import Image from 'next/image'

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0)
  const current = images[active]
  return (
    <div className="min-w-0 space-y-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-gold/20 bg-ink-3">
        {current
          ? <Image key={current} src={current} alt={name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          : <div className="flex h-full items-center justify-center text-sand">صورة المنتج قريباً</div>}
      </div>
      {images.length > 1 ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="صور المنتج">
          {images.slice(0, 10).map((url, index) => (
            <button key={url} type="button" onClick={() => setActive(index)} aria-label={`عرض الصورة ${index + 1}`} aria-pressed={active === index} className={`relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border transition sm:w-24 ${active === index ? 'border-gold' : 'border-gold/15 opacity-70 hover:opacity-100'}`}>
              <Image src={url} alt="" fill sizes="96px" loading="lazy" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
