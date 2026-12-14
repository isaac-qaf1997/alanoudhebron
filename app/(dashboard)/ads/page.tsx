import { AlertTriangle, Megaphone } from 'lucide-react'
import { DateRangeFilter } from '@/components/dashboard/date-range-filter'
import { StatCard } from '@/components/dashboard/stat-card'
import { Panel } from '@/components/ui/panel'
import { requireRole } from '@/lib/auth/session'
import { formatMoney, isDateString, localDateString, monthStart } from '@/lib/format'
import { getAdsReport, type AdCampaignRow } from '@/lib/meta-ads'

export const metadata = { title: 'إعلانات ميتا' }

function money(value: number, currency: string) {
  return currency === 'ILS' ? formatMoney(value) : `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${currency}`
}

function results(c: AdCampaignRow, currency: string) {
  const parts: string[] = []
  if (c.purchases) parts.push(`${c.purchases} طلب من المتجر (${money(c.purchaseValue, currency)}) — الطلب بـ ${money(c.spend / c.purchases, currency)}`)
  if (c.chatPurchases) parts.push(`${c.chatPurchases} طلب مسجّل بالمحادثات (واتساب أو ماسنجر)`)
  if (c.messages) parts.push(`${c.messages} محادثة — المحادثة بـ ${money(c.spend / c.messages, currency)}`)
  if (c.engagement) parts.push(`${c.engagement.toLocaleString('en-US')} تفاعل`)
  if (!parts.length) parts.push(`${c.impressions.toLocaleString('en-US')} ظهور`)
  return parts
}

export default async function AdsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireRole('admin')
  const params = await searchParams
  const today = localDateString()
  const from = isDateString(params.from) ? params.from : monthStart(today)
  const to = isDateString(params.to) ? params.to : today
  const report = await getAdsReport(from, to)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-balance">إعلانات ميتا</h1>
          <p className="text-sm text-muted-foreground">
            {'المصروف والنتائج من '}
            <span className="font-medium text-foreground">{from}</span>
            {' إلى '}
            <span className="font-medium text-foreground">{to}</span>
          </p>
        </div>
        <DateRangeFilter from={from} to={to} today={today} />
      </div>

      {!report.configured ? (
        <Panel title="الإعلانات لسا مش مربوطة">
          <p className="text-sm text-muted-foreground text-pretty">
            لازم ينضاف مفتاح القراءة من ميتا (صلاحية ads_read بس) بإعدادات Vercel باسم META_ADS_TOKEN. هاد المفتاح بيقرأ الأرقام بس، وما بيقدر يغيّر أو يوقف أو يصرف أي شي.
          </p>
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="مصروف الإعلانات" value={formatMoney(report.totalSpendIls)} hint={`${report.accounts.length} حساب إعلاني`} icon={Megaphone} tone="warning" />
          </div>

          {report.accounts.map((account) => (
            <Panel
              key={account.id}
              title={account.name}
              description={account.error ? undefined : `صرف ${money(account.spend, account.currency)} · ${account.campaigns.length} حملة`}
            >
              {account.error ? (
                <p className="flex items-start gap-2 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>ما قدرنا نقرأ هاد الحساب: {account.error}</span>
                </p>
              ) : account.campaigns.length === 0 ? (
                <p className="text-sm text-muted-foreground">ما في صرف بهاي الفترة.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {account.campaigns.map((c) => (
                    <li key={c.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                      <div className="min-w-0">
                        <p className="font-medium text-pretty">{c.name}</p>
                        {results(c, account.currency).map((line) => (
                          <p key={line} className="text-xs text-muted-foreground">{line}</p>
                        ))}
                      </div>
                      <p className="shrink-0 font-semibold tabular-nums">{money(c.spend, account.currency)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ))}

          <p className="text-xs text-muted-foreground text-pretty">
            الأرقام من ميتا نفسها وبتتحدّث كل 10 دقايق تقريباً. عدد الطلبات من المتجر تقدير من ميتا، وطلبات واتساب ما بتنحسب فيه.
          </p>
        </>
      )}
    </div>
  )
}
