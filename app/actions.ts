'use server'

import { and, eq, inArray, or, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { toLatinDigits } from '@/lib/utils'
import { authorizeRole, type CurrentUser } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { adjustOrderStock, InventoryError, type Tx } from '@/lib/inventory'
import { buildPackageContents } from '@/lib/shipping/package-contents'
import { isProductCategory } from '@/lib/categories'
import { parseSizeOptions, cleanSizeOptions, isSizeOption } from '@/lib/size-options'
import {
  couriers,
  coupons,
  modelColors,
  modelSizes,
  models,
  orderExchanges,
  orderItems,
  orders,
} from '@/lib/db/schema'
import {
  CITY_REGIONS,
  INACTIVE_STATUSES,
  REGIONS,
  courierFeeFor,
  isRegion,
  isStatus,
  type StatusKey,
} from '@/lib/constants'

export type ActionResult = { ok: true; warning?: string } | { ok: false; error: string }

class UserError extends Error {}

const MAX_QTY = 500

function text(value: unknown, max = 200) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function imageUrl(value: unknown) {
  const candidate = text(value, 2048)
  if (!candidate) return null
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'https:') throw new Error('invalid protocol')
    return parsed.toString()
  } catch {
    throw new UserError('رابط الصورة غير صالح')
  }
}

function imageUrls(value: unknown) {
  if (value == null) return [] as string[]
  if (!Array.isArray(value) || value.length > 20) throw new UserError('يمكن إضافة حتى 20 صورة إضافية لكل معرض')
  return [...new Set(value.map((entry) => imageUrl(entry)).filter((entry): entry is string => Boolean(entry)))]
}

function amount(value: unknown) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) throw new UserError('قيمة مالية غير صالحة')
  return Math.round(n * 100) / 100
}

/** Price before discount: empty or not above the selling price means no discount. */
function compareAtPrice(value: unknown, price: number) {
  if (value === null || value === undefined || value === '' || Number(value) === 0) return null
  const n = amount(value)
  if (n <= price) throw new UserError('السعر قبل الخصم لازم يكون أعلى من سعر البيع')
  return n
}

function qty(value: unknown, allowZero = false) {
  const n = Number(value)
  if (!Number.isInteger(n) || n < (allowZero ? 0 : 1) || n > MAX_QTY * 20) {
    throw new UserError('كمية غير صالحة')
  }
  return n
}

function id(value: unknown) {
  const n = Number(value)
  if (!Number.isInteger(n) || n <= 0) throw new UserError('معرّف غير صالح')
  return n
}

async function run(
  fn: (user: CurrentUser) => Promise<void | string>,
  minimumRole: 'admin' | 'staff' = 'admin',
): Promise<ActionResult> {
  try {
    const user = await authorizeRole(minimumRole)
    if (!user) return { ok: false, error: 'انتهت الجلسة أو لا تملكين صلاحية تنفيذ هذه العملية. سجّلي الدخول مجدداً.' }
    const warning = await fn(user)
    revalidatePath('/', 'layout')
    return warning ? { ok: true, warning } : { ok: true }
  } catch (error) {
    if (error instanceof UserError || error instanceof InventoryError) return { ok: false, error: error.message }
    console.error('[actions]', error)
    return { ok: false, error: 'حدث خطأ غير متوقع، حاولي مرة أخرى' }
  }
}


/* -------------------------------- Coupons ---------------------------------- */

export type CouponInput = {
  code: string
  discountType: 'fixed' | 'percentage'
  discountValue: number
  startsAt?: string
  expiresAt?: string
  usageLimit?: number | null
}

export async function createCoupon(input: CouponInput) {
  return run(async () => {
    const code = text(input.code, 32).toUpperCase()
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) throw new UserError('الكود يجب أن يتكون من 3 إلى 32 حرفاً أو رقماً')
    if (input.discountType !== 'fixed' && input.discountType !== 'percentage') throw new UserError('نوع الخصم غير صالح')
    const discountValue = amount(input.discountValue)
    if (discountValue <= 0 || (input.discountType === 'percentage' && discountValue > 100)) {
      throw new UserError(input.discountType === 'percentage' ? 'النسبة يجب أن تكون بين 1 و100%' : 'قيمة الخصم يجب أن تكون أكبر من صفر')
    }
    const startsAt = input.startsAt ? new Date(input.startsAt) : null
    const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null
    if ((startsAt && Number.isNaN(startsAt.getTime())) || (expiresAt && Number.isNaN(expiresAt.getTime()))) throw new UserError('تاريخ الكوبون غير صالح')
    if (startsAt && expiresAt && expiresAt <= startsAt) throw new UserError('تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية')
    const usageLimit = input.usageLimit == null || input.usageLimit === 0 ? null : qty(input.usageLimit)
    const [existing] = await db.select({ id: coupons.id }).from(coupons).where(eq(coupons.code, code)).limit(1)
    if (existing) throw new UserError('هذا الكود موجود مسبقاً')
    await db.insert(coupons).values({ code, discountType: input.discountType, discountValue, startsAt, expiresAt, usageLimit })
  })
}

export async function setCouponActive(couponId: number, active: boolean) {
  return run(async () => {
    if (typeof active !== 'boolean') throw new UserError('حالة الكوبون غير صالحة')
    await db.update(coupons).set({ active }).where(eq(coupons.id, id(couponId)))
  })
}

/* ---------------------------------- Models --------------------------------- */

