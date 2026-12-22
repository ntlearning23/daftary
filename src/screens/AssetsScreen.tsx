import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { formatMoney, uid } from '../lib/format'
import { useApp } from '../state/AppState'
import { colors } from '../theme'
import { Card, confirmDelete, GhostButton, Input, T } from '../ui'

export function AssetsScreen() {
  const { copy, settings, assets, upsertAsset, removeAsset } = useApp()
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const total = assets.reduce((sum, asset) => sum + asset.value, 0)
  const lang = settings.language

  return (
    <View style={styles.page}>
      <T language={lang} weight="extraBold" style={styles.title}>
        {copy.assets}
      </T>
      <Card>
        <T language={lang} style={styles.muted}>
          {copy.assets}
        </T>
        <T language={lang} weight="extraBold" style={styles.bigNumber}>
          {formatMoney(total, settings.currency, lang)}
        </T>
      </Card>

      <Card>
        {assets.length === 0 ? (
          <T language={lang} style={styles.muted}>
            {copy.emptyAssets}
          </T>
        ) : null}
        {assets.map((asset) => (
          <View key={asset.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <T language={lang} weight="bold">
                {asset.name}
              </T>
              <T language={lang} style={styles.muted}>
                {formatMoney(asset.value, settings.currency, lang)}
              </T>
            </View>
            <Pressable
              onPress={() =>
                confirmDelete(copy.confirmDelete, copy.cancel, copy.delete, () => {
                  void removeAsset(asset.id)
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
          <Input language={lang} value={name} onChangeText={setName} placeholder={copy.name} />
          <Input
            language={lang}
            keyboardType="decimal-pad"
            value={value}
            onChangeText={setValue}
            placeholder={copy.value}
          />
          <GhostButton
            language={lang}
            label={copy.addAsset}
            onPress={() => {
              const amount = Number(value)
              if (!name.trim() || !amount) return
              void upsertAsset({ id: uid(), name: name.trim(), value: amount, note: '' })
              setName('')
              setValue('')
            }}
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
  bigNumber: { fontSize: 32, marginTop: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  stack: { gap: 10, marginTop: 12 },
})
