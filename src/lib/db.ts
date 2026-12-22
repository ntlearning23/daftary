import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  CATEGORY_EMOJI,
  DEFAULT_ACCOUNT,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  type Account,
  type Asset,
  type BackupData,
  type Category,
  type Debt,
  type Goal,
  type Settings,
  type PaymentMethod,
  type TrackingMode,
  type Transaction,
} from './types'

function normalizeTrackingMode(value: string | undefined): TrackingMode {
  return value === 'balance' ? 'balance' : 'budget'
}

const STORAGE_KEY = 'daftary-db'

type DbState = {
  settings: Settings
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  goals: Goal[]
  debts: Debt[]
  assets: Asset[]
}

function withAccountId<T extends { accountId?: string }>(item: T, accountId: string): T & { accountId: string } {
  return { ...item, accountId: item.accountId || accountId }
}

function normalizePaymentMethod(value: string | undefined): PaymentMethod {
  return value === 'card' ? 'card' : 'cash'
}

function normalizeTransaction(item: Transaction | (Omit<Transaction, 'accountId'> & { accountId?: string }), accountId: string): Transaction {
  const next = withAccountId(item, accountId) as Transaction
  return {
    ...next,
    paymentMethod: normalizePaymentMethod(next.paymentMethod),
    recurring: Boolean(next.recurring),
  }
}

function normalizeCategories(categories: Category[]): Category[] {
  const source = categories.length ? categories : DEFAULT_CATEGORIES
  const mapped = source.map((category) =>
    category.id === 'housing' && (category.nameAr === 'سكن' || category.nameEn === 'Housing')
      ? { ...category, nameAr: 'إيجار', nameEn: 'Rent' }
      : category,
  )
  for (const fallback of DEFAULT_CATEGORIES) {
    if (!mapped.some((category) => category.id === fallback.id)) mapped.push(fallback)
  }
  return mapped.map((category) => ({
    ...category,
    icon: category.icon || CATEGORY_EMOJI[category.id] || '📦',
  }))
}

function emptyState(): DbState {
  return {
    settings: DEFAULT_SETTINGS,
    accounts: [DEFAULT_ACCOUNT],
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    goals: [],
    debts: [],
    assets: [],
  }
}

async function readState(): Promise<DbState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY)
  if (!raw) return emptyState()
  try {
    const parsed = JSON.parse(raw) as Partial<DbState>
    return {
      settings: parsed.settings ?? DEFAULT_SETTINGS,
      accounts: parsed.accounts?.length ? parsed.accounts : [DEFAULT_ACCOUNT],
      categories: parsed.categories?.length ? parsed.categories : DEFAULT_CATEGORIES,
      transactions: parsed.transactions ?? [],
      goals: parsed.goals ?? [],
      debts: parsed.debts ?? [],
      assets: parsed.assets ?? [],
    }
  } catch {
    return emptyState()
  }
}

async function writeState(state: DbState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

async function migrateIfNeeded(state: DbState): Promise<DbState> {
  let settings: Settings = {
    id: 'app',
    language: state.settings.language ?? 'ar',
    pinHash: state.settings.pinHash ?? null,
    setupDone: Boolean(state.settings.setupDone),
    currentAccountId: state.settings.currentAccountId || DEFAULT_ACCOUNT.id,
  }

  let accounts = state.accounts.map((account) => ({
    ...DEFAULT_ACCOUNT,
    ...account,
    trackingMode: normalizeTrackingMode(account.trackingMode),
  }))
  if (accounts.length === 0) {
    accounts = [DEFAULT_ACCOUNT]
  }

  if (!accounts.some((account) => account.id === settings.currentAccountId)) {
    settings = { ...settings, currentAccountId: accounts[0].id }
  }

  const fallbackId = settings.currentAccountId
  return {
    settings,
    accounts,
    categories: normalizeCategories(state.categories),
    transactions: state.transactions.map((item) => normalizeTransaction(item, fallbackId)),
    goals: state.goals.map((item) => withAccountId(item, fallbackId)),
    debts: state.debts.map((item) => withAccountId(item, fallbackId)),
    assets: state.assets.map((item) => withAccountId(item, fallbackId)),
  }
}

export async function loadAll() {
  const migrated = await migrateIfNeeded(await readState())
  await writeState(migrated)
  return {
    ...migrated,
    transactions: [...migrated.transactions].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
    ),
  }
}

export async function saveSettings(settings: Settings) {
  const state = await readState()
  await writeState({ ...state, settings })
}