function productDescription(value: unknown) {
  if (typeof value !== 'string') return null
  const cleaned = value.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  if (cleaned.length > 2000) throw new UserError('الوصف طويل جداً. الحد الأقصى 2000 حرف.')
  return cleaned || null
}

function sizeOptionsFrom(value: unknown) {
  if (typeof value !== 'string') return []
  try {
    return cleanSizeOptions(parseSizeOptions(value))
  } catch (error) {
    throw new UserError(error instanceof Error ? error.message : 'قائمة المقاسات غير صالحة')
  }
}

export async function createModel(input: {
  name: string
  category?: string
  sku?: string
  price: number
  cost: number
  imageUrl?: string | null
  galleryUrls?: string[]
  compareAtPrice?: number | string | null
  description?: string
  sizeOptions?: string
  colors: { color: string; stock?: number | null; imageUrl?: string | null; galleryUrls?: string[]; sizes?: { size: string; stock?: number | null }[] }[]
}) {
  return run(async () => {
    const name = text(input.name)
    if (!name) throw new UserError('اسم الموديل مطلوب')
    const category = isProductCategory(input.category) ? input.category : 'تشكيلات أخرى'
    const description = productDescription(input.description)
    const sizeOptions = sizeOptionsFrom(input.sizeOptions)
    const colors = (input.colors ?? []).map((c) => ({
      color: text(c.color, 60),
      stock: c.sizes?.length ? null : (c.stock == null ? null : qty(c.stock, true)),
      imageUrl: imageUrl(c.imageUrl),
      galleryUrls: imageUrls(c.galleryUrls),
      sizes: (c.sizes ?? []).map((s) => ({ size: text(s.size, 40), stock: s.stock == null ? null : qty(s.stock, true) })),
    })).filter((c) => c.color)
    if (colors.length === 0) throw new UserError('أضيفي لوناً واحداً على الأقل')
    const normalizedColors = colors.map((c) => c.color.normalize('NFKC').trim().toLowerCase())
    if (new Set(normalizedColors).size !== colors.length) throw new UserError('يوجد لون مكرر')
    for (const color of colors) {
      const names = color.sizes.map((s) => s.size.normalize('NFKC').trim().toLowerCase())
      if (color.sizes.some((s) => !s.size) || new Set(names).size !== names.length) throw new UserError('تأكدي من أسماء المقاسات وعدم تكرارها لكل لون')
      if (color.sizes.length && color.stock !== null) throw new UserError('المقاسات والمخزون العام لا يجتمعان للون نفسه')
    }
    await db.transaction(async (tx) => {
      const [model] = await tx.insert(models).values({
        name, category, sku: text(input.sku, 60) || null, price: amount(input.price), cost: amount(input.cost),
        compareAtPrice: compareAtPrice(input.compareAtPrice, amount(input.price)),
        imageUrl: imageUrl(input.imageUrl), galleryUrls: imageUrls(input.galleryUrls), description, sizeOptions, isPublished: false,
      }).returning({ id: models.id })
      for (const color of colors) {
        const [createdColor] = await tx.insert(modelColors).values({
          modelId: model.id, color: color.color, stock: color.stock, imageUrl: color.imageUrl, galleryUrls: color.galleryUrls,
        }).returning({ id: modelColors.id })
        if (color.sizes.length) await tx.insert(modelSizes).values(color.sizes.map((s) => ({ modelColorId: createdColor.id, ...s })))
      }
    })
  })
}

