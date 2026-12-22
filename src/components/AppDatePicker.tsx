import DateTimePicker from '@react-native-community/datetimepicker'
import { Platform } from 'react-native'

export function AppDatePicker({
  value,
  onChange,
}: {
  value: Date
  onChange: (date: Date) => void
}) {
  return (
    <DateTimePicker
      value={value}
      mode="date"
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      onChange={(_, selectedDate) => {
        if (selectedDate) onChange(selectedDate)
      }}
    />
  )
}
