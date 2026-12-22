import { createElement } from 'react'

function toISO(date: Date) {
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

export function AppDatePicker({
  value,
  onChange,
}: {
  value: Date
  onChange: (date: Date) => void
}) {
  return createElement('input', {
    type: 'date',
    value: toISO(value),
    onChange: (event: { target: { value: string } }) => {
      if (!event.target.value) return
      onChange(new Date(`${event.target.value}T12:00:00`))
    },
    style: {
      width: '100%',
      border: '1px solid #ece7dc',
      borderRadius: 16,
      padding: '12px 14px',
      fontSize: 16,
      background: '#ffffff',
      color: '#161616',
    },
  })
}
