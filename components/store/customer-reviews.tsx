import Image from 'next/image'
import { BadgeCheck } from 'lucide-react'
import { CUSTOMER_REVIEWS, type ReviewShot } from '@/lib/customer-reviews'
import { SectionHeading } from '@/components/store/tatreez'

function Shot({ shot }: { shot: ReviewShot }) {
  return <Image src={shot.src} width={shot.width} height={shot.height} alt={shot.text} sizes="(max-width: 640px) 82vw, 400px" className="h-auto w-full rounded-2xl" />
}

/** "آراء زبوناتنا": cropped customer chat messages; swipeable on phones, masonry columns on desktop. */
export function CustomerReviews() {
  return (
    <section aria-label="آراء زبوناتنا" className="mx-auto max-w-7xl px-5 pt-16 sm:px-6 sm:pt-20">
      <SectionHeading eyebrow="من رسائل زبوناتنا" title="آراء زبوناتنا" subtitle="رسائل حقيقية وصلتنا على واتساب ومسنجر بعد ما استلمن طلباتهن. أخفينا الأسماء والأرقام حفاظاً على خصوصيتهن." />
      <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:block sm:columns-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:columns-3">
        {CUSTOMER_REVIEWS.map((review) => (
          <li key={review.shot.src} className="w-[82%] shrink-0 snap-start break-inside-avoid rounded-3xl border border-gold/20 bg-ink-2 p-4 sm:mb-5 sm:w-auto">
            {review.before && (
              <>
                <p className="mb-2 text-xs font-semibold text-gold/80">قبل الطلب:</p>
                <Shot shot={review.before} />
                <p className="mb-2 mt-4 text-xs font-semibold text-gold/80">وبعد ما وصلها:</p>
              </>
            )}
            <Shot shot={review.shot} />
            <div className="mt-4 flex items-center justify-between gap-3 px-1 text-xs">
              <span className="inline-flex items-center gap-1.5 text-sand"><BadgeCheck className="size-4 text-gold" strokeWidth={1.8} aria-hidden />زبونة استلمت طلبها</span>
              <span className="rounded-full border border-gold/25 px-3 py-1 text-gold-light">{review.via}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
