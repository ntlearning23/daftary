import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { formatDay, formatMoney } from '../lib/format'
import type { TxType } from '../lib/types'
import { useApp } from '../state/AppState'
import { colors, shadow } from '../theme'
import { confirmDelete, Input, Segmented, T } from '../ui'

export function HistoryScreen() {
  const { copy, settings, categories, transactions, removeTransaction } = useApp()
  const [filter, setFilter] = useState<'all' | TxType>('all')
  const [query, setQuery] = useState('')
  const lang = settings.language

  const items = useMemo(() => {
    return transactions.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false
      if (query && !item.note.toLowerCase().includes(query.toLowerCase())) return false
      return true
    })
  }, [filter, query, transactions])

  return (
    <View style={styles.page}>
      <T language={lang} weight="extraBold" style={styles.title}>
        {copy.history}
      </T>
      <T language={lang} style={styles.muted}>
        {copy.thisMonth}
      </T>
      <Input language={lang} value={query} onChangeText={setQuery} placeholder={copy.search} />
      <Segmented
        language={lang}
        value={filter}
        onChange={(value) => setFilter(value as 'all' | TxType)}
        options={[
          { id: 'all', label: copy.all },
          { id: 'expense', label: copy.expense },
          { id: 'income', label: copy.income },
        ]}
      />

      {items.length === 0 ? (
        <T language={lang} style={styles.muted}>
          {copy.noTransactions}
        </T>
      ) : (
        <View style={styles.txList}>
          {items.map((item) => {
            const category = categories.find((entry) => entry.id === item.categoryId)
            return (
              <View key={item.id} style={styles.txRow}>
                <View style={[styles.dot, { backgroundColor: category?.color ?? '#6d6a62' }]} />
                <View style={{ flex: 1 }}>
                  <T language={lang} weight="bold">
                    {lang === 'ar' ? category?.nameAr : category?.nameEn}
                  </T>
                  <T language={lang} style={styles.muted}>
                    {formatDay(item.date, lang)}
                    {item.note ? ` · ${item.note}` : ''}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <T language={lang} weight="bold" style={item.type === 'income' ? { color: colors.green } : undefined}>
                    {item.type === 'income' ? '+' : '-'}
                    {formatMoney(item.amount, settings.currency, lang)}
                  </T>
                  <Pressable
                    onPress={() =>
                      confirmDelete(copy.confirmDelete, copy.cancel, copy.delete, () => {
                        void removeTransaction(item.id)
                      })
                    }
                  >
                    <T language={lang} weight="bold" style={{ color: colors.danger }}>
                      {copy.delete}
                    </T>
                  </Pressable>
                </View>
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  page: { gap: 14 },
  title: { fontSize: 26, lineHeight: 36 },
  muted: { color: colors.muted },
  txList: { backgroundColor: colors.card, borderRadius: 28, padding: 8, ...shadow },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
})
