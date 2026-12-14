// Read-only ad spend and results from Meta (Facebook/Instagram) ad accounts.
// META_ADS_TOKEN must be a token with the ads_read permission only: it can read numbers,
// never change, pause or spend anything. It stays on the server and is never sent to the browser.
// META_AD_ACCOUNT_IDS (comma separated) replaces the default accounts below.
const DEFAULT_ACCOUNTS = '1238224826593582,1103086034379852' // العنود للزي شرعي، مطرزات اون لان
const GRAPH = 'https://graph.facebook.com/v23.0'
const CACHE_SECONDS = 600

type Action = { action_type: string; value: string }

export type AdCampaignRow = {
  id: string
  name: string
  objective: string
  spend: number
  impressions: number
  messages: number
  engagement: number
  purchases: number
  purchaseValue: number
  chatPurchases: number
}

export type AdAccountReport = {
  id: string
  name: string
  currency: string
  spend: number
  campaigns: AdCampaignRow[]
  error?: string
}

export type AdsReport =
  | { configured: false }
  | { configured: true; accounts: AdAccountReport[]; totalSpendIls: number; otherCurrencies: boolean; hasErrors: boolean }

function accountIds() {
  return (process.env.META_AD_ACCOUNT_IDS || DEFAULT_ACCOUNTS)
    .split(',')
    .map((id) => id.trim().replace(/^act_/, ''))
    .filter((id) => /^\d+$/.test(id))
}

function sumActions(actions: Action[] | undefined, types: string[]) {
  if (!actions) return 0
  // Meta may report the same purchase under several names; take the largest instead of adding them up.
  return Math.max(0, ...actions.filter((a) => types.includes(a.action_type)).map((a) => Number(a.value) || 0))
}

const MESSAGE_TYPES = ['onsite_conversion.messaging_conversation_started_7d']
const ENGAGEMENT_TYPES = ['post_engagement']
// Store purchases come from the website pixel only. A purchase recorded inside WhatsApp or
// Messenger (a chat marked as an order) is reported as onsite_conversion.purchase, with no amount.
const PURCHASE_TYPES = ['offsite_conversion.fb_pixel_purchase']
const CHAT_PURCHASE_TYPES = ['onsite_conversion.purchase']

async function graph<T>(path: string, params: Record<string, string>, token: string): Promise<T> {
  const url = `${GRAPH}/${path}?${new URLSearchParams(params)}`
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: CACHE_SECONDS },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body?.error?.message || `Meta ${res.status}`)
  return body as T
}

async function accountReport(id: string, from: string, to: string, token: string): Promise<AdAccountReport> {
  const timeRange = JSON.stringify({ since: from, until: to })
  try {
    const [info, insights] = await Promise.all([
      graph<{ name?: string; currency?: string }>(`act_${id}`, { fields: 'name,currency' }, token),
      graph<{ data?: Array<Record<string, unknown>> }>(`act_${id}/insights`, {
        level: 'campaign',
        time_range: timeRange,
        fields: 'campaign_id,campaign_name,objective,spend,impressions,actions,action_values',
        limit: '200',
      }, token),
    ])
    const campaigns: AdCampaignRow[] = (insights.data ?? []).map((row) => ({
      id: String(row.campaign_id ?? ''),
      name: String(row.campaign_name ?? ''),
      objective: String(row.objective ?? ''),
      spend: Number(row.spend) || 0,
      impressions: Number(row.impressions) || 0,
      messages: sumActions(row.actions as Action[], MESSAGE_TYPES),
      engagement: sumActions(row.actions as Action[], ENGAGEMENT_TYPES),
      purchases: sumActions(row.actions as Action[], PURCHASE_TYPES),
      purchaseValue: sumActions(row.action_values as Action[], PURCHASE_TYPES),
      chatPurchases: sumActions(row.actions as Action[], CHAT_PURCHASE_TYPES),
    })).sort((a, b) => b.spend - a.spend)
    return {
      id,
      name: info.name || id,
      currency: info.currency || 'ILS',
      spend: campaigns.reduce((sum, c) => sum + c.spend, 0),
      campaigns,
    }
  } catch (error) {
    return { id, name: id, currency: 'ILS', spend: 0, campaigns: [], error: error instanceof Error ? error.message : 'خطأ غير معروف' }
  }
}

export async function getAdsReport(from: string, to: string): Promise<AdsReport> {
  const token = process.env.META_ADS_TOKEN
  if (!token) return { configured: false }
  const accounts = await Promise.all(accountIds().map((id) => accountReport(id, from, to, token)))
  return {
    configured: true,
    accounts,
    totalSpendIls: accounts.filter((a) => a.currency === 'ILS').reduce((sum, a) => sum + a.spend, 0),
    otherCurrencies: accounts.some((a) => !a.error && a.currency !== 'ILS' && a.spend > 0),
    hasErrors: accounts.some((a) => a.error),
  }
}
