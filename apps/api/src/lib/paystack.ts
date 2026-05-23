import { env } from '../config/env'

const BASE = 'https://api.paystack.co'

async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = await res.json() as { status: boolean; message: string; data: T }
  if (!json.status) throw new Error(json.message ?? 'Paystack request failed')
  return json.data
}

export interface PaystackInitData {
  authorization_url: string
  access_code: string
  reference: string
}

export interface PaystackVerifyData {
  status: string
  reference: string
  amount: number
  paid_at: string
  customer: { email: string }
  metadata: Record<string, unknown>
}

export const paystack = {
  initializeTransaction: (params: {
    email: string
    amount: number
    reference: string
    callback_url: string
    metadata: Record<string, unknown>
  }) => request<PaystackInitData>('POST', '/transaction/initialize', params),

  verifyTransaction: (reference: string) =>
    request<PaystackVerifyData>('GET', `/transaction/verify/${encodeURIComponent(reference)}`),
}
