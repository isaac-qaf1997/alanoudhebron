'use server'

import { headers } from 'next/headers'
import { db } from '@/lib/db'
import { pushSubscriptions } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/auth/session'
import { getVapidKeys, sendTestNotification } from '@/lib/push'
import { and, eq } from 'drizzle-orm'

export type PushActionResult = { ok: true; message?: string } | { ok: false; error: string }

type SubscriptionInput = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }

function validSubscription(input: SubscriptionInput) {
  const endpoint = typeof input?.endpoint === 'string' ? input.endpoint : ''
  const p256dh = typeof input?.keys?.p256dh === 'string' ? input.keys.p256dh : ''
  const auth = typeof input?.keys?.auth === 'string' ? input.keys.auth : ''
  if (!endpoint.startsWith('https://') || endpoint.length > 1000) return null
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{8,100}$/.test(auth)) return null
  return { endpoint, p256dh, auth }
}

export async function getPushPublicKey(): Promise<{ ok: true; publicKey: string } | { ok: false; error: string }> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: 'سجّلي الدخول أولاً.' }
  try {
    return { ok: true, publicKey: (await getVapidKeys()).publicKey }
  } catch (error) {
    console.error('[push] could not load VAPID keys', error)
    return { ok: false, error: 'تعذّر تجهيز الإشعارات حالياً.' }
  }
}

export async function savePushSubscription(input: SubscriptionInput): Promise<PushActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: 'سجّلي الدخول أولاً.' }
  const subscription = validSubscription(input)
  if (!subscription) return { ok: false, error: 'بيانات الإشعار غير صالحة.' }
  const userAgent = (await headers()).get('user-agent')?.slice(0, 300) ?? null
  // One row per device; if another account used this phone before, the device now belongs to this user.
  await db.insert(pushSubscriptions)
    .values({ userId: user.id, ...subscription, userAgent })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId: user.id, p256dh: subscription.p256dh, auth: subscription.auth, userAgent } })
  return { ok: true }
}

export async function removePushSubscription(endpoint: string): Promise<PushActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: 'سجّلي الدخول أولاً.' }
  if (typeof endpoint !== 'string' || !endpoint) return { ok: true }
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, user.id)))
  return { ok: true }
}

export async function sendTestPush(): Promise<PushActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: 'سجّلي الدخول أولاً.' }
  try {
    const result = await sendTestNotification(user.id, user.role)
    if (!result.sent) return { ok: false, error: 'ما في جهاز مفعّل عليه الإشعارات لهذا الحساب. فعّليها من جديد.' }
    return { ok: true, message: 'انبعت إشعار تجربة، لازم يوصلك خلال ثواني.' }
  } catch (error) {
    console.error('[push] test notification failed', error)
    return { ok: false, error: 'تعذّر إرسال إشعار التجربة.' }
  }
}
