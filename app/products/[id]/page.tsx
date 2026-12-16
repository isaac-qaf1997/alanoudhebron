import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Banknote, RefreshCw, Truck } from 'lucide-react'
import { getStoreProducts, isVariantInStock } from '@/lib/queries'
import { cloudinaryImageUrl } from '@/lib/images'
import { categoryLabel } from '@/lib/categories'
import AddToCart from '@/components/store/add-to-cart'
import { SizeGuide } from '@/components/store/size-guide'
import { sizeGuideRows } from '@/lib/size-guide'
import { ProductGallery } from '@/components/store/product-gallery'
import { StoreHeader } from '@/components/store/store-header'
import { StoreFooter } from '@/components/store/store-footer'
import { SITE_URL, whatsAppLink } from '@/lib/constants'
import { PixelViewContent } from '@/components/store/meta-pixel'

const details = [
  { icon: Truck, title: 'التوصيل', text: 'نوصل لكل مناطق فلسطين خلال 2–5 أيام عمل. الضفة 20 ₪، القدس 30 ₪، مناطق 67 بـ 50 ₪، والداخل 70 ₪.' },
  { icon: Banknote, title: 'الدفع', text: 'الدفع نقداً عند الاستلام، ويمكنكِ فحص الطرد أمام المندوب قبل الدفع.' },
  { icon: RefreshCw, title: 'التبديل والإرجاع', text: 'يُقدَّم طلب التبديل أو الإرجاع خلال 24 ساعة من الاستلام عبر واتساب، حسب سياسة المتجر.' },
]

// Shared by generateMetadata and the page so one request runs the query once.
const getProduct = cache(async (id: string) => {
  const productId = Number(id)
  if (!Number.isInteger(productId) || productId <= 0) return null
  const [product] = await getStoreProducts(productId)
  return product ?? null
})

function summary(description: string | null, fallback: string) {
  const firstLine = description?.split('\n').map((line) => line.trim()).find(Boolean)
  return (firstLine || fallback).slice(0, 160)
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) return {}
  const title = `${product.name} | العنود للزي الشرعي`
  const description = summary(product.description, `${product.name} من متجر العنود للزي الشرعي في الخليل، بسعر ${product.price.toFixed(2)} ₪ مع الدفع عند الاستلام.`)
  const image = cloudinaryImageUrl(product.imageUrl ?? product.colors.find((variant) => variant.imageUrl)?.imageUrl, 1200)
  const url = `/products/${product.id}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', locale: 'ar_PS', siteName: 'العنود للزي الشرعي', images: image ? [{ url: image, alt: product.name }] : undefined },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : undefined },
  }
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) notFound()
  const inStock = product.colors.filter(isVariantInStock)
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
  // Structured data so Google can show the product with its price and availability.
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: summary(product.description, product.name),
    image: images.slice(0, 6),
    category: label,
    brand: { '@type': 'Brand', name: 'العنود للزي الشرعي' },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${product.id}`,
      priceCurrency: 'ILS',
      price: product.price.toFixed(2),
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  }

  return (
    <main dir="rtl" className="min-h-dvh bg-ink pb-24 text-ivory sm:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c') }} />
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

            <PixelViewContent id={product.id} name={product.name} price={product.price} category={label} />
            <AddToCart modelId={product.id} name={product.name} price={product.price} sizeGuide={<SizeGuide rows={sizeGuideRows(product.category, product.colors.flatMap((variant) => variant.sizes.map((size) => size.size)))} />} colors={[...inStock, ...product.colors.filter((variant) => !isVariantInStock(variant))].map((variant) => ({ color: variant.color, stock: variant.stock, soldOut: !isVariantInStock(variant), imageUrl: cloudinaryImageUrl(variant.imageUrl, 900), galleryUrls: (variant.galleryUrls ?? []).map((url) => cloudinaryImageUrl(url, 900)).filter((url): url is string => Boolean(url)), sizes: variant.sizes.map((size) => ({ size: size.size, stock: size.stock })), sharedSizeStock: variant.sharedSizeStock }))} />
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
