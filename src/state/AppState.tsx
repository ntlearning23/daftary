import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Text, View } from 'react-native'
import { downloadBackupFile } from '../lib/backup'
import {
  deleteAccountData,
  deleteAsset,
  deleteDebt,
  deleteGoal,
  deleteTransaction,
  exportBackup,
  importBackup,
  loadAll,
  saveAccount,
  saveCategory,
  saveAsset,
  saveDebt,
  saveGoal,
  saveSettings,
  saveTransaction,
} from '../lib/db'
import { addMonthsISO, hashPin, inRange, monthRange, todayISO, uid } from '../lib/format'
import { t, type Copy } from '../lib/i18n'
import type {
  Account,
  AppSettings,
  Asset,
  BackupData,
  Category,
  Debt,
  Goal,
  Settings,
  Transaction,
} from '../lib/types'

type GoalInput = Omit<Goal, 'accountId'> & { accountId?: string }
type DebtInput = Omit<Debt, 'accountId'> & { accountId?: string }
type AssetInput = Omit<Asset, 'accountId'> & { accountId?: string }

type Store = {
  ready: boolean
  locked: boolean
  settings: AppSettings
  accounts: Account[]
  account: Account
  categories: Category[]
  transactions: Transaction[]
  goals: Goal[]
  debts: Debt[]
  assets: Asset[]
  copy: Copy
  monthStart: string
  monthEnd: string
  monthTransactions: Transaction[]
  spent: number
  income: number
  remaining: number
  balance: number
  todaySpent: number
  refresh: () => Promise<void>
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>
  addTransaction: (input: Omit<Transaction, 'id' | 'createdAt' | 'accountId'>) => Promise<void>
  updateTransaction: (transaction: Transaction) => Promise<void>
  addCategory: (input: { name: string; type: Category['type']; icon: string; color: string }) => Promise<string>
  removeTransaction: (id: string) => Promise<void>
  upsertGoal: (goal: GoalInput) => Promise<void>
  removeGoal: (id: string) => Promise<void>
  upsertDebt: (debt: DebtInput) => Promise<void>
  removeDebt: (id: string) => Promise<void>
  upsertAsset: (asset: AssetInput) => Promise<void>
  removeAsset: (id: string) => Promise<void>
  switchAccount: (accountId: string) => Promise<void>
  addAccount: (input: {
    name: string
    currency: string
    monthlyBudget: number
    payday: number
    trackingMode: Account['trackingMode']
    icon?: string
  }) => Promise<void>
  renameAccount: (accountId: string, name: string) => Promise<void>
  removeAccount: (accountId: string) => Promise<boolean>
  unlock: (pin: string) => Promise<boolean>
  setPin: (pin: string | null) => Promise<void>
  downloadBackup: () => Promise<void>
  restoreBackup: (json: string) => Promise<boolean>
}

const AppContext = createContext<Store | null>(null)

