'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Ruler, X } from 'lucide-react'
import { whatsAppLink } from '@/lib/constants'
import type { SizeRow } from '@/lib/size-guide'

/** Chest measured around the body: a torso with a dashed tape around the bust. */
function ChestDrawing() {
  return (
    <svg viewBox="0 0 160 110" className="mx-auto h-24 w-auto" aria-hidden="true">
      <path d="M58 10 Q80 22 102 10 L132 26 Q140 60 136 104 L24 104 Q20 60 28 26 Z" fill="#f4ead8" stroke="#8f6a39" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M58 10 Q80 30 102 10" fill="none" stroke="#8f6a39" strokeWidth="2" />
      <ellipse cx="80" cy="50" rx="54" ry="10" fill="none" stroke="#7a2331" strokeWidth="2.5" strokeDasharray="6 5" />
      <path d="M90 60 l8 0 l-4 -5" fill="none" stroke="#7a2331" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Width of a piece laid flat: straight line from armpit to armpit. */
function WidthDrawing() {
  return (
    <svg viewBox="0 0 160 110" className="mx-auto h-24 w-auto" aria-hidden="true">
      <path d="M60 8 Q80 18 100 8 L120 14 L156 62 L140 72 L118 44 L122 104 L38 104 L42 44 L20 72 L4 62 L40 14 Z" fill="#f4ead8" stroke="#8f6a39" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M60 8 Q80 24 100 8" fill="none" stroke="#8f6a39" strokeWidth="2" />
      <line x1="44" y1="48" x2="116" y2="48" stroke="#7a2331" strokeWidth="2.5" />
      <path d="M50 43 l-6 5 l6 5 M110 43 l6 5 l-6 5" fill="none" stroke="#7a2331" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="44" y1="20" x2="44" y2="44" stroke="#7a2331" strokeWidth="1.5" strokeDasharray="3 3" />
      <line x1="116" y1="20" x2="116" y2="44" stroke="#7a2331" strokeWidth="1.5" strokeDasharray="3 3" />
    </svg>
  )
}

export function SizeGuide({ rows, productName }: { rows: SizeRow[]; productName: string }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey) }
  }, [open])

  if (!rows.length) return null
  const help = whatsAppLink(`مرحباً، بدي مساعدة باختيار المقاس لـ ${productName}.\nمحيط الصدر: \nالطول: \nالوزن: `)

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-light underline underline-offset-4">
        <Ruler className="size-4" aria-hidden="true" /> دليل المقاسات
      </button>
      {open && mounted ? createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 sm:items-center" onClick={() => setOpen(false)} dir="rtl">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="دليل المقاسات"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#fbf7f0] text-[#2a1c12] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-[#eadfcd] px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold"><Ruler className="size-5" aria-hidden="true" /> دليل المقاسات</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق" className="rounded-full bg-[#efe6d6] p-2 text-[#6b5a45]"><X className="size-5" /></button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5">
              <p className="text-center font-display text-2xl font-bold text-[#7a2331]">كيف تعرفي مقاسك؟</p>
              <p className="mt-1 text-center text-sm text-[#6b5a45]">اختاري طريقة وحدة، وقارني الرقم بالعمود اللي إلها بالجدول</p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#e3d5bf] bg-white p-3">
                  <p className="text-sm font-bold"><span className="me-1 rounded-md bg-[#7a2331] px-1.5 text-xs text-white">1</span> محيط الصدر</p>
                  <p className="text-xs text-[#7d6c57]">القياس على الجسم</p>
                  <ChestDrawing />
                  <p className="border-t border-[#eadfcd] pt-2 text-xs leading-6">لفّي متر الخياطة حول أعرض نقطة بالصدر والظهر، بدون ما تشديه.</p>
                </div>
                <div className="rounded-2xl border border-[#e3d5bf] bg-white p-3">
                  <p className="text-sm font-bold"><span className="me-1 rounded-md bg-[#7a2331] px-1.5 text-xs text-white">2</span> عرض الثوب</p>
                  <p className="text-xs text-[#7d6c57]">من قطعة بتلبسيها</p>
                  <WidthDrawing />
                  <p className="border-t border-[#eadfcd] pt-2 text-xs leading-6">افرشي ثوب مقاسه مزبوط عليكي، وقيسي خط مستقيم من تحت الإبط للإبط.</p>
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between">
                <h3 className="font-display text-xl font-bold text-[#7a2331]">جدول المقاسات</h3>
                <span className="text-xs text-[#7d6c57]">كل القياسات بالسنتيمتر</span>
              </div>
              <table className="mt-2 w-full overflow-hidden rounded-2xl text-center text-sm">
                <thead className="bg-[#7a2331] text-white">
                  <tr>
                    <th className="py-2.5 font-bold">المقاس</th>
                    <th className="py-2.5 font-bold">محيط الصدر<span className="block text-[10px] font-normal opacity-80">الطريقة 1</span></th>
                    <th className="py-2.5 font-bold">عرض الثوب<span className="block text-[10px] font-normal opacity-80">الطريقة 2</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={row.size} className={index % 2 ? 'bg-[#f3ebdd]' : 'bg-white'}>
                      <td className="py-2 font-bold text-[#7a2331]">{row.size}{row.letter ? <span className="ms-2 text-xs text-[#2a1c12]">{row.letter}</span> : null}</td>
                      <td className="py-2 font-semibold tabular-nums">{row.chest}</td>
                      <td className="py-2 font-semibold tabular-nums">{Math.round(row.chest / 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p className="mt-4 rounded-xl bg-[#f3ebdd] p-3 text-sm leading-7">💡 إذا قياسك بين مقاسين، خدي المقاس الأكبر.</p>
              <a href={help} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-12 items-center justify-center rounded-full bg-[#1f8f4e] px-5 text-sm font-bold text-white">مش متأكدة؟ ابعتيلنا قياسك على واتساب</a>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  )
}
