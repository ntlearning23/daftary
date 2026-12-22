import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useApp } from '../state/AppState'
import { colors } from '../theme'
import { Input, PrimaryButton, T } from '../ui'

export function LockScreen() {
  const { copy, settings, unlock } = useApp()
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)

  return (
    <View style={styles.screen}>
      <T language={settings.language} weight="bold" style={styles.eyebrow}>
        {copy.appName}
      </T>
      <T language={settings.language} weight="extraBold" style={styles.title}>
        {copy.enterPin}
      </T>
      <T language={settings.language} style={styles.muted}>
        {copy.lockHint}
      </T>
      <Input
        language={settings.language}
        keyboardType="number-pad"
        maxLength={4}
        value={pin}
        onChangeText={(value) => {
          setError(false)
          setPin(value.replace(/\D/g, '').slice(0, 4))
        }}
        style={styles.pin}
        secureTextEntry
      />
      {error ? (
        <T language={settings.language} style={styles.error}>
          {copy.wrongPin}
        </T>
      ) : null}
      <PrimaryButton
        language={settings.language}
        label={copy.unlock}
        onPress={() => {
          void unlock(pin).then((ok) => {
            if (!ok) setError(true)
          })
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, paddingTop: 72, gap: 12 },
  eyebrow: { color: '#666' },
  title: { fontSize: 32 },
  muted: { color: colors.muted },
  pin: { letterSpacing: 8, textAlign: 'center', fontSize: 24, marginVertical: 12 },
  error: { color: colors.danger },
})
