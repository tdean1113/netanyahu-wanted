import type { DonationOrgId } from './donations'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      /* ignore */
    }
    throw new Error(message)
  }

  return res.json() as Promise<T>
}

export interface InventoryResponse {
  sold: number
  remaining: number
  edition: number
}

export interface CheckoutResponse {
  url: string
}

export interface AdminSummaryOrg {
  orgId: DonationOrgId | string
  label: string
  medals: number
  donationAud: number
  productionAud: number
}

export interface AdminSummaryResponse {
  inventory: InventoryResponse
  byOrg: AdminSummaryOrg[]
  totalMedalsSold: number
  totalDonationAud: number
  totalProductionAud: number
}

export function getInventory() {
  return request<InventoryResponse>('/api/inventory')
}

export interface DonationTotalResponse {
  totalDonationAud: number
  medalsSold: number
}

export function getDonationTotal() {
  return request<DonationTotalResponse>('/api/donations/total')
}

export function createCheckout(
  quantity: number,
  donations: Partial<Record<DonationOrgId, number>>,
) {
  return request<CheckoutResponse>('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({ quantity, donations }),
  })
}

function isTransientCheckoutFailure(message: string) {
  return /503|502|504|failed to fetch|load failed|networkerror|not available yet/i.test(
    message,
  )
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

/** Retry Cloud Run cold-start 503s instead of sending the shopper to /unavailable. */
export async function createCheckoutWithRetry(
  quantity: number,
  donations: Partial<Record<DonationOrgId, number>>,
) {
  let lastError: unknown
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      return await createCheckout(quantity, donations)
    } catch (err) {
      lastError = err
      const message = err instanceof Error ? err.message : String(err)
      if (attempt === 4 || !isTransientCheckoutFailure(message)) throw err
      await sleep(1500 * attempt)
    }
  }
  throw lastError
}

/** Top-level navigation checkout — works in Instagram / in-app browsers where fetch fails. */
export function startCheckoutViaNavigation(
  quantity: number,
  donations: Partial<Record<DonationOrgId, number>>,
) {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = `${API_BASE}/api/checkout/start`
  form.style.display = 'none'

  const qty = document.createElement('input')
  qty.type = 'hidden'
  qty.name = 'quantity'
  qty.value = String(quantity)
  form.appendChild(qty)

  const donationsField = document.createElement('input')
  donationsField.type = 'hidden'
  donationsField.name = 'donations'
  donationsField.value = JSON.stringify(donations)
  form.appendChild(donationsField)

  document.body.appendChild(form)
  form.submit()
}

export function isRestrictedInAppBrowser() {
  const ua = navigator.userAgent || ''
  return /Instagram|FBAN|FBAV|Line\//i.test(ua)
}

export function isCheckoutUnavailableError(message: string) {
  return /503|502|500|504|failed to fetch|load failed|networkerror|unavailable|checkout failed/i.test(
    message,
  )
}

export async function isApiReachable() {
  if (!API_BASE) return false
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(`${API_BASE}/health`, { cache: 'no-store' })
      if (res.ok) return true
    } catch {
      /* Cloud Run cold start */
    }
    await sleep(1500 * attempt)
  }
  return false
}


export function adminLogin(password: string) {
  return request<{ token: string }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  })
}

export function getAdminSummary(token: string) {
  return request<AdminSummaryResponse>('/api/admin/summary', {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function getExportUrl(token: string) {
  const base = import.meta.env.VITE_API_BASE_URL ?? ''
  return `${base}/api/admin/export?token=${encodeURIComponent(token)}`
}

export function sendOrderConfirmation(orderId: string) {
  return request<{ ok: boolean; sent?: boolean; reason?: string }>(
    `/api/orders/${encodeURIComponent(orderId)}/send-confirmation`,
    { method: 'POST' },
  )
}

export function resendAdminConfirmation(
  token: string,
  input: { receiptNumber?: string; buyerName?: string; orderId?: string },
) {
  return request<{
    ok: boolean
    orderId: string
    sent: boolean
    reason?: string
  }>('/api/admin/resend-confirmation', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
  })
}
