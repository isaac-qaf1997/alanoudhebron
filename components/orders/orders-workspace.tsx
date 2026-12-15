'use client'

import { useState } from 'react'
import { OrderForm } from '@/components/orders/order-form'
import { OrdersList } from '@/components/orders/orders-list'
import type { ModelWithColors } from '@/lib/queries'
import type { OrderDisplay } from '@/lib/order-display'

/** The order form and the orders list together, so an order in the list can be opened in the form for editing. */
export function OrdersWorkspace({
  models,
  couriers,
  orders,
  isAdmin,
  className,
}: {
  models: Omit<ModelWithColors, 'cost'>[]
  couriers: { id: number; name: string }[]
  orders: OrderDisplay[]
  isAdmin: boolean
  className?: string
}) {
  const [editing, setEditing] = useState<OrderDisplay | null>(null)

  return (
    <div className={className}>
      <OrderForm models={models} couriers={couriers} editOrder={editing} onEditDone={() => setEditing(null)} />
      <OrdersList orders={orders} isAdmin={isAdmin} onEdit={setEditing} />
    </div>
  )
}
