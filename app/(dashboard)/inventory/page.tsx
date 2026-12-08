import type { Metadata } from 'next'
import { InventoryList } from '@/components/inventory/inventory-list'
import { ModelForm } from '@/components/inventory/model-form'
import { PublishAllDraftsButton } from '@/components/inventory/publish-all-drafts'
import { EmptyState, Panel } from '@/components/ui/panel'
import { getModels } from '@/lib/queries'
import { requireRole } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'المخزون والموديلات | العنود للزي الشرعي' }

export default async function InventoryPage() {
  await requireRole('admin')
  const models = await getModels()
  const pieces = models.reduce((s, m) => s + m.colors.reduce((cs, color) => cs + (color.sizes.length ? color.sizes.reduce((n, size) => n + (size.stock ?? 0), 0) : (color.stock ?? 0)), 0), 0)

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
      {/* Closed by default on phones so the model list is reachable straight away. */}
      <details className="group rounded-2xl border border-border bg-card lg:open:bg-transparent">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span>+ إضافة موديل جديد</span>
          <span className="text-xs font-normal text-muted-foreground group-open:hidden">اضغطي للفتح</span>
        </summary>
        <div className="p-2 pt-0"><ModelForm /></div>
      </details>
      <Panel title="الموديلات" description={`${models.length} موديل · ${pieces} قطعة متوفرة`}><div className="mb-4 flex justify-end"><PublishAllDraftsButton /></div>
        {models.length === 0 ? (
          <EmptyState>لا توجد موديلات بعد. أضيفي أول موديل مع ألوانه وكمياته.</EmptyState>
        ) : (
          <InventoryList models={models} />
        )}
      </Panel>
    </div>
  )
}
