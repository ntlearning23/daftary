import { useRef, useState } from 'react'
import { formatMoney, uid } from '../lib/format'
import { CURRENCIES, type DebtDirection } from '../lib/types'
import { useApp } from '../state/AppState'

export function MoreScreen() {
  const app = useApp()
  const { copy, settings } = app
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [pin, setPin] = useState('')
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [debtName, setDebtName] = useState('')
  const [debtAmount, setDebtAmount] = useState('')
  const [debtDirection, setDebtDirection] = useState<DebtDirection>('iOwe')

  return (
    <section className="page">
      <h1>{copy.more}</h1>

      <article className="card">
        <h2>{copy.settings}</h2>
        <label>
          {copy.language}
          <div className="segmented">
            <button
              type="button"
              className={settings.language === 'ar' ? 'active' : ''}
              onClick={() => void app.updateSettings({ language: 'ar' })}
            >
              العربية
            </button>
            <button
              type="button"
              className={settings.language === 'en' ? 'active' : ''}
              onClick={() => void app.updateSettings({ language: 'en' })}
            >
              English
            </button>
          </div>
        </label>
        <label>
          {copy.currency}
          <select
            value={settings.currency}
            onChange={(event) => void app.updateSettings({ currency: event.target.value })}
          >
            {CURRENCIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </article>

      <article className="card">
        <h2>{copy.goals}</h2>
        {app.goals.length === 0 ? <p className="empty">{copy.emptyGoals}</p> : null}
        <ul className="simple-list">
          {app.goals.map((goal) => (
            <li key={goal.id}>
              <div>
                <strong>{goal.name}</strong>
                <small>
                  {formatMoney(goal.saved, settings.currency, settings.language)} /{' '}
                  {formatMoney(goal.target, settings.currency, settings.language)}
                </small>
              </div>
              <button
                type="button"
                className="text-btn"
                onClick={() =>
                  void app.upsertGoal({
                    ...goal,
                    saved: Math.min(goal.target, goal.saved + Math.max(goal.target * 0.1, 1)),
                  })
                }
              >
                +
              </button>
              <button
                type="button"
                className="text-btn danger"
                onClick={() => {
                  if (confirm(copy.confirmDelete)) void app.removeGoal(goal.id)
                }}
              >
                {copy.delete}
              </button>
            </li>
          ))}
        </ul>
        <div className="stack">
          <input value={goalName} onChange={(event) => setGoalName(event.target.value)} placeholder={copy.name} />
          <input
            inputMode="decimal"
            value={goalTarget}
            onChange={(event) => setGoalTarget(event.target.value)}
            placeholder={copy.target}
          />
          <button
            type="button"
            className="ghost"
            onClick={() => {
              const target = Number(goalTarget)
              if (!goalName.trim() || !target) return
              void app.upsertGoal({ id: uid(), name: goalName.trim(), target, saved: 0 })
              setGoalName('')
              setGoalTarget('')
            }}
          >
            {copy.addGoal}
          </button>
        </div>
      </article>

      <article className="card">
        <h2>{copy.debts}</h2>
        {app.debts.length === 0 ? <p className="empty">{copy.emptyDebts}</p> : null}
        <ul className="simple-list">
          {app.debts.map((debt) => (
            <li key={debt.id}>
              <div>
                <strong>{debt.name}</strong>
                <small>
                  {debt.direction === 'iOwe' ? copy.iOwe : copy.owedToMe} · {copy.remainingDebt}{' '}
                  {formatMoney(debt.remaining, settings.currency, settings.language)}
                </small>
              </div>
              <button
                type="button"
                className="text-btn danger"
                onClick={() => {
                  if (confirm(copy.confirmDelete)) void app.removeDebt(debt.id)
                }}
              >
                {copy.delete}
              </button>
            </li>
          ))}
        </ul>
        <div className="stack">
          <input value={debtName} onChange={(event) => setDebtName(event.target.value)} placeholder={copy.name} />
          <input
            inputMode="decimal"
            value={debtAmount}
            onChange={(event) => setDebtAmount(event.target.value)}
            placeholder={copy.amount}
          />
          <div className="segmented">
            <button
              type="button"
              className={debtDirection === 'iOwe' ? 'active' : ''}
              onClick={() => setDebtDirection('iOwe')}
            >
              {copy.iOwe}
            </button>
            <button
              type="button"
              className={debtDirection === 'owedToMe' ? 'active' : ''}
              onClick={() => setDebtDirection('owedToMe')}
            >
              {copy.owedToMe}
            </button>
          </div>
          <button
            type="button"
            className="ghost"
            onClick={() => {
              const amount = Number(debtAmount)
              if (!debtName.trim() || !amount) return
              void app.upsertDebt({
                id: uid(),
                name: debtName.trim(),
                amount,
                remaining: amount,
                direction: debtDirection,
                note: '',
              })
              setDebtName('')
              setDebtAmount('')
            }}
          >
            {copy.addDebt}
          </button>
        </div>
      </article>

      <article className="card">
        <h2>{copy.pin}</h2>
        <input
          className="pin-input"
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder={copy.newPin}
        />
        <div className="row">
          <button
            type="button"
            className="ghost"
            onClick={() => {
              if (pin.length !== 4) return
              void app.setPin(pin).then(() => setPin(''))
            }}
          >
            {copy.setPin}
          </button>
          <button type="button" className="ghost" onClick={() => void app.setPin(null)}>
            {copy.removePin}
          </button>
        </div>
      </article>

      <article className="card">
        <h2>{copy.backup}</h2>
        <div className="row">
          <button
            type="button"
            className="ghost"
            onClick={() => void app.downloadBackup().then(() => setMessage(copy.exported))}
          >
            {copy.exportBackup}
          </button>
          <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>
            {copy.importBackup}
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) return
            void app.restoreBackup(file).then((ok) => setMessage(ok ? copy.imported : copy.importFailed))
          }}
        />
        {message ? <p className="muted">{message}</p> : null}
      </article>
    </section>
  )
}
