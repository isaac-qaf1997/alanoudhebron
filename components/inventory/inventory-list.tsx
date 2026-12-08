'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { ModelCard } from '@/components/inventory/model-card'
import { PRODUCT_CATEGORIES } from '@/lib/categories'
import type { ModelWithColors } from '@/lib/queries'
import { cn } from '@/lib/utils'

type Status = 'all' | 'published' | 'draft' | 'low'

const statuses: { key: Status; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'published', label: 'منشور' },
  { key: 'draft', label: 'مسودة' },
  { key: 'low', label: 'قارب ينفد' },
]

function isLow(model: ModelWithColors) {
  return model.colors.some((color) => color.sizes.length
    ? color.sizes.some((size) => size.stock !== null && size.stock <= 2)
    : color.stock !== null && color.stock <= 2)
}

const normalize = (value: string) => value.normalize('NFKC').toLowerCase()
  .replace(/[ً-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim()

/** Compact, searchable list of models; each one opens for editing on tap. */
export function InventoryList({ models }: { models: ModelWithColors[] }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState<Status>('all')

  const categories = useMemo(() => PRODUCT_CATEGORIES.filter((name) => models.some((model) => (model.category || 'تشكيلات أخرى') === name)), [models])

  const visible = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean)
    return models.filter((model) => {
      if (category && (model.category || 'تشكيلات أخرى') !== category) return false
      if (status === 'published' && !model.isPublished) return false
      if (status === 'draft' && model.isPublished) return false
      if (status === 'low' && !isLow(model)) return false
      if (!words.length) return true
      const haystack = normalize([model.name, model.sku ?? '', String(model.id), ...model.colors.map((color) => color.color)].join(' '))
      return words.every((word) => haystack.includes(word))
    })
  }, [models, query, category, status])

  const chip = (active: boolean) => cn('shrink-0 rounded-full border px-3 py-1.5 text-xs', active ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground')

  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحثي باسم الموديل أو اللون…"
          aria-label="بحث في الموديلات"
          className="h-11 w-full rounded-xl border border-input bg-background ps-9 pe-3 text-sm"
        />
      </label>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {statuses.map((item) => <button key={item.key} type="button" onClick={() => setStatus(item.key)} className={chip(status === item.key)}>{item.label}</button>)}
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button type="button" onClick={() => setCategory('')} className={chip(!category)}>كل الأقسام</button>
        {categories.map((name) => <button key={name} type="button" onClick={() => setCategory(name)} className={chip(category === name)}>{name}</button>)}
      </div>
      <p className="text-xs text-muted-foreground">{visible.length} من {models.length} موديل · اضغطي على الموديل لتعديله</p>
      {visible.length ? (
        <ul className="grid grid-cols-1 gap-2 xl:grid-cols-2">
          {visible.map((model) => <li key={model.id}><ModelCard model={model} /></li>)}
        </ul>
      ) : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">ما في موديلات بهاد البحث.</p>}
    </div>
  )
}
