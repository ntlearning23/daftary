export type Language = 'ar' | 'en'
export type TxType = 'expense' | 'income'
export type PaymentMethod = 'cash' | 'card'
export type DebtDirection = 'iOwe' | 'owedToMe'
export type TrackingMode = 'budget' | 'balance'

export type Settings = {
  id: 'app'
  language: Language
  pinHash: string | null
  setupDone: boolean
  currentAccountId: string
}

export type Account = {
  id: string
  name: string
  currency: string
  monthlyBudget: number
  payday: number
  trackingMode: TrackingMode
  icon?: string
}

export type AppSettings = Settings & {
  currency: string
  monthlyBudget: number
  payday: number
  accountName: string
  trackingMode: TrackingMode
}

export type Category = {
  id: string
  nameAr: string
  nameEn: string
  type: TxType
  color: string
  icon?: string
}

export type Transaction = {
  id: string
  accountId: string
  type: TxType
  amount: number
  categoryId: string
  date: string
  note: string
  createdAt: number
  paymentMethod?: PaymentMethod
  recurring?: boolean
}

export type Goal = {
  id: string
  accountId: string
  name: string
  target: number
  saved: number
}

export type Debt = {
  id: string
  accountId: string
  name: string
  amount: number
  remaining: number
  direction: DebtDirection
  note: string
}

export type Asset = {
  id: string
  accountId: string
  name: string
  value: number
  note: string
}

export type BackupData = {
  version: 1 | 2
  exportedAt: string
  settings: Settings | (Settings & { currency?: string; monthlyBudget?: number; payday?: number })
  accounts?: Account[]
  categories: Category[]
  transactions: Array<Transaction | (Omit<Transaction, 'accountId'> & { accountId?: string })>
  goals: Array<Goal | (Omit<Goal, 'accountId'> & { accountId?: string })>
  debts: Array<Debt | (Omit<Debt, 'accountId'> & { accountId?: string })>
  assets: Array<Asset | (Omit<Asset, 'accountId'> & { accountId?: string })>
}

export const CURRENCIES = ['IQD', 'ILS', 'USD', 'EUR', 'SAR', 'AED', 'JOD', 'EGP', 'TRY', 'GBP'] as const

export const CATEGORY_EMOJI: Record<string, string> = {
  food: '🍽️',
  transport: '🚗',
  housing: '🏠',
  health: '💊',
  shopping: '🛍️',
  bills: '🧾',
  subs: '📺',
  fun: '🎮',
  edu: '📚',
  'other-exp': '📦',
  salary: '💼',
  gift: '🎁',
  'other-inc': '➕',
}

export const CATEGORY_ICON_CHOICES = [
  '🚬',
  '☕',
  '⚔️',
  '🐾',
  '🏆',
  '🎁',
  '🍔',
  '⛽',
  '🧾',
  '🎓',
  '💼',
  '🔧',
  '👶',
  '📦',
  '🎬',
  '🏦',
  '📱',
  '🛒',
  '🍽️',
  '🚗',
  '🏠',
  '💊',
  '🛍️',
  '📺',
  '🎮',
  '📚',
  '✈️',
  '👕',
  '💡',
  '🧴',
  '🚌',
  '🏋️',
  '🎵',
  '📷',
  '🧹',
  '🐶',
]

export const CATEGORY_COLORS = [
  '#e0a15a',
  '#e07a6a',
  '#b56ad6',
  '#6b6ad6',
  '#4d7fe0',
  '#3aa39a',
  '#7dce7a',
  '#3f6f62',
  '#c45c5c',
  '#8d8d8d',
  '#8a6a52',
  '#8fbf5a',
]

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', nameAr: 'طعام', nameEn: 'Food', type: 'expense', color: '#c45c26', icon: '🍽️' },
  { id: 'transport', nameAr: 'مواصلات', nameEn: 'Transport', type: 'expense', color: '#2f6f8f', icon: '🚗' },
  { id: 'housing', nameAr: 'إيجار', nameEn: 'Rent', type: 'expense', color: '#6b4f3a', icon: '🏠' },
  { id: 'health', nameAr: 'صحة', nameEn: 'Health', type: 'expense', color: '#b23a48', icon: '💊' },
  { id: 'shopping', nameAr: 'تسوق', nameEn: 'Shopping', type: 'expense', color: '#7a4ea3', icon: '🛍️' },
  { id: 'bills', nameAr: 'فواتير', nameEn: 'Bills', type: 'expense', color: '#3d6b4f', icon: '🧾' },
  { id: 'subs', nameAr: 'اشتراكات', nameEn: 'Subscriptions', type: 'expense', color: '#c08a2e', icon: '📺' },
  { id: 'fun', nameAr: 'ترفيه', nameEn: 'Fun', type: 'expense', color: '#d06b4f', icon: '🎮' },
  { id: 'edu', nameAr: 'تعليم', nameEn: 'Education', type: 'expense', color: '#3f5f9a', icon: '📚' },
  { id: 'other-exp', nameAr: 'أخرى', nameEn: 'Other', type: 'expense', color: '#6d6a62', icon: '📦' },
  { id: 'salary', nameAr: 'راتب', nameEn: 'Salary', type: 'income', color: '#1f4d3a', icon: '💼' },
  { id: 'gift', nameAr: 'هدية', nameEn: 'Gift', type: 'income', color: '#2f7d57', icon: '🎁' },
  { id: 'other-inc', nameAr: 'دخل آخر', nameEn: 'Other income', type: 'income', color: '#4d7c6f', icon: '➕' },
]

export function categoryIcon(category?: Pick<Category, 'id' | 'icon'> | null): string {
  if (!category) return '📦'
  return category.icon || CATEGORY_EMOJI[category.id] || '📦'
}

export const DEFAULT_ACCOUNT_ID = 'personal'

export const DEFAULT_ACCOUNT: Account = {
  id: DEFAULT_ACCOUNT_ID,
  name: 'شخصي',
  currency: 'IQD',
  monthlyBudget: 0,
  payday: 1,
  trackingMode: 'budget',
  icon: '👤',
}

export function accountIcon(account: Pick<Account, 'name' | 'icon'>): string {
  if (account.icon) return account.icon
  const name = account.name.trim().toLowerCase()
  if (name === 'شخصي' || name === 'personal') return '👤'
  if (name === 'عمل' || name === 'work') return '💼'
  if (name === 'عائلة' || name === 'family') return '🏠'
  return '📁'
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  language: 'ar',
  pinHash: null,
  setupDone: false,
  currentAccountId: DEFAULT_ACCOUNT_ID,
}
