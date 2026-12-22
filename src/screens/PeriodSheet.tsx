import { useState } from 'react'
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { AppDatePicker } from '../components/AppDatePicker'
import { todayISO } from '../lib/format'
import { useApp } from '../state/AppState'
import { colors } from '../theme'
import { Field, Input, PrimaryButton, T, useSwipeDownDismiss } from '../ui'

export type PeriodId =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last30'
  | 'week'
  | 'month'
  | 'lastMonth'
  | 'year'
  | 'all'
  | 'custom'

export function PeriodSheet({
  value,
  customStart,
  customEnd,
  onClose,
  onSelect,
}: {
  value: PeriodId
  customStart: string
  customEnd: string
  onClose: () => void
  onSelect: (period: PeriodId, range?: { start: string; end: string }) => void
}) {
  const { copy, settings } = useApp()
  const lang = settings.language
  const [customOpen, setCustomOpen] = useState(value === 'custom')
  const [start, setStart] = useState(customStart || todayISO())
  const [end, setEnd] = useState(customEnd || todayISO())
  const [picking, setPicking] = useState<'start' | 'end' | null>(null)
  const sheetDismiss = useSwipeDownDismiss(onClose)

  const options: Array<{ id: PeriodId; label: string }> = [
    { id: 'today', label: copy.today },
    { id: 'yesterday', label: copy.yesterday },
    { id: 'last7', label: copy.last7 },
    { id: 'last30', label: copy.last30 },
    { id: 'week', label: copy.thisWeek },
    { id: 'month', label: copy.thisMonth },
    { id: 'lastMonth', label: copy.lastMonth },
    { id: 'year', label: copy.thisYear },
    { id: 'all', label: copy.allTime },
    { id: 'custom', label: copy.customRange },
  ]

  const applyDate = (selectedDate: Date) => {
    const offset = selectedDate.getTimezoneOffset()
    const local = new Date(selectedDate.getTime() - offset * 60_000)
    const iso = local.toISOString().slice(0, 10)
    if (picking === 'start') setStart(iso)
    if (picking === 'end') setEnd(iso)
  }

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <Animated.View style={[styles.sheet, sheetDismiss.sheetStyle]} {...sheetDismiss.dragHandlers}>
          <View {...sheetDismiss.handleHandlers}>
            <View style={styles.dragZone}>
              <View style={styles.handle} />
            </View>
            <T language={lang} weight="extraBold" style={styles.title}>
              {copy.choosePeriod}
            </T>
          </View>
          <ScrollView
            contentContainerStyle={styles.list}
            onScroll={sheetDismiss.onScroll}
            onScrollEndDrag={sheetDismiss.onScrollEndDrag}
            scrollEnabled={sheetDismiss.scrollEnabled}
            scrollEventThrottle={16}
            bounces
            alwaysBounceVertical
          >
            {options.map((option) => {
              const active = option.id === value || (option.id === 'custom' && customOpen)
              return (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    if (option.id === 'custom') {
                      setCustomOpen(true)
                      return
                    }
                    onSelect(option.id)
                    onClose()
                  }}
                  style={[styles.option, active && styles.optionActive]}
                >
                  <T language={lang} weight={active ? 'bold' : 'semibold'} style={[styles.optionText, active && styles.optionTextActive]}>
                    {option.label}
                  </T>
                  {option.id === 'custom' ? (
                    <T language={lang} style={styles.chevron}>
                      {customOpen ? '⌃' : '⌄'}
                    </T>
                  ) : active ? (
                    <T language={lang} weight="bold" style={styles.check}>
                      ✓
                    </T>
                  ) : null}
                </Pressable>
              )
            })}

            {customOpen ? (
              <View style={styles.customBox}>
                <Field label={copy.fromDate} language={lang}>
                  <Pressable onPress={() => setPicking('start')}>
                    <Input language={lang} value={start} editable={false} pointerEvents="none" />
                  </Pressable>
                </Field>
                <Field label={copy.toDate} language={lang}>
                  <Pressable onPress={() => setPicking('end')}>
                    <Input language={lang} value={end} editable={false} pointerEvents="none" />
                  </Pressable>
                </Field>
                {picking ? (
                  <AppDatePicker
                    value={new Date(`${picking === 'start' ? start : end}T12:00:00`)}
                    onChange={(selectedDate) => {
                      if (Platform.OS !== 'ios' && Platform.OS !== 'web') setPicking(null)
                      applyDate(selectedDate)
                    }}
                  />
                ) : null}
                <PrimaryButton
                  language={lang}
                  label={copy.save}
                  onPress={() => {
                    const range = start <= end ? { start, end } : { start: end, end: start }
                    onSelect('custom', range)
                    onClose()
                  }}
                />
              </View>
            ) : null}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,20,20,0.35)', justifyContent: 'flex-end' },
  backdropTap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 4,
    maxHeight: '88%',
  },
  dragZone: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    paddingTop: 12,
    paddingBottom: 8,
  },
  handle: {
    width: 64,
    height: 6,
    borderRadius: 99,
    backgroundColor: '#c8c4bb',
  },
  title: { fontSize: 24, lineHeight: 34, marginBottom: 12 },
  list: { paddingBottom: 28, gap: 10 },
  option: {
    backgroundColor: '#f4f2ec',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionActive: { backgroundColor: colors.greenSoft },
  optionText: { color: '#6f6a62', flex: 1 },
  optionTextActive: { color: colors.green },
  check: { color: colors.green, fontSize: 18 },
  chevron: { color: colors.muted, fontSize: 16 },
  customBox: { gap: 8, paddingBottom: 8 },
})
