import { CATEGORY_EMOJI } from '../lib/types'
import {
  currencySymbol,
  daysAgoISO,
  daysUntil,
  formatAmount,
  formatDay,
  formatMoney,
  todayISO,
} from '../lib/format'
import { useApp } from '../state/AppState'

type QuickAdd = {
  categoryId: string
  note?: string
}

export function HomeScreen({
  onAdd,
  onOpenMore,
  onOpenHistory,
  onOpenAccounts,
}: {
  onAdd: (preset?: QuickAdd & { type?: 'expense' | 'income' }) => void
  onOpenMore: () => void
  onOpenHistory: () => void
  onOpenAccounts: () => void
}) {
  const {
    copy,
    settings,
    categories,
    remaining,
    spent,
    todaySpent,
    monthTransactions,
    transactions,
    monthEnd,
    downloadBackup,
  } = useApp()

  const budget = settings.monthlyBudget
  const ratio = budget > 0 ? Math.min(spent / budget, 1) : 0
  const last7Start = daysAgoISO(6)
  const last7 = monthTransactions
    .filter((item) => item.type === 'expense' && item.date >= last7Start && item.date <= todayISO())
    .reduce((sum, item) => sum + item.amount, 0)
  const daysLeft = daysUntil(monthEnd)
  const symbol = currencySymbol(settings.currency, settings.language)
  const recent = transactions.slice(0, 6)

  return (
    <section className="page expenses-page">
      <header className="topbar">
        <div>
          <h1>{copy.appName}</h1>
          <button type="button" className="account" onClick={onOpenAccounts}>
            <span className="person">👤</span>
            {settings.accountName}
            <span>⌄</span>
          </button>
        </div>
        <div className="top-actions">
          <button type="button" className="icon-btn" onClick={onOpenMore} aria-label={copy.settings}>
            ⚙
          </button>
          <button type="button" className="icon-btn" onClick={() => void downloadBackup()} aria-label={copy.exportBackup}>
            ⬇
          </button>
        </div>
      </header>

      <article className="spend-card">
        <div className="spend-top">
          <p>{copy.spent}</p>
          <div className="spend-tools">
            <span className="count-ring" style={{ ['--p' as string]: `${Math.round(ratio * 100)}%` }}>
              {monthTransactions.filter((item) => item.type === 'expense').length}
            </span>
            <button type="button" className="icon-btn" onClick={onOpenMore} aria-label={copy.editBudget}>
              ✎
            </button>
          </div>
        </div>
        <div className="big-amount">
          <strong>{formatAmount(spent, settings.currency, settings.language)}</strong>
          <span>{symbol}</span>
        </div>
        <div className="gold-meter">
          <span style={{ width: `${ratio * 100}%` }} />
        </div>
        <div className="budget-row">
          <strong className={remaining < 0 ? 'over' : 'left'}>
            {copy.remaining} {formatAmount(remaining, settings.currency, settings.language)} {symbol}
          </strong>
          <span>
            {copy.budget} {formatAmount(budget, settings.currency, settings.language)} {symbol}
          </span>
        </div>
        <p className="days-left">{copy.daysLeft.replace('{n}', String(daysLeft))}</p>
      </article>

      <article className="mini-stats">
        <div>
          <span>{copy.today}</span>
          <strong>{formatAmount(todaySpent, settings.currency, settings.language)}</strong>
        </div>
        <div>
          <span>{copy.last7}</span>
          <strong>{formatAmount(last7, settings.currency, settings.language)}</strong>
        </div>
        <div>
          <span>{copy.operations}</span>
          <strong>{monthTransactions.length}</strong>
        </div>
      </article>

      <div className="section-label">{copy.quickAdd}</div>
      <div className="quick-row">
        <button type="button" className="quick-chip" onClick={() => onAdd({ categoryId: 'food' })}>
          {settings.language === 'ar' ? 'طعام' : 'Food'} <span>🍔</span>
        </button>
        <button type="button" className="quick-chip" onClick={() => onAdd({ categoryId: 'transport' })}>
          {settings.language === 'ar' ? 'مواصلات' : 'Transport'} <span>🚕</span>
        </button>
        <button
          type="button"
          className="quick-chip"
          onClick={() => onAdd({ categoryId: 'food', note: copy.coffee })}
        >
          {copy.coffee} <span>☕</span>
        </button>
      </div>

      <div className="action-row">
        <button type="button" className="add-pill" onClick={() => onAdd()}>
          + {copy.add}
        </button>
        <button type="button" className="income-pill" onClick={() => onAdd({ type: 'income', categoryId: 'salary' })}>
          {copy.incomeShort}
        </button>
      </div>

      <button type="button" className="month-chip" onClick={onOpenHistory}>
        {copy.thisMonth} ⌄
      </button>

      {recent.length === 0 ? (
        <p className="empty">{copy.noTransactions}</p>
      ) : (
        <ul className="tx-list">
          {recent.map((item) => {
            const category = categories.find((entry) => entry.id === item.categoryId)
            return (
              <li key={item.id}>
                <span className="emoji">{CATEGORY_EMOJI[item.categoryId] ?? '•'}</span>
                <div>
                  <strong>{settings.language === 'ar' ? category?.nameAr : category?.nameEn}</strong>
                  <small>
                    {formatDay(item.date, settings.language)}
                    {item.note ? ` · ${item.note}` : ''}
                  </small>
                </div>
                <b className={item.type === 'income' ? 'plus' : ''}>
                  {item.type === 'income' ? '+' : '-'}
                  {formatMoney(item.amount, settings.currency, settings.language)}
                </b>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
