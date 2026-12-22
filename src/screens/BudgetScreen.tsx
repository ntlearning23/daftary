import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { currencySymbol, formatAmount, formatMoney } from '../lib/format'
import { useApp } from '../state/AppState'
import { colors } from '../theme'
import { Card, Field, Input, PrimaryButton, T } from '../ui'

export function BudgetScreen() {
  const { copy, settings, remaining, spent, income, balance, updateSettings } = useApp()
  const [budget, setBudget] = useState(String(settings.monthlyBudget))
  const [payday, setPayday] = useState(String(settings.payday))
  const balanceMode = settings.trackingMode === 'balance'
  const ratio = balanceMode
    ? income + spent > 0
      ? Math.min(spent / Math.max(income, spent), 1)
      : 0
    : settings.monthlyBudget > 0
      ? Math.min(spent / settings.monthlyBudget, 1)
      : 0
  const symbol = currencySymbol(settings.currency, settings.language)
  const lang = settings.language

  return (
    <View style={styles.page}>
      <T language={lang} weight="extraBold" style={styles.title}>
        {balanceMode ? copy.balanceMode : copy.budget}
      </T>
      <Card>
        <T language={lang} style={styles.muted}>
          {balanceMode ? copy.balanceMode : copy.remaining}
        </T>
        <View style={styles.bigAmount}>
          <T language={lang} weight="extraBold" style={styles.bigNumber}>
            {formatAmount(balanceMode ? balance : remaining, settings.currency, lang)}
          </T>
          <T language={lang} style={styles.symbol}>
            {symbol}
          </T>
        </View>
        <View style={styles.meter}>
          <View style={[styles.meterFill, { width: `${ratio * 100}%` }]} />
        </View>
        <View style={styles.row}>
          <T language={lang} style={styles.muted}>
            {copy.spent} {formatMoney(spent, settings.currency, lang)}
          </T>
          <T language={lang} weight="bold">
            {balanceMode ? copy.income : copy.budget}{' '}
            {formatMoney(balanceMode ? income : settings.monthlyBudget, settings.currency, lang)}
          </T>
        </View>
      </Card>

      <Card>
        <Field label={copy.trackingQuestion} language={lang}>
          <View style={styles.modeRow}>
            <Pressable
              style={[styles.modeChip, balanceMode && styles.modeChipActive]}
              onPress={() => void updateSettings({ trackingMode: 'balance' })}
            >
              <T language={lang} weight="bold" style={[styles.modeText, balanceMode && styles.modeTextActive]}>
                {copy.balanceMode}
              </T>
            </Pressable>
            <Pressable
              style={[styles.modeChip, !balanceMode && styles.modeChipActive]}
              onPress={() => void updateSettings({ trackingMode: 'budget' })}
            >
              <T language={lang} weight="bold" style={[styles.modeText, !balanceMode && styles.modeTextActive]}>
                {copy.budgetMode}
              </T>
            </Pressable>
          </View>
        </Field>
        <Field label={copy.monthlyBudget} language={lang}>
          <Input language={lang} keyboardType="decimal-pad" value={budget} onChangeText={setBudget} />
        </Field>
        <Field label={copy.payday} language={lang}>
          <Input language={lang} keyboardType="number-pad" value={payday} onChangeText={setPayday} />
        </Field>
        <View style={{ marginTop: 16 }}>
          <PrimaryButton
            language={lang}
            label={copy.save}
            onPress={() =>
              void updateSettings({
                monthlyBudget: Number(budget) || 0,
                payday: Math.min(28, Math.max(1, Number(payday) || 1)),
              })
            }
          />
        </View>
      </Card>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { gap: 14 },
  title: { fontSize: 26, lineHeight: 36 },
  muted: { color: colors.muted },
  bigAmount: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginVertical: 12 },
  bigNumber: { fontSize: 36, lineHeight: 48 },
  symbol: { color: '#777', fontSize: 20, marginBottom: 6 },
  meter: { height: 10, backgroundColor: colors.goldTrack, borderRadius: 999, overflow: 'hidden' },
  meterFill: { height: '100%', backgroundColor: colors.gold },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, gap: 8 },
  modeRow: { flexDirection: 'row', gap: 10 },
  modeChip: {
    flex: 1,
    backgroundColor: '#f3f1eb',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modeChipActive: { backgroundColor: colors.greenSoft },
  modeText: { color: '#6f6a62', textAlign: 'center' },
  modeTextActive: { color: colors.green },
})
