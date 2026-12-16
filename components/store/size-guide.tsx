'use client'

import { Ruler, X } from 'lucide-react'
import { useRef } from 'react'
import { whatsAppLink } from '@/lib/constants'
import type { sizeGuideRows } from '@/lib/size-guide'

/** An embroidered thobe laid flat, measured straight across from armpit to armpit. */
function FlatThobeDrawing() {
  const outline =
    'M56 10Q70 21 84 10L97 14Q105 18 109 28L127 86L113 92L97 48L96 54Q101 104 111 158L29 158Q39 104 44 54L43 48L27 92L13 86L31 28Q35 18 43 14Z'
  return (
    <svg viewBox="0 0 140 168" className="mx-auto h-36 w-auto" aria-hidden="true">
      <path d={outline} className="fill-[#3a2f24]" />
      {/* chest panel and hem band */}
      <path d="M60 20h20v24H60z" className="fill-[#5b4630]" />
      <path d="M70 23l5 5-5 5-5-5zM70 33l5 5-5 5-5-5z" fill="none" strokeWidth="1.4" className="stroke-gold-light" />
      <path d="M33 146h74l1 6H32z" className="fill-[#5b4630]" />
      <path d="M38 149h4M48 149h4M58 149h4M68 149h4M78 149h4M88 149h4M98 149h4" strokeWidth="2" className="stroke-gold-light" />
      <path d={outline} fill="none" strokeWidth="2" strokeLinejoin="round" className="stroke-sand" />
      {/* measuring line */}
      <path d="M45 52h50" strokeWidth="1" strokeDasharray="3 3" className="stroke-gold" />
      <path d="M47 52h46M47 52l5-4M47 52l5 4M93 52l-5-4M93 52l-5 4" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-gold" />
      <circle cx="45" cy="52" r="2.5" className="fill-gold" />
      <circle cx="95" cy="52" r="2.5" className="fill-gold" />
    </svg>
  )
}

/** Shoulders and chest with a tape measure going around the fullest part of the chest. */
function BodyTapeDrawing() {
  const body = 'M58 6h24v14Q84 24 100 28Q118 33 121 52L126 120H108L104 64V120H36V64L32 120H14L19 52Q22 33 40 28Q56 24 58 20Z'
  return (
    <svg viewBox="0 0 140 168" className="mx-auto h-36 w-auto" aria-hidden="true">
      <g transform="translate(0 24)">
        <path d={body} className="fill-[#3a2f24]" />
        <path d={body} fill="none" strokeWidth="2" strokeLinejoin="round" className="stroke-sand" />
        <path d="M36 64Q36 48 40 40M104 64Q104 48 100 40" fill="none" strokeWidth="1.5" className="stroke-sand/60" />
        {/* tape: back half dashed, front half solid */}
        <path d="M34 66Q70 52 106 66" fill="none" strokeWidth="2.5" strokeDasharray="4 4" className="stroke-gold/70" />
        <path d="M34 66Q70 84 106 66" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-gold" />
        <path d="M44 72v3M54 76v3M64 78v3M76 78v3M86 76v3M96 72v3" strokeWidth="1.5" className="stroke-ink" />
      </g>
    </svg>
  )
}

/** A size-guide button that opens the guide as a sheet from the bottom of the screen. */
export function SizeGuide({ rows }: { rows: ReturnType<typeof sizeGuideRows> }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  if (!rows.length) return null
  const close = () => dialogRef.current?.close()

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex items-center gap-2 text-sm font-semibold text-gold-light underline decoration-gold/40 underline-offset-4 hover:text-gold"
      >
        <Ruler className="size-4" aria-hidden="true" />
        دليل المقاسات — كيف أعرف مقاسي؟
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="size-guide-title"
        onClick={(event) => { if (event.target === event.currentTarget) close() }}
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-gold/25 bg-ink p-0 text-ivory backdrop:bg-black/70 sm:m-auto sm:max-w-lg sm:rounded-3xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gold/15 bg-ink/95 px-5 py-4 backdrop-blur">
          <h2 id="size-guide-title" className="flex items-center gap-2 text-lg font-bold text-gold-light">
            <Ruler className="size-5" aria-hidden="true" />
            دليل المقاسات
          </h2>
          <button type="button" onClick={close} aria-label="إغلاق" className="grid size-9 place-items-center rounded-full bg-white/10 text-ivory hover:bg-white/20">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <p className="text-center text-sm text-sand">اختاري طريقة وحدة، وقارني قياسك مع العمود اللي إلها بالجدول</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { n: '١', title: 'عرض الصدر', sub: 'من ثوب عندك', text: 'جيبي ثوب بيجي عليكِ مزبوط، افرديه على سطح مستوي، وقيسي بخط مستقيم من تحت الإبط للإبط.', drawing: <FlatThobeDrawing /> },
              { n: '٢', title: 'محيط الصدر', sub: 'على جسمك', text: 'لفّي المتر حول أعرض نقطة بالصدر بدون شد، واختاري المقاس اللي أكبر من قياسك بشوي.', drawing: <BodyTapeDrawing /> },
            ].map((way) => (
              <figure key={way.n} className="rounded-2xl border border-gold/20 bg-ink-2 p-3">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-gold text-xs font-bold text-ink">{way.n}</span>
                  <span>
                    <span className="block text-sm font-bold leading-tight">{way.title}</span>
                    <span className="block text-[11px] text-sand">{way.sub}</span>
                  </span>
                </div>
                <div className="my-2 rounded-xl bg-black/20 py-2">{way.drawing}</div>
                <figcaption className="text-xs leading-5 text-sand">{way.text}</figcaption>
              </figure>
            ))}
          </div>

          <p className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-center text-sm font-semibold text-gold-light">
            المقاسات بالجدول بالنمر الأوروبية من 38 لـ 52، وتحت كل وحدة النمرة والحرف والخليجي المقابل إلها
          </p>
          <div className="overflow-hidden rounded-2xl border border-gold/25">
            <table className="w-full text-center text-sm tabular-nums">
              <thead className="bg-gold text-ink">
                <tr>
                  <th scope="col" className="px-1 py-2.5 font-bold">المقاس<span className="block text-[10px] font-medium opacity-75">أوروبي</span></th>
                  <th scope="col" className="px-1 py-2.5 font-bold">عرض الصدر<span className="block text-[10px] font-medium opacity-75">طريقة ١</span></th>
                  <th scope="col" className="px-1 py-2.5 font-bold">محيط الصدر<span className="block text-[10px] font-medium opacity-75">طريقة ٢</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.gulf} className="odd:bg-white/[0.03] even:bg-white/[0.08]">
                    <th scope="row" className="py-2 leading-tight">
                      <span className="block text-base font-bold text-gold-light">{row.european}</span>
                      <span className="block text-[11px] font-normal text-sand">نمرة {row.number} · {row.letter} · خليجي {row.gulf}</span>
                    </th>
                    <td className="py-2.5">{row.chestFlat}</td>
                    <td className="py-2.5">{row.chest}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-center text-xs text-sand">كل القياسات بالسنتيمتر</p>

          <div className="rounded-2xl border border-gold/20 bg-ink-2 p-4 text-center">
            <p className="text-sm font-semibold">محتارة بين مقاسين؟</p>
            <p className="mt-1 text-xs text-sand">ابعتيلنا قياسك ومنساعدك تختاري المقاس الصح</p>
            <a
              href={whatsAppLink('مرحبا، بدي مساعدة باختيار المقاس')}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center justify-center rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1ebe5a]"
            >
              اسألينا على واتساب
            </a>
          </div>
        </div>
      </dialog>
    </>
  )
}