export async function saveAccount(account: Account) {
  const state = await readState()
  const accounts = state.accounts.some((item) => item.id === account.id)
    ? state.accounts.map((item) => (item.id === account.id ? account : item))
    : [...state.accounts, account]
  await writeState({ ...state, accounts })
}

export async function deleteAccountData(accountId: string) {
  const state = await readState()
  await writeState({
    ...state,
    accounts: state.accounts.filter((item) => item.id !== accountId),
    transactions: state.transactions.filter((item) => item.accountId !== accountId),
    goals: state.goals.filter((item) => item.accountId !== accountId),
    debts: state.debts.filter((item) => item.accountId !== accountId),
    assets: state.assets.filter((item) => item.accountId !== accountId),
  })
}

export async function saveCategory(category: Category) {
  const state = await readState()
  const categories = state.categories.some((item) => item.id === category.id)
    ? state.categories.map((item) => (item.id === category.id ? category : item))
    : [...state.categories, category]
  await writeState({ ...state, categories })
}

export async function saveTransaction(transaction: Transaction) {
  const state = await readState()
  const transactions = state.transactions.some((item) => item.id === transaction.id)
    ? state.transactions.map((item) => (item.id === transaction.id ? transaction : item))
    : [...state.transactions, transaction]
  await writeState({ ...state, transactions })
}

export async function deleteTransaction(id: string) {
  const state = await readState()
  await writeState({ ...state, transactions: state.transactions.filter((item) => item.id !== id) })
}

export async function saveGoal(goal: Goal) {
  const state = await readState()
  const goals = state.goals.some((item) => item.id === goal.id)
    ? state.goals.map((item) => (item.id === goal.id ? goal : item))
    : [...state.goals, goal]
  await writeState({ ...state, goals })
}

export async function deleteGoal(id: string) {
  const state = await readState()
  await writeState({ ...state, goals: state.goals.filter((item) => item.id !== id) })
}

export async function saveDebt(debt: Debt) {
  const state = await readState()
  const debts = state.debts.some((item) => item.id === debt.id)
    ? state.debts.map((item) => (item.id === debt.id ? debt : item))
    : [...state.debts, debt]
  await writeState({ ...state, debts })
}

export async function deleteDebt(id: string) {
  const state = await readState()
  await writeState({ ...state, debts: state.debts.filter((item) => item.id !== id) })
}

export async function saveAsset(asset: Asset) {
  const state = await readState()
  const assets = state.assets.some((item) => item.id === asset.id)
    ? state.assets.map((item) => (item.id === asset.id ? asset : item))
    : [...state.assets, asset]
  await writeState({ ...state, assets })
}

export async function deleteAsset(id: string) {
  const state = await readState()
  await writeState({ ...state, assets: state.assets.filter((item) => item.id !== id) })
}

export async function exportBackup(): Promise<BackupData> {
  const data = await loadAll()
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    ...data,
  }
}

export async function importBackup(backup: BackupData) {
  const legacy = backup.settings as Settings & {
    currency?: string
    monthlyBudget?: number
    payday?: number
  }
  const fallbackAccount: Account = {
    ...DEFAULT_ACCOUNT,
    currency: legacy.currency ?? DEFAULT_ACCOUNT.currency,
    monthlyBudget: legacy.monthlyBudget ?? 0,
    payday: legacy.payday ?? 1,
    trackingMode: 'budget',
  }
  const accounts = (backup.accounts?.length ? backup.accounts : [fallbackAccount]).map((account) => ({
    ...DEFAULT_ACCOUNT,
    ...account,
    trackingMode: normalizeTrackingMode(account.trackingMode),
  }))
  const currentAccountId =
    'currentAccountId' in backup.settings && backup.settings.currentAccountId
      ? backup.settings.currentAccountId
      : accounts[0].id
  const settings: Settings = {
    id: 'app',
    language: backup.settings.language ?? 'ar',
    pinHash: backup.settings.pinHash ?? null,
    setupDone: Boolean(backup.settings.setupDone),
    currentAccountId: accounts.some((account) => account.id === currentAccountId)
      ? currentAccountId
      : accounts[0].id,
  }

  await writeState({
    settings,
    accounts,
    categories: normalizeCategories(backup.categories),
    transactions: backup.transactions.map((item) => normalizeTransaction(item, settings.currentAccountId)),
    goals: backup.goals.map((item) => withAccountId(item, settings.currentAccountId) as Goal),
    debts: backup.debts.map((item) => withAccountId(item, settings.currentAccountId) as Debt),
    assets: backup.assets.map((item) => withAccountId(item, settings.currentAccountId) as Asset),
  })
}
