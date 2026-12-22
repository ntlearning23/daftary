import { useMemo, useState } from 'react'
import { todayISO } from '../lib/format'
import { CATEGORY_EMOJI, type TxType } from '../lib/types'
import { useApp } from '../state/AppState'

export function AddSheet({
  onClose,
  initialType = 'expense',
  initialCategoryId = '',
  initialNote = '',
}: {
  onClose: () => void
  initialType?: TxType
  initialCategoryId?: string
  initialNote?: string
}) {
  const { categories, copy, settings, addTransaction } = useApp()
  const [type, setType] = useState<TxType>(initialType)
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState(initialCategoryId)
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState(initialNote)

  const visible = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type],
  )
  const selected = categoryId && visible.some((category) => category.id === categoryId)
    ? categoryId
    : visible[0]?.id || ''

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form
        className="sheet"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault()
          const value = Number(amount)
          if (!value || !selected) return
          void addTransaction({
            type,
            amount: value,
            categoryId: selected,
            date,
            note: note.trim(),
          }).then(onClose)
        }}
      >
        <div className="sheet-handle" />
        <div className="sheet-scroll">
        <div className="segmented">
          <button
            type="button"
            className={type === 'expense' ? 'active' : ''}
            onClick={() => {
              setType('expense')
              setCategoryId('')
            }}
          >
            {copy.expense}
          </button>
          <button
            type="button"
            className={type === 'income' ? 'active' : ''}
            onClick={() => {
              setType('income')
              setCategoryId('')
            }}
          >
            {copy.income}
          </button>
        </div>

        <label>
          {copy.amount}
          <input
            autoFocus
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0"
          />
        </label>

        <p className="label">{copy.category}</p>
        <div className="chips">
          {visible.map((category) => (
            <button
              key={category.id}
              type="button"
              className={selected === category.id ? 'chip active' : 'chip'}
              onClick={() => setCategoryId(category.id)}
            >
              <span>{CATEGORY_EMOJI[category.id] ?? '•'}</span>
              {settings.language === 'ar' ? category.nameAr : category.nameEn}
            </button>
          ))}
        </div>

        <label>
          {copy.date}
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>

        <label>
          {copy.note}
          <input value={note} onChange={(event) => setNote(event.target.value)} />
        </label>

        </div>
        <div className="sheet-actions">
          <button type="button" className="ghost" onClick={onClose}>
            {copy.cancel}
          </button>
          <button type="submit" className="primary">
            {copy.save}
          </button>
        </div>
      </form>
    </div>
  )
}
