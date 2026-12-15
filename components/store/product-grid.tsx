'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Search } from 'lucide-react'
import { PRODUCT_CATEGORIES, categoryLabel } from '@/lib/categories'

type Product = { id: number; name: string; category: string; price: number; compareAtPrice?: number | null; imageUrl: string | null; variants: { color: string }[] }

const PAGE_SIZE = 12

export function ProductGrid({ products, initialCategory = '' }: { products: Product[]; initialCategory?: string }) {
  const [category, setCategory] = useState(initialCategory)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
  // The full list makes the home page very long; show the newest pieces first and let her open the rest.
  const [showAll, setShowAll] = useState(false)
  // Only offer categories that currently have products, so no chip leads to an empty page.
  const categories = useMemo(() => PRODUCT_CATEGORIES.filter((value) => products.some((product) => product.category === value)), [products])
  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ar')
    const filtered = products.filter((product) =>
      (!category || product.category === category) &&
      (!query || `${product.name} ${product.category} ${categoryLabel(product.category)} ${product.variants.map((v) => v.color).join(' ')}`.toLocaleLowerCase('ar').includes(query)),
    )
    if (sort === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') return [...filtered].sort((a, b) => b.price - a.price)
    return filtered
  }, [products, category, search, sort])
  const reset = () => { setCategory(''); setSearch('') }
  const shown = showAll || category || search.trim() ? visible : visible.slice(0, PAGE_SIZE)

  return (
    <div>
      <div className="mb-8 space-y-4">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0" role="group" aria-label="تصفية حسب القسم">
          {[{ label: 'الكل', value: '' }, ...categories.map((value) => ({ label: categoryLabel(value), value }))].map((item) => (
            <button key={item.value || 'all'} type="button" onClick={() => setCategory(item.value)} aria-pressed={category === item.value} className={`shrink-0 rounded-full border px-5 py-2.5 text-sm transition ${category === item.value ? 'border-gold bg-gold text-ink font-semibold' : 'border-gold/25 text-sand hover:border-gold/60 hover:text-ivory'}`}>{item.label}</button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">ابحثي عن منتج</span>
            <Search className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-sand" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحثي عن عباية، ثوب أو لون…" className="h-12 w-full rounded-full border border-gold/25 bg-ink-2 pl-5 pr-11 text-sm text-ivory outline-none transition placeholder:text-sand/70 focus:border-gold" />
          </label>
          <label className="sm:w-60">
            <span className="sr-only">ترتيب المنتجات</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-12 w-full rounded-full border border-gold/25 bg-ink-2 px-5 text-sm text-ivory outline-none focus:border-gold">
              <option value="newest">الأحدث أولاً</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
            </select>
          </label>
        </div>
        <div className="flex items-center justify-between text-xs text-sand">
          <span>{visible.length} قطعة</span>
          {category || search ? <button type="button" onClick={reset} className="underline underline-offset-4 hover:text-gold-light">مسح التصفية</button> : null}
        </div>
      </div>

      {visible.length ? (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
          {shown.map((product) => (
            <li key={product.id}>
              <Link href={`/products/${product.id}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-gold/15 bg-ink-3 transition group-hover:border-gold/50">
                  {product.imageUrl
                    ? <Image src={product.imageUrl} alt={product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" loading="lazy" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
                    : <div className="flex h-full items-center justify-center text-sm text-sand">صورة المنتج قريباً</div>}
                  {product.compareAtPrice && product.compareAtPrice > product.price ? <span className="absolute left-2.5 top-2.5 rounded-full bg-red-600/90 px-2.5 py-1 text-[10px] font-bold text-white">خصم {Math.round((1 - product.price / product.compareAtPrice) * 100)}%</span> : null}
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-ink/75 px-2.5 py-1 text-[10px] text-gold-light backdrop-blur">{categoryLabel(product.category)}</span>
                  <span className="absolute inset-x-2.5 bottom-2.5 translate-y-2 rounded-full bg-gold/95 py-2.5 text-center text-xs font-bold text-ink opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">اختاري اللون والمقاس</span>
                </div>
                <div className="mt-3 px-0.5">
                  <h3 className="line-clamp-2 text-sm leading-6 text-ivory sm:text-[15px]">{product.name}</h3>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p className="flex items-baseline gap-2 text-sm font-bold text-gold-light">
                      {product.price.toFixed(0)} ₪
                      {product.compareAtPrice && product.compareAtPrice > product.price ? <span className="text-xs font-normal text-sand line-through">{product.compareAtPrice.toFixed(0)} ₪</span> : null}
                    </p>
                    {product.variants.length > 1 ? <p className="text-[11px] text-sand">{product.variants.length} ألوان</p> : null}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {visible.length && shown.length < visible.length ? (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => setShowAll(true)} className="rounded-full border border-gold px-8 py-3 text-sm font-bold text-gold-light transition hover:bg-gold hover:text-ink">شوفي كل التشكيلة ({visible.length} قطعة)</button>
        </div>
      ) : null}
      {visible.length ? null : (
        <div className="rounded-3xl border border-dashed border-gold/25 px-5 py-16 text-center">
          <p className="font-display text-2xl text-ivory">{products.length ? 'ما لقينا قطع بهذا الاختيار' : 'التشكيلة الجديدة قريباً'}</p>
          <p className="mt-2 text-sm text-sand">{products.length ? 'جرّبي قسماً آخر أو كلمة بحث مختلفة.' : 'تابعينا على واتساب لتصلكِ القطع أول بأول.'}</p>
          {products.length ? <button type="button" onClick={reset} className="mt-6 rounded-full bg-gold px-7 py-3 text-sm font-bold text-ink">عرض كل القطع</button> : null}
        </div>
      )}
    </div>
  )
}
