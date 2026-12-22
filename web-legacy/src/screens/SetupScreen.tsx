import { useState } from 'react'
import { CURRENCIES } from '../lib/types'
import { useApp } from '../state/AppState'

export function SetupScreen() {
  const { settings, copy, updateSettings } = useApp()
  const [language, setLanguage] = useState(settings.language)
  const [currency, setCurrency] = useState(settings.currency)
  const [monthlyBudget, setMonthlyBudget] = useState(String(settings.monthlyBudget || ''))
  const [payday, setPayday] = useState(String(settings.payday))
  const [accountName, setAccountName] = useState(settings.accountName || copy.personal)

  return (
    <main className="setup">
      <p className="eyebrow">{copy.appName}</p>
      <h1>{copy.setupTitle}</h1>
      <p className="muted">{copy.tagline}</p>

      <label>
        {copy.language}
        <div className="segmented">
          <button type="button" className={language === 'ar' ? 'active' : ''} onClick={() => setLanguage('ar')}>
            العربية
          </button>
          <button type="button" className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>
            English
          </button>
        </div>
      </label>

      <label>
        {copy.accountName}
        <input value={accountName} onChange={(event) => setAccountName(event.target.value)} />
      </label>

      <label>
        {copy.currency}
        <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
          {CURRENCIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label>
        {copy.monthlyBudget}
        <input
          inputMode="decimal"
          value={monthlyBudget}
          onChange={(event) => setMonthlyBudget(event.target.value)}
          placeholder="0"
        />
      </label>

      <label>
        {copy.payday}
        <input
          type="number"
          min={1}
          max={28}
          value={payday}
          onChange={(event) => setPayday(event.target.value)}
        />
        <small>{copy.paydayHint}</small>
      </label>

      <button
        className="primary"
        type="button"
        onClick={() =>
          void updateSettings({
            language,
            accountName: accountName.trim() || copy.personal,
            currency,
            monthlyBudget: Number(monthlyBudget) || 0,
            payday: Math.min(28, Math.max(1, Number(payday) || 1)),
            setupDone: true,
          })
        }
      >
        {copy.continue}
      </button>
    </main>
  )
}
