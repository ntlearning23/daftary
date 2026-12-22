import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import {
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
  type Transaction,
} from './types'

interface DaftaryDB extends DBSchema {
  settings: { key: string; value: Settings & { currency?: string; monthlyBudget?: number; payday?: number } }
  accounts: { key: string; value: Account }
  categories: { key: string; value: Category }
  transactions: { key: string; value: Transaction }
  goals: { key: string; value: Goal }
  debts: { key: string; value: Debt }
  assets: { key: string; value: Asset }
}

let dbPromise: Promise<IDBPDatabase<DaftaryDB>> | null = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<DaftaryDB>('daftary', 2, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          db.createObjectStore('settings', { keyPath: 'id' })
          db.createObjectStore('categories', { keyPath: 'id' })
          db.createObjectStore('transactions', { keyPath: 'id' })
          db.createObjectStore('goals', { keyPath: 'id' })
          db.createObjectStore('debts', { keyPath: 'id' })
          db.createObjectStore('assets', { keyPath: 'id' })
        }
        if (oldVersion < 2 && !db.objectStoreNames.contains('accounts')) {
          db.createObjectStore('accounts', { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

function withAccountId<T extends { accountId?: string }>(item: T, accountId: string): T & { accountId: string } {
  return { ...item, accountId: item.accountId || accountId }
}

async function migrateIfNeeded() {
  const db = await getDb()
  const [rawSettings, accounts, transactions, goals, debts, assets] = await Promise.all([
    db.get('settings', 'app'),
    db.getAll('accounts'),
    db.getAll('transactions'),
    db.getAll('goals'),
    db.getAll('debts'),
    db.getAll('assets'),
  ])

  let settings: Settings = rawSettings
    ? {
        id: 'app',
        language: rawSettings.language ?? 'ar',
        pinHash: rawSettings.pinHash ?? null,
        setupDone: Boolean(rawSettings.setupDone),
        currentAccountId: rawSettings.currentAccountId || DEFAULT_ACCOUNT.id,
      }
    : DEFAULT_SETTINGS

  let nextAccounts = accounts
  if (nextAccounts.length === 0) {
    nextAccounts = [
      {
        ...DEFAULT_ACCOUNT,
        currency: rawSettings?.currency ?? DEFAULT_ACCOUNT.currency,
        monthlyBudget: rawSettings?.monthlyBudget ?? 0,
        payday: rawSettings?.payday ?? 1,
      },
    ]
    await db.put('accounts', nextAccounts[0])
  }

  if (!nextAccounts.some((account) => account.id === settings.currentAccountId)) {
    settings = { ...settings, currentAccountId: nextAccounts[0].id }
  }

  await db.put('settings', settings)

  const fallbackId = settings.currentAccountId
  await Promise.all([
    ...transactions
      .filter((item) => !item.accountId)
      .map((item) => db.put('transactions', withAccountId(item, fallbackId))),
    ...goals.filter((item) => !item.accountId).map((item) => db.put('goals', withAccountId(item, fallbackId))),
    ...debts.filter((item) => !item.accountId).map((item) => db.put('debts', withAccountId(item, fallbackId))),
    ...assets.filter((item) => !item.accountId).map((item) => db.put('assets', withAccountId(item, fallbackId))),
  ])
}

export async function loadAll() {
  const db = await getDb()
  await migrateIfNeeded()

  const [settings, accounts, categories, transactions, goals, debts, assets] = await Promise.all([
    db.get('settings', 'app'),
    db.getAll('accounts'),
    db.getAll('categories'),
    db.getAll('transactions'),
    db.getAll('goals'),
    db.getAll('debts'),
    db.getAll('assets'),
  ])

  if (categories.length === 0) {
    await Promise.all(DEFAULT_CATEGORIES.map((category) => db.put('categories', category)))
  }

  return {
    settings: settings ?? DEFAULT_SETTINGS,
    accounts: accounts.length ? accounts : [DEFAULT_ACCOUNT],
    categories: categories.length ? categories : DEFAULT_CATEGORIES,
    transactions: transactions.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    goals,
    debts,
    assets,
  }
}

export async function saveSettings(settings: Settings) {
  const db = await getDb()
  await db.put('settings', settings)
}

export async function saveAccount(account: Account) {
  const db = await getDb()
  await db.put('accounts', account)
}

export async function deleteAccountData(accountId: string) {
  const db = await getDb()
  const [transactions, goals, debts, assets] = await Promise.all([
    db.getAll('transactions'),
    db.getAll('goals'),
    db.getAll('debts'),
    db.getAll('assets'),
  ])
  await Promise.all([
    db.delete('accounts', accountId),
    ...transactions.filter((item) => item.accountId === accountId).map((item) => db.delete('transactions', item.id)),
    ...goals.filter((item) => item.accountId === accountId).map((item) => db.delete('goals', item.id)),
    ...debts.filter((item) => item.accountId === accountId).map((item) => db.delete('debts', item.id)),
    ...assets.filter((item) => item.accountId === accountId).map((item) => db.delete('assets', item.id)),
  ])
}

export async function saveTransaction(transaction: Transaction) {
  const db = await getDb()
  await db.put('transactions', transaction)
}

export async function deleteTransaction(id: string) {
  const db = await getDb()
  await db.delete('transactions', id)
}

export async function saveGoal(goal: Goal) {
  const db = await getDb()
  await db.put('goals', goal)
}

export async function deleteGoal(id: string) {
  const db = await getDb()
  await db.delete('goals', id)
}

export async function saveDebt(debt: Debt) {
  const db = await getDb()
  await db.put('debts', debt)
}

export async function deleteDebt(id: string) {
  const db = await getDb()
  await db.delete('debts', id)
}

export async function saveAsset(asset: Asset) {
  const db = await getDb()
  await db.put('assets', asset)
}

export async function deleteAsset(id: string) {
  const db = await getDb()
  await db.delete('assets', id)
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
  const db = await getDb()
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
  }
  const accounts = backup.accounts?.length ? backup.accounts : [fallbackAccount]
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

  const tx = db.transaction(
    ['settings', 'accounts', 'categories', 'transactions', 'goals', 'debts', 'assets'],
    'readwrite',
  )

  await Promise.all([
    tx.objectStore('settings').clear(),
    tx.objectStore('accounts').clear(),
    tx.objectStore('categories').clear(),
    tx.objectStore('transactions').clear(),
    tx.objectStore('goals').clear(),
    tx.objectStore('debts').clear(),
    tx.objectStore('assets').clear(),
  ])

  await tx.objectStore('settings').put(settings)
  await Promise.all(accounts.map((item) => tx.objectStore('accounts').put(item)))
  await Promise.all(backup.categories.map((item) => tx.objectStore('categories').put(item)))
  await Promise.all(
    backup.transactions.map((item) =>
      tx.objectStore('transactions').put(withAccountId(item, settings.currentAccountId) as Transaction),
    ),
  )
  await Promise.all(
    backup.goals.map((item) => tx.objectStore('goals').put(withAccountId(item, settings.currentAccountId) as Goal)),
  )
  await Promise.all(
    backup.debts.map((item) => tx.objectStore('debts').put(withAccountId(item, settings.currentAccountId) as Debt)),
  )
  await Promise.all(
    backup.assets.map((item) => tx.objectStore('assets').put(withAccountId(item, settings.currentAccountId) as Asset)),
  )
  await tx.done
}
