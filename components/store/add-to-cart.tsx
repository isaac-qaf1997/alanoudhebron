'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { notifyCartChange } from '@/components/store/store-header'
import { trackPixel } from '@/lib/meta-pixel'
import { PRELOAD_IMAGES_EVENT, SHOW_IMAGE_EVENT } from '@/components/store/product-gallery'

const KEY = 'alanoud-cart-v1'
type SizeVariant = { size: string; stock: number | null }
type ColorVariant = { color: string; stock: number | null; soldOut?: boolean; imageUrl: string | null; galleryUrls: string[]; sizes: SizeVariant[]; sharedSizeStock?: boolean }
type CartLine = { modelId: number; color: string; size?: string; quantity: number }

export default function AddToCart({ modelId, colors, name, price, sizeGuide }: { modelId: number; colors: ColorVariant[]; name?: string; price?: number; sizeGuide?: ReactNode }) {
  const [color, setColor] = useState(colors.find((variant) => !variant.soldOut)?.color || colors[0]?.color || '')
  const [selectedSizes, setSelectedSizes] = useState<Record<string, number>>({})
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  // A bar pinned to the bottom of the phone screen while the real button is out of sight.
  const [barVisible, setBarVisible] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const target = buttonRef.current
    if (!target || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setBarVisible(!entry.isIntersecting))
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  const selected = colors.find((variant) => variant.color === color)
  const colourPhotos = selected ? [selected.imageUrl, ...(selected.galleryUrls ?? [])].filter((url): url is string => Boolean(url)) : []
  const colourPhotosKey = colourPhotos.join('|')
  useEffect(() => {
    // Let the page finish loading first, then fetch this colour's big photos so a tap shows them at once.
    const urls = colourPhotosKey ? colourPhotosKey.split('|') : []
    const timer = window.setTimeout(() => window.dispatchEvent(new CustomEvent(PRELOAD_IMAGES_EVENT, { detail: { urls } })), 800)
    return () => window.clearTimeout(timer)
  }, [colourPhotosKey])
  const sizeVariants = selected?.sizes ?? []
  const availableSizes = sizeVariants.filter((variant) => variant.stock === null || variant.stock > 0)
  const trackedStock = selected?.stock
  const stock = trackedStock == null ? 500 : trackedStock
  const chosenCount = Object.keys(selectedSizes).length
  // A sold-out colour can still be picked to see its photos, but it cannot be added to the cart.
  const soldOut = Boolean(selected?.soldOut)
  const readyToAdd = Boolean(selected) && !soldOut && (sizeVariants.length > 0 ? chosenCount > 0 : quantity >= 1 && quantity <= Math.min(20, stock))

  function toggleSize(size: string) {
    setSelectedSizes((current) => {
      const next = { ...current }
      if (size in next) delete next[size]
      else next[size] = 1
      return next
    })
    setMessage('')
  }

  function add() {
    if (!selected || soldOut) return
    const additions: CartLine[] = sizeVariants.length
      ? Object.entries(selectedSizes).map(([size, amount]) => ({ modelId, color, size, quantity: amount }))
      : [{ modelId, color, quantity }]

    if (additions.reduce((sum, line) => sum + line.quantity, 0) > 50) {
      setMessage('الحد الأقصى للطلب 50 قطعة. قلّلي الكميات قبل الإضافة.')
      return
    }
    if (!additions.length || additions.some((line) => {
      const variant = sizeVariants.find((entry) => entry.size === line.size)
      const available = sizeVariants.length ? (variant?.stock ?? 500) : stock
      return line.quantity < 1 || line.quantity > Math.min(20, available)
    })) return

    let items: CartLine[] = []
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]')
      if (Array.isArray(saved)) items = saved
    } catch {
      items = []
    }

    // Sizes chosen from the product's size list all draw on the colour's single stock count.
    if (selected.sharedSizeStock && trackedStock != null) {
      const inCart = items
        .filter((entry) => entry.modelId === modelId && entry.color === color)
        .reduce((sum, entry) => sum + (Number(entry.quantity) || 0), 0)
      const adding = additions.reduce((sum, line) => sum + line.quantity, 0)
      if (inCart + adding > trackedStock) {
        setMessage(`المتوفر من اللون ${color}: ${trackedStock} قطعة${inCart ? ` (منها ${inCart} في سلتكِ)` : ''}. قلّلي الكمية.`)
        return
      }
    }

    for (const line of additions) {
      const found = items.find((entry) =>
        entry.modelId === modelId && entry.color === color && (entry.size || '') === (line.size || ''),
      )
      const variant = sizeVariants.find((entry) => entry.size === line.size)
      const available = sizeVariants.length ? (variant?.stock ?? 500) : stock
      if (found) found.quantity = Math.min(20, available, found.quantity + line.quantity)
      else items.push({ ...line, quantity: Math.min(20, available, line.quantity) })
    }

    localStorage.setItem(KEY, JSON.stringify(items))
    notifyCartChange()
    const addedQty = additions.reduce((sum, line) => sum + line.quantity, 0)
    trackPixel('AddToCart', { content_ids: [String(modelId)], content_type: 'product', content_name: name, num_items: addedQty, value: (price ?? 0) * addedQty, currency: 'ILS' })
    setMessage(addedQty > 1 ? `تمت إضافة ${addedQty} قطع إلى السلة ✓` : 'تمت إضافة القطعة إلى السلة ✓')
    setSelectedSizes({})
    setQuantity(1)
  }

  return (
    <div ref={pickerRef} className="scroll-mt-24 space-y-6 text-ivory">
      <fieldset>
        <legend className="text-sm font-semibold text-ivory">اللون: <span className="font-normal text-sand">{color}</span></legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {colors.map((variant) => (
            <button
              key={variant.color}
              type="button"
              aria-pressed={variant.color === color}
              onClick={() => {
                setColor(variant.color)
                setSelectedSizes({})
                setQuantity(1)
                setMessage('')
              }}
              className={`rounded-full border px-5 py-2.5 text-sm transition ${variant.soldOut ? 'border-dashed' : ''} ${variant.color === color ? 'border-gold bg-gold/15 text-gold-light' : variant.soldOut ? 'border-gold/20 text-sand/60 hover:border-gold/40' : 'border-gold/25 text-sand hover:border-gold/60 hover:text-ivory'}`}
            >
              {variant.color}
              {variant.soldOut ? <span className="ms-1.5 text-xs text-red-300/90">(خلص)</span> : null}
            </button>
          ))}
        </div>
      </fieldset>

      {selected && (selected.imageUrl || selected.galleryUrls.length) ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-ivory">صور لون {selected.color}</p>
          <div className="flex flex-wrap gap-2">
            {colourPhotos.map((url, index) => (
              <button key={url + index} type="button" onClick={() => window.dispatchEvent(new CustomEvent(SHOW_IMAGE_EVENT, { detail: { url } }))} aria-label={`كبّري صورة لون ${selected.color} رقم ${index + 1}`} className="overflow-hidden rounded-xl border border-gold/30 transition hover:border-gold focus-visible:border-gold">
                <img src={url.replace(',w_900,', ',w_240,')} alt={`لون ${selected.color} - صورة ${index + 1}`} loading="lazy" className="size-20 object-cover" />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {soldOut ? (
        <p role="status" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">هاد اللون خلص حالياً، اختاري لون تاني من الألوان المتوفرة.</p>
      ) : sizeVariants.length > 0 ? (
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-ivory">المقاس <span className="font-normal text-sand">(يمكنكِ اختيار أكثر من مقاس)</span></legend>
          <div className="flex flex-wrap gap-2">
            {availableSizes.map((variant) => {
              const active = variant.size in selectedSizes
              return (
                <button
                  key={variant.size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSize(variant.size)}
                  className={`min-w-14 rounded-xl border px-4 py-3 text-sm font-semibold transition ${active ? 'border-gold bg-gold text-ink' : 'border-gold/25 text-ivory hover:border-gold/60'}`}
                >
                  {variant.size}
                </button>
              )
            })}
          </div>
          {sizeGuide}
          {chosenCount > 0 ? (
            <div className="space-y-2">
              {Object.entries(selectedSizes).map(([size, amount]) => {
                const variant = sizeVariants.find((entry) => entry.size === size)
                const max = Math.min(20, variant?.stock ?? 500)
                return (
                  <div key={size} className="flex items-center justify-between gap-3 rounded-xl border border-gold/20 bg-ink-2 p-3">
                    <span className="text-sm font-semibold">مقاس {size}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-sand">الكمية</span>
                      <input
                        aria-label={`كمية مقاس ${size}`}
                        type="number"
                        min={1}
                        max={max}
                        value={amount}
                        onChange={(event) => {
                          const next = Math.max(1, Math.min(max, Number(event.target.value) || 1))
                          setSelectedSizes((current) => ({ ...current, [size]: next }))
                        }}
                        className="w-20 rounded-lg border border-gold/25 bg-ink p-2 text-center text-ivory"
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-xs text-sand">اضغطي على المقاسات المطلوبة، وبعدها حددي كمية كل مقاس.</p>
          )}
        </fieldset>
      ) : (
        <label className="block text-sm font-semibold text-ivory">
          الكمية
          <input
            type="number"
            min={1}
            max={Math.min(20, stock)}
            value={quantity}
            onChange={(event) => setQuantity(Math.max(1, Math.min(20, stock, Number(event.target.value) || 1)))}
            className="mt-2 w-28 rounded-xl border border-gold/25 bg-ink-2 p-3 text-ivory"
          />
        </label>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={add}
        disabled={!selected || soldOut || (sizeVariants.length > 0 ? chosenCount === 0 : quantity < 1 || quantity > Math.min(20, stock))}
        className="h-13 min-h-12 w-full rounded-full bg-gold px-7 font-bold text-ink transition hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-40"
      >
        {soldOut ? 'هاد اللون خلص' : 'أضيفي إلى السلة'}
      </button>
      {message && (
        <p role="status" className="text-sm text-gold-light">
          {message} · <Link className="underline" href="/cart">عرض السلة</Link>
        </p>
      )}
      {barVisible && !soldOut ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/25 bg-ink/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur sm:hidden">
          <div className="flex items-center gap-3">
            {price != null ? <p className="shrink-0 text-base font-bold text-gold-light">{price.toFixed(0)} ₪</p> : null}
            <button
              type="button"
              onClick={() => readyToAdd ? add() : pickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="h-12 flex-1 rounded-full bg-gold text-sm font-bold text-ink"
            >
              {readyToAdd ? 'أضيفي إلى السلة' : sizeVariants.length ? 'اختاري اللون والمقاس' : 'اختاري اللون'}
            </button>
          </div>
          {message ? <p role="status" className="mt-2 text-center text-xs text-gold-light">{message} · <Link className="underline" href="/cart">عرض السلة</Link></p> : null}
        </div>
      ) : null}
    </div>
  )
}
