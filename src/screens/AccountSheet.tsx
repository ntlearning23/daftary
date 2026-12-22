import { useState } from 'react'
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { currencyName } from '../lib/format'
import { accountIcon, CURRENCIES, type TrackingMode } from '../lib/types'
import { useApp } from '../state/AppState'
import { colors } from '../theme'
import { confirmDelete, Input, T, useSwipeDownDismiss } from '../ui'

export function AccountSheet({ onClose }: { onClose: () => void }) {
  const { copy, settings, accounts, switchAccount, addAccount, renameAccount, removeAccount } = useApp()
  const lang = settings.language
  const [creating, setCreating] = useState(false)
  const [currencyOpen, setCurrencyOpen] = useState(false)
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState(settings.currency)
  const [trackingMode, setTrackingMode] = useState<TrackingMode>(settings.trackingMode)
  const [message, setMessage] = useState('')
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const sheetDismiss = useSwipeDownDismiss(onClose)

  const openMenu = (accountId: string, accountName: string) => {
    Alert.alert(accountName, undefined, [
      {
        text: copy.renameAccount,
        onPress: () => {
          setRenamingId(accountId)
          setRenameValue(accountName)
        },
      },
      {
        text: copy.deleteAccount,
        style: 'destructive',
        onPress: () =>
          confirmDelete(copy.confirmDelete, copy.cancel, copy.delete, () => {
            void removeAccount(accountId).then((ok) => {
              if (!ok) setMessage(copy.cannotDeleteLast)
            })
          }),
      },
      { text: copy.cancel, style: 'cancel' },
    ])
  }

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetWrap}>
          <Animated.View style={[styles.sheet, sheetDismiss.sheetStyle]} {...sheetDismiss.dragHandlers}>
            <View style={styles.dragZone} {...sheetDismiss.handleHandlers}>
              <View style={styles.handle} />
            </View>

            {creating ? (
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.createContent}
                onScroll={sheetDismiss.onScroll}
                onScrollEndDrag={sheetDismiss.onScrollEndDrag}
                scrollEnabled={sheetDismiss.scrollEnabled}
                scrollEventThrottle={16}
                bounces
                alwaysBounceVertical
              >
                <T language={lang} weight="extraBold" style={styles.title}>
                  {copy.addAccount}
                </T>
                <T language={lang} style={styles.hint}>
                  {copy.newAccountHint}
                </T>

                <Input
                  language={lang}
                  value={name}
                  onChangeText={setName}
                  placeholder={copy.accountName}
                  style={styles.nameInput}
                />

                <Pressable style={styles.currencyRow} onPress={() => setCurrencyOpen(true)}>
                  <T language={lang} style={styles.currencyLabel}>
                    {copy.currency}
                  </T>
                  <T language={lang} weight="bold">
                    {currencyName(currency, lang)}
                  </T>
                </Pressable>

                <T language={lang} weight="bold" style={styles.question}>
                  {copy.trackingQuestion}
                </T>
                <View style={styles.modeRow}>
                  <Pressable
                    style={[styles.modeChip, trackingMode === 'balance' && styles.modeChipActive]}
                    onPress={() => setTrackingMode('balance')}
                  >
                    <T
                      language={lang}
                      weight="bold"
                      style={[styles.modeText, trackingMode === 'balance' && styles.modeTextActive]}
                    >
                      {copy.balanceMode}
                    </T>
                  </Pressable>
                  <Pressable
                    style={[styles.modeChip, trackingMode === 'budget' && styles.modeChipActive]}
                    onPress={() => setTrackingMode('budget')}
                  >
                    <T
                      language={lang}
                      weight="bold"
                      style={[styles.modeText, trackingMode === 'budget' && styles.modeTextActive]}
                    >
                      {copy.budgetMode}
                    </T>
                  </Pressable>
                </View>
                <T language={lang} style={styles.hint}>
                  {copy.trackingHint}
                </T>

                <Pressable
                  style={styles.startBtn}
                  onPress={() => {
                    if (!name.trim()) return
                    void addAccount({
                      name: name.trim(),
                      currency,
                      monthlyBudget: settings.monthlyBudget,
                      payday: settings.payday,
                      trackingMode,
                      icon: accountIcon({ name: name.trim() }),
                    }).then(onClose)
                  }}
                >
                  <T language={lang} weight="extraBold" style={styles.startText}>
                    {copy.startNow}
                  </T>
                </Pressable>
              </ScrollView>
            ) : (
              <ScrollView
                contentContainerStyle={styles.listContent}
                onScroll={sheetDismiss.onScroll}
                onScrollEndDrag={sheetDismiss.onScrollEndDrag}
                scrollEnabled={sheetDismiss.scrollEnabled}
                scrollEventThrottle={16}
                bounces
                alwaysBounceVertical
              >
                <T language={lang} weight="extraBold" style={styles.title}>
                  {copy.yourAccounts}
                </T>
                <T language={lang} style={styles.hint}>
                  {copy.accountsHint}
                </T>

                {accounts.map((account) => {
                  const active = account.id === settings.currentAccountId
                  return (
                    <Pressable
                      key={account.id}
                      style={styles.accountRow}
                      onPress={() => {
                        void switchAccount(account.id).then(onClose)
                      }}
                    >
                      <View style={styles.accountMain}>
                        <T language={lang} style={styles.accountIcon}>
                          {accountIcon(account)}
                        </T>
                        <T language={lang} weight="bold" style={styles.accountName}>
                          {account.name}
                        </T>
                      </View>
                      <View style={styles.accountActions}>
                        {active ? (
                          <T language={lang} weight="bold" style={styles.check}>
                            ✓
                          </T>
                        ) : null}
                        <Pressable
                          onPress={() => openMenu(account.id, account.name)}
                          hitSlop={10}
                          style={styles.moreBtn}
                        >
                          <T language={lang} weight="bold" style={styles.moreText}>
                            •••
                          </T>
                        </Pressable>
                      </View>
                    </Pressable>
                  )
                })}

                <Pressable
                  style={styles.accountRow}
                  onPress={() => {
                    setName('')
                    setCurrency(settings.currency)
                    setTrackingMode(settings.trackingMode)
                    setCreating(true)
                  }}
                >
                  <T language={lang} weight="bold" style={styles.accountName}>
                    {copy.addAccount}
                  </T>
                  <View style={styles.plus}>
                    <T language={lang} weight="bold" style={styles.plusText}>
                      +
                    </T>
                  </View>
                </Pressable>

                {message ? (
                  <T language={lang} style={styles.error}>
                    {message}
                  </T>
                ) : null}
              </ScrollView>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>

      {renamingId ? (
        <Modal transparent animationType="fade" onRequestClose={() => setRenamingId(null)}>
          <Pressable style={styles.currencyBackdrop} onPress={() => setRenamingId(null)}>
            <Pressable style={styles.renameSheet} onPress={(event) => event.stopPropagation()}>
              <T language={lang} weight="bold" style={styles.question}>
                {copy.renameAccount}
              </T>
              <Input language={lang} value={renameValue} onChangeText={setRenameValue} />
              <Pressable
                style={styles.startBtn}
                onPress={() => {
                  if (!renamingId || !renameValue.trim()) return
                  void renameAccount(renamingId, renameValue).then(() => setRenamingId(null))
                }}
              >
                <T language={lang} weight="bold" style={styles.startText}>
                  {copy.save}
                </T>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}

      {currencyOpen ? (
        <Modal transparent animationType="fade" onRequestClose={() => setCurrencyOpen(false)}>
          <Pressable style={styles.currencyBackdrop} onPress={() => setCurrencyOpen(false)}>
            <View style={styles.currencySheet}>
              {CURRENCIES.map((item) => (
                <Pressable
                  key={item}
                  style={styles.currencyOption}
                  onPress={() => {
                    setCurrency(item)
                    setCurrencyOpen(false)
                  }}
                >
                  <T language={lang} weight={item === currency ? 'bold' : 'regular'}>
                    {currencyName(item, lang)} · {item}
                  </T>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,20,20,0.35)', justifyContent: 'flex-end' },
  backdropTap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  sheetWrap: { maxHeight: '88%' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '100%',
  },
  dragZone: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingTop: 12,
    paddingBottom: 16,
  },
  handle: {
    width: 64,
    height: 6,
    borderRadius: 99,
    backgroundColor: '#c8c4bb',
  },
  listContent: { paddingBottom: 28 },
  createContent: { paddingBottom: 28 },
  title: { fontSize: 24, lineHeight: 34, marginBottom: 8 },
  hint: { color: colors.muted, marginBottom: 16, lineHeight: 22 },
  accountRow: {
    minHeight: 58,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  accountMain: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  accountIcon: { fontSize: 22, textAlign: 'center' },
  accountName: { fontSize: 18 },
  accountActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  check: { color: colors.green, fontSize: 20 },
  moreBtn: { paddingHorizontal: 6, paddingVertical: 8 },
  moreText: { color: '#8d8d8d', letterSpacing: 1 },
  plus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#c8c8c8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { color: '#8d8d8d', textAlign: 'center' },
  nameInput: {
    backgroundColor: '#f3f1eb',
    borderWidth: 0,
    borderRadius: 16,
    marginBottom: 8,
  },
  currencyRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    marginBottom: 18,
  },
  currencyLabel: { color: colors.muted },
  question: { marginBottom: 12 },
  modeRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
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
  startBtn: {
    marginTop: 18,
    backgroundColor: colors.income,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
  },
  startText: { color: '#16351c', textAlign: 'center', fontSize: 18 },
  error: { color: colors.danger, marginTop: 12 },
  currencyBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,20,20,0.35)',
    justifyContent: 'center',
    padding: 24,
  },
  currencySheet: {
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingVertical: 8,
  },
  currencyOption: { paddingHorizontal: 18, paddingVertical: 14 },
  renameSheet: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
})
