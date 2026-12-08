import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { eq, inArray, sql } from 'drizzle-orm'
import webpush from 'web-push'
import { db } from '@/lib/db'
import { appSecrets, pushSubscriptions, users } from '@/lib/db/schema'
import { SITE_URL } from '@/lib/constants'

/**
 * Web push for the installed dashboard / staff apps (free, no Apple developer account:
 * iOS 16.4+ delivers push to web apps added to the home screen).
 *
 * The VAPID key pair comes from VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY when set, otherwise it
 * is generated once and kept in app_secrets, the private key encrypted with a key derived
 * from AUTH_SECRET, so nothing has to be configured by hand.
 */

type VapidKeys = { publicKey: string; privateKey: string }
export type PushPayload = { title: string; body: string; url: string; tag?: string }

const PUBLIC_KEY = 'vapid_public_key'
const PRIVATE_KEY = 'vapid_private_key'

function encryptionKey() {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32) throw new Error('AUTH_SECRET must be configured with at least 32 characters')
  return createHash('sha256').update(`alanoud-push:${secret}`).digest()
}

function encrypt(value: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), data.toString('base64url')].join('.')
}

function decrypt(value: string) {
  const [version, iv, tag, data] = value.split('.')
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Unrecognised encrypted value')
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8')
}

let cachedKeys: VapidKeys | null = null

export async function getVapidKeys(): Promise<VapidKeys> {
  if (cachedKeys) return cachedKeys
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    cachedKeys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY }
    return cachedKeys
  }
  const generated = webpush.generateVAPIDKeys()
  // Two first requests may race; the advisory lock makes the second one keep the first pair.
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('alanoud_vapid_keys'))`)
    const existing = await tx.select({ key: appSecrets.key }).from(appSecrets).where(inArray(appSecrets.key, [PUBLIC_KEY, PRIVATE_KEY]))
    if (existing.length === 2) return
    await tx.delete(appSecrets).where(inArray(appSecrets.key, [PUBLIC_KEY, PRIVATE_KEY]))
    await tx.insert(appSecrets).values([
      { key: PUBLIC_KEY, value: generated.publicKey },
      { key: PRIVATE_KEY, value: encrypt(generated.privateKey) },
    ])
  })
  const rows = await db.select().from(appSecrets).where(inArray(appSecrets.key, [PUBLIC_KEY, PRIVATE_KEY]))
  const publicKey = rows.find((row) => row.key === PUBLIC_KEY)?.value
  const privateValue = rows.find((row) => row.key === PRIVATE_KEY)?.value
  if (!publicKey || !privateValue) throw new Error('VAPID keys are missing')
  cachedKeys = { publicKey, privateKey: decrypt(privateValue) }
  return cachedKeys
}

function vapidSubject() {
  return process.env.VAPID_SUBJECT || SITE_URL
}

type Target = { id: number; endpoint: string; p256dh: string; auth: string; role: 'admin' | 'staff' }

async function deliver(targets: Target[], payloadFor: (target: Target) => PushPayload) {
  if (!targets.length) return { sent: 0, failed: 0 }
  const keys = await getVapidKeys()
  const options = { vapidDetails: { subject: vapidSubject(), publicKey: keys.publicKey, privateKey: keys.privateKey }, TTL: 60 * 60 * 24, urgency: 'high' as const }
  const expired: number[] = []
  const delivered: number[] = []
  let failed = 0
  await Promise.all(targets.map(async (target) => {
    try {
      await webpush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, JSON.stringify(payloadFor(target)), options)
      delivered.push(target.id)
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode
      // 404/410: the device removed the app or turned notifications off; forget it.
      if (status === 404 || status === 410) expired.push(target.id)
      else {
        failed += 1
        console.error('[push] delivery failed', status, (error as Error).message)
      }
    }
  }))
  if (expired.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, expired))
  if (delivered.length) await db.update(pushSubscriptions).set({ lastUsedAt: new Date() }).where(inArray(pushSubscriptions.id, delivered))
  return { sent: delivered.length, failed }
}

async function targetsFor(userId?: number): Promise<Target[]> {
  const query = db.select({
    id: pushSubscriptions.id,
    endpoint: pushSubscriptions.endpoint,
    p256dh: pushSubscriptions.p256dh,
    auth: pushSubscriptions.auth,
    role: users.role,
  }).from(pushSubscriptions).innerJoin(users, eq(users.id, pushSubscriptions.userId))
  return userId
    ? query.where(sql`${users.active} AND ${pushSubscriptions.userId} = ${userId}`)
    : query.where(eq(users.active, true))
}

/** Tell every active admin and staff device about a new store order. Never throws. */
export async function notifyNewOrder(order: { id: number; customerName: string; city: string; total: number; quantity: number }) {
  try {
    const body = `${order.customerName} · ${order.city} · ${order.total.toFixed(2)} ₪ · ${order.quantity} ${order.quantity === 1 ? 'قطعة' : 'قطع'}`
    return await deliver(await targetsFor(), (target) => ({
      title: `طلب جديد #${order.id}`,
      body,
      url: target.role === 'admin' ? '/orders' : '/staff/orders',
      tag: `order-${order.id}`,
    }))
  } catch (error) {
    console.error(`[push] new-order notification failed for order ${order.id}`, error)
    return { sent: 0, failed: 0 }
  }
}

/** Send a test notification to the given user's own devices. */
export async function sendTestNotification(userId: number, role: 'admin' | 'staff') {
  return deliver(await targetsFor(userId), () => ({
    title: 'تجربة الإشعارات ✅',
    body: 'الإشعارات شغالة على هذا الجهاز. رح يوصلك إشعار مع كل طلب جديد من المتجر.',
    url: role === 'admin' ? '/admin' : '/staff',
    tag: 'test',
  }))
}
