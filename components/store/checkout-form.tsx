'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { toLatinDigits } from '@/lib/utils'
import { whatsAppLink } from '@/lib/constants'
import { notifyCartChange } from '@/components/store/store-header'
import { useRouter } from 'next/navigation'
import { checkStoreCoupon, submitStoreOrder } from '@/app/store-actions'
import { CITY_REGIONS, REGIONS } from '@/lib/constants'
import { OpostLocationFields } from '@/components/shipping/opost-location-fields'
import { trackPixel } from '@/lib/meta-pixel'

type Product = { id: number; name: string; price: number; colors: { color: string; stock: number | null; sizes: { size: string; stock: number | null }[]; imageUrl?: string | null }[] }
type CartLine = { modelId: number; color: string; size?: string; quantity: number }
const KEY = 'alanoud-cart-v1'

export default function CheckoutForm({ products }: { products: Product[] }) {
  const router = useRouter()
  const [items, setItems] = useState<CartLine[]>([])
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const requestKey = useRef<string | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState<number | null>(null)
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null)
  const [couponMessage, setCouponMessage] = useState('')
  const [couponBusy, setCouponBusy] = useState(false)
  const [form, setForm] = useState({ customerName: '', phone: '', city: '', area: '', region: 'west_bank', address: '', paymentMethod: 'cod' as const })
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(KEY) || '[]')) } catch { setItems([]) }
  }, [])
  const checkoutTracked = useRef(false)
  useEffect(() => {
    if (checkoutTracked.current || !items.length || !products.length) return
    checkoutTracked.current = true
    const value = items.reduce((sum, line) => sum + (products.find(p => p.id === line.modelId)?.price || 0) * line.quantity, 0)
    trackPixel('InitiateCheckout', { content_ids: [...new Set(items.map(line => String(line.modelId)))], content_type: 'product', num_items: items.reduce((sum, line) => sum + line.quantity, 0), value, currency: 'ILS' })
  }, [items, products])
  const itemsTotal = useMemo(() => items.reduce((sum, line) => {
    const product = products.find(p => p.id === line.modelId)
    return sum + (product?.price || 0) * line.quantity
  }, 0), [items, products])
  const shippingFee = REGIONS[form.region as keyof typeof REGIONS]?.fee ?? 0
  const orderTotal = itemsTotal + shippingFee - (appliedCoupon?.discount ?? 0)
  async function applyCoupon() {
    setCouponBusy(true); setCouponMessage('')
    try {
      const result = await checkStoreCoupon(couponCode, itemsTotal)
      if (!result.ok) { setAppliedCoupon(null); setCouponMessage(result.error); return }
      setAppliedCoupon({ code: result.code, discount: result.discount })
      setCouponMessage('تم تطبيق كود الخصم بنجاح.')
    } catch {
      setAppliedCoupon(null); setCouponMessage('تعذر التحقق من الكود حالياً.')
    } finally { setCouponBusy(false) }
  }
  function update(field: string, value: string) {
    setForm(current => ({
      ...current,
      [field]: value,
      ...(field === 'city' && CITY_REGIONS[value.trim()] ? { region: CITY_REGIONS[value.trim()] } : {}),
    }))
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting.current || busy) return
    if (couponCode.trim() && !appliedCoupon) { setError('اضغطي على تطبيق للتحقق من كود الخصم قبل تأكيد الطلب، أو امسحي الكود للمتابعة بدونه.'); return }
    submitting.current = true
    setBusy(true); setError('')
    try {
      if (!requestKey.current) {
        const storageKey = 'alanoud-checkout-request-v1'
        requestKey.current = sessionStorage.getItem(storageKey) || crypto.randomUUID()
        sessionStorage.setItem(storageKey, requestKey.current)
      }
      const result = await submitStoreOrder({ ...form, items, couponCode: appliedCoupon?.code, checkoutRequestKey: requestKey.current })
      if (!result.ok) { setError(result.error); return }
      localStorage.removeItem(KEY)
      notifyCartChange()
      sessionStorage.removeItem('alanoud-checkout-request-v1')
      requestKey.current = null
      // Purchase for ads measurement: products and amount only, no customer details.
      trackPixel('Purchase', {
        content_ids: [...new Set(items.map(line => String(line.modelId)))], content_type: 'product',
        num_items: items.reduce((sum, line) => sum + line.quantity, 0), value: orderTotal, currency: 'ILS',
      }, `order-${result.orderId}`)
      setDone(result.orderId)
    } catch {
      setError('تعذر الاتصال لإرسال الطلب. حاولي مرة أخرى؛ لن يتكرر الطلب إذا وصلنا الإرسال السابق.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }
  if (done) return <section className="mx-auto max-w-xl rounded-3xl border border-[#8f6a39]/70 bg-[#1b140f] p-8 text-center shadow-sm"><div className="text-4xl">✓</div><h1 className="mt-4 text-2xl font-bold">تم استلام طلبك بنجاح</h1><p className="mt-3 leading-8 text-[#bca681]">رقم طلبك: <b>#{done}</b>. سنتواصل معك لتأكيد التفاصيل.</p><div className="mt-6 flex flex-col items-center gap-3"><a href={whatsAppLink(`مرحباً، أرسلت طلباً من المتجر برقم #${done}`)} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full border border-[#25d366]/70 bg-[#0f1a12] px-7 py-3 font-semibold text-[#d6f5df]">تأكيد الطلب عبر واتساب</a><Link href="/shop" className="inline-block rounded-full bg-gradient-to-b from-[#f5dfb6] to-[#c99b5c] px-7 py-3 font-bold text-[#1c140c]">العودة للمتجر</Link></div></section>
  if (!items.length) return <section className="rounded-2xl border border-[#8f6a39]/70 bg-[#1b140f] p-8 text-center"><p>سلتك فارغة.</p><Link className="mt-4 inline-block text-[#765637] underline" href="/shop">تصفحي المنتجات</Link></section>
  // Browser "fill out this field" bubbles follow the phone's language; keep them Arabic like the rest of the page.
  const arabicValidity = (event: React.FormEvent<HTMLFormElement>) => {
    const field = event.target as HTMLInputElement | HTMLTextAreaElement
    // Skip the hidden inputs behind the city/area pickers: they never fire "input", so a custom message would stick.
    if (field.validity?.valueMissing && field.getAttribute('aria-hidden') !== 'true') field.setCustomValidity('يرجى تعبئة هذه الخانة')
  }
  const clearValidity = (event: React.FormEvent<HTMLFormElement>) => { (event.target as HTMLInputElement).setCustomValidity?.('') }
  return <form onSubmit={submit} onInvalidCapture={arabicValidity} onInputCapture={clearValidity} className="grid grid-cols-1 gap-8 text-[#f3dfbd] lg:grid-cols-[minmax(0,1fr)_360px] [&_input:not([type=radio])]:border-[#765b3b] [&_input:not([type=radio])]:bg-[#100c09] [&_input:not([type=radio])]:text-[#f5e5ca]">
    <div className="space-y-5 rounded-3xl border border-[#8f6a39]/70 bg-[#1b140f] p-5 sm:p-6">
      <h1 className="text-2xl font-bold">بيانات التوصيل</h1>
      <label className="block text-sm">الاسم الكامل<input required maxLength={120} value={form.customerName} onChange={e=>update('customerName',e.target.value)} className="mt-2 w-full rounded-xl border border-[#765b3b] bg-[#100c09] p-3 text-[#f5e5ca]"/></label>
      <label className="block text-sm">رقم الهاتف<input required type="tel" maxLength={30} value={form.phone} onChange={e=>update('phone',toLatinDigits(e.target.value))} className="mt-2 w-full rounded-xl border border-[#765b3b] bg-[#100c09] p-3 text-[#f5e5ca]"/></label>
      <OpostLocationFields
        city={form.city}
        area={form.area}
        onCityChange={value => update('city', value)}
        onAreaChange={value => update('area', value)}
      />
      <label className="block text-sm">منطقة التوصيل<select value={form.region} onChange={e=>update('region',e.target.value)} className="mt-2 w-full rounded-xl border border-[#765b3b] bg-[#100c09] p-3 text-[#f5e5ca]"><option value="west_bank">الضفة الغربية</option><option value="jerusalem">القدس</option><option value="area_67">مناطق 67</option><option value="inside">مناطق الداخل</option></select></label>
      <label className="block text-sm">العنوان بالتفصيل<textarea required value={form.address} onChange={e=>update('address',e.target.value)} className="mt-2 w-full rounded-xl border border-[#765b3b] bg-[#100c09] p-3 text-[#f5e5ca]"/></label>
      <section className="rounded-xl border p-4">
        <h2 className="font-semibold">عندك كود خصم؟</h2>
        <div className="mt-3 flex gap-2">
          <input value={couponCode} onChange={e=>{setCouponCode(e.target.value.toUpperCase());setAppliedCoupon(null);setCouponMessage('')}} placeholder="أدخلي كود الخصم" maxLength={32} className="min-w-0 flex-1 rounded-lg border border-[#765b3b] bg-[#100c09] px-3 py-2 uppercase text-[#f5e5ca]"/>
          <button type="button" disabled={couponBusy || !couponCode.trim()} onClick={applyCoupon} className="rounded-lg bg-[#d0a66a] px-4 py-2 text-sm font-semibold text-[#1c140c] disabled:opacity-50">{couponBusy?'جارٍ التحقق...':'تطبيق'}</button>
        </div>
        {couponMessage && <p role="status" className={`mt-2 text-sm ${appliedCoupon?'text-emerald-300':'text-red-200'}`}>{couponMessage}</p>}
      </section>
      <div className="rounded-xl border border-[#765b3b] bg-[#100c09] p-4 text-sm leading-7">بإتمام الطلب، يرجى الاطلاع على <Link href="/policies" className="font-semibold text-[#e2bc7e] underline underline-offset-4">سياسة التبديل والترجيع</Link>. طلب التبديل أو الإرجاع يُقدّم خلال 24 ساعة من استلام الطرد.</div>
      <h2 className="pt-3 text-lg font-bold">طريقة الدفع</h2>
      <div className="rounded-xl border border-[#765b3b] bg-[#100c09] p-4">
        <p className="font-semibold">الدفع نقدًا عند الاستلام</p>
        <p className="mt-1 text-sm text-[#bca681]">ادفعي قيمة طلبكِ لمندوب التوصيل عند استلام الطرد.</p>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-[#8f6a39]/60 bg-[#100c09] p-4 lg:hidden"><span className="text-sm">الإجمالي النهائي <span className="text-xs text-[#bca681]">(شامل التوصيل)</span></span><b className="text-lg">{orderTotal.toFixed(2)} ₪</b></div>
      {error && <p role="alert" className="rounded-xl border border-red-900/50 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}
      <button disabled={busy} className="w-full rounded-full border border-[#f1d29b] bg-gradient-to-b from-[#f5dfb6] to-[#c99b5c] px-6 py-4 font-bold text-[#1c140c] disabled:opacity-50">{busy?'جارٍ إرسال الطلب...':'تأكيد الطلب'}</button>
    </div>
    <aside className="h-fit rounded-3xl border border-[#8f6a39]/70 bg-[#1b140f] p-5 sm:p-6"><h2 className="text-xl font-bold">ملخص الطلب</h2>{items.map((line,i)=>{const p=products.find(x=>x.id===line.modelId);const img=p?.colors.find(c=>c.color===line.color)?.imageUrl;return <div key={i} className="flex items-center justify-between gap-3 border-b border-[#765b3b]/60 py-3 text-sm"><span className="flex items-center gap-3">{img ? <img src={img} alt="" className="h-16 w-12 shrink-0 rounded-lg border border-[#8f6a39]/50 object-cover" /> : null}<span>{p?.name} · {line.color}{line.size ? ' · ' + line.size : ''} × {line.quantity}</span></span><b className="shrink-0">{((p?.price||0)*line.quantity).toFixed(2)} ₪</b></div>})}<div className="flex justify-between pt-5 text-sm"><span>مجموع المنتجات</span><span>{itemsTotal.toFixed(2)} ₪</span></div><div className="mt-2 flex justify-between text-sm"><span>رسوم التوصيل ({REGIONS[form.region as keyof typeof REGIONS]?.label || "المنطقة المحددة"})</span><span>{shippingFee.toFixed(2)} ₪</span></div>{appliedCoupon && <div className="mt-2 flex justify-between text-sm text-emerald-300"><span>خصم الكود ({appliedCoupon.code})</span><span>−{appliedCoupon.discount.toFixed(2)} ₪</span></div>}<div className="mt-4 flex justify-between border-t border-[#765b3b] pt-4 text-lg font-bold"><span>الإجمالي النهائي</span><span>{orderTotal.toFixed(2)} ₪</span></div><p className="mt-2 text-xs leading-6 text-[#bca681]">رسوم التوصيل محسوبة حسب منطقة التوصيل المختارة، وقد نؤكد تفاصيل العنوان معك قبل الشحن.</p></aside>
  </form>
}