export async function saveColorSizes(colorId: number, sizes: { size: string; stock: number | null }[]) {
  return run(async () => {
    const cid = id(colorId)
    if (!Array.isArray(sizes) || sizes.length > 30) throw new UserError('قائمة المقاسات غير صالحة')
    const normalized = sizes.map((s) => ({ size: text(s.size, 40), stock: s.stock == null ? null : qty(s.stock, true) }))
    const keys = normalized.map((s) => s.size.normalize('NFKC').trim().toLowerCase())
    if (normalized.some((s) => !s.size) || new Set(keys).size !== keys.length) throw new UserError('تأكدي من أسماء المقاسات وعدم تكرارها')
    await db.transaction(async (tx) => {
      const [color] = await tx.select().from(modelColors).where(eq(modelColors.id, cid)).for('update')
      if (!color) throw new UserError('اللون غير موجود')
      const existingSizes = await tx.select().from(modelSizes).where(eq(modelSizes.modelColorId, cid)).for('update')
      if (normalized.length && color.stock !== null && color.stock > 0) {
        if (normalized.some((s) => s.stock === null) || normalized.reduce((sum, s) => sum + (s.stock ?? 0), 0) !== color.stock) {
          throw new UserError(`مخزون اللون الحالي ${color.stock} قطعة. وزّعي نفس الكمية على المقاسات قبل التحويل، أو صفّري المخزون أولاً.`)
        }
      }

      const keyOf = (value: string) => value.normalize('NFKC').trim().toLowerCase()
      const nextByKey = new Map(normalized.map((size) => [keyOf(size.size), size]))
      const existingByKey = new Map(existingSizes.map((size) => [keyOf(size.size), size]))
      const oldNames = existingSizes.map((size) => size.size)
      const [usedItems, usedExchanges] = oldNames.length ? await Promise.all([
        tx.select({ size: orderItems.size }).from(orderItems).where(and(
          eq(orderItems.modelId, color.modelId),
          eq(orderItems.color, color.color),
          inArray(orderItems.size, oldNames),
        )),
        tx.select({ returnedSize: orderExchanges.returnedSize, newSize: orderExchanges.newSize }).from(orderExchanges).where(or(
          and(
            eq(orderExchanges.returnedModelId, color.modelId),
            eq(orderExchanges.returnedColor, color.color),
            inArray(orderExchanges.returnedSize, oldNames),
          ),
          and(
            eq(orderExchanges.newModelId, color.modelId),
            eq(orderExchanges.newColor, color.color),
            inArray(orderExchanges.newSize, oldNames),
          ),
        )),
      ]) : [[], []]
      const historicallyUsed = new Set<string>([
        ...usedItems.flatMap((item) => item.size ? [item.size] : []),
        ...usedExchanges.flatMap((exchange) => [exchange.returnedSize, exchange.newSize].filter((size): size is string => Boolean(size))),
      ])

      for (const oldSize of existingSizes) {
        const next = nextByKey.get(keyOf(oldSize.size))
        if (next) {
          if (next.size !== oldSize.size && historicallyUsed.has(oldSize.size)) {
            throw new UserError(`لا يمكن تغيير كتابة المقاس ${oldSize.size} لأنه محفوظ في طلب سابق. اتركي الاسم كما هو للحفاظ على سجل الطلب.`)
          }
          await tx.update(modelSizes).set({ size: next.size, stock: next.stock }).where(eq(modelSizes.id, oldSize.id))
          continue
        }

        if ((oldSize.stock ?? 0) > 0) throw new UserError(`صفّري مخزون المقاس ${oldSize.size} قبل حذفه حتى لا تضيع الكمية.`)
        if (historicallyUsed.has(oldSize.size)) throw new UserError(`لا يمكن حذف مقاس ${oldSize.size} لأنه مرتبط بطلب سابق. اتركيه واجعلي مخزونه صفراً.`)
        await tx.delete(modelSizes).where(eq(modelSizes.id, oldSize.id))
      }

      for (const size of normalized) {
        if (existingByKey.has(keyOf(size.size))) continue
        await tx.insert(modelSizes).values({ modelColorId: cid, ...size })
      }
      if (normalized.length) await tx.update(modelColors).set({ stock: null }).where(eq(modelColors.id, cid))
    })
  })
}


export async function setModelPublished(modelId: number, published: boolean) {
  return run(async () => {
    const mid = id(modelId)
    if (typeof published !== 'boolean') throw new UserError('حالة النشر غير صالحة')
    const [model] = await db.select({ id: models.id }).from(models).where(eq(models.id, mid)).limit(1)
    if (!model) throw new UserError('الموديل غير موجود')
    await db.update(models).set({ isPublished: published }).where(eq(models.id, mid))
  })
}

export async function publishAllDrafts() {
  return run(async () => {
    await db.update(models).set({ isPublished: true }).where(eq(models.isPublished, false))
  })
}

export async function updateModel(
  modelId: number,
  input: { name: string; category?: string; sku?: string; price: number; cost: number; compareAtPrice?: number | string | null; imageUrl?: string | null; description?: string; sizeOptions?: string },
) {
  return run(async () => {
    const name = text(input.name)
    if (!name) throw new UserError('اسم الموديل مطلوب')
    // Older clients may not send these fields; leave the stored values untouched then.
    const extra = {
      ...(input.description === undefined ? {} : { description: productDescription(input.description) }),
      ...(input.sizeOptions === undefined ? {} : { sizeOptions: sizeOptionsFrom(input.sizeOptions) }),
      ...(input.compareAtPrice === undefined ? {} : { compareAtPrice: compareAtPrice(input.compareAtPrice, amount(input.price)) }),
    }
    await db
      .update(models)
      .set({
        name,
        category: isProductCategory(input.category) ? input.category : 'تشكيلات أخرى',
        sku: text(input.sku, 60) || null,
        price: amount(input.price),
        cost: amount(input.cost),
        imageUrl: imageUrl(input.imageUrl),
        ...extra,
      })
      .where(eq(models.id, id(modelId)))
  })
}

export async function deleteModel(modelId: number) {
  return run(async () => {
    const mid = id(modelId)
    await db.transaction(async (tx) => {
      const [usedItem] = await tx.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.modelId, mid)).limit(1)
      const [usedExchange] = await tx.select({ id: orderExchanges.id }).from(orderExchanges)
        .where(sql`${orderExchanges.returnedModelId} = ${mid} OR ${orderExchanges.newModelId} = ${mid}`).limit(1)
      if (usedItem || usedExchange) throw new UserError('لا يمكن حذف موديل مرتبط بسجل طلبات سابق. أوقفي عرضه أو اجعلي كمياته صفراً للحفاظ على سجل الطلبات والمخزون.')
      await tx.delete(modelColors).where(eq(modelColors.modelId, mid))
      await tx.delete(models).where(eq(models.id, mid))
    })
  })
}

export async function addModelColor(modelId: number, color: string, stock: number | null, image?: string | null) {
  return run(async () => {
    const name = text(color, 60)
    if (!name) throw new UserError('اسم اللون مطلوب')
    const mid = id(modelId)
    const existing = await db.select().from(modelColors).where(
      sql`${modelColors.modelId} = ${mid} AND lower(btrim(${modelColors.color})) = lower(btrim(${name}))`,
    )
    if (existing.length) throw new UserError('هذا اللون موجود مسبقاً')
    await db.insert(modelColors).values({ modelId: mid, color: name, stock: stock == null ? null : qty(stock, true), imageUrl: imageUrl(image) })
  })
}