function persistSettings(settings: AppSettings): Settings {
  return {
    id: 'app',
    language: settings.language,
    pinHash: settings.pinHash,
    setupDone: settings.setupDone,
    currentAccountId: settings.currentAccountId,
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [locked, setLocked] = useState(false)
  const [baseSettings, setBaseSettings] = useState<Settings | null>(null)
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([])
  const [allGoals, setAllGoals] = useState<Goal[]>([])
  const [allDebts, setAllDebts] = useState<Debt[]>([])
  const [allAssets, setAllAssets] = useState<Asset[]>([])

  const refresh = useCallback(async () => {
    const data = await loadAll()
    setBaseSettings(data.settings)
    setAccounts(data.accounts)
    setCategories(data.categories)
    setAllTransactions(data.transactions)
    setAllGoals(data.goals)
    setAllDebts(data.debts)
    setAllAssets(data.assets)
    setLocked(Boolean(data.settings.pinHash) && data.settings.setupDone)
    setReady(true)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<Store | null>(() => {
    if (!baseSettings) return null
    const account = accounts.find((item) => item.id === baseSettings.currentAccountId) ?? accounts[0]
    if (!account) return null

    const settings: AppSettings = {
      ...baseSettings,
      currency: account.currency,
      monthlyBudget: account.monthlyBudget,
      payday: account.payday,
      accountName: account.name,
      trackingMode: account.trackingMode === 'balance' ? 'balance' : 'budget',
    }

    const transactions = allTransactions.filter((item) => item.accountId === account.id)
    const goals = allGoals.filter((item) => item.accountId === account.id)
    const debts = allDebts.filter((item) => item.accountId === account.id)
    const assets = allAssets.filter((item) => item.accountId === account.id)
    const { start, end } = monthRange(account.payday)
    const monthTransactions = transactions.filter((item) => inRange(item.date, start, end))
    const spent = monthTransactions
      .filter((item) => item.type === 'expense')
      .reduce((sum, item) => sum + item.amount, 0)
    const income = monthTransactions
      .filter((item) => item.type === 'income')
      .reduce((sum, item) => sum + item.amount, 0)
    const today = todayISO()
    const todaySpent = transactions
      .filter((item) => item.type === 'expense' && item.date === today)
      .reduce((sum, item) => sum + item.amount, 0)
    const totalIncome = transactions
      .filter((item) => item.type === 'income')
      .reduce((sum, item) => sum + item.amount, 0)
    const totalSpent = transactions
      .filter((item) => item.type === 'expense')
      .reduce((sum, item) => sum + item.amount, 0)
    const balance = totalIncome - totalSpent
    const trackingMode = account.trackingMode === 'balance' ? 'balance' : 'budget'

    return {
      ready,
      locked,
      settings,
      accounts,
      account,
      categories,
      transactions,
      goals,
      debts,
      assets,
      copy: t(settings.language),
      monthStart: start,
      monthEnd: end,
      monthTransactions,
      spent,
      income,
      remaining: trackingMode === 'balance' ? balance : account.monthlyBudget - spent,
      balance,
      todaySpent,
      refresh,
      updateSettings: async (patch) => {
        const nextSettings: AppSettings = { ...settings, ...patch }
        const nextAccount: Account = {
          ...account,
          name: patch.accountName ?? account.name,
          currency: patch.currency ?? account.currency,
          monthlyBudget: patch.monthlyBudget ?? account.monthlyBudget,
          payday: patch.payday ?? account.payday,
          trackingMode: patch.trackingMode ?? account.trackingMode ?? 'budget',
        }
        await saveSettings(persistSettings(nextSettings))
        await saveAccount(nextAccount)
        setBaseSettings(persistSettings(nextSettings))
        setAccounts((current) => current.map((item) => (item.id === nextAccount.id ? nextAccount : item)))
      },
      addTransaction: async (input) => {
        const createdAt = Date.now()
        const copies = input.recurring ? 12 : 1
        const created: Transaction[] = Array.from({ length: copies }, (_, index) => ({
          ...input,
          date: index === 0 ? input.date : addMonthsISO(input.date, index),
          id: uid(),
          accountId: account.id,
          createdAt: createdAt + index,
          paymentMethod: input.paymentMethod === 'card' ? 'card' : 'cash',
          recurring: Boolean(input.recurring),
        }))
        for (const transaction of created) {
          await saveTransaction(transaction)
        }
        setAllTransactions((current) =>
          [...created, ...current].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
        )
      },
      updateTransaction: async (transaction) => {
        await saveTransaction(transaction)
        setAllTransactions((current) =>
          current
            .map((item) => (item.id === transaction.id ? transaction : item))
            .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
        )
      },
      addCategory: async (input) => {
        const category: Category = {
          id: uid(),
          nameAr: input.name.trim(),
          nameEn: input.name.trim(),
          type: input.type,
          color: input.color,
          icon: input.icon,
        }
        await saveCategory(category)
        setCategories((current) => [...current, category])
        return category.id
      },
      removeTransaction: async (id) => {
        await deleteTransaction(id)
        setAllTransactions((current) => current.filter((item) => item.id !== id))
      },
      upsertGoal: async (goal) => {
        const next = { ...goal, accountId: goal.accountId || account.id }
        await saveGoal(next)
        setAllGoals((current) => [...current.filter((item) => item.id !== next.id), next])
      },
      removeGoal: async (id) => {
        await deleteGoal(id)
        setAllGoals((current) => current.filter((item) => item.id !== id))
      },
      upsertDebt: async (debt) => {
        const next = { ...debt, accountId: debt.accountId || account.id }
        await saveDebt(next)
        setAllDebts((current) => [...current.filter((item) => item.id !== next.id), next])
      },
      removeDebt: async (id) => {
        await deleteDebt(id)
        setAllDebts((current) => current.filter((item) => item.id !== id))
      },
      upsertAsset: async (asset) => {
        const next = { ...asset, accountId: asset.accountId || account.id }
        await saveAsset(next)
        setAllAssets((current) => [...current.filter((item) => item.id !== next.id), next])
      },
      removeAsset: async (id) => {
        await deleteAsset(id)
        setAllAssets((current) => current.filter((item) => item.id !== id))
      },
      switchAccount: async (accountId) => {
        const next = { ...baseSettings, currentAccountId: accountId }
        await saveSettings(next)
        setBaseSettings(next)
      },
      addAccount: async (input) => {
        const nextAccount: Account = {
          id: uid(),
          name: input.name.trim(),
          currency: input.currency,
          monthlyBudget: input.monthlyBudget,
          payday: input.payday,
          trackingMode: input.trackingMode,
          icon: input.icon,
        }
        await saveAccount(nextAccount)
        const nextSettings = { ...baseSettings, currentAccountId: nextAccount.id }
        await saveSettings(nextSettings)
        setAccounts((current) => [...current, nextAccount])
        setBaseSettings(nextSettings)
      },
      renameAccount: async (accountId, name) => {
        const current = accounts.find((item) => item.id === accountId)
        if (!current || !name.trim()) return
        const next = { ...current, name: name.trim() }
        await saveAccount(next)
        setAccounts((items) => items.map((item) => (item.id === accountId ? next : item)))
      },
      removeAccount: async (accountId) => {
        if (accounts.length < 2) return false
        await deleteAccountData(accountId)
        const remainingAccounts = accounts.filter((item) => item.id !== accountId)
        const nextSettings = {
          ...baseSettings,
          currentAccountId:
            baseSettings.currentAccountId === accountId ? remainingAccounts[0].id : baseSettings.currentAccountId,
        }
        await saveSettings(nextSettings)
        setAccounts(remainingAccounts)
        setAllTransactions((current) => current.filter((item) => item.accountId !== accountId))
        setAllGoals((current) => current.filter((item) => item.accountId !== accountId))
        setAllDebts((current) => current.filter((item) => item.accountId !== accountId))
        setAllAssets((current) => current.filter((item) => item.accountId !== accountId))
        setBaseSettings(nextSettings)
        return true
      },
      unlock: async (pin) => {
        if (!settings.pinHash) {
          setLocked(false)
          return true
        }
        const hashed = await hashPin(pin)
        const ok = hashed === settings.pinHash
        if (ok) setLocked(false)
        return ok
      },
      setPin: async (pin) => {
        const pinHash = pin ? await hashPin(pin) : null
        const next = { ...baseSettings, pinHash }
        await saveSettings(next)
        setBaseSettings(next)
      },
      downloadBackup: async () => {
        const backup = await exportBackup()
        await downloadBackupFile(JSON.stringify(backup, null, 2), `daftary-backup-${todayISO()}.json`)
      },
      restoreBackup: async (json) => {
        try {
          const parsed = JSON.parse(json) as BackupData
          if ((parsed.version !== 1 && parsed.version !== 2) || !parsed.settings) return false
          await importBackup(parsed)
          await refresh()
          return true
        } catch {
          return false
        }
      },
    }
  }, [
    accounts,
    allAssets,
    allDebts,
    allGoals,
    allTransactions,
    baseSettings,
    categories,
    locked,
    ready,
    refresh,
  ])

  if (!value) {
    return (
      <View style={{ flex: 1, backgroundColor: '#eef1f4', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 28, fontWeight: '800' }}>دفتري</Text>
      </View>
    )
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const store = useContext(AppContext)
  if (!store) throw new Error('App state is missing')
  return store
}
