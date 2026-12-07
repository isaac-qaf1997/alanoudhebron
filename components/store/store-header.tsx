'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { whatsAppLink } from '@/lib/constants'
import { STORE_NAV } from '@/lib/store-nav'

export const CART_KEY = 'alanoud-cart-v1'
export const CART_EVENT = 'alanoud-cart-change'
export const BRAND_LOGO = 'https://res.cloudinary.com/genxurzp/image/upload/f_auto,q_auto:good,w_180,c_limit/v1794181046/alanoud/inventory/image_ee910985-ebde-4d84-b448-11a4b3d04e76.webp'


/** Call after changing the saved cart so the header badge updates immediately. */
export function notifyCartChange() {
  window.dispatchEvent(new Event(CART_EVENT))
}

function readCartCount() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
    if (!Array.isArray(saved)) return 0
    return saved.reduce((sum: number, line: { quantity?: unknown }) => sum + (Number.isFinite(Number(line?.quantity)) ? Math.max(0, Number(line.quantity)) : 0), 0)
  } catch {
    return 0
  }
}

export function StoreHeader({ active }: { active?: string }) {
  const [count, setCount] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const update = () => setCount(readCartCount())
    update()
    window.addEventListener('storage', update)
    window.addEventListener(CART_EVENT, update)
    return () => {
      window.removeEventListener('storage', update)
      window.removeEventListener(CART_EVENT, update)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  return (
    <>
      <div className="bg-gold text-[11px] font-semibold text-ink sm:text-xs">
        <p className="mx-auto max-w-7xl px-4 py-2 text-center">الدفع عند الاستلام · توصيل لكل مناطق فلسطين خلال 2–5 أيام</p>
      </div>
      <header className="sticky top-0 z-40 border-b border-gold/20 bg-ink/90 backdrop-blur-xl">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="فتح القائمة" className="grid size-10 place-items-center rounded-full text-ivory transition hover:bg-white/5 lg:hidden"><Menu className="size-5" /></button>
            <Link href="/shop#products" aria-label="البحث عن منتج" className="grid size-10 place-items-center rounded-full text-ivory transition hover:bg-white/5"><Search className="size-5" /></Link>
          </div>
          <Link href="/shop" aria-label="العنود للزي الشرعي — الرئيسية" className="flex items-center gap-3">
            <Image src={BRAND_LOGO} alt="" width={52} height={52} className="size-11 rounded-full object-contain sm:size-12" priority />
            <span className="leading-none">
              <span className="block font-display text-2xl text-gold-light sm:text-[28px]">العنود</span>
              <span className="mt-1 block text-[10px] tracking-[.2em] text-sand">للزي الشرعي · الخليل</span>
            </span>
          </Link>
          <div className="flex items-center justify-end gap-1">
            <Link href="/login" aria-label="حسابي" className="hidden size-10 place-items-center rounded-full text-ivory transition hover:bg-white/5 sm:grid"><UserRound className="size-5" /></Link>
            <Link href="/cart" aria-label={`سلة التسوق${count ? `، ${count} قطعة` : ''}`} className="relative grid size-10 place-items-center rounded-full text-ivory transition hover:bg-white/5">
              <ShoppingBag className="size-5" />
              {count > 0 ? <span className="absolute -left-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold leading-5 text-ink">{count > 99 ? '99+' : count}</span> : null}
            </Link>
          </div>
        </div>
        <nav aria-label="أقسام المتجر" className="hidden border-t border-gold/10 lg:block">
          <ul className="mx-auto flex max-w-7xl items-center justify-center gap-9 px-6 py-3 text-sm">
            <li><Link href="/shop" className={`transition hover:text-gold-light ${!active ? 'text-gold-light' : 'text-sand'}`}>الرئيسية</Link></li>
            {STORE_NAV.map((item) => <li key={item.href}><Link href={item.href} className={`transition hover:text-gold-light ${active === item.label ? 'text-gold-light' : 'text-sand'}`}>{item.label}</Link></li>)}
            <li><Link href="/policies" className="text-sand transition hover:text-gold-light">السياسات</Link></li>
          </ul>
        </nav>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="القائمة">
          <button type="button" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/70" />
          <div className="absolute inset-y-0 right-0 flex w-[82%] max-w-sm flex-col border-l border-gold/20 bg-ink-2 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl text-gold-light">العنود</span>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="إغلاق القائمة" className="grid size-10 place-items-center rounded-full text-ivory hover:bg-white/5"><X className="size-5" /></button>
            </div>
            <nav className="mt-8 flex-1" aria-label="أقسام المتجر">
              <ul className="divide-y divide-gold/10 text-lg">
                <li><Link onClick={() => setMenuOpen(false)} href="/shop" className="block py-4 text-ivory">الرئيسية</Link></li>
                {STORE_NAV.map((item) => <li key={item.href}><Link onClick={() => setMenuOpen(false)} href={item.href} className="block py-4 text-ivory">{item.label}</Link></li>)}
                <li><Link onClick={() => setMenuOpen(false)} href="/policies" className="block py-4 text-ivory">سياسة التبديل والتوصيل</Link></li>
              </ul>
            </nav>
            <a href={whatsAppLink()} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center rounded-full bg-gold text-sm font-bold text-ink">تواصلي معنا عبر واتساب</a>
          </div>
        </div>
      ) : null}
    </>
  )
}
