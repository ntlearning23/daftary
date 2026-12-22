import * as Crypto from 'expo-crypto'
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

const CURRENCY_NAMES: Record<string, { ar: string; en: string }> = {
  IQD: { ar: 'دينار', en: 'Dinar' },
  ILS: { ar: 'شيكل', en: 'Shekel' },
  USD: { ar: 'دولار', en: 'Dollar' },
  EUR: { ar: 'يورو', en: 'Euro' },
  SAR: { ar: 'ريال', en: 'Riyal' },
  AED: { ar: 'درهم', en: 'Dirham' },
  JOD: { ar: 'دينار أردني', en: 'Jordanian dinar' },
  EGP: { ar: 'جنيه', en: 'Pound' },
  TRY: { ar: 'ليرة', en: 'Lira' },
  GBP: { ar: 'جنيه إسترليني', en: 'Pound sterling' },
}

export function currencyName(currency: string, language: Language): string {
  return CURRENCY_NAMES[currency]?.[language] ?? currency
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

export function addMonthsISO(date: string, months: number): string {
  const value = new Date(`${date}T12:00:00`)
  const day = value.getDate()
  value.setMonth(value.getMonth() + months)
  if (value.getDate() !== day) value.setDate(0)
  const offset = value.getTimezoneOffset()
  const local = new Date(value.getTime() - offset * 60_000)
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

export function formatDayHeader(date: string, language: Language): string {
  const value = new Date(`${date}T12:00:00`)
  const weekday = new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', { weekday: 'long' }).format(value)
  const day = String(value.getDate()).padStart(2, '0')
  const month = String(value.getMonth() + 1).padStart(2, '0')
  return `${weekday} ${day}/${month}`
}

export function previousMonthRange(payday: number, from = new Date()): { start: string; end: string } {
  const current = monthRange(payday, from)
  const previousEnd = new Date(`${current.start}T12:00:00`)
  previousEnd.setDate(previousEnd.getDate() - 1)
  return monthRange(payday, previousEnd)
}

export function startOfWeekISO(language: Language, from = new Date()): string {
  const weekStart = language === 'ar' ? 6 : 0
  const date = new Date(from)
  const diff = (date.getDay() - weekStart + 7) % 7
  date.setDate(date.getDate() - diff)
  return toISO(date)
}

export function yearRange(from = new Date()): { start: string; end: string } {
  const year = from.getFullYear()
  return { start: `${year}-01-01`, end: `${year}-12-31` }
}

function toISO(date: Date): string {
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

export async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `daftary:${pin}`)
}

export function uid(): string {
  return Crypto.randomUUID()
}
