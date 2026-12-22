import { useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { CURRENCIES, type TrackingMode } from '../lib/types'
import { useApp } from '../state/AppState'
import { colors } from '../theme'
import { Field, Input, PrimaryButton, Segmented, Select, T } from '../ui'

export function SetupScreen() {
  const { settings, copy, updateSettings } = useApp()
  const [language, setLanguage] = useState(settings.language)
  const [currency, setCurrency] = useState(settings.currency)
  const [monthlyBudget, setMonthlyBudget] = useState(String(settings.monthlyBudget || ''))
  const [payday, setPayday] = useState(String(settings.payday))
  const [accountName, setAccountName] = useState(settings.accountName || copy.personal)
  const [trackingMode, setTrackingMode] = useState<TrackingMode>(settings.trackingMode)

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <T language={language} weight="bold" style={styles.eyebrow}>
        {copy.appName}
      </T>
      <T language={language} weight="extraBold" style={styles.title}>
        {copy.setupTitle}
      </T>
      <T language={language} style={styles.muted}>
        {copy.tagline}
      </T>

      <Field label={copy.language} language={language}>
        <Segmented
          language={language}
          value={language}
          onChange={(value) => setLanguage(value as 'ar' | 'en')}
          options={[
            { id: 'ar', label: 'العربية' },
            { id: 'en', label: 'English' },
          ]}
        />
      </Field>

      <Field label={copy.accountName} language={language}>
        <Input language={language} value={accountName} onChangeText={setAccountName} />
      </Field>

      <Field label={copy.currency} language={language}>
        <Select value={currency} onChange={setCurrency} options={CURRENCIES} />
      </Field>

      <Field label={copy.trackingQuestion} language={language}>
        <Segmented
          language={language}
          value={trackingMode}
          onChange={(value) => setTrackingMode(value as TrackingMode)}
          options={[
            { id: 'balance', label: copy.balanceMode },
            { id: 'budget', label: copy.budgetMode },
          ]}
        />
      </Field>

      <Field label={copy.monthlyBudget} language={language}>
        <Input
          language={language}
          keyboardType="decimal-pad"
          value={monthlyBudget}
          onChangeText={setMonthlyBudget}
          placeholder="0"
        />
      </Field>

      <Field label={copy.payday} language={language}>
        <Input language={language} keyboardType="number-pad" value={payday} onChangeText={setPayday} />
        <T language={language} style={styles.muted}>
          {copy.paydayHint}
        </T>
      </Field>

      <View style={{ marginTop: 24 }}>
        <PrimaryButton
          language={language}
          label={copy.continue}
          onPress={() =>
            void updateSettings({
              language,
              accountName: accountName.trim() || copy.personal,
              currency,
              monthlyBudget: Number(monthlyBudget) || 0,
              payday: Math.min(28, Math.max(1, Number(payday) || 1)),
              trackingMode,
              setupDone: true,
            })
          }
        />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  eyebrow: { color: '#666' },
  title: { fontSize: 28, lineHeight: 38, marginTop: 8 },
  muted: { color: colors.muted, marginTop: 6 },
})
