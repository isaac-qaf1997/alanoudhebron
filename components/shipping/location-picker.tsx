'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Building2, ChevronDown, MapPin, Search, X } from 'lucide-react'

export type PickerOption = { id: string; name: string; hint?: string; imageUrl?: string }

const normalize = (value: string) => value.normalize('NFKC').toLowerCase()
  .replace(/[ً-ٰٟ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/\s+/g, ' ').trim()

type Props = {
  /** Sheet title, e.g. "اختيار المدينة". */
  title: string
  placeholder: string
  value: string
  options: PickerOption[]
  onSelect: (option: PickerOption) => void
  onManual?: () => void
  manualLabel?: string
  icon?: 'city' | 'area'
  /** Look for the trigger button: "courier" matches the checkout's light-on-dark style, "dashboard" the admin inputs. */
  variant?: 'courier' | 'dashboard'
  disabled?: boolean
  required?: boolean
}

/**
 * A select that opens a bottom sheet with a search box, like the courier's own app.
 * Keeps a hidden required input so the surrounding form still validates.
 */
export function LocationPicker({ title, placeholder, value, options, onSelect, onManual, manualLabel, icon = 'city', variant = 'courier', disabled, required }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [mounted, setMounted] = useState(false)
  // The part of the screen the phone keyboard leaves visible; the sheet sits inside it so the results stay above the keyboard.
  const [viewport, setViewport] = useState<{ top: number; height: number } | null>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey) }
  }, [open])

  useEffect(() => {
    const vv = window.visualViewport
    if (!open || !vv) return
    const update = () => setViewport({ top: vv.offsetTop, height: vv.height })
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => { vv.removeEventListener('resize', update); vv.removeEventListener('scroll', update); setViewport(null) }
  }, [open])

  const visible = useMemo(() => {
    const words = normalize(query).split(' ').filter(Boolean)
    if (!words.length) return options
    return options.filter((option) => {
      const name = normalize(option.name)
      const hint = normalize(option.hint ?? '')
      return words.every((word) => name.includes(word) || hint.includes(word))
    })
  }, [options, query])

  function close() {
    setOpen(false)
    setQuery('')
  }

  const Icon = icon === 'city' ? Building2 : MapPin

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={variant === 'dashboard'
          ? 'flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background/60 px-3 text-start text-base text-foreground disabled:opacity-50 sm:text-sm'
          : 'mt-2 flex w-full items-center justify-between gap-2 rounded-xl border border-[#765b3b] bg-[#100c09] p-3 text-start text-[#f5e5ca] disabled:opacity-60'}
      >
        <span className={`truncate ${value ? '' : variant === 'dashboard' ? 'text-muted-foreground' : 'text-[#9c8a70]'}`}>{value || placeholder}</span>
        <ChevronDown className="size-4 shrink-0 text-[#bca681]" />
      </button>
      {/* Keeps native "required" validation working for the visible button. */}
      <input tabIndex={-1} aria-hidden="true" required={required} value={value} onChange={() => undefined} className="pointer-events-none absolute h-0 w-0 opacity-0" />
      {open && mounted ? createPortal(
        <div className="fixed inset-x-0 top-0 z-[100] flex h-dvh items-end justify-center bg-black/60 sm:items-center" style={viewport ? { top: viewport.top, height: viewport.height } : undefined} onClick={close} dir="rtl">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[85%] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white text-[#24170d] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <h2 className="text-lg font-bold">{title}</h2>
              <button type="button" onClick={close} aria-label="إغلاق" className="rounded-full p-1 text-[#6b5a45]"><X className="size-5" /></button>
            </div>
            <label className="relative mx-4 mb-2 block">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[#9c8a70]" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(event) => { setQuery(event.target.value); listRef.current?.scrollTo({ top: 0 }) }}
                placeholder="بحث"
                aria-label={`بحث في ${title}`}
                className="h-12 w-full rounded-2xl border border-[#d9cbb5] bg-[#faf7f2] ps-9 pe-3 text-base text-[#24170d] outline-none focus:border-[#8f6a39]"
              />
            </label>
            <ul ref={listRef} className="flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
              {visible.map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    onClick={() => { onSelect(option); close() }}
                    className={`flex w-full items-center gap-3 border-b border-[#eee5d8] px-5 py-3 text-start text-base ${option.name === value ? 'bg-[#f6efe3] font-semibold' : ''}`}
                  >
                    {option.imageUrl
                      ? <img src={option.imageUrl} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg object-cover" />
                      : <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#3a2a1a] text-[#f0d6a8]"><Icon className="size-5" /></span>}
                    <span className="flex min-w-0 flex-col">
                      <span>{option.name}</span>
                      {option.hint ? <span className="text-xs font-normal text-[#7d6c57]">{option.hint}</span> : null}
                    </span>
                  </button>
                </li>
              ))}
              {!visible.length ? <li className="px-5 py-6 text-center text-sm text-[#7d6c57]">ما في نتيجة لـ "{query}"</li> : null}
              {onManual ? <li>
                <button type="button" onClick={() => { onManual(); close() }} className="w-full px-5 py-4 text-start text-sm text-[#8f6a39] underline underline-offset-4">{manualLabel}</button>
              </li> : null}
            </ul>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  )
}
