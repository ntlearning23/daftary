import { useState } from 'react'
import { formatMoney, uid } from '../lib/format'
import { useApp } from '../state/AppState'

export function AssetsScreen() {
  const { copy, settings, assets, upsertAsset, removeAsset } = useApp()
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const total = assets.reduce((sum, asset) => sum + asset.value, 0)

  return (
    <section className="page">
      <h1>{copy.assets}</h1>
      <article className="spend-card">
        <p>{copy.assets}</p>
        <div className="big-amount">
          <strong>{formatMoney(total, settings.currency, settings.language)}</strong>
        </div>
      </article>

      <article className="card">
        {assets.length === 0 ? <p className="empty">{copy.emptyAssets}</p> : null}
        <ul className="simple-list">
          {assets.map((asset) => (
            <li key={asset.id}>
              <div>
                <strong>{asset.name}</strong>
                <small>{formatMoney(asset.value, settings.currency, settings.language)}</small>
              </div>
              <button
                type="button"
                className="text-btn danger"
                onClick={() => {
                  if (confirm(copy.confirmDelete)) void removeAsset(asset.id)
                }}
              >
                {copy.delete}
              </button>
            </li>
          ))}
        </ul>
        <div className="stack">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder={copy.name} />
          <input
            inputMode="decimal"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={copy.value}
          />
          <button
            type="button"
            className="ghost"
            onClick={() => {
              const amount = Number(value)
              if (!name.trim() || !amount) return
              void upsertAsset({ id: uid(), name: name.trim(), value: amount, note: '' })
              setName('')
              setValue('')
            }}
          >
            {copy.addAsset}
          </button>
        </div>
      </article>
    </section>
  )
}
