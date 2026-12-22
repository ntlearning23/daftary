import { useState } from 'react'
import { useApp } from '../state/AppState'

export function LockScreen() {
  const { copy, unlock } = useApp()
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)

  return (
    <main className="setup">
      <p className="eyebrow">{copy.appName}</p>
      <h1>{copy.enterPin}</h1>
      <p className="muted">{copy.lockHint}</p>
      <input
        className="pin-input"
        inputMode="numeric"
        maxLength={4}
        value={pin}
        onChange={(event) => {
          setError(false)
          setPin(event.target.value.replace(/\D/g, '').slice(0, 4))
        }}
      />
      {error ? <p className="error">{copy.wrongPin}</p> : null}
      <button
        className="primary"
        type="button"
        onClick={() => {
          void unlock(pin).then((ok) => {
            if (!ok) setError(true)
          })
        }}
      >
        {copy.unlock}
      </button>
    </main>
  )
}
