export type Language = 'ar' | 'en'
export type TxType = 'expense' | 'income'
export type DebtDirection = 'iOwe' | 'owedToMe'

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
}

export type AppSettings = Settings & {
  currency: string
  monthlyBudget: number
  payday: number
  accountName: string
}

export type Category = {
  id: string
  nameAr: string
  nameEn: string
  type: TxType
  color: string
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
  food: '🍔',
  transport: '🚕',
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

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', nameAr: 'طعام', nameEn: 'Food', type: 'expense', color: '#c45c26' },
  { id: 'transport', nameAr: 'مواصلات', nameEn: 'Transport', type: 'expense', color: '#2f6f8f' },
  { id: 'housing', nameAr: 'سكن', nameEn: 'Housing', type: 'expense', color: '#6b4f3a' },
  { id: 'health', nameAr: 'صحة', nameEn: 'Health', type: 'expense', color: '#b23a48' },
  { id: 'shopping', nameAr: 'تسوق', nameEn: 'Shopping', type: 'expense', color: '#7a4ea3' },
  { id: 'bills', nameAr: 'فواتير', nameEn: 'Bills', type: 'expense', color: '#3d6b4f' },
  { id: 'subs', nameAr: 'اشتراكات', nameEn: 'Subscriptions', type: 'expense', color: '#c08a2e' },
  { id: 'fun', nameAr: 'ترفيه', nameEn: 'Fun', type: 'expense', color: '#d06b4f' },
  { id: 'edu', nameAr: 'تعليم', nameEn: 'Education', type: 'expense', color: '#3f5f9a' },
  { id: 'other-exp', nameAr: 'أخرى', nameEn: 'Other', type: 'expense', color: '#6d6a62' },
  { id: 'salary', nameAr: 'راتب', nameEn: 'Salary', type: 'income', color: '#1f4d3a' },
  { id: 'gift', nameAr: 'هدية', nameEn: 'Gift', type: 'income', color: '#2f7d57' },
  { id: 'other-inc', nameAr: 'دخل آخر', nameEn: 'Other income', type: 'income', color: '#4d7c6f' },
]

export const DEFAULT_ACCOUNT_ID = 'personal'

export const DEFAULT_ACCOUNT: Account = {
  id: DEFAULT_ACCOUNT_ID,
  name: 'شخصي',
  currency: 'IQD',
  monthlyBudget: 0,
  payday: 1,
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  language: 'ar',
  pinHash: null,
  setupDone: false,
  currentAccountId: DEFAULT_ACCOUNT_ID,
}