export async function updateModelColorImage(colorId: number, image: string | null) {
  return run(async () => {
    await db.update(modelColors).set({ imageUrl: imageUrl(image) }).where(eq(modelColors.id, id(colorId)))
  })
}


export async function updateModelGallery(modelId: number, urls: string[]) {
  return run(async () => {
    const mid = id(modelId)
    await db.update(models).set({ galleryUrls: imageUrls(urls) }).where(eq(models.id, mid))
  })
}

export async function updateModelColorGallery(colorId: number, urls: string[]) {
  return run(async () => {
    const cid = id(colorId)
    await db.update(modelColors).set({ galleryUrls: imageUrls(urls) }).where(eq(modelColors.id, cid))
  })
}

export async function setColorStock(colorId: number, stock: number | null) {
  return run(async () => {
    const cid = id(colorId)
    const [size] = await db.select({ id: modelSizes.id }).from(modelSizes).where(eq(modelSizes.modelColorId, cid)).limit(1)
    if (size) throw new UserError('هذا اللون يستخدم مقاسات؛ عدّلي كمية كل مقاس بدلاً من المخزون العام.')
    await db.update(modelColors).set({ stock: stock == null ? null : qty(stock, true) }).where(eq(modelColors.id, cid))
  })
}

export async function deleteModelColor(colorId: number) {
  return run(async () => {
    const cid = id(colorId)
    await db.transaction(async (tx) => {
      const [color] = await tx.select().from(modelColors).where(eq(modelColors.id, cid)).limit(1)
      if (!color) return
      const [usedItem] = await tx.select({ id: orderItems.id }).from(orderItems)
        .where(and(eq(orderItems.modelId, color.modelId), eq(orderItems.color, color.color))).limit(1)
      const [usedExchange] = await tx.select({ id: orderExchanges.id }).from(orderExchanges)
        .where(sql`(${orderExchanges.returnedModelId} = ${color.modelId} AND ${orderExchanges.returnedColor} = ${color.color}) OR (${orderExchanges.newModelId} = ${color.modelId} AND ${orderExchanges.newColor} = ${color.color})`).limit(1)
      if (usedItem || usedExchange) throw new UserError('لا يمكن حذف لون مرتبط بطلب سابق حتى لا يتأثر سجل المخزون. يمكنك إبقاء اللون وتصفير كميته.')
      await tx.delete(modelColors).where(eq(modelColors.id, cid))
    })
  })
}

/* --------------------------------- Couriers -------------------------------- */

type CourierInput = {
  name: string
  phone?: string
  feeWestBank: number
  feeJerusalem: number
  feeArea67: number
  feeInside: number
  active?: boolean
  integrationKey?: string
  apiEnabled?: boolean
  sendOnOrderCreate?: boolean
}

function courierValues(input: CourierInput) {
  const name = text(input.name)
  if (!name) throw new UserError('اسم شركة التوصيل مطلوب')
  const integrationKey = text(input.integrationKey, 50).toLowerCase().replace(/[^a-z0-9_-]/g, '') || null
  const apiEnabled = input.apiEnabled ?? false
  return {
    name,
    phone: toLatinDigits(text(input.phone, 40)) || null,
    feeWestBank: amount(input.feeWestBank),
    feeJerusalem: amount(input.feeJerusalem),
    feeArea67: amount(input.feeArea67),
    feeInside: amount(input.feeInside),
    active: input.active ?? true,
    integrationKey,
    apiEnabled,
    sendOnOrderCreate: Boolean(input.sendOnOrderCreate && apiEnabled && integrationKey === 'opost'),
  }
}

export async function createCourier(input: CourierInput) {
  return run(async () => {
    const values = courierValues(input)
    if (values.integrationKey) {
      const [duplicate] = await db.select({ id: couriers.id }).from(couriers).where(eq(couriers.integrationKey, values.integrationKey)).limit(1)
      if (duplicate) throw new UserError('مفتاح الربط مستخدم لشركة أخرى؛ اختاري مفتاحاً مختلفاً')
    }
    await db.insert(couriers).values(values)
  })
}

export async function updateCourier(courierId: number, input: CourierInput) {
  return run(async () => {
    const cid = id(courierId)
    const values = courierValues(input)
    if (values.integrationKey) {
      const [duplicate] = await db.select({ id: couriers.id }).from(couriers).where(and(eq(couriers.integrationKey, values.integrationKey), sql`${couriers.id} <> ${cid}`)).limit(1)
      if (duplicate) throw new UserError('مفتاح الربط مستخدم لشركة أخرى؛ اختاري مفتاحاً مختلفاً')
    }
    await db.update(couriers).set(values).where(eq(couriers.id, cid))
  })
}

export async function deleteCourier(courierId: number) {
  return run(async () => {
    const cid = id(courierId)
    await db.transaction(async (tx) => {
      await tx.update(orders).set({ courierId: null }).where(eq(orders.courierId, cid))
      await tx.delete(couriers).where(eq(couriers.id, cid))
    })
  })
}

/* ---------------------------------- Orders --------------------------------- */

export type OrderInput = {
  customerName: string
  phone: string
  region: string
  city: string
  area: string
  address?: string
  courierId?: number | null
  trackingNumber?: string
  notes?: string
  discount?: number
  items: { modelId: number; color: string; size?: string; quantity: number }[]
  /** Pieces the customer gives back (exchange). The new pieces go in items. */
  returns?: { modelId: number; color: string; size?: string; quantity: number }[]
  /** Older paired form: one returned piece swapped for one new piece. */
  exchanges?: {
    returnedModelId: number
    returnedColor: string
    returnedSize?: string
    returnedQty: number
    newModelId: number
    newColor: string
    newSize?: string
    newQty: number
  }[]
}

