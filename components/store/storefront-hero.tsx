'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { whatsAppLink } from '@/lib/constants'

const slides = [
  { image: 'https://res.cloudinary.com/genxurzp/image/upload/v1793931422/alanoud/inventory/image_dbfca2b9-2439-4dc2-8dd9-b0829f8d2b2c.jpg', alt: 'إطلالة مطرزة من تشكيلة العنود', title: 'أناقةٌ تحكي حكاية', description: 'أثواب مطرزة وعبايات مختارة بعناية، من تراث الخليل إلى إطلالتكِ.' },
  { image: 'https://res.cloudinary.com/genxurzp/image/upload/v1794062248/alanoud/inventory/image_83fd64b8-73f5-480d-a29f-12b12e35f2ad.jpg', alt: 'تصميم مطرز من متجر العنود', title: 'جمالكِ في التفاصيل', description: 'غرزة بعد غرزة، تطريز يليق بمناسباتكِ وأيامكِ.' },
  { image: 'https://res.cloudinary.com/genxurzp/image/upload/v1794180954/alanoud/inventory/image_3f57d616-da2c-447a-ba58-2537da38432a.webp', alt: 'تشكيلة أزياء من العنود', title: 'إرثٌ يُلبَس بفخر', description: 'قطع تجمع روح التراث الفلسطيني مع قصّات عصرية.' },
]

export function StorefrontHero() {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setActive((current) => (current + 1) % slides.length), 7000)
    return () => window.clearInterval(timer)
  }, [])
  const slide = slides[active]

  return (
    <section aria-label="واجهة المتجر" className="relative isolate overflow-hidden bg-ink">
      <div className="relative min-h-[78svh] sm:min-h-[640px]">
        {slides.map((item, index) => (
          <div key={item.image} aria-hidden={index !== active} className={`absolute inset-0 transition-opacity duration-[1400ms] ${index === active ? 'opacity-100' : 'opacity-0'}`}>
            <Image src={item.image} alt={item.alt} fill priority={index === 0} sizes="100vw" className={`object-cover object-[60%_center] ${index === active ? 'store-zoom' : ''}`} />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/10 sm:bg-gradient-to-l sm:from-ink/90 sm:via-ink/40 sm:to-transparent" />
        <div className="relative z-10 mx-auto flex min-h-[78svh] max-w-7xl items-end px-5 pb-14 sm:min-h-[640px] sm:items-center sm:px-6 sm:pb-0">
          <div key={active} className="max-w-xl text-center sm:text-right">
            <p className="store-rise text-[11px] font-semibold tracking-[.32em] text-gold">تشكيلة العنود</p>
            <h1 className="store-rise mt-4 font-display text-[42px] leading-[1.35] text-ivory [animation-delay:.1s] sm:text-6xl sm:leading-[1.3]">{slide.title}</h1>
            <p className="store-rise mt-4 text-[15px] leading-8 text-ivory/80 [animation-delay:.2s] sm:text-lg">{slide.description}</p>
            <div className="store-rise mt-8 flex flex-col gap-3 [animation-delay:.3s] sm:flex-row">
              <Link href="/shop#products" className="inline-flex h-13 min-h-12 items-center justify-center rounded-full bg-gold px-9 text-sm font-bold text-ink transition hover:bg-gold-light">تسوّقي التشكيلة</Link>
              <a href={whatsAppLink('مرحباً، بدي أشوف التشكيلة الجديدة')} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-full border border-ivory/40 px-9 text-sm font-semibold text-ivory backdrop-blur-sm transition hover:border-gold hover:text-gold-light">اطلبي عبر واتساب</a>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center gap-2" role="group" aria-label="اختيار صورة الواجهة">
          {slides.map((item, index) => (
            <button key={item.image} type="button" onClick={() => setActive(index)} aria-label={`عرض الصورة ${index + 1}`} aria-pressed={active === index} className={`h-1.5 rounded-full transition-all ${active === index ? 'w-8 bg-gold' : 'w-3 bg-ivory/40'}`} />
          ))}
        </div>
      </div>
    </section>
  )
}

const categories = [
  { title: 'العبايات', value: 'عبايات', image: 'https://res.cloudinary.com/genxurzp/image/upload/v1794179205/alanoud/inventory/image_a251fbcc-36f7-4779-a9f2-19fb2641076e.webp' },
  { title: 'ثوب تطريز', value: 'أثواب', image: slides[2].image },
  { title: 'ثوب بناتي', value: 'أثواب بناتي', image: 'https://res.cloudinary.com/genxurzp/image/upload/v1794179072/alanoud/inventory/image_7a846c8a-2c20-4a21-8bce-2843d704e4f4.webp' },
  { title: 'فستان تطريز', value: 'فستان تطريز', image: '/categories/dress-tatreez.webp' },
  { title: 'شالات تطريز', value: 'شالات تطريز', image: '/categories/shawl-tatreez.webp' },
  { title: 'جاكيت تطريز', value: 'جاكيت تطريز', image: '/categories/jacket-tatreez.webp' },
  { title: 'تشكيلات أخرى', value: 'تشكيلات أخرى', image: 'https://res.cloudinary.com/genxurzp/image/upload/f_auto,q_auto:good,w_640,c_limit/v1797276899/alanoud/inventory/image_8d9decf1-436c-47be-9846-f8325cf1d902.webp' },
]

/** Arch-topped category cards; a horizontal scroller on phones, a row on desktop. */
export function CategoryArches() {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-7">
      {categories.map((category) => (
        <Link key={category.title} href={`/shop?category=${encodeURIComponent(category.value)}#products`} className="group w-[42%] shrink-0 snap-start sm:w-auto">
          <div className="relative aspect-[3/4.4] overflow-hidden rounded-t-full border border-gold/30 bg-ink-3 p-1.5 transition group-hover:border-gold">
            <div className="relative h-full overflow-hidden rounded-t-full">
              <Image src={category.image} alt={category.title} fill sizes="(max-width: 640px) 42vw, (max-width: 1024px) 25vw, 14vw" className="object-cover object-[center_25%] transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
            </div>
          </div>
          <p className="mt-3 text-center font-display text-lg text-ivory transition group-hover:text-gold-light">{category.title}</p>
        </Link>
      ))}
    </div>
  )
}
