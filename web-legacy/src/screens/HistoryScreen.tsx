import { useMemo, useState } from 'react'
import { formatDay, formatMoney } from '../lib/format'
import type { TxType } from '../lib/types'
import { useApp } from '../state/AppState'

export function HistoryScreen() {
  const { copy, settings, categories, transactions, removeTransaction } = useApp()
  const [filter, setFilter] = useState<'all' | TxType>('all')
  const [query, setQuery] = useState('')

  const items = useMemo(() => {
    return transactions.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false
      if (query && !item.note.toLowerCase().includes(query.toLowerCase())) return false
      return true
    })
  }, [filter, query, transactions])

  return (
    <section className="page">
      <h1>{copy.history}</h1>
      <p className="muted">{copy.thisMonth}</p>
      <input
        className="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={copy.search}
      />
      <div className="segmented">
        <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          {copy.all}
        </button>
        <button type="button" className={filter === 'expense' ? 'active' : ''} onClick={() => setFilter('expense')}>
          {copy.expense}
        </button>
        <button type="button" className={filter === 'income' ? 'active' : ''} onClick={() => setFilter('income')}>
          {copy.income}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="empty">{copy.noTransactions}</p>
      ) : (
        <ul className="tx-list">
          {items.map((item) => {
            const category = categories.find((entry) => entry.id === item.categoryId)
            return (
              <li key={item.id}>
                <span className="dot" style={{ background: category?.color ?? '#6d6a62' }} />
                <div>
                  <strong>{settings.language === 'ar' ? category?.nameAr : category?.nameEn}</strong>
                  <small>
                    {formatDay(item.date, settings.language)}
                    {item.note ? ` · ${item.note}` : ''}
                  </small>
                </div>
                <div className="tx-actions">
                  <b className={item.type === 'income' ? 'plus' : ''}>
                    {item.type === 'income' ? '+' : '-'}
                    {formatMoney(item.amount, settings.currency, settings.language)}
                  </b>
                  <button
                    type="button"
                    className="text-btn danger"
                    onClick={() => {
                      if (confirm(copy.confirmDelete)) void removeTransaction(item.id)
                    }}
                  >
                    {copy.delete}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
