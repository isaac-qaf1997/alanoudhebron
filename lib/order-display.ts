import type { OrderFull } from '@/lib/queries'

export type OrderDisplay = Pick<
  OrderFull,
  | 'id' | 'customerName' | 'phone' | 'region' | 'city' | 'area' | 'address'
  | 'trackingNumber' | 'status' | 'shippingFee' | 'discount' | 'couponCode' | 'notes'
  | 'shippedAt' | 'deliveredAt' | 'createdAt' | 'total'
  | 'syncError' | 'courierName' | 'carrierStatusLabel' | 'carrierStatusUpdatedAt' | 'carrierTrackingNumber' | 'carrierShipmentId' | 'shippingError'
> & {
  items: Pick<OrderFull['items'][number], 'id' | 'modelId' | 'modelName' | 'color' | 'size' | 'quantity' | 'unitPrice'>[]
  exchanges: Pick<OrderFull['exchanges'][number], 'id' | 'returnedModelId' | 'newModelId' | 'returnedName' | 'returnedColor' | 'returnedSize' | 'returnedQty' | 'newName' | 'newColor' | 'newSize' | 'newQty' | 'diff'>[]
}

export function toOrderDisplay(order: OrderFull): OrderDisplay {
  return {
    id: order.id, customerName: order.customerName, phone: order.phone,
    region: order.region, city: order.city, area: order.area, address: order.address,
    trackingNumber: order.trackingNumber, status: order.status,
    shippingFee: order.shippingFee, discount: order.discount, couponCode: order.couponCode, notes: order.notes,
    shippedAt: order.shippedAt, deliveredAt: order.deliveredAt,
    createdAt: order.createdAt, total: order.total,
    syncError: order.syncError, courierName: order.courierName,
    carrierStatusLabel: order.carrierStatusLabel,
    carrierStatusUpdatedAt: order.carrierStatusUpdatedAt,
    carrierTrackingNumber: order.carrierTrackingNumber,
    carrierShipmentId: order.carrierShipmentId,
    shippingError: order.shippingError,
    items: order.items.map(({ id, modelId, modelName, color, size, quantity, unitPrice }) => ({ id, modelId, modelName, color, size, quantity, unitPrice })),
    exchanges: order.exchanges.map(({ id, returnedModelId, newModelId, returnedName, returnedColor, returnedSize, returnedQty, newName, newColor, newSize, newQty, diff }) => ({ id, returnedModelId, newModelId, returnedName, returnedColor, returnedSize, returnedQty, newName, newColor, newSize, newQty, diff })),
  }
}
