import { useState } from 'react'
import { CURRENCIES } from '../lib/types'
import { useApp } from '../state/AppState'

export function AccountSheet({ onClose }: { onClose: () => void }) {
  const { copy, settings, accounts, switchAccount, addAccount, removeAccount } = useApp()
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState(settings.currency)
  const [budget, setBudget] = useState('')
  const [payday, setPayday] = useState(String(settings.payday))
  const [message, setMessage] = useState('')

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <div className="sheet-handle" />
        <h2>{copy.accounts}</h2>
        <div className="sheet-scroll">
        <ul className="account-list">
          {accounts.map((account) => (
            <li key={account.id}>
              <button
                type="button"
                className={account.id === settings.currentAccountId ? 'account-pick active' : 'account-pick'}
                onClick={() => {
                  void switchAccount(account.id).then(onClose)
                }}
              >
                <strong>{account.name}</strong>
                <small>
                  {account.currency} · {copy.budget} {account.monthlyBudget}
                </small>
              </button>
              {accounts.length > 1 ? (
                <button
                  type="button"
                  className="text-btn danger"
                  onClick={() => {
                    if (!confirm(copy.confirmDelete)) return
                    void removeAccount(account.id).then((ok) => {
                      if (!ok) setMessage(copy.cannotDeleteLast)
                    })
                  }}
                >
                  {copy.delete}
                </button>
              ) : null}
            </li>
          ))}
        </ul>

        <div className="stack">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder={copy.accountName} />
          <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {CURRENCIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <input
            inputMode="decimal"
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            placeholder={copy.monthlyBudget}
          />
          <input
            type="number"
            min={1}
            max={28}
            value={payday}
            onChange={(event) => setPayday(event.target.value)}
          />
          <button
            type="button"
            className="primary"
            onClick={() => {
              if (!name.trim()) return
              void addAccount({
                name: name.trim(),
                currency,
                monthlyBudget: Number(budget) || 0,
                payday: Math.min(28, Math.max(1, Number(payday) || 1)),
              }).then(onClose)
            }}
          >
            {copy.addAccount}
          </button>
        </div>
        {message ? <p className="error">{message}</p> : null}
        </div>
        <div className="sheet-actions">
          <button type="button" className="ghost" onClick={onClose}>
            {copy.cancel}
          </button>
        </div>
      </div>
    </div>
  )
}
