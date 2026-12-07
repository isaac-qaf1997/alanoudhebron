import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { modelColors, modelSizes, orderExchanges, orderItems } from '@/lib/db/schema'

/** Raised when stock cannot be adjusted; the message is safe to show to staff. */
export class InventoryError extends Error {}

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/**
 * Returns (direction = 1) or deducts (direction = -1) every line of an order,
 * including exchanges, at the level the stock is actually kept: per size when the
 * line has a size, otherwise per colour. Untracked stock (null) is left unchanged.
 * Shared by the admin actions, the Opost poller and carrier webhooks so they all
 * treat sized and untracked products the same way.
 */
export async function adjustOrderStock(tx: Tx, orderId: number, direction: 1 | -1) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId))
  const exchanges = await tx.select().from(orderExchanges).where(eq(orderExchanges.orderId, orderId))
  const colorChanges = new Map<number, number>()
  const sizeChanges = new Map<string, { colorId: number; size: string; delta: number }>()
  const add = async (modelId: number | null, colorName: string | null, sizeName: string | null, delta: number) => {
    if (!modelId) return
    if (!colorName) throw new InventoryError('لا يمكن تحديث المخزون لأن أحد أسطر الطلب لا يحتوي على لون محفوظ.')
    const [color] = await tx.select().from(modelColors).where(and(eq(modelColors.modelId, modelId), eq(modelColors.color, colorName))).limit(1)
    if (!color) throw new InventoryError('تعذر العثور على لون مرتبط بالطلب.')
    // A size chosen from the product's size options has no stock row: its stock lives on the colour.
    const [anySize] = sizeName
      ? await tx.select({ id: modelSizes.id }).from(modelSizes).where(eq(modelSizes.modelColorId, color.id)).limit(1)
      : []
    if (sizeName && anySize) {
      const [size] = await tx.select().from(modelSizes).where(and(eq(modelSizes.modelColorId, color.id), eq(modelSizes.size, sizeName))).limit(1)
      if (!size) throw new InventoryError(`المقاس ${sizeName} لم يعد موجوداً في سجل المخزون.`)
      if (size.stock === null) return
      const key = `${color.id}\u0000${sizeName}`
      const current = sizeChanges.get(key)
      if (current) current.delta += delta
      else sizeChanges.set(key, { colorId: color.id, size: sizeName, delta })
    } else if (color.stock !== null) {
      colorChanges.set(color.id, (colorChanges.get(color.id) ?? 0) + delta)
    }
  }
  for (const item of items) await add(item.modelId, item.color, item.size, direction * item.quantity)
  for (const exchange of exchanges) {
    await add(exchange.newModelId, exchange.newColor, exchange.newSize, direction * exchange.newQty)
    await add(exchange.returnedModelId, exchange.returnedColor, exchange.returnedSize, -direction * exchange.returnedQty)
  }
  for (const [colorId, delta] of colorChanges) {
    if (!delta) continue
    const changed = await tx.update(modelColors).set({ stock: sql`${modelColors.stock} + ${delta}` })
      .where(and(eq(modelColors.id, colorId), sql`${modelColors.stock} >= ${Math.max(0, -delta)}`)).returning({ id: modelColors.id })
    if (!changed.length) throw new InventoryError(delta < 0 ? 'المخزون غير كافٍ لإعادة تفعيل الطلب.' : 'تعذر تحديث مخزون اللون.')
  }
  for (const change of sizeChanges.values()) {
    if (!change.delta) continue
    const changed = await tx.update(modelSizes).set({ stock: sql`${modelSizes.stock} + ${change.delta}` })
      .where(and(eq(modelSizes.modelColorId, change.colorId), eq(modelSizes.size, change.size), sql`${modelSizes.stock} >= ${Math.max(0, -change.delta)}`))
      .returning({ id: modelSizes.id })
    if (!changed.length) throw new InventoryError(change.delta < 0 ? 'المخزون غير كافٍ للمقاس المحدد.' : 'تعذر تحديث مخزون المقاس.')
  }
}
