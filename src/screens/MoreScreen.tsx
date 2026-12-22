import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { pickBackupJson } from '../lib/backup'
import { formatMoney, uid } from '../lib/format'
import { CURRENCIES, type DebtDirection } from '../lib/types'
import { useApp } from '../state/AppState'
import { colors } from '../theme'
import { Card, confirmDelete, Field, GhostButton, Input, Segmented, Select, T } from '../ui'

export function MoreScreen() {
  const app = useApp()
  const { copy, settings } = app
  const lang = settings.language
  const [message, setMessage] = useState('')
  const [pin, setPin] = useState('')
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [debtName, setDebtName] = useState('')
  const [debtAmount, setDebtAmount] = useState('')
  const [debtDirection, setDebtDirection] = useState<DebtDirection>('iOwe')

  return (
    <View style={styles.page}>
      <T language={lang} weight="extraBold" style={styles.title}>
        {copy.more}
      </T>

      <Card>
        <T language={lang} weight="bold" style={styles.heading}>
          {copy.settings}
        </T>
        <Field label={copy.language} language={lang}>
          <Segmented
            language={lang}
            value={settings.language}
            onChange={(value) => void app.updateSettings({ language: value as 'ar' | 'en' })}
            options={[
              { id: 'ar', label: 'العربية' },
              { id: 'en', label: 'English' },
            ]}
          />
        </Field>
        <Field label={copy.currency} language={lang}>
          <Select
            value={settings.currency}
            onChange={(currency) => void app.updateSettings({ currency })}
            options={CURRENCIES}
          />
        </Field>
      </Card>

      <Card>
        <T language={lang} weight="bold" style={styles.heading}>
          {copy.goals}
        </T>
        {app.goals.length === 0 ? (
          <T language={lang} style={styles.muted}>
            {copy.emptyGoals}
          </T>
        ) : null}
        {app.goals.map((goal) => (
          <View key={goal.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <T language={lang} weight="bold">
                {goal.name}
              </T>
              <T language={lang} style={styles.muted}>
                {formatMoney(goal.saved, settings.currency, lang)} / {formatMoney(goal.target, settings.currency, lang)}
              </T>
            </View>
            <Pressable
              onPress={() =>
                void app.upsertGoal({
                  ...goal,
                  saved: Math.min(goal.target, goal.saved + Math.max(goal.target * 0.1, 1)),
                })
              }
            >
              <T language={lang} weight="bold" style={{ color: colors.green }}>
                +
              </T>
            </Pressable>
            <Pressable
              onPress={() =>
                confirmDelete(copy.confirmDelete, copy.cancel, copy.delete, () => {
                  void app.removeGoal(goal.id)
                })
              }
            >
              <T language={lang} weight="bold" style={{ color: colors.danger }}>
                {copy.delete}
              </T>
            </Pressable>
          </View>
        ))}
        <View style={styles.stack}>
          <Input language={lang} value={goalName} onChangeText={setGoalName} placeholder={copy.name} />
          <Input
            language={lang}
            keyboardType="decimal-pad"
            value={goalTarget}
            onChangeText={setGoalTarget}
            placeholder={copy.target}
          />
          <GhostButton
            language={lang}
            label={copy.addGoal}
            onPress={() => {
              const target = Number(goalTarget)
              if (!goalName.trim() || !target) return
              void app.upsertGoal({ id: uid(), name: goalName.trim(), target, saved: 0 })
              setGoalName('')
              setGoalTarget('')
            }}
          />
        </View>
      </Card>

      <Card>
        <T language={lang} weight="bold" style={styles.heading}>
          {copy.debts}
        </T>
        {app.debts.length === 0 ? (
          <T language={lang} style={styles.muted}>
            {copy.emptyDebts}
          </T>
        ) : null}
        {app.debts.map((debt) => (
          <View key={debt.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <T language={lang} weight="bold">
                {debt.name}
              </T>
              <T language={lang} style={styles.muted}>
                {debt.direction === 'iOwe' ? copy.iOwe : copy.owedToMe} · {copy.remainingDebt}{' '}
                {formatMoney(debt.remaining, settings.currency, lang)}
              </T>
            </View>
            <Pressable
              onPress={() =>
                confirmDelete(copy.confirmDelete, copy.cancel, copy.delete, () => {
                  void app.removeDebt(debt.id)
                })
              }
            >
              <T language={lang} weight="bold" style={{ color: colors.danger }}>
                {copy.delete}
              </T>
            </Pressable>
          </View>
        ))}
        <View style={styles.stack}>
          <Input language={lang} value={debtName} onChangeText={setDebtName} placeholder={copy.name} />
          <Input
            language={lang}
            keyboardType="decimal-pad"
            value={debtAmount}
            onChangeText={setDebtAmount}
            placeholder={copy.amount}
          />
          <Segmented
            language={lang}
            value={debtDirection}
            onChange={(value) => setDebtDirection(value as DebtDirection)}
            options={[
              { id: 'iOwe', label: copy.iOwe },
              { id: 'owedToMe', label: copy.owedToMe },
            ]}
          />
          <GhostButton
            language={lang}
            label={copy.addDebt}
            onPress={() => {
              const amount = Number(debtAmount)
              if (!debtName.trim() || !amount) return
              void app.upsertDebt({
                id: uid(),
                name: debtName.trim(),
                amount,
                remaining: amount,
                direction: debtDirection,
                note: '',
              })
              setDebtName('')
              setDebtAmount('')
            }}
          />
        </View>
      </Card>

      <Card>
        <T language={lang} weight="bold" style={styles.heading}>
          {copy.pin}
        </T>
        <Input
          language={lang}
          keyboardType="number-pad"
          maxLength={4}
          value={pin}
          onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, 4))}
          placeholder={copy.newPin}
          style={styles.pin}
        />
        <View style={styles.actions}>
          <GhostButton
            language={lang}
            label={copy.setPin}
            onPress={() => {
              if (pin.length !== 4) return
              void app.setPin(pin).then(() => setPin(''))
            }}
          />
          <GhostButton language={lang} label={copy.removePin} onPress={() => void app.setPin(null)} />
        </View>
      </Card>

      <Card>
        <T language={lang} weight="bold" style={styles.heading}>
          {copy.backup}
        </T>
        <View style={styles.actions}>
          <GhostButton
            language={lang}
            label={copy.exportBackup}
            onPress={() => void app.downloadBackup().then(() => setMessage(copy.exported))}
          />
          <GhostButton
            language={lang}
            label={copy.importBackup}
            onPress={() => {
              void (async () => {
                const json = await pickBackupJson()
                if (!json) return
                const ok = await app.restoreBackup(json)
                setMessage(ok ? copy.imported : copy.importFailed)
              })()
            }}
          />
        </View>
        {message ? (
          <T language={lang} style={[styles.muted, { marginTop: 10 }]}>
            {message}
          </T>
        ) : null}
      </Card>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { gap: 14 },
  title: { fontSize: 26, lineHeight: 36 },
  heading: { fontSize: 17, marginBottom: 4 },
  muted: { color: colors.muted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  stack: { gap: 10, marginTop: 12 },
  pin: { letterSpacing: 6, textAlign: 'center', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
})
