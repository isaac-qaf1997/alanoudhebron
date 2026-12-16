'use client'

import { toLatinDigits } from '@/lib/utils'
import { cloudinaryImageUrl } from '@/lib/images'
import { ArrowLeftRight, Minus, Plus, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { createOrder, updateOrderItems } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { Panel } from '@/components/ui/panel'
import { CITY_REGIONS, REGIONS, REGION_KEYS, type RegionKey } from '@/lib/constants'
import { OpostLocationFields } from '@/components/shipping/opost-location-fields'
import { LocationPicker, type PickerOption } from '@/components/shipping/location-picker'
import { formatMoney } from '@/lib/format'
import { buildPackageContents } from '@/lib/shipping/package-contents'
import type { ModelWithColors } from '@/lib/queries'
import type { OrderDisplay } from '@/lib/order-display'

// One line per model and colour. A colour with sizes keeps a count per size (e.g. 38×2, 42×1),
// so the same model is never entered twice; quantity is used only when there are no sizes.
type ItemLine = { key: number; modelId: string; color: string; sizes: Record<string, number>; quantity: number }

let lineKey = 0
const newItem = (): ItemLine => ({ key: ++lineKey, modelId: '', color: '', sizes: {}, quantity: 1 })

const emptyCustomer = {
  customerName: '',
  phone: '',
  city: '',
  region: '' as RegionKey | '',
  area: '',
  address: '',
  courierId: '',
  trackingNumber: '',
  notes: '',
}

// A colour with sizes keeps its stock per size; summing them avoids showing
// "not tracked" for a colour that actually has sized stock.
function colorStockLabel(c: { stock: number | null; sizes: { stock: number | null }[] }) {
  if (c.sizes.length) {
    if (c.sizes.some((s) => s.stock === null)) return 'حسب المقاس'
    return `${c.sizes.reduce((sum, s) => sum + (s.stock ?? 0), 0)} متوفر حسب المقاس`
  }
  return c.stock === null ? 'المخزون غير متابع' : c.stock + ' متوفر'
}

type FlatLine = { modelId: number | null; color: string | null; size: string | null; quantity: number }

/** Turns saved order lines back into form lines: one per model and colour, with a count per size. */
function groupLines(lines: FlatLine[]): ItemLine[] {
  const grouped = new Map<string, ItemLine>()
  for (const line of lines) {
    if (!line.modelId || line.quantity <= 0) continue
    const key = `${line.modelId}\u0000${line.color ?? ''}`
    const current = grouped.get(key) ?? { key: ++lineKey, modelId: String(line.modelId), color: line.color ?? '', sizes: {}, quantity: 0 }
    if (line.size) current.sizes = { ...current.sizes, [line.size]: (current.sizes[line.size] ?? 0) + line.quantity }
    current.quantity += line.quantity
    grouped.set(key, current)
  }
  return [...grouped.values()]
}

export function OrderForm({
  models,
  couriers,
  editOrder = null,
  onEditDone,
}: {
  models: Omit<ModelWithColors, 'cost'>[]
  couriers: { id: number; name: string }[]
  /** When set, the form edits this order's pieces instead of creating a new order. */
  editOrder?: OrderDisplay | null
  onEditDone?: () => void
}) {
  const uid = useId()
  const [pending, startTransition] = useTransition()
  // Optimus (Opost) is the store's usual courier, so new orders start with it selected.
  const defaultCourierId = String((couriers.find((c) => /optimus|opost|ابتموس|اوبتموس/i.test(c.name)) ?? (couriers.length === 1 ? couriers[0] : undefined))?.id ?? '')
  const freshCustomer = () => ({ ...emptyCustomer, courierId: defaultCourierId })
  const [customer, setCustomer] = useState(freshCustomer)
  const [items, setItems] = useState<ItemLine[]>(() => [newItem()])
  // Pieces the customer hands back on an exchange; the new pieces are ordinary items.
  const [returns, setReturns] = useState<ItemLine[]>([])
  const [discount, setDiscount] = useState(0)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const isEditing = Boolean(editOrder)

  // Opening an order for editing fills the form with its current pieces.
  useEffect(() => {
    if (!editOrder) return
    setItems(groupLines([
      ...editOrder.items,
      ...editOrder.exchanges.map((x) => ({ modelId: x.newModelId, color: x.newColor, size: x.newSize, quantity: x.newQty })),
    ]))
    setReturns(groupLines(editOrder.exchanges.map((x) => ({ modelId: x.returnedModelId, color: x.returnedColor, size: x.returnedSize, quantity: x.returnedQty }))))
    setDiscount(editOrder.discount)
    setMessage(null)
    panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [editOrder])

  function leaveEdit() {
    setItems([newItem()])
    setReturns([])
    setDiscount(0)
    onEditDone?.()
  }

  const modelById = (id: string) => models.find((m) => String(m.id) === id)
  // A colour without its own size rows offers the product's size options, sharing the colour's stock.
  const colorOf = (model: Pick<ModelWithColors, "colors" | "sizeOptions"> | undefined, colorName: string) => {
    const color = model?.colors.find((c) => c.color === colorName)
    if (!model || !color || color.sizes.length || !model.sizeOptions.length) return color
    return { ...color, sizes: model.sizeOptions.map((size, index) => ({ id: -(index + 1), modelColorId: color.id, size, stock: color.stock })) }
  }
  // Searchable model list with a thumbnail, price and pieces left, so a model is found by typing part of its name or colour.
  const modelOptions: PickerOption[] = models.map((m) => {
    const pieces = m.colors.reduce((sum, c) => sum + (c.sizes.length ? c.sizes.reduce((t, s) => t + (s.stock ?? 0), 0) : (c.stock ?? 0)), 0)
    return {
      id: String(m.id),
      name: m.name,
      hint: `${formatMoney(m.price)} · ${pieces} قطعة · ${m.colors.map((c) => c.color).join('، ')}`,
      imageUrl: m.imageUrl ? cloudinaryImageUrl(m.imageUrl, 160) ?? m.imageUrl : undefined,
    }
  })
  const modelPicker = (label: string, placeholder: string, value: string, onPick: (id: string) => void) => (
    <LocationPicker
      variant="dashboard"
      title={label}
      placeholder={placeholder}
      value={modelById(value)?.name ?? ''}
      options={modelOptions}
      onSelect={(option) => onPick(option.id)}
    />
  )
  const priceOf = (id: string) => modelById(id)?.price ?? 0

  const hasSizes = (line: ItemLine) => Boolean(colorOf(modelById(line.modelId), line.color)?.sizes.length)
  // The order lines a form line stands for: one per chosen size, or one line without a size.
  const expand = (line: ItemLine) =>
    hasSizes(line)
      ? Object.entries(line.sizes).filter(([, n]) => n > 0).map(([size, quantity]) => ({ modelId: line.modelId, color: line.color, size, quantity }))
      : [{ modelId: line.modelId, color: line.color, size: '', quantity: line.quantity }]
  const qtyOf = (line: ItemLine) => expand(line).reduce((sum, l) => sum + l.quantity, 0)
  const itemsTotal = items.reduce((s, i) => s + priceOf(i.modelId) * qtyOf(i), 0)
  const returnsTotal = returns.reduce((s, r) => s + priceOf(r.modelId) * qtyOf(r), 0)
  const exchangeDiff = -returnsTotal
  const shipping = editOrder ? editOrder.shippingFee : customer.region ? REGIONS[customer.region].fee : 0
  const discountableSubtotal = itemsTotal + Math.max(0, exchangeDiff)
  const subtotal = Math.max(itemsTotal + shipping + exchangeDiff, 0)
  const appliedDiscount = Math.min(discount, discountableSubtotal)
  const total = Math.max(subtotal - appliedDiscount, 0)

  const lineOf = (modelId: string, color: string, size: string, quantity: number) => ({ name: modelById(modelId)?.name ?? '', color, size, quantity })
  const packageContents = buildPackageContents(
    items.filter((i) => i.modelId).flatMap(expand).map((l) => lineOf(l.modelId, l.color, l.size, l.quantity)),
    [],
    returns.filter((r) => r.modelId).flatMap(expand).map((l) => lineOf(l.modelId, l.color, l.size, l.quantity)),
  )

  const set = <K extends keyof typeof customer>(key: K, value: (typeof customer)[K]) =>
    setCustomer((c) => ({ ...c, [key]: value }))

  function updateItem(key: number, patch: Partial<ItemLine>) {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)))
  }
  function updateReturn(key: number, patch: Partial<ItemLine>) {
    setReturns((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  function onCityChange(city: string) {
    const region = CITY_REGIONS[city.trim()]
    setCustomer((c) => ({ ...c, city, region: region ?? c.region }))
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setMessage(null)
    const filledItems = items.filter((i) => i.modelId)
    const filledReturns = returns.filter((r) => r.modelId)
    if (filledItems.some((i) => !i.color) || filledReturns.some((r) => !r.color)) {
      setMessage({ type: 'error', text: 'اختاري اللون لكل موديل' })
      return
    }
    const noSize = [...filledItems, ...filledReturns].find((l) => qtyOf(l) === 0)
    if (noSize) {
      setMessage({ type: 'error', text: `اختاري المقاسات لـ ${modelById(noSize.modelId)?.name ?? 'الموديل'} (${noSize.color})` })
      return
    }
    if (filledReturns.length && !filledItems.length) {
      setMessage({ type: 'error', text: 'أضيفي القطع الجديدة اللي بدها إياها الزبونة بقسم المنتجات' })
      return
    }
    const itemLines = filledItems.flatMap(expand).map((i) => ({ modelId: Number(i.modelId), color: i.color, size: i.size || undefined, quantity: i.quantity }))
    const returnLines = filledReturns.flatMap(expand).map((r) => ({ modelId: Number(r.modelId), color: r.color, size: r.size || undefined, quantity: r.quantity }))
    if (editOrder) {
      startTransition(async () => {
        const result = await updateOrderItems(editOrder.id, { items: itemLines, returns: returnLines, discount: appliedDiscount })
        if (result.ok) {
          setMessage({ type: 'success', text: result.warning ?? `انحفظ تعديل الطلب #${editOrder.id} والمخزون اتعدّل ✓` })
          leaveEdit()
        } else {
          setMessage({ type: 'error', text: result.error })
        }
      })
      return
    }
    startTransition(async () => {
      const result = await createOrder({
        ...customer,
        discount: appliedDiscount,
        region: customer.region,
        courierId: customer.courierId ? Number(customer.courierId) : null,
        items: itemLines,
        returns: returnLines,
      })
      if (result.ok) {
        setCustomer(freshCustomer())
        setItems([newItem()])
        setReturns([])
        setDiscount(0)
        setMessage({ type: 'success', text: 'تم إنشاء الطلب وخصم المخزون' })
      } else {
        setMessage({ type: 'error', text: result.error })
      }
    })
  }

  return (
    <div ref={panelRef} className="scroll-mt-4 lg:sticky lg:top-4">
    <Panel
      title={editOrder ? `تعديل الطلب #${editOrder.id} — ${editOrder.customerName}` : 'طلب جديد'}
      description={editOrder ? 'عدّلي القطع الجديدة والمرجعة؛ المخزون والمبلغ بيتعدّلوا لحالهم' : 'يُخصم المخزون تلقائياً عند الحفظ'}
      className={editOrder ? 'ring-2 ring-primary/60' : undefined}
    >
      {models.length === 0 ? (
        <p className="mb-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          أضيفي موديلاً من صفحة المخزون أولاً لتتمكني من إنشاء الطلبات.
        </p>
      ) : null}
      <form onSubmit={submit} className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-3" disabled={isEditing} hidden={isEditing}>
          <legend className="mb-2 text-sm font-semibold text-primary">بيانات المستلم</legend>
          <Field label="اسم المستلم" htmlFor={`${uid}-name`}>
            <Input
              id={`${uid}-name`}
              value={customer.customerName}
              onChange={(e) => set('customerName', e.target.value)}
              required
              autoComplete="off"
            />
          </Field>
          <Field label="رقم الهاتف" htmlFor={`${uid}-phone`}>
            <Input
              id={`${uid}-phone`}
              type="tel"
              inputMode="tel"
              dir="ltr"
              className="text-end"
              value={customer.phone}
              onChange={(e) => set('phone', toLatinDigits(e.target.value))}
              required
            />
          </Field>
          <OpostLocationFields
            city={customer.city}
            area={customer.area}
            onCityChange={onCityChange}
            onAreaChange={(value) => set('area', value)}
          />
          <Field label="منطقة التوصيل" htmlFor={`${uid}-region`}>
            <Select
              id={`${uid}-region`}
              value={customer.region}
              onChange={(e) => set('region', e.target.value as RegionKey)}
              required
            >
              <option value="">اختاري المنطقة</option>
              {REGION_KEYS.map((r) => (
                <option key={r} value={r}>
                  {REGIONS[r].label} ({REGIONS[r].fee} ₪)
                </option>
              ))}
            </Select>
          </Field>
          <Field label="عنوان تفصيلي" htmlFor={`${uid}-address`}>
            <Input id={`${uid}-address`} value={customer.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="شركة التوصيل" htmlFor={`${uid}-courier`}>
              <Select
                id={`${uid}-courier`}
                value={customer.courierId}
                onChange={(e) => set('courierId', e.target.value)}
              >
                <option value="">لاحقاً</option>
                {couriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="رقم التتبع" htmlFor={`${uid}-tracking`}>
              <Input
                id={`${uid}-tracking`}
                dir="ltr"
                className="text-end"
                value={customer.trackingNumber}
                onChange={(e) => set('trackingNumber', e.target.value)}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold text-primary">المنتجات</legend>
          {items.map((item, index) => {
            const model = modelById(item.modelId)
            const selectedColor = colorOf(model, item.color)
            const productImage = selectedColor?.imageUrl || model?.imageUrl
            return (
              <div key={item.key} className="flex flex-col gap-2 rounded-xl border border-border bg-background/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">منتج {index + 1}</span>
                  {items.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setItems((l) => l.filter((i) => i.key !== item.key))}
                      aria-label={`حذف المنتج ${index + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
                {modelPicker('اختيار الموديل', 'اختاري الموديل — اضغطي للبحث', item.modelId, (id) => updateItem(item.key, { modelId: id, color: '', sizes: {} }))}
                <div className="grid grid-cols-[1fr_96px] gap-2">
                  <Select
                    aria-label="اللون"
                    value={item.color}
                    disabled={!model}
                    onChange={(e) => updateItem(item.key, { color: e.target.value, sizes: {} })}
                  >
                    <option value="">اللون</option>
                    {model?.colors.map((c) => (
                      <option key={c.id} value={c.color} disabled={c.sizes.length ? false : c.stock !== null && c.stock <= 0}>
                        {c.color} ({colorStockLabel(c)})
                      </option>
                    ))}
                  </Select>
                  {selectedColor?.sizes?.length ? (
                    <QtyTotal value={qtyOf(item)} />
                  ) : (
                    <Input
                      aria-label="الكمية"
                      type="number"
                      min={1}
                      max={500}
                      value={item.quantity}
                      onChange={(e) => updateItem(item.key, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                    />
                  )}
                </div>
                {selectedColor?.sizes?.length ? <SizeCounts sizes={selectedColor.sizes} counts={item.sizes} showStock onChange={(sizes) => updateItem(item.key, { sizes })} /> : null}
                {productImage ? <ProductImagePreview src={productImage} label={`${model?.name ?? ''} — ${item.color}`} /> : null}
              </div>
            )
          })}
          <Button type="button" variant="outline" size="sm" onClick={() => setItems((l) => [...l, newItem()])}>
            <Plus className="size-4" />
            إضافة منتج آخر
          </Button>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold text-primary">تبديل — القطع المرجعة</legend>
          <p className="text-xs text-muted-foreground">
            إذا الزبونة بدها تبدّل: حطي القطع الجديدة فوق بالمنتجات، وهون القطع اللي رح ترجّعها. بترجع عالمخزون وسعرها بينقص من الطلب تلقائياً.
          </p>
          {returns.map((ret, index) => {
            const model = modelById(ret.modelId)
            const selectedColor = colorOf(model, ret.color)
            const productImage = selectedColor?.imageUrl || model?.imageUrl
            return (
              <div key={ret.key} className="flex flex-col gap-2 rounded-xl border border-info/25 bg-info/5 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">قطعة مرجعة {index + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setReturns((l) => l.filter((r) => r.key !== ret.key))}
                    aria-label={`حذف القطعة المرجعة ${index + 1}`}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                {modelPicker('الموديل المُرجع', 'اختاري الموديل المُرجع', ret.modelId, (id) => updateReturn(ret.key, { modelId: id, color: '', sizes: {} }))}
                <div className="grid grid-cols-[1fr_96px] gap-2">
                  <Select
                    aria-label="لون القطعة المُرجعة"
                    value={ret.color}
                    disabled={!model}
                    onChange={(e) => updateReturn(ret.key, { color: e.target.value, sizes: {} })}
                  >
                    <option value="">اللون</option>
                    {model?.colors.map((c) => (
                      <option key={c.id} value={c.color}>
                        {c.color}
                      </option>
                    ))}
                  </Select>
                  {selectedColor?.sizes?.length ? (
                    <QtyTotal value={qtyOf(ret)} />
                  ) : (
                    <Input
                      aria-label="كمية القطع المُرجعة"
                      type="number"
                      min={1}
                      max={500}
                      value={ret.quantity}
                      onChange={(e) => updateReturn(ret.key, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                    />
                  )}
                </div>
                {selectedColor?.sizes?.length ? <SizeCounts sizes={selectedColor.sizes} counts={ret.sizes} label="المرجع" onChange={(sizes) => updateReturn(ret.key, { sizes })} /> : null}
                {productImage ? <ProductImagePreview src={productImage} label={`${model?.name ?? ''} — ${ret.color}`} /> : null}
                {model ? <p className="text-xs">ينقص من الطلب: <span className="font-semibold text-destructive">− {formatMoney(model.price * qtyOf(ret))}</span></p> : null}
              </div>
            )
          })}
          <Button type="button" variant="outline" size="sm" onClick={() => setReturns((l) => [...l, newItem()])}>
            <ArrowLeftRight className="size-4" />
            {returns.length ? 'إضافة قطعة مرجعة ثانية' : 'إضافة قطعة مرجعة (تبديل)'}
          </Button>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold text-primary">{isEditing ? 'محتوى الطرد بعد التعديل' : 'ملاحظات للتوصيل / محتوى الطرد'}</legend>
          <div className="rounded-xl border border-border bg-background/40 p-3 text-sm">
            <p className="mb-1 text-xs text-muted-foreground">محتوى الطرد (يُكتب تلقائياً من المنتجات)</p>
            <p data-testid="package-contents" className="leading-relaxed">{packageContents || '— اختاري المنتجات —'}</p>
          </div>
          {isEditing ? null : <Field label="ملاحظة إضافية لشركة التوصيل (اختياري)" htmlFor={`${uid}-notes`}>
            <Textarea
              id={`${uid}-notes`}
              rows={2}
              placeholder="مثال: الزبونة بدها تستلم الساعة 12"
              value={customer.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
          </Field>}
        </fieldset>

        <Field label="خصم على الطلب (شيكل)" htmlFor={`${uid}-discount`}>
          <Input
            id={`${uid}-discount`}
            type="number"
            min={0}
            max={discountableSubtotal}
            step="0.5"
            value={appliedDiscount}
            onChange={(e) => setDiscount(Math.min(discountableSubtotal, Math.max(0, Number(e.target.value) || 0)))}
          />
          <p className="text-xs text-muted-foreground">يُحسب الخصم على قيمة المنتجات فقط، ولا يشمل رسوم التوصيل. شركة التوصيل تستلم مبلغ التحصيل النهائي فقط.</p>
        </Field>

        <dl className="flex flex-col gap-2 rounded-xl border border-border bg-background/40 p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">قيمة المنتجات</dt>
            <dd className="tabular-nums">{formatMoney(itemsTotal)}</dd>
          </div>
          {returnsTotal > 0 ? (
            <div className="flex justify-between text-destructive">
              <dt>قيمة القطع المرجعة</dt>
              <dd className="tabular-nums">− {formatMoney(returnsTotal)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              التوصيل {customer.region ? `(${REGIONS[customer.region].label})` : ''}
            </dt>
            <dd className="tabular-nums">{formatMoney(shipping)}</dd>
          </div>
          {appliedDiscount > 0 ? (
            <div className="flex justify-between text-destructive">
              <dt>الخصم</dt>
              <dd className="tabular-nums">− {formatMoney(appliedDiscount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
            <dt>مبلغ التحصيل شامل التوصيل</dt>
            <dd className="tabular-nums text-primary">{formatMoney(total)}</dd>
          </div>
        </dl>

        {message ? (
          <p
            role={message.type === 'error' ? 'alert' : 'status'}
            className={
              message.type === 'error'
                ? 'rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive'
                : 'rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success'
            }
          >
            <span className="whitespace-pre-line">{message.text}</span>
            {message.type === 'success' && message.text.includes('أوبتموس') ? (
              <Button type="button" variant="outline" size="sm" className="mt-2 flex" onClick={() => navigator.clipboard?.writeText(message.text)}>
                نسخ النص
              </Button>
            ) : null}
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={pending || models.length === 0}>
          {pending ? 'جارٍ الحفظ...' : isEditing ? 'حفظ التعديل' : 'إنشاء الطلب'}
        </Button>
        {isEditing ? (
          <Button type="button" variant="ghost" onClick={() => { setMessage(null); leaveEdit() }} disabled={pending}>
            إلغاء التعديل
          </Button>
        ) : null}
      </form>
    </Panel>
    </div>
  )
}


function ProductImagePreview({ src, label }: { src: string; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-muted/20 p-2">
      {/* Cloudinary-hosted product image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cloudinaryImageUrl(src, 160) ?? src} alt={label} loading="lazy" decoding="async" className="size-14 rounded-md object-cover" />
      <span className="text-xs text-muted-foreground">صورة المنتج المختار</span>
    </div>
  )
}

function QtyTotal({ value }: { value: number }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-muted/20 text-center leading-tight">
      <span className="text-[10px] text-muted-foreground">العدد</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  )
}

/** Every size of the colour with − / + buttons, so one line holds e.g. 38×2 and 42×1. */
function SizeCounts({
  sizes,
  counts,
  onChange,
  showStock = false,
  label = '',
}: {
  sizes: { id: number; size: string; stock: number | null }[]
  counts: Record<string, number>
  onChange: (counts: Record<string, number>) => void
  showStock?: boolean
  label?: string
}) {
  const [customSize, setCustomSize] = useState('')
  // Sizes from the product's list (negative ids) can be joined by a size typed by hand;
  // colours with their own per-size stock cannot.
  const allowCustom = sizes.length > 0 && sizes.every((s) => s.id < 0)
  const typed = Object.keys(counts).filter((size) => !sizes.some((s) => s.size === size))
  const shown = [...sizes, ...typed.map((size, index) => ({ id: -1000 - index, size, stock: sizes[0]?.stock ?? null }))]
  const change = (size: string, delta: number) => {
    const next = Math.max(0, Math.min(500, (counts[size] ?? 0) + delta))
    onChange({ ...counts, [size]: next })
  }
  const addCustom = () => {
    const size = customSize.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).trim().slice(0, 40)
    if (!size) return
    const existing = shown.find((s) => s.size.toLowerCase() === size.toLowerCase())
    change(existing?.size ?? size, 1)
    setCustomSize('')
  }
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs text-muted-foreground">المقاسات {label} — اضغطي + على كل مقاس بعدد القطع</p>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {shown.map((s) => {
          const n = counts[s.size] ?? 0
          const soldOut = showStock && s.stock !== null && s.stock <= 0
          const atStock = showStock && s.stock !== null && n >= s.stock
          return (
            <div
              key={s.size}
              className={`flex flex-col items-center gap-1 rounded-lg border p-1.5 ${n > 0 ? 'border-primary bg-primary/10' : 'border-border'} ${soldOut ? 'opacity-40' : ''}`}
            >
              <span className="text-sm font-semibold tabular-nums">{s.size}</span>
              {showStock && s.stock !== null ? <span className="text-[10px] text-muted-foreground">{s.stock} متوفر</span> : null}
              <div className="flex items-center gap-1">
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`نقص مقاس ${s.size}`} disabled={n === 0} onClick={() => change(s.size, -1)}>
                  <Minus className="size-3.5" />
                </Button>
                <span className="w-5 text-center tabular-nums" aria-label={`عدد مقاس ${s.size}`}>{n}</span>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`زيد مقاس ${s.size}`} disabled={soldOut || atStock} onClick={() => change(s.size, 1)}>
                  <Plus className="size-3.5" />
                </Button>
              </div>
            </div>
          )
        })}
      </div>
      {allowCustom ? (
        <div className="flex items-center gap-1.5">
          <Input
            aria-label={`مقاس آخر ${label}`.trim()}
            placeholder="مقاس مش بالقائمة؟ اكتبيه (مثلاً 60)"
            value={customSize}
            onChange={(e) => setCustomSize(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }}
            className="h-9 flex-1 text-sm"
          />
          <Button type="button" variant="outline" size="sm" onClick={addCustom} disabled={!customSize.trim()}>
            <Plus className="size-4" />
            زيدي
          </Button>
        </div>
      ) : null}
    </div>
  )
}
