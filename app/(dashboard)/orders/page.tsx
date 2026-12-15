import type { Metadata } from 'next'
import { OrdersWorkspace } from '@/components/orders/orders-workspace'
import { requireUser } from '@/lib/auth/session'
import { getCouriers, getModels, getOrders } from '@/lib/queries'
import { toOrderDisplay } from '@/lib/order-display'

export const metadata: Metadata = { title: 'الطلبات | العنود للزي الشرعي' }

export default async function OrdersPage() {
  const user = await requireUser()
  const [models, couriers, orders] = await Promise.all([getModels(), getCouriers(), getOrders()])
  const orderModels = models.map(({ cost: _cost, ...model }) => model)
  const orderCouriers = couriers.map(({ id, name }) => ({ id, name }))

  return (
    <OrdersWorkspace
      models={orderModels}
      couriers={orderCouriers}
      orders={orders.map(toOrderDisplay)}
      isAdmin={user.role === 'admin'}
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[440px_minmax(0,1fr)]"
    />
  )
}