type ParsedLines = ReturnType<typeof parseOrderLines>

/** Validates the product, exchange and returned-piece lines of an order form. */
function parseOrderLines(input: Pick<OrderInput, 'items' | 'exchanges' | 'returns'>) {
  const items = (input.items ?? []).map((i) => ({
    modelId: id(i.modelId),
    color: text(i.color, 60),
    size: text(i.size, 40) || null,
    quantity: qty(i.quantity),
  }))
  const exchanges = (input.exchanges ?? []).map((e) => ({
    returnedModelId: id(e.returnedModelId),
    returnedColor: text(e.returnedColor, 60),
    returnedSize: text(e.returnedSize, 40) || null,
    returnedQty: qty(e.returnedQty),
    newModelId: id(e.newModelId),
    newColor: text(e.newColor, 60),
    newSize: text(e.newSize, 40) || null,
    newQty: qty(e.newQty),
  }))
  const returns = (input.returns ?? []).map((r) => ({
    modelId: id(r.modelId),
    color: text(r.color, 60),
    size: text(r.size, 40) || null,
    quantity: qty(r.quantity),
  }))
  if (items.length + exchanges.length === 0) throw new UserError('أضيفي منتجاً واحداً على الأقل')
  if (items.length > 50 || exchanges.length > 20 || returns.length > 50) throw new UserError('عدد الأسطر كبير جداً')

  const totalQty =
    items.reduce((s, i) => s + i.quantity, 0) + exchanges.reduce((s, e) => s + e.newQty, 0)
  if (totalQty > MAX_QTY) throw new UserError(`الحد الأقصى ${MAX_QTY} قطعة في الطلب الواحد`)
  return { items, exchanges, returns }
}

/**
 * Prices every line from the stored products, checks each colour/size, and moves the stock:
 * new pieces are deducted, returned pieces go back. Must run inside the order's transaction.
 */
