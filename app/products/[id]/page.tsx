import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Banknote, RefreshCw, Truck } from 'lucide-react'
import { getStoreProducts } from '@/lib/queries'
import { cloudinaryImageUrl } from '@/lib/images'
import { categoryLabel } from '@/lib/categories'
import AddToCart from '@/components/store/add-to-cart'
import { ProductGallery } from '@/components/store/product-gallery'
import { StoreHeader } from '@/components/store/store-header'
import { StoreFooter } from '@/components/store/store-footer'
import { SITE_URL, whatsAppLink } from '@/lib/constants'

const details = [
  { icon: Truck, title: 'التوصيل', text: 'نوصل لكل مناطق فلسطين خلال 2–5 أيام عمل. الضفة 20 ₪، القدس 30 ₪، مناطق 67 بـ 50 ₪، والداخل 70 ₪.' },
  { icon: Banknote, title: 'الدفع', text: 'الدفع نقداً عند الاستلام، ويمكنكِ فحص الطرد أمام المندوب قبل الدفع.' },
  { icon: RefreshCw, title: 'التبديل والإرجاع', text: 'يُقدَّم طلب التبديل أو الإرجاع خلال 24 ساعة من الاستلام عبر واتساب، حسب سياسة المتجر.' },
]

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const productId = Number(id)
  if (!Number.isInteger(productId) || productId <= 0) notFound()
  const [product] = await getStoreProducts(productId)
  if (!product) notFound()
  const inStock = product.colors.filter((variant) => variant.sizes.length
    ? variant.sizes.some((size) => size.stock === null || size.stock > 0)
    : variant.stock === null || variant.stock > 0)
  if (!inStock.length) notFound()
  const images = [
    product.imageUrl,
    ...(product.galleryUrls ?? []),
    ...inStock.flatMap((variant) => [variant.imageUrl, ...(variant.galleryUrls ?? [])]),
  ]
    .filter((url): url is string => Boolean(url))
    .map((url) => cloudinaryImageUrl(url, 1200))
    .filter((url, index, all): url is string => Boolean(url) && all.indexOf(url) === index)
  const whatsAppOrder = whatsAppLink(`مرحباً، بدي أطلب:\n${product.name}\nالسعر: ${product.price.toFixed(2)} ₪\nاللون والمقاس: \n${SITE_URL}/products/${product.id}`)
  const label = categoryLabel(product.category)

  return (
    <main dir="rtl" className="min-h-dvh bg-ink text-ivory">
      <StoreHeader active={label} />
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-6">
        <nav aria-label="مسار التصفح" className="text-xs text-sand">
          <Link href="/shop" className="hover:text-gold-light">الرئيسية</Link>
          <span className="mx-2 text-gold/50">/</span>
          <Link href={`/shop?category=${encodeURIComponent(product.category)}#products`} className="hover:text-gold-light">{label}</Link>
          <span className="mx-2 text-gold/50">/</span>
          <span className="text-ivory">{product.name}</span>
        </nav>

        <section className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:gap-14">
          <ProductGallery images={images} name={product.name} />

          <div className="min-w-0 lg:sticky lg:top-32 lg:self-start">
            <p className="text-[11px] font-semibold tracking-[.28em] text-gold">{label}</p>
            <h1 className="mt-3 font-display text-4xl leading-tight text-ivory sm:text-5xl">{product.name}</h1>
            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <p className="text-2xl font-bold text-gold-light">{product.price.toFixed(2)} ₪</p>
              {product.compareAtPrice && product.compareAtPrice > product.price ? (
                <>
                  <p className="text-lg text-sand line-through decoration-red-400/80">{product.compareAtPrice.toFixed(2)} ₪</p>
                  <span className="rounded-full bg-red-600/90 px-2.5 py-1 text-xs font-bold text-white">خصم {Math.round((1 - product.price / product.compareAtPrice) * 100)}%</span>
                </>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-sand">السعر لا يشمل رسوم التوصيل.</p>
            {product.description ? <p className="mt-5 whitespace-pre-line text-sm leading-8 text-ivory/85">{product.description}</p> : null}
            <div className="my-7 h-px bg-gradient-to-l from-transparent via-gold/40 to-transparent" />

            <AddToCart modelId={product.id} colors={inStock.map((variant) => ({ color: variant.color, stock: variant.stock, imageUrl: cloudinaryImageUrl(variant.imageUrl, 900), galleryUrls: (variant.galleryUrls ?? []).map((url) => cloudinaryImageUrl(url, 900)).filter((url): url is string => Boolean(url)), sizes: variant.sizes.map((size) => ({ size: size.size, stock: size.stock })), sharedSizeStock: variant.sharedSizeStock }))} />
            <a href={whatsAppOrder} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-12 w-full items-center justify-center rounded-full border border-gold/40 px-6 text-sm font-semibold text-gold-light transition hover:border-gold hover:bg-gold/10">اطلبي عبر واتساب</a>

            <div className="mt-8 divide-y divide-gold/15 rounded-2xl border border-gold/15 bg-ink-2">
              {details.map(({ icon: Icon, title, text }, index) => (
                <details key={title} className="group px-5" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-center gap-3 py-4 text-sm font-semibold text-ivory [&::-webkit-details-marker]:hidden">
                    <Icon className="size-4 text-gold" strokeWidth={1.7} />
                    <span className="flex-1">{title}</span>
                    <span aria-hidden="true" className="text-gold transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-4 text-sm leading-7 text-sand">{text}</p>
                </details>
              ))}
            </div>
            <p className="mt-5 text-xs leading-6 text-sand">لأي سؤال عن القماش أو المقاس، <a href={whatsAppLink()} target="_blank" rel="noopener noreferrer" className="text-gold-light underline underline-offset-4">راسلينا على واتساب</a>.</p>
          </div>
        </section>
      </div>
      <StoreFooter />
    </main>
  )
}
