import { useState } from 'react'
import { Animated, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { currencyDigits } from '../lib/format'
import { useApp } from '../state/AppState'
import { fonts } from '../theme'
import { T, useSwipeDownDismiss } from '../ui'

function displayAmount(value: string) {
  const amount = Number(value)
  if (!value || Number.isNaN(amount)) return ''
  return amount.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function BudgetSheet({ onClose }: { onClose: () => void }) {
  const { copy, settings, updateSettings } = useApp()
  const lang = settings.language
  const amountDigits = Math.max(currencyDigits(settings.currency), 2)
  const [amount, setAmount] = useState(settings.monthlyBudget ? settings.monthlyBudget.toFixed(2) : '')
  const [focused, setFocused] = useState(false)
  const [calcOpen, setCalcOpen] = useState(false)
  const [calcValue, setCalcValue] = useState(settings.monthlyBudget ? String(settings.monthlyBudget) : '0')
  const sheetDismiss = useSwipeDownDismiss(onClose)

  const applyCalc = (next: string) => {
    setCalcValue(next)
    setAmount(next === '0' ? '' : next)
  }

  const pressCalc = (key: string) => {
    if (key === 'C') {
      applyCalc('0')
      return
    }
    if (key === '⌫') {
      applyCalc(calcValue.length <= 1 ? '0' : calcValue.slice(0, -1))
      return
    }
    if (key === '=') {
      const tokens = calcValue.match(/(\d+\.?\d*|[+\-*/])/g) ?? []
      let total = Number(tokens[0] ?? 0)
      for (let index = 1; index < tokens.length; index += 2) {
        const op = tokens[index]
        const next = Number(tokens[index + 1] ?? 0)
        if (op === '+') total += next
        if (op === '-') total -= next
        if (op === '*') total *= next
        if (op === '/') total = next === 0 ? total : total / next
      }
      applyCalc(String(Number(total.toFixed(amountDigits))))
      return
    }
    applyCalc(calcValue === '0' && key !== '.' ? key : `${calcValue}${key}`)
  }

  const save = () => {
    const next = Number(amount)
    void updateSettings({ monthlyBudget: Number.isFinite(next) ? next : 0 }).then(onClose)
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <Animated.View style={[styles.card, sheetDismiss.sheetStyle]} {...sheetDismiss.dragHandlers}>
          <View style={styles.dragZone} {...sheetDismiss.handleHandlers}>
            <View style={styles.handle} />
          </View>
          <T language={lang} weight="extraBold" style={styles.title}>
            {copy.monthlyBudget}
          </T>

          <View style={styles.amountBox}>
            <Pressable
              style={styles.calcBtn}
              onPress={() => {
                setCalcValue(amount || '0')
                setCalcOpen(true)
              }}
            >
              <View style={styles.calcBody}>
                <View style={styles.calcScreen} />
                <View style={styles.calcKeys}>
                  <View style={styles.calcKeyDot} />
                  <View style={styles.calcKeyDot} />
                  <View style={styles.calcKeyDot} />
                  <View style={styles.calcKeyDot} />
                </View>
              </View>
            </Pressable>
            <TextInput
              value={focused || !amount ? amount : displayAmount(amount)}
              onChangeText={(value) => {
                const cleaned = value.replace(/[^0-9.]/g, '')
                const [whole, ...rest] = cleaned.split('.')
                setAmount(rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole)
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false)
                if (amount) setAmount(Number(amount).toFixed(2))
              }}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor="#b0aaa0"
              style={styles.amountInput}
            />
          </View>

          <View style={[styles.actions, { direction: 'ltr' }]}>
            <Pressable style={styles.saveBtn} onPress={save}>
              <T language={lang} weight="extraBold" style={styles.saveText}>
                {copy.saveShort}
              </T>
            </Pressable>
            <Pressable onPress={onClose} hitSlop={8}>
              <T language={lang} weight="bold" style={styles.cancelText}>
                {copy.cancel}
              </T>
            </Pressable>
          </View>
        </Animated.View>
      </View>

      {calcOpen ? (
        <Modal transparent animationType="fade" onRequestClose={() => setCalcOpen(false)}>
          <Pressable style={styles.calcBackdrop} onPress={() => setCalcOpen(false)}>
            <Pressable style={styles.calcSheet} onPress={(event) => event.stopPropagation()}>
              <T language={lang} weight="extraBold" style={styles.calcDisplay}>
                {calcValue}
              </T>
              <View style={styles.calcGrid}>
                {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', 'C', '0', '.', '+', '⌫', '='].map(
                  (key) => (
                    <Pressable key={key} style={styles.calcKey} onPress={() => pressCalc(key)}>
                      <T language={lang} weight="bold" style={styles.calcKeyText}>
                        {key}
                      </T>
                    </Pressable>
                  ),
                )}
              </View>
              <Pressable style={styles.calcDone} onPress={() => setCalcOpen(false)}>
                <T language={lang} weight="bold" style={styles.saveText}>
                  {copy.saveShort}
                </T>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 26, 22, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  backdropTap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  dragZone: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 28,
    paddingBottom: 4,
  },
  handle: {
    width: 64,
    height: 6,
    borderRadius: 99,
    backgroundColor: '#c8c4bb',
  },
  card: {
    width: '100%',
    backgroundColor: '#f7f6f3',
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 18,
    gap: 16,
  },
  title: { fontSize: 20, lineHeight: 28, textAlign: 'center' },
  amountBox: {
    backgroundColor: '#e7f0e4',
    borderRadius: 18,
    minHeight: 72,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  calcBtn: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcBody: {
    width: 16,
    height: 20,
    borderRadius: 3,
    borderWidth: 1.4,
    borderColor: '#7d776c',
    padding: 2,
    gap: 2,
  },
  calcScreen: {
    height: 4,
    borderRadius: 1,
    backgroundColor: '#7d776c',
  },
  calcKeys: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
  },
  calcKeyDot: {
    width: 4,
    height: 3,
    borderRadius: 1,
    backgroundColor: '#7d776c',
  },
  amountInput: {
    fontFamily: fonts.extraBold,
    fontSize: 28,
    lineHeight: 38,
    height: 56,
    color: '#161616',
    textAlign: 'center',
    paddingTop: 6,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  saveBtn: {
    backgroundColor: '#8fd48a',
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  saveText: { color: '#16351c', textAlign: 'center', fontSize: 16 },
  cancelText: { color: '#6f6a62', fontSize: 16 },
  calcBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 26, 22, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  calcSheet: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 16,
    gap: 12,
  },
  calcDisplay: { fontSize: 28, lineHeight: 38, textAlign: 'center' },
  calcGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calcKey: {
    width: '22%',
    flexGrow: 1,
    backgroundColor: '#f4f1ea',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  calcKeyText: { textAlign: 'center', fontSize: 18 },
  calcDone: {
    backgroundColor: '#8fd48a',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
})