async function priceAndReserveLines(tx: Tx, items: ParsedLines['items'], exchanges: ParsedLines['exchanges'], returns: ParsedLines['returns']) {
  const modelIds = [
    ...new Set([
      ...items.map((i) => i.modelId),
      ...exchanges.flatMap((e) => [e.returnedModelId, e.newModelId]),
      ...returns.map((r) => r.modelId),
    ]),
  ]
  // Keep transaction queries sequential on the same PostgreSQL client.
  const modelRows = await tx.select().from(models).where(inArray(models.id, modelIds))
  const colorRows = await tx.select().from(modelColors).where(inArray(modelColors.modelId, modelIds)).for('update')
  const sizeRows = await tx.select().from(modelSizes).where(inArray(modelSizes.modelColorId, colorRows.map((c) => c.id))).for('update')

  const getModel = (mid: number) => {
    const model = modelRows.find((m) => m.id === mid)
    if (!model) throw new UserError('أحد الموديلات غير موجود')
    return model
  }
  const getVariant = (mid: number, colorName: string, sizeName: string | null, required: boolean) => {
    const color = colorRows.find((c) => c.modelId === mid && c.color === colorName)
    if (!color && required) throw new UserError(`اللون "${colorName || '—'}" غير متوفر لموديل ${getModel(mid).name}`)
    if (!color) return null
    const sizes = sizeRows.filter((s) => s.modelColorId === color.id)
    // Without per-size stock rows, the product's size options apply and stock stays on the colour.
    const options = sizes.length ? [] : cleanSizeOptions(getModel(mid).sizeOptions)
    if ((sizes.length || options.length) && !sizeName) throw new UserError(`اختاري المقاس للون ${color.color} من ${getModel(mid).name}`)
    if (!sizes.length && !options.length && sizeName) throw new UserError(`هذا اللون لا يحتوي على مقاسات: ${getModel(mid).name} — ${color.color}`)
    if (options.length && !isSizeOption(options, sizeName)) throw new UserError('المقاس المحدد غير موجود لهذا الموديل')
    const size = sizeName && sizes.length ? sizes.find((s) => s.size === sizeName) : null
    if (sizeName && sizes.length && !size) throw new UserError('المقاس المحدد غير موجود لهذا اللون')
    return { color, size }
  }

  const stockNeeds = new Map<string, { kind: 'color' | 'size'; id: number; needed: number }>()
  const addNeed = (variant: NonNullable<ReturnType<typeof getVariant>>, delta: number) => {
    if (variant.size) {
      if (variant.size.stock === null) return
      const key = `s:${variant.size.id}`
      const current = stockNeeds.get(key)
      stockNeeds.set(key, { kind: 'size', id: variant.size.id, needed: (current?.needed ?? 0) + delta })
    } else if (variant.color.stock !== null) {
      const key = `c:${variant.color.id}`
      const current = stockNeeds.get(key)
      stockNeeds.set(key, { kind: 'color', id: variant.color.id, needed: (current?.needed ?? 0) + delta })
    }
  }

  let itemsTotal = 0
  let costTotal = 0
  const itemRows = items.map((item) => {
    const model = getModel(item.modelId)
    const variant = getVariant(item.modelId, item.color, item.size, true)!
    addNeed(variant, item.quantity)
    itemsTotal += model.price * item.quantity
    costTotal += model.cost * item.quantity
    return { modelId: model.id, modelName: model.name, color: item.color, size: item.size, quantity: item.quantity, unitPrice: model.price, unitCost: model.cost }
  })

  let exchangeDiff = 0
  const exchangeRows: Omit<typeof orderExchanges.$inferInsert, 'orderId'>[] = exchanges.map((ex) => {
    const returned = getModel(ex.returnedModelId)
    const replacement = getModel(ex.newModelId)
    const newVariant = getVariant(ex.newModelId, ex.newColor, ex.newSize, true)!
    addNeed(newVariant, ex.newQty)
    const returnedVariant = getVariant(ex.returnedModelId, ex.returnedColor, ex.returnedSize, true)!
    addNeed(returnedVariant, -ex.returnedQty)
    const diff = replacement.price * ex.newQty - returned.price * ex.returnedQty
    exchangeDiff += diff
    costTotal += replacement.cost * ex.newQty - returned.cost * ex.returnedQty
    return {
      returnedModelId: returned.id, returnedName: returned.name, returnedColor: ex.returnedColor || null,
      returnedSize: ex.returnedSize, returnedQty: ex.returnedQty, returnedPrice: returned.price, returnedCost: returned.cost,
      newModelId: replacement.id, newName: replacement.name, newColor: ex.newColor, newSize: ex.newSize,
      newQty: ex.newQty, newPrice: replacement.price, newCost: replacement.cost, diff,
    }
  })
  // A returned piece on its own: it goes back to stock and its value comes off the order.
  // The new pieces are ordinary items, so the row keeps no "new" side.
  for (const ret of returns) {
    const returned = getModel(ret.modelId)
    addNeed(getVariant(ret.modelId, ret.color, ret.size, true)!, -ret.quantity)
    const diff = -returned.price * ret.quantity
    exchangeDiff += diff
    costTotal -= returned.cost * ret.quantity
    exchangeRows.push({
      returnedModelId: returned.id, returnedName: returned.name, returnedColor: ret.color || null,
      returnedSize: ret.size, returnedQty: ret.quantity, returnedPrice: returned.price, returnedCost: returned.cost,
      newModelId: null, newName: '', newColor: null, newSize: null,
      newQty: 0, newPrice: 0, newCost: 0, diff,
    })
  }

  for (const need of stockNeeds.values()) {
    if (need.needed <= 0) continue
    const row = need.kind === 'size' ? sizeRows.find((s) => s.id === need.id)! : colorRows.find((c) => c.id === need.id)!
    if ((row.stock ?? 0) < need.needed) {
      const colorId = need.kind === 'size' ? sizeRows.find((s) => s.id === need.id)!.modelColorId : need.id
      const parentColor = colorRows.find((c) => c.id === colorId)!
      const model = getModel(parentColor.modelId)
      throw new UserError(`المخزون غير كافٍ: ${model.name} (${parentColor.color}) — المتوفر ${row.stock ?? 0}`)
    }
  }
  for (const need of stockNeeds.values()) {
    if (!need.needed) continue
    if (need.kind === 'size') {
      await tx.update(modelSizes).set({ stock: sql`${modelSizes.stock} - ${need.needed}` }).where(eq(modelSizes.id, need.id))
    } else {
      await tx.update(modelColors).set({ stock: sql`${modelColors.stock} - ${need.needed}` }).where(eq(modelColors.id, need.id))
    }
  }
  return { itemRows, exchangeRows, itemsTotal, costTotal, exchangeDiff }
}

export async function createOrder(input: OrderInput) {
  return run(async () => {
    const customerName = text(input.customerName)
    const phone = toLatinDigits(text(input.phone, 30))
    const city = text(input.city, 80)
    const area = text(input.area, 100)
    const region = text(input.region, 20)
    if (!customerName) throw new UserError('اسم العميلة مطلوب')
    if (!/^[0-9+\-\s]{7,20}$/.test(phone)) throw new UserError('رقم الهاتف غير صالح')
    if (!city) throw new UserError('المدينة مطلوبة')
    const expectedRegion = CITY_REGIONS[city]
    if (expectedRegion && expectedRegion !== region) throw new UserError('منطقة التوصيل لا تتوافق مع المدينة المحددة')
    if (!area) throw new UserError('المنطقة/الحي مطلوب')
    if (!isRegion(region)) throw new UserError('اختاري منطقة التوصيل')

    const { items, exchanges, returns } = parseOrderLines(input)

    const courierId = input.courierId ? id(input.courierId) : null
    const discount = amount(input.discount ?? 0)
    let createdOrderId: number | null = null
    let shouldAutoDispatch = false

    await db.transaction(async (tx) => {
      const { itemRows, exchangeRows, itemsTotal, costTotal, exchangeDiff } = await priceAndReserveLines(tx, items, exchanges, returns)
      const courierRows = courierId ? await tx.select().from(couriers).where(eq(couriers.id, courierId)) : []
      if (courierId && courierRows.length === 0) throw new UserError('شركة التوصيل غير موجودة')
      shouldAutoDispatch = Boolean(courierRows[0]?.active && courierRows[0]?.apiEnabled && courierRows[0]?.sendOnOrderCreate)

      const shippingFee = REGIONS[region].fee
      const discountableSubtotal = itemsTotal + Math.max(0, exchangeDiff)
      const orderSubtotal = Math.max(itemsTotal + shippingFee + exchangeDiff, 0)
      if (discount > discountableSubtotal) throw new UserError('الخصم لا يمكن أن يتجاوز قيمة المنتجات، ولا يشمل رسوم التوصيل')
      const [order] = await tx
        .insert(orders)
        .values({
          customerName,
          phone,
          region,
          city,
          area,
          address: text(input.address, 300) || null,
          courierId,
          trackingNumber: text(input.trackingNumber, 80) || null,
          notes: text(input.notes, 500) || null,
          itemsTotal,
          shippingFee,
          discount,
          exchangeDiff,
          total: Math.max(orderSubtotal - discount, 0),
          costTotal,
          courierFee: courierFeeFor(courierRows[0], region),
        })
        .returning({ id: orders.id })
      createdOrderId = order.id

      if (itemRows.length) await tx.insert(orderItems).values(itemRows.map((r) => ({ ...r, orderId: order.id })))
      if (exchangeRows.length) {
        await tx.insert(orderExchanges).values(exchangeRows.map((r) => ({ ...r, orderId: order.id })))
      }
    })

    // Automatic dispatch is opt-in per courier; selecting a courier alone must never create a shipment.
    if (createdOrderId && courierId && shouldAutoDispatch) {
      const { dispatchShipment } = await import('@/lib/shipping/dispatch')
      await dispatchShipment(createdOrderId)
    }
  }, 'staff')
}

