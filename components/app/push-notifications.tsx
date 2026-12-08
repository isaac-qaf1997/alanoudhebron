'use client'

import { useEffect, useState, useTransition } from 'react'
import { Bell, BellOff, BellRing } from 'lucide-react'
import { getPushPublicKey, removePushSubscription, savePushSubscription, sendTestPush } from '@/app/push-actions'
import { cn } from '@/lib/utils'

type State = 'loading' | 'unsupported' | 'needs-install' | 'denied' | 'off' | 'on'

function base64UrlToUint8Array(value: string) {
  const padded = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}

async function registration() {
  // The dashboard and staff shells register their service worker; wait for it, but not forever.
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
  ])
}

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
}

/** "Turn on new-order notifications" card for the installed dashboard / staff app. */
export function PushNotifications({ tone = 'dashboard' }: { tone?: 'dashboard' | 'staff' }) {
  const [state, setState] = useState<State>('loading')
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
      if (!supported) {
        // On iPhone, push only exists inside the app opened from the home screen.
        if (!cancelled) setState(isIos() && !isStandalone() ? 'needs-install' : 'unsupported')
        return
      }
      if (Notification.permission === 'denied') {
        if (!cancelled) setState('denied')
        return
      }
      const reg = await registration()
      const subscription = reg ? await reg.pushManager.getSubscription() : null
      if (subscription && Notification.permission === 'granted') {
        // Keep the server copy in step (e.g. after logging in with another account on this phone).
        await savePushSubscription(subscription.toJSON()).catch(() => undefined)
        if (!cancelled) setState('on')
      } else if (!cancelled) {
        setState('off')
      }
    })().catch(() => { if (!cancelled) setState('off') })
    return () => { cancelled = true }
  }, [])

  function enable() {
    setMessage(null)
    // iOS only shows the permission prompt when it is requested straight from the tap.
    const permission = Notification.requestPermission()
    startTransition(async () => {
      try {
        if ((await permission) !== 'granted') {
          setState(Notification.permission === 'denied' ? 'denied' : 'off')
          return
        }
        const [reg, key] = await Promise.all([registration(), getPushPublicKey()])
        if (!reg) throw new Error('service worker not ready')
        if (!key.ok) throw new Error(key.error)
        const subscription = (await reg.pushManager.getSubscription())
          ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToUint8Array(key.publicKey) })
        const saved = await savePushSubscription(subscription.toJSON())
        if (!saved.ok) throw new Error(saved.error)
        setState('on')
        setMessage({ text: 'تم تفعيل الإشعارات على هذا الجهاز. جرّبي زر "إشعار تجربة".' })
      } catch (error) {
        console.error('[push] enable failed', error)
        setMessage({ text: 'ما زبط تفعيل الإشعارات. سكّري التطبيق وافتحيه من جديد وجربي مرة ثانية.', error: true })
      }
    })
  }

  function disable() {
    setMessage(null)
    startTransition(async () => {
      const reg = await registration()
      const subscription = reg ? await reg.pushManager.getSubscription() : null
      if (subscription) {
        await removePushSubscription(subscription.endpoint)
        await subscription.unsubscribe().catch(() => undefined)
      }
      setState('off')
    })
  }

  function test() {
    setMessage(null)
    startTransition(async () => {
      const result = await sendTestPush()
      setMessage(result.ok ? { text: result.message ?? 'انبعت.' } : { text: result.error, error: true })
    })
  }

  if (state === 'loading' || state === 'unsupported') return null

  const card = tone === 'staff'
    ? 'border-[#e8dfd2] bg-white text-[#35291d]'
    : 'border-border bg-card text-foreground'
  const muted = tone === 'staff' ? 'text-[#8a8175]' : 'text-muted-foreground'
  const primary = tone === 'staff' ? 'bg-[#35291d] text-white' : 'bg-primary text-primary-foreground'
  const outline = tone === 'staff' ? 'border border-[#d8c7a8] text-[#35291d]' : 'border border-border text-foreground'

  return (
    <section aria-label="إشعارات الطلبات" className={cn('rounded-2xl border p-4', card)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {state === 'on' ? <BellRing className="size-5 shrink-0 text-emerald-500" /> : state === 'denied' ? <BellOff className="size-5 shrink-0" /> : <Bell className="size-5 shrink-0" />}
          <div className="min-w-0">
            <p className="text-sm font-bold">{state === 'on' ? 'إشعارات الطلبات مفعّلة على هذا الجهاز' : 'إشعار لكل طلب جديد'}</p>
            <p className={cn('text-xs leading-5', muted)}>
              {state === 'needs-install' && 'على الآيفون الإشعارات بتشتغل بس من التطبيق المثبّت. ثبّتي التطبيق على الشاشة الرئيسية وافتحيه من الأيقونة.'}
              {state === 'denied' && 'الإشعارات مسكّرة لهذا التطبيق. افتحي الإعدادات ← الإشعارات ← التطبيق، وفعّلي "السماح بالإشعارات".'}
              {state === 'off' && 'فعّليها عشان يوصلك إشعار على الجوال أول ما يجي طلب من المتجر، حتى لو التطبيق مسكّر.'}
              {state === 'on' && 'رح يوصلك إشعار مع كل طلب جديد من المتجر.'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {state === 'off' ? <button type="button" onClick={enable} disabled={pending} className={cn('min-h-10 rounded-xl px-4 text-sm font-semibold disabled:opacity-60', primary)}>{pending ? 'لحظة…' : 'فعّلي الإشعارات'}</button> : null}
          {state === 'on' ? (
            <>
              <button type="button" onClick={test} disabled={pending} className={cn('min-h-10 rounded-xl px-4 text-sm font-semibold disabled:opacity-60', primary)}>إشعار تجربة</button>
              <button type="button" onClick={disable} disabled={pending} className={cn('min-h-10 rounded-xl px-3 text-sm disabled:opacity-60', outline)}>إيقاف</button>
            </>
          ) : null}
        </div>
      </div>
      {message ? <p role="status" className={cn('mt-3 text-xs', message.error ? 'text-red-500' : muted)}>{message.text}</p> : null}
    </section>
  )
}
