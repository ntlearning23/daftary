import { useEffect, useRef, useState } from 'react'
import { AccountSheet } from './screens/AccountSheet'
import { AddSheet } from './screens/AddSheet'
import { AssetsScreen } from './screens/AssetsScreen'
import { BudgetScreen } from './screens/BudgetScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { HomeScreen } from './screens/HomeScreen'
import { LockScreen } from './screens/LockScreen'
import { MoreScreen } from './screens/MoreScreen'
import { ReportsScreen } from './screens/ReportsScreen'
import { SetupScreen } from './screens/SetupScreen'
import { useApp } from './state/AppState'
import type { TxType } from './lib/types'

type Tab = 'home' | 'reports' | 'budget' | 'assets' | 'more' | 'history'

type AddPreset = {
  type?: TxType
  categoryId?: string
  note?: string
}

export default function App() {
  const { ready, locked, settings, copy } = useApp()
  const [tab, setTab] = useState<Tab>('home')
  const [adding, setAdding] = useState<AddPreset | null>(null)
  const [accountsOpen, setAccountsOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const sheetOpen = Boolean(adding) || accountsOpen

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [tab])

  useEffect(() => {
    document.body.classList.toggle('sheet-open', sheetOpen)
    return () => document.body.classList.remove('sheet-open')
  }, [sheetOpen])

  if (!ready) return <div className="boot">{copy.appName}</div>
  if (!settings.setupDone) return <SetupScreen />
  if (locked) return <LockScreen />

  return (
    <div className="app-shell">
      <div className="app-scroll" ref={scrollRef}>
        {tab === 'home' ? (
          <HomeScreen
            onAdd={(preset) => setAdding(preset ?? {})}
            onOpenMore={() => setTab('more')}
            onOpenHistory={() => setTab('history')}
            onOpenAccounts={() => setAccountsOpen(true)}
          />
        ) : null}
        {tab === 'history' ? <HistoryScreen /> : null}
        {tab === 'reports' ? <ReportsScreen /> : null}
        {tab === 'budget' ? <BudgetScreen key={settings.currentAccountId} /> : null}
        {tab === 'assets' ? <AssetsScreen /> : null}
        {tab === 'more' ? <MoreScreen /> : null}
      </div>

      <nav className="bottom-nav">
        <button
          type="button"
          className={tab === 'home' || tab === 'history' ? 'active' : ''}
          onClick={() => setTab('home')}
        >
          <span>🧾</span>
          {copy.home}
        </button>
        <button type="button" className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>
          <span>◔</span>
          {copy.reports}
        </button>
        <button type="button" className={tab === 'budget' ? 'active' : ''} onClick={() => setTab('budget')}>
          <span>▤</span>
          {copy.budget}
        </button>
        <button type="button" className={tab === 'assets' ? 'active' : ''} onClick={() => setTab('assets')}>
          <span>🏛</span>
          {copy.assets}
        </button>
        <button type="button" className={tab === 'more' ? 'active' : ''} onClick={() => setTab('more')}>
          <span>⋯</span>
          {copy.more}
        </button>
      </nav>

      {accountsOpen ? <AccountSheet onClose={() => setAccountsOpen(false)} /> : null}

      {adding ? (
        <AddSheet
          initialType={adding.type}
          initialCategoryId={adding.categoryId}
          initialNote={adding.note}
          onClose={() => setAdding(null)}
        />
      ) : null}
    </div>
  )
}
