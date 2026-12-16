import { Ruler } from 'lucide-react'
import { SIZE_GUIDE_LENGTH, SIZE_GUIDE_SLEEVE, type SIZE_GUIDE } from '@/lib/size-guide'

/** A fold-out table of measurements per size, shown under the size buttons. */
export function SizeGuide({ rows }: { rows: typeof SIZE_GUIDE }) {
  if (!rows.length) return null
  return (
    <details className="group rounded-xl border border-gold/20 bg-ink-2">
      <summary className="flex cursor-pointer list-none items-center gap-2 p-3 text-sm font-semibold text-gold-light [&::-webkit-details-marker]:hidden">
        <Ruler className="size-4" aria-hidden="true" />
        دليل المقاسات
        <span className="ms-auto text-xs font-normal text-sand group-open:hidden">اضغطي للعرض</span>
      </summary>
      <div className="space-y-2 px-3 pb-3">
        <table className="w-full text-center text-sm tabular-nums">
          <thead>
            <tr className="border-b border-gold/20 text-xs text-sand">
              <th scope="col" className="py-2 font-medium">المقاس</th>
              <th scope="col" className="py-2 font-medium">محيط الصدر</th>
              <th scope="col" className="py-2 font-medium">محيط الورك</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.size} className="border-b border-gold/10 last:border-0">
                <th scope="row" className="py-2 font-semibold text-ivory">{row.size}</th>
                <td className="py-2 text-ivory">{row.chest}</td>
                <td className="py-2 text-ivory">{row.hip}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs leading-6 text-sand">
          القياسات بالسنتيمتر وهي قياس القطعة نفسها. الطول {SIZE_GUIDE_LENGTH} سم لكل المقاسات، وطول الكم {SIZE_GUIDE_SLEEVE} سم.
          إذا محتارة بين مقاسين، راسلينا على واتساب ومنساعدك.
        </p>
      </div>
    </details>
  )
}
