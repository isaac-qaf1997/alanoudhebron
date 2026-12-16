import { BadgeCheck, Quote } from 'lucide-react'
import { CUSTOMER_REVIEWS } from '@/lib/customer-reviews'
import { SectionHeading } from '@/components/store/tatreez'

/** "آراء زبوناتنا": real customer messages as cards; swipeable on phones, a grid on desktop. */
export function CustomerReviews() {
  return (
    <section aria-label="آراء زبوناتنا" className="mx-auto max-w-7xl px-5 pt-16 sm:px-6 sm:pt-20">
      <SectionHeading eyebrow="من رسائل زبوناتنا" title="آراء زبوناتنا" subtitle="كلامهن متل ما وصلنا على واتساب ومسنجر بعد ما استلمن طلباتهن." />
      <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {CUSTOMER_REVIEWS.map((review) => (
          <li key={review.text} className="flex w-[82%] shrink-0 snap-start flex-col rounded-3xl border border-gold/20 bg-ink-2 p-6 sm:w-auto">
            <Quote className="size-7 -scale-x-100 text-gold/50" strokeWidth={1.4} aria-hidden />
            {review.before && (
              <p className="mt-3 rounded-2xl bg-ink-3 px-4 py-3 text-[13px] leading-7 text-sand">
                <span className="ml-1 font-semibold text-gold/80">قبل الطلب:</span>{review.before}
              </p>
            )}
            <blockquote className="mt-3 flex-1 text-[15px] leading-8 text-ivory">
              {review.before && <span className="ml-1 text-[13px] font-semibold text-gold/80">بعد ما وصلها:</span>}
              {review.text}
            </blockquote>
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-gold/10 pt-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-sand"><BadgeCheck className="size-4 text-gold" strokeWidth={1.8} aria-hidden />زبونة استلمت طلبها</span>
              <span className="rounded-full border border-gold/25 px-3 py-1 text-gold-light">{review.via}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