/**
 * Replaces the pieces of an order that is still being prepared (new pieces, returned pieces, discount).
 * The old lines go back to stock first, then the new ones are priced and reserved like a new order.
 * Opost has no API to change a shipment, so for an order already sent the warning holds the text
 * to copy into the shipment there.
 */
export async function updateOrderItems(
  orderId: number,
  input: Pick<OrderInput, 'items' | 'returns' | 'discount'>,
) {
  return run(async () => {
    const oid = id(orderId)
    const { items, exchanges, returns } = parseOrderLines({ items: input.items, returns: input.returns, exchanges: [] })
    const discountInput = amount(input.discount ?? 0)
    let warning: string | undefined
    await db.transaction(async (tx) => {
      const [current] = await tx.select().from(orders).where(eq(orders.id, oid)).for('update')
      if (!current) throw new UserError('الطلب غير موجود')
      if (current.status !== 'preparing') throw new UserError('بنقدر نعدّل قطع الطلب بس وهو "قيد التجهيز". بعد ما يطلع للتوصيل ما بتتعدّل.')
      await adjustOrderStock(tx, oid, 1)
      await tx.delete(orderItems).where(eq(orderItems.orderId, oid))
      await tx.delete(orderExchanges).where(eq(orderExchanges.orderId, oid))
      const { itemRows, exchangeRows, itemsTotal, costTotal, exchangeDiff } = await priceAndReserveLines(tx, items, exchanges, returns)
      const discountableSubtotal = itemsTotal + Math.max(0, exchangeDiff)
      if (discountInput > discountableSubtotal) throw new UserError('الخصم لا يمكن أن يتجاوز قيمة المنتجات، ولا يشمل رسوم التوصيل')
      const total = Math.max(Math.max(itemsTotal + current.shippingFee + exchangeDiff, 0) - discountInput, 0)
      await tx.update(orders).set({ itemsTotal, exchangeDiff, costTotal, discount: discountInput, total }).where(eq(orders.id, oid))
      if (itemRows.length) await tx.insert(orderItems).values(itemRows.map((r) => ({ ...r, orderId: oid })))
      if (exchangeRows.length) await tx.insert(orderExchanges).values(exchangeRows.map((r) => ({ ...r, orderId: oid })))
      if (current.externalShipmentId) {
        const contents = buildPackageContents(itemRows.map((r) => ({ name: r.modelName, color: r.color, size: r.size, quantity: r.quantity })))
        const returned = buildPackageContents(exchangeRows.map((r) => ({ name: r.returnedName, color: r.returnedColor, size: r.returnedSize, quantity: r.returnedQty })))
        const pieces = itemRows.reduce((sum, r) => sum + r.quantity, 0)
        warning = [
          `انحفظ التعديل ✓ — بس الطرد مبعوث لأوبتموس (شحنة ${current.externalShipmentId})، عدّليه عندهم بإيدك:`,
          `• وصف المحتوى: ${contents}`,
          `• العدد: ${pieces}`,
          `• مبلغ التحصيل: ${Math.max(total - current.amountPaid, 0)}`,
          returned ? `• يوجد تبديل ✓ — ملاحظات الإرجاع: ${returned}` : '• بدون تبديل',
        ].join('\n')
      }
    })
    return warning
  }, 'staff')
}

