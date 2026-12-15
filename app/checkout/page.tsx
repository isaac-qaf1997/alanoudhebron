import CheckoutForm from '@/components/store/checkout-form'
import { StoreHeader } from '@/components/store/store-header'
import { StoreFooter } from '@/components/store/store-footer'
import { getStoreProducts } from '@/lib/queries'
import { cloudinaryImageUrl } from '@/lib/images'

export const metadata = { title: 'إتمام الطلب | العنود' }

export default async function CheckoutPage() {
  const products = await getStoreProducts()
  const available = products.map((product) => ({
    id: product.id,
    name: product.name,
    price: product.price,
    colors: product.colors.filter((color) => color.sizes.length
      ? color.sizes.some((size) => size.stock === null || size.stock > 0)
      : color.stock === null || color.stock > 0).map((color) => ({
        color: color.color,
        stock: color.stock,
        sizes: color.sizes,
        imageUrl: cloudinaryImageUrl(color.imageUrl ?? product.imageUrl, 240),
      })),
  })).filter((product) => product.colors.length)
  return <main dir="rtl" className="min-h-dvh bg-ink text-[#f3dfbd]"><StoreHeader /><div className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><div className="mb-8"><p className="text-[11px] font-semibold tracking-[.28em] text-gold">خطوة أخيرة</p><h1 className="mt-2 font-display text-4xl text-ivory">إتمام الطلب</h1></div><CheckoutForm products={available}/></div><StoreFooter /></main>
}
