import { useState } from 'react'
import { currencySymbol, formatAmount, formatMoney } from '../lib/format'
import { useApp } from '../state/AppState'

export function BudgetScreen() {
  const { copy, settings, remaining, spent, updateSettings } = useApp()
  const [budget, setBudget] = useState(String(settings.monthlyBudget))
  const [payday, setPayday] = useState(String(settings.payday))
  const ratio = settings.monthlyBudget > 0 ? Math.min(spent / settings.monthlyBudget, 1) : 0
  const symbol = currencySymbol(settings.currency, settings.language)

  return (
    <section className="page">
      <h1>{copy.budget}</h1>
      <article className="spend-card">
        <p>{copy.remaining}</p>
        <div className="big-amount">
          <strong>{formatAmount(remaining, settings.currency, settings.language)}</strong>
          <span>{symbol}</span>
        </div>
        <div className="gold-meter">
          <span style={{ width: `${ratio * 100}%` }} />
        </div>
        <div className="budget-row">
          <span>
            {copy.spent} {formatMoney(spent, settings.currency, settings.language)}
          </span>
          <strong>
            {copy.budget} {formatMoney(settings.monthlyBudget, settings.currency, settings.language)}
          </strong>
        </div>
      </article>

      <article className="card">
        <label>
          {copy.monthlyBudget}
          <input inputMode="decimal" value={budget} onChange={(event) => setBudget(event.target.value)} />
        </label>
        <label>
          {copy.payday}
          <input type="number" min={1} max={28} value={payday} onChange={(event) => setPayday(event.target.value)} />
        </label>
        <button
          type="button"
          className="primary"
          onClick={() =>
            void updateSettings({
              monthlyBudget: Number(budget) || 0,
              payday: Math.min(28, Math.max(1, Number(payday) || 1)),
            })
          }
        >
          {copy.save}
        </button>
      </article>
    </section>
  )
}
