import Link from 'next/link'
import { STORE_ADDRESS, STORE_MAP_URL, STORE_PHONE_DISPLAY, STORE_WHATSAPP_NUMBER, whatsAppLink } from '@/lib/constants'
import { STORE_NAV } from '@/lib/store-nav'
import { TatreezBand } from '@/components/store/tatreez'

const social = [
  { href: 'https://www.instagram.com/alanoudhebron/', label: 'إنستغرام' },
  { href: 'https://www.facebook.com/Alanoudhebron/', label: 'فيسبوك' },
  { href: whatsAppLink(), label: 'واتساب' },
]

export function StoreFooter() {
  return (
    <footer className="mt-16 bg-ink-2 text-sand">
      <TatreezBand className="text-gold/60" id="footer-band" />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-5 py-12 sm:px-6 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <p className="font-display text-3xl text-gold-light">العنود</p>
          <p className="mt-1 text-xs tracking-[.2em] text-sand">للزي الشرعي · الخليل</p>
          <p className="mt-5 text-sm leading-7">أثواب مطرزة وعبايات بلمسة من تراث الخليل، مختارة بعناية لتليق بكِ في كل مناسبة.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ivory">التشكيلة</p>
          <ul className="mt-4 space-y-3 text-sm">
            {STORE_NAV.map((item) => <li key={item.href}><Link href={item.href} className="transition hover:text-gold-light">{item.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-ivory">المساعدة</p>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link href="/policies" className="transition hover:text-gold-light">سياسة التبديل والإرجاع</Link></li>
            <li><Link href="/policies" className="transition hover:text-gold-light">رسوم ومدة التوصيل</Link></li>
            <li><Link href="/policies#privacy" className="transition hover:text-gold-light">سياسة الخصوصية</Link></li>
            <li><Link href="/cart" className="transition hover:text-gold-light">سلة التسوق</Link></li>
          </ul>
        </div>
        <div className="col-span-2 lg:col-span-1">
          <p className="text-sm font-semibold text-ivory">تواصلي معنا</p>
          <address className="mt-4 space-y-2 text-sm not-italic leading-7">
            <p>📍 {STORE_ADDRESS} · <a href={STORE_MAP_URL} target="_blank" rel="noopener noreferrer" className="text-gold-light underline underline-offset-4">افتحي على الخريطة</a></p>
            <p>📞 <a href={`tel:+${STORE_WHATSAPP_NUMBER}`} dir="ltr" className="text-gold-light underline underline-offset-4">{STORE_PHONE_DISPLAY}</a></p>
          </address>
          <p className="mt-3 text-sm leading-7">لأي سؤال عن المقاس أو اللون أو القماش، نرد عليكِ على واتساب.</p>
          <a href={whatsAppLink('مرحباً، عندي استفسار عن منتجاتكم')} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-gold px-6 text-sm font-bold text-ink transition hover:bg-gold-light">راسلينا على واتساب</a>
          <ul className="mt-5 flex flex-wrap gap-2 text-xs">
            {social.map((item) => <li key={item.label}><a href={item.href} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full border border-gold/30 px-4 py-2 transition hover:border-gold hover:text-gold-light">{item.label}</a></li>)}
          </ul>
        </div>
      </div>
      <div className="border-t border-gold/10">
        <p className="mx-auto max-w-7xl px-5 py-5 text-center text-xs text-sand/70 sm:px-6">© العنود للزي الشرعي — الخليل، فلسطين</p>
      </div>
    </footer>
  )
}
