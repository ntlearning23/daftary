import { formatMoney } from '../lib/format'
import { useApp } from '../state/AppState'

export function ReportsScreen() {
  const { copy, settings, categories, monthTransactions, spent } = useApp()
  const expenses = monthTransactions.filter((item) => item.type === 'expense')
  const grouped = categories
    .filter((category) => category.type === 'expense')
    .map((category) => ({
      category,
      total: expenses
        .filter((item) => item.categoryId === category.id)
        .reduce((sum, item) => sum + item.amount, 0),
    }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total)

  return (
    <section className="page">
      <h1>{copy.reports}</h1>
      <p className="muted">{copy.thisMonth}</p>
      <article className="report-total">
        <span>{copy.spent}</span>
        <strong>{formatMoney(spent, settings.currency, settings.language)}</strong>
      </article>

      <h2>{copy.byCategory}</h2>
      {grouped.length === 0 ? (
        <p className="empty">{copy.noReport}</p>
      ) : (
        <ul className="bars">
          {grouped.map(({ category, total }) => {
            const width = spent > 0 ? (total / spent) * 100 : 0
            return (
              <li key={category.id}>
                <div className="bar-meta">
                  <span>
                    {settings.language === 'ar' ? category.nameAr : category.nameEn}
                  </span>
                  <b>{formatMoney(total, settings.currency, settings.language)}</b>
                </div>
                <div className="meter">
                  <span style={{ width: `${width}%`, background: category.color }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
