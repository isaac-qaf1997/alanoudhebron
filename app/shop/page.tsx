import Link from 'next/link'
import { Banknote, MessageCircle, RefreshCw, Truck } from 'lucide-react'
import { getStoreProducts } from '@/lib/queries'
import { cloudinaryImageUrl } from '@/lib/images'
import { whatsAppLink } from '@/lib/constants'
import { ProductGrid } from '@/components/store/product-grid'
import { CategoryArches, StorefrontHero } from '@/components/store/storefront-hero'
import { StoreHeader } from '@/components/store/store-header'
import { StoreFooter } from '@/components/store/store-footer'
import { CustomerReviews } from '@/components/store/customer-reviews'
import { SectionHeading, TatreezEmblem } from '@/components/store/tatreez'

export const metadata = {
  title: 'العنود للزي الشرعي | الخليل',
  description: 'العنود للزي الشرعي من الخليل — أثواب فلسطينية مطرزة وعبايات وفساتين وشالات تطريز، مع الدفع عند الاستلام.',
}

const promises = [
  { icon: Banknote, title: 'الدفع عند الاستلام', text: 'افحصي طردكِ قبل الدفع' },
  { icon: Truck, title: 'توصيل لكل فلسطين', text: 'خلال 2–5 أيام عمل' },
  { icon: RefreshCw, title: 'تبديل خلال 24 ساعة', text: 'حسب سياسة المتجر' },
  { icon: MessageCircle, title: 'خدمة على واتساب', text: 'نساعدكِ باختيار المقاس' },
]

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = await searchParams
  const category = typeof params.category === 'string' ? params.category : ''
  const products = await getStoreProducts().catch(() => [])
  const available = products.map((product) => {
    const variants = product.colors.filter((color) => color.sizes.length ? color.sizes.some((size) => size.stock === null || size.stock > 0) : color.stock === null || color.stock > 0)
    return { ...product, imageUrl: cloudinaryImageUrl(variants.find((variant) => variant.imageUrl)?.imageUrl || product.imageUrl, 640), variants, stock: variants.reduce((sum, variant) => sum + (variant.sizes.length ? variant.sizes.reduce((n, size) => n + (size.stock ?? 1), 0) : (variant.stock ?? 1)), 0) }
  }).filter((product) => product.stock > 0)

  return (
    <main dir="rtl" className="min-h-dvh bg-ink text-ivory">
      <StoreHeader />
      <StorefrontHero />

      <section aria-label="مزايا الشراء" className="border-y border-gold/15 bg-ink-2">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-5 py-7 sm:px-6 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-center sm:gap-3 sm:text-right">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/30 text-gold"><Icon className="size-5" strokeWidth={1.6} /></span>
              <span><span className="block text-sm font-semibold text-ivory">{title}</span><span className="mt-0.5 block text-xs text-sand">{text}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-16 sm:px-6 sm:pt-20">
        <SectionHeading eyebrow="تسوّقي حسب القسم" title="تشكيلات العنود" />
        <CategoryArches />
      </section>

      <section id="products" className="mx-auto max-w-7xl scroll-mt-28 px-5 pt-16 sm:px-6 sm:pt-20">
        <SectionHeading eyebrow="وصل حديثاً" title="أحدث القطع" subtitle="اختاري القطعة، ثم اللون والمقاس، واطلبيها من المتجر أو عبر واتساب." />
        <ProductGrid key={category} products={available.map(({ id, name, category, price, compareAtPrice, imageUrl, variants }) => ({ id, name, category, price, compareAtPrice, imageUrl, variants: variants.map((variant) => ({ color: variant.color })) }))} initialCategory={category} />
      </section>

      <CustomerReviews />

      <section className="mx-auto mt-20 max-w-7xl px-5 sm:px-6">
        <div className="relative overflow-hidden rounded-[28px] border border-gold/20 bg-ink-2 px-6 py-12 sm:px-12 sm:py-16">
          <TatreezEmblem className="pointer-events-none absolute -left-10 -top-10 size-64 text-gold opacity-[.08] sm:size-80" />
          <TatreezEmblem className="pointer-events-none absolute -bottom-16 -right-12 size-56 text-gold opacity-[.05]" />
          <div className="relative mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold tracking-[.28em] text-gold">حكايتنا</p>
            <h2 className="mt-3 font-display text-3xl leading-snug text-ivory sm:text-4xl">من الخليل، غرزةً بعد غرزة</h2>
            <p className="mt-5 text-[15px] leading-8 text-sand">التطريز الفلسطيني ليس زينةً فقط؛ هو ذاكرة وهوية تنتقل من جيل إلى جيل. في العنود نختار أثوابنا وعباياتنا لتحمل هذه الروح بقصّات تناسب يومكِ ومناسباتكِ، مع اهتمام بجودة القماش ودقة التفاصيل.</p>
            <Link href="/policies" className="mt-7 inline-block text-sm text-gold-light underline underline-offset-8 hover:text-gold">تعرّفي على سياسة التبديل والتوصيل</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-5 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 rounded-[28px] bg-gold px-6 py-10 text-center text-ink sm:flex-row sm:px-12 sm:text-right">
          <div>
            <h2 className="font-display text-3xl">تفضّلين الطلب عبر واتساب؟</h2>
            <p className="mt-2 text-sm leading-7 text-ink/75">أرسلي لنا صورة القطعة أو اسمها، ونساعدكِ باختيار اللون والمقاس ونثبّت طلبكِ.</p>
          </div>
          <a href={whatsAppLink('مرحباً، بدي أطلب من العنود')} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-ink px-9 text-sm font-bold text-gold-light transition hover:bg-ink-3">راسلينا الآن</a>
        </div>
      </section>

      <StoreFooter />
    </main>
  )
}
