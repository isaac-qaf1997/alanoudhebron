import { Ruler } from 'lucide-react'
import { SIZE_GUIDE_LENGTH, SIZE_GUIDE_SLEEVE, type SIZE_GUIDE } from '@/lib/size-guide'

/** A body with a tape around the fullest part of the chest. */
function BodyTapeDrawing() {
  return (
    <svg viewBox="0 0 120 96" className="mx-auto h-28 w-auto" aria-hidden="true">
      <path d="M48 8c0 8 5 13 12 13s12-5 12-13" fill="none" stroke="currentColor" strokeWidth="2" className="text-sand" />
      <path
        d="M30 30c6-6 14-8 18-9 3 4 7 6 12 6s9-2 12-6c4 1 12 3 18 9l4 60H26z"
        fill="currentColor"
        className="text-gold/10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M30 30c6-6 14-8 18-9 3 4 7 6 12 6s9-2 12-6c4 1 12 3 18 9l4 60H26z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="text-sand" />
      <ellipse cx="60" cy="46" rx="33" ry="7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 4" className="text-gold" />
      <path d="M88 44l6 2-6 3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gold" />
    </svg>
  )
}

/** A long thobe laid flat, measured straight across under the arms and at the hips. */
function FlatThobeDrawing() {
  const outline = 'M48 6h24l9 4 25 40-9 5-19-28v91l6 18H36l6-18V27L23 55l-9-5 25-40z'
  return (
    <svg viewBox="0 0 120 140" className="mx-auto h-28 w-auto" aria-hidden="true">
      <path d={outline} fill="currentColor" className="text-gold/10" />
      <path d={outline} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="text-sand" />
      <path d="M52 6c2 7 14 7 16 0" fill="none" stroke="currentColor" strokeWidth="2" className="text-sand" />
      <path d="M43 34h34M43 34l4-3M43 34l4 3M77 34l-4-3M77 34l-4 3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="text-gold" />
      <path d="M43 76h34M43 76l4-3M43 76l4 3M77 76l-4-3M77 76l-4 3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="text-gold-light" />
    </svg>
  )
}

/** A fold-out guide under the size buttons: how to measure, then the measurements per size. */
export function SizeGuide({ rows }: { rows: typeof SIZE_GUIDE }) {
  if (!rows.length) return null
  return (
    <details className="group rounded-xl border border-gold/20 bg-ink-2">
      <summary className="flex cursor-pointer list-none items-center gap-2 p-3 text-sm font-semibold text-gold-light [&::-webkit-details-marker]:hidden">
        <Ruler className="size-4" aria-hidden="true" />
        دليل المقاسات
        <span className="ms-auto text-xs font-normal text-sand group-open:hidden">اضغطي للعرض</span>
      </summary>
      <div className="space-y-3 px-3 pb-3">
        <p className="text-xs text-sand">كيف بتعرفي مقاسك؟ اختاري طريقة وحدة منهم:</p>
        <div className="grid grid-cols-2 gap-2">
          <figure className="rounded-xl border border-gold/15 bg-ink p-3 text-center">
            <FlatThobeDrawing />
            <figcaption className="mt-2 space-y-1">
              <span className="block text-sm font-semibold text-ivory">١. من ثوب عندك</span>
              <span className="block text-xs leading-5 text-sand">افردي ثوب بيجي عليكِ مزبوط على الطاولة، وقيسي بخط مستقيم من تحت الإبط للإبط. قارني الرقم مع عمود «عرض الصدر».</span>
            </figcaption>
          </figure>
          <figure className="rounded-xl border border-gold/15 bg-ink p-3 text-center">
            <BodyTapeDrawing />
            <figcaption className="mt-2 space-y-1">
              <span className="block text-sm font-semibold text-ivory">٢. على جسمك</span>
              <span className="block text-xs leading-5 text-sand">لفّي متر الخياطة حول أعرض نقطة بالصدر بدون شد، واختاري المقاس اللي «محيط الصدر» تبعه أكبر من قياسك بشوي.</span>
            </figcaption>
          </figure>
        </div>
        <table className="w-full text-center text-sm tabular-nums">
          <thead>
            <tr className="border-b border-gold/20 text-xs text-sand">
              <th scope="col" className="py-2 font-medium">المقاس</th>
              <th scope="col" className="py-2 font-medium">عرض الصدر<span className="block text-[10px]">(طريقة ١)</span></th>
              <th scope="col" className="py-2 font-medium">محيط الصدر<span className="block text-[10px]">(طريقة ٢)</span></th>
              <th scope="col" className="py-2 font-medium">محيط الورك</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.size} className="border-b border-gold/10 last:border-0">
                <th scope="row" className="py-2 font-semibold text-gold-light">{row.size}</th>
                <td className="py-2 text-ivory">{row.chestFlat}</td>
                <td className="py-2 text-ivory">{row.chest}</td>
                <td className="py-2 text-ivory">{row.hip}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs leading-6 text-sand">
          كل القياسات بالسنتيمتر، وهي قياس الثوب نفسه. الطول {SIZE_GUIDE_LENGTH} سم لكل المقاسات، وطول الكم {SIZE_GUIDE_SLEEVE} سم.
          إذا محتارة بين مقاسين، راسلينا على واتساب ومنساعدك.
        </p>
      </div>
    </details>
  )
}
