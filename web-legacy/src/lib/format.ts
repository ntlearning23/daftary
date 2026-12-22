import type { Language } from './types'

const ZERO_DECIMAL = new Set(['IQD', 'JPY', 'KRW'])

export function currencyDigits(currency: string): number {
  return ZERO_DECIMAL.has(currency) ? 0 : 2
}

export function formatAmount(amount: number, currency: string, language: Language): string {
  const digits = currencyDigits(currency)
  return new Intl.NumberFormat(language === 'ar' ? 'ar' : 'en', {
    numberingSystem: 'latn',
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(amount)
}

export function currencySymbol(currency: string, language: Language): string {
  try {
    const part = new Intl.NumberFormat(language === 'ar' ? 'ar' : 'en', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find((item) => item.type === 'currency')
    return part?.value ?? currency
  } catch {
    return currency
  }
}

export function formatMoney(amount: number, currency: string, language: Language): string {
  const digits = currencyDigits(currency)
  try {
    return new Intl.NumberFormat(language === 'ar' ? 'ar' : 'en', {
      style: 'currency',
      currency,
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
    }).format(amount)
  } catch {
    return `${amount.toFixed(digits)} ${currency}`
  }
}

export function daysUntil(endISO: string): number {
  const end = new Date(`${endISO}T12:00:00`)
  const today = new Date(`${todayISO()}T12:00:00`)
  return Math.max(0, Math.round((end.getTime() - today.getTime()) / 86_400_000))
}

export function daysAgoISO(days: number): string {
  const now = new Date()
  now.setDate(now.getDate() - days)
  const offset = now.getTimezoneOffset()
  const local = new Date(now.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

export function todayISO(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  const local = new Date(now.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

export function monthRange(payday: number, from = new Date()): { start: string; end: string } {
  const day = Math.min(Math.max(payday, 1), 28)
  const year = from.getFullYear()
  const month = from.getMonth()
  const startDate = from.getDate() >= day ? new Date(year, month, day) : new Date(year, month - 1, day)
  const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, day - 1)
  return { start: toISO(startDate), end: toISO(endDate) }
}

export function inRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end
}

export function formatDay(date: string, language: Language): string {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${date}T12:00:00`))
}

function toISO(date: Date): string {
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`daftary:${pin}`)
  const buffer = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function uid(): string {
  return crypto.randomUUID()
}