export async function updateOrderStatus(orderId: number, status: string) {
  return run(async () => {
    if (!isStatus(status)) throw new UserError('حالة غير صالحة')
    const oid = id(orderId)
    await db.transaction(async (tx) => {
      const [current] = await tx.select().from(orders).where(eq(orders.id, oid)).for('update')
      if (!current) throw new UserError('الطلب غير موجود')
      const wasInactive = INACTIVE_STATUSES.includes(current.status as StatusKey)
      const isInactive = INACTIVE_STATUSES.includes(status)
      if (wasInactive && status !== current.status) {
        throw new UserError('لا يمكن تغيير حالة طلب ملغي أو مرتجع. أنشئي طلباً جديداً بعد مراجعة المخزون.')
      }
      if (current.status === 'shipped' && !['shipped', 'delivered', 'returned'].includes(status)) {
        throw new UserError('الطلب خرج للتوصيل؛ لا يمكن إعادته إلى التجهيز أو إلغاؤه. إذا عاد الطرد فعلياً، اختاري حالة "راجع".')
      }
      if (current.status === 'delivered' && !['delivered', 'returned'].includes(status)) {
        throw new UserError('الطلب تم تسليمه؛ لا يمكن إلغاءه أو إعادته إلى التجهيز. عند استلام المرتجع اختاري حالة "راجع".')
      }
      if (current.status === 'preparing' && status === 'returned') {
        throw new UserError('الطلب لم يغادر المستودع بعد؛ اختاري حالة "ملغي" إذا لم يعد مطلوباً.')
      }
      if (!wasInactive && isInactive) await adjustOrderStock(tx, oid, 1)

      const now = new Date()
      const leftWarehouse = status === 'shipped' || status === 'delivered' || status === 'returned'
      await tx
        .update(orders)
        .set({
          status,
          shippedAt: leftWarehouse ? (current.shippedAt ?? now) : status === 'preparing' ? null : current.shippedAt,
          deliveredAt: status === 'delivered' ? (current.deliveredAt ?? now) : null,
        })
        .where(eq(orders.id, oid))
    })
  }, 'staff')
}

export async function updateShipping(
  orderId: number,
  input: { courierId: number | null; region: string; trackingNumber?: string },
) {
  return run(async () => {
    const oid = id(orderId)
    const region = text(input.region, 20)
    if (!isRegion(region)) throw new UserError('منطقة غير صالحة')
    const courierId = input.courierId ? id(input.courierId) : null
    const [current] = await db.select().from(orders).where(eq(orders.id, oid))
    if (!current) throw new UserError('الطلب غير موجود')
    const courier = courierId ? (await db.select().from(couriers).where(eq(couriers.id, courierId)))[0] : null
    if (courierId && !courier) throw new UserError('شركة التوصيل غير موجودة')
    const shippingFee = REGIONS[region].fee
    await db
      .update(orders)
      .set({
        courierId,
        region,
        trackingNumber: text(input.trackingNumber, 80) || null,
        externalShipmentId: courierId === current.courierId ? current.externalShipmentId : null,
        syncStatus: courierId === current.courierId ? current.syncStatus : 'not_configured',
        syncError: courierId === current.courierId ? current.syncError : null,
        shippingFee,
        total: Math.max(current.itemsTotal + shippingFee + current.exchangeDiff - current.discount, 0),
        courierFee: courierFeeFor(courier, region),
      })
      .where(eq(orders.id, oid))
    if (courierId && courier && courier.active && courier.apiEnabled && courier.sendOnOrderCreate && (courierId !== current.courierId || !['sent', 'synced'].includes(current.syncStatus))) {
      const { dispatchShipment } = await import('@/lib/shipping/dispatch')
      await dispatchShipment(oid)
    }
  }, 'staff')
}

export async function retryShippingSync(orderId: number) {
  return run(async () => {
    const oid = id(orderId)
    const [order] = await db.select().from(orders).where(eq(orders.id, oid))
    if (!order) throw new UserError('الطلب غير موجود')
    if (!order.courierId) throw new UserError('عيّني شركة توصيل أولاً')
    if (order.syncStatus !== 'failed') throw new UserError('إعادة المحاولة متاحة للشحنات التي فشل إرسالها فقط')
    const { dispatchShipment } = await import('@/lib/shipping/dispatch')
    await dispatchShipment(oid)
    const [updated] = await db.select().from(orders).where(eq(orders.id, oid))
    if (updated?.syncStatus === 'failed') throw new UserError(updated.syncError || 'تعذر إرسال الشحنة')
  }, 'staff')
}

export async function bulkShip(orderIds: number[]) {
  return run(async () => {
    const ids = [...new Set(orderIds.map(id))]
    if (ids.length === 0) return
    const eligible = await db.select({ id: orders.id }).from(orders).where(
      sql`${inArray(orders.id, ids)} and ${orders.status} = 'preparing' and ${orders.courierId} is not null`,
    )
    await db
      .update(orders)
      .set({ status: 'shipped', shippedAt: sql`coalesce(${orders.shippedAt}, now())` })
      .where(sql`${inArray(orders.id, ids)} and ${orders.status} = 'preparing'`)
    // Dispatch is best-effort: orders remain saved even if a carrier API is temporarily unavailable.
    const { dispatchShipment } = await import('@/lib/shipping/dispatch')
    for (const order of eligible) await dispatchShipment(order.id)
  }, 'staff')
}

export async function deleteOrder(orderId: number) {
  return run(async () => {
    const oid = id(orderId)
    await db.transaction(async (tx) => {
      const [current] = await tx.select().from(orders).where(eq(orders.id, oid)).for('update')
      if (!current) return
      if (current.status !== 'preparing' && !INACTIVE_STATUSES.includes(current.status as StatusKey)) {
        throw new UserError('لا يمكن حذف طلب خرج للتوصيل أو تم تسليمه. إذا عاد الطرد فعلياً، غيّري حالته إلى "راجع" للحفاظ على سجل الطلب والمخزون.')
      }
      if (current.status === 'preparing') await adjustOrderStock(tx, oid, 1)
      await tx.delete(orderItems).where(eq(orderItems.orderId, oid))
      await tx.delete(orderExchanges).where(eq(orderExchanges.orderId, oid))
      await tx.delete(orders).where(eq(orders.id, oid))
    })
  })
}
