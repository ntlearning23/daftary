import { useMemo, useState } from 'react'
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native'
import { AppDatePicker } from '../components/AppDatePicker'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { currencyDigits, currencyName, daysAgoISO, todayISO } from '../lib/format'
import {
  CATEGORY_COLORS,
  CATEGORY_ICON_CHOICES,
  categoryIcon,
  type PaymentMethod,
  type Transaction,
  type TxType,
} from '../lib/types'
import { useApp } from '../state/AppState'
import { colors, fonts } from '../theme'
import { T, useSwipeDownDismiss } from '../ui'

const EXPENSE_ORDER = ['food', 'health', 'subs', 'transport', 'bills', 'shopping', 'fun', 'edu', 'housing', 'other-exp']

export function AddSheet({
  onClose,
  initialType = 'expense',
  initialCategoryId = '',
  initialNote = '',
  editing,
}: {
  onClose: () => void
  initialType?: TxType
  initialCategoryId?: string
  initialNote?: string
  editing?: Transaction
}) {
  const { categories, copy, settings, addTransaction, updateTransaction, addCategory } = useApp()
  const insets = useSafeAreaInsets()
  const lang = settings.language
  const [type, setType] = useState<TxType>(editing?.type ?? initialType)
  const amountDigits = currencyDigits(settings.currency)
  const [amount, setAmount] = useState(editing ? editing.amount.toFixed(amountDigits) : '')
  const [amountFocused, setAmountFocused] = useState(!editing)
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? initialCategoryId)
  const [date, setDate] = useState(editing?.date ?? todayISO())
  const [note, setNote] = useState(editing?.note ?? initialNote)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(editing?.paymentMethod === 'card' ? 'card' : 'cash')
  const [recurring, setRecurring] = useState(Boolean(editing?.recurring))
  const [showDate, setShowDate] = useState(false)
  const [calcOpen, setCalcOpen] = useState(false)
  const [calcValue, setCalcValue] = useState(editing ? String(editing.amount) : '0')
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [categoryName, setCategoryName] = useState('')
  const [categoryIconChoice, setCategoryIconChoice] = useState('📦')
  const [categoryColor, setCategoryColor] = useState(CATEGORY_COLORS[6])
  const [moreIcons, setMoreIcons] = useState(false)
  const sheetDismiss = useSwipeDownDismiss(onClose)
  const categoryDismiss = useSwipeDownDismiss(() => setCategoryOpen(false))

  const visible = useMemo(() => {
    const list = categories.filter((category) => category.type === type)
    if (type !== 'expense') return list
    return [...list].sort((a, b) => {
      const left = EXPENSE_ORDER.indexOf(a.id)
      const right = EXPENSE_ORDER.indexOf(b.id)
      return (left === -1 ? 99 : left) - (right === -1 ? 99 : right)
    })
  }, [categories, type])

  const selected =
    categoryId && visible.some((category) => category.id === categoryId) ? categoryId : visible[0]?.id || ''
  const categoryRows = useMemo(() => {
    const rows: typeof visible[] = []
    for (let index = 0; index < visible.length; index += 3) {
      rows.push(visible.slice(index, index + 3))
    }
    return rows
  }, [visible])

  const title =
    type === 'income'
      ? editing
        ? copy.editIncome
        : copy.addIncome
      : editing
        ? copy.editExpense
        : copy.addExpense
  const saveLabel = editing ? copy.saveEdit : type === 'income' ? copy.saveIncome : copy.saveExpense
  const dateLabel = date === todayISO() ? copy.today : date === daysAgoISO(1) ? copy.yesterday : date

  const save = () => {
    const value = Number(amount)
    if (!value || !selected) return
    const payload = {
      type,
      amount: value,
      categoryId: selected,
      date,
      note: note.trim(),
      paymentMethod,
      recurring,
    }
    const request = editing ? updateTransaction({ ...editing, ...payload }) : addTransaction(payload)
    void request.then(onClose)
  }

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
      applyCalc(String(Number(total.toFixed(Math.max(amountDigits, 2)))))
      return
    }
    applyCalc(calcValue === '0' && key !== '.' ? key : `${calcValue}${key}`)
  }

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View style={sheetDismiss.sheetStyle} {...sheetDismiss.dragHandlers}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.sheet, { direction: lang === 'ar' ? 'rtl' : 'ltr' }]}
        >
          <View>
            <View style={styles.dragZone} {...sheetDismiss.handleHandlers}>
              <View style={styles.handle} />
            </View>
            <View style={styles.header}>
              <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
                <T language={lang} style={styles.closeText}>
                  ✕
                </T>
              </Pressable>
              <T language={lang} weight="extraBold" style={styles.title}>
                {title}
              </T>
              <View style={styles.closeBtn} />
            </View>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.content}
            onScroll={sheetDismiss.onScroll}
            onScrollEndDrag={sheetDismiss.onScrollEndDrag}
            scrollEnabled={sheetDismiss.scrollEnabled}
            scrollEventThrottle={16}
            bounces
            alwaysBounceVertical
          >
            <View style={[styles.amountBox, amountFocused && styles.amountBoxFocused]}>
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
              <View style={styles.amountCenter}>
                <TextInput
                  autoFocus={!editing}
                  value={amountFocused || !amount ? amount : Number(amount).toFixed(amountDigits)}
                  onChangeText={(value) => {
                    const cleaned = value.replace(/[^0-9.]/g, '')
                    const [whole, ...rest] = cleaned.split('.')
                    setAmount(rest.length ? `${whole}.${rest.join('').slice(0, Math.max(amountDigits, 2))}` : whole)
                  }}
                  onFocus={() => setAmountFocused(true)}
                  onBlur={() => {
                    setAmountFocused(false)
                    if (amount) setAmount(Number(amount).toFixed(amountDigits))
                  }}
                  keyboardType="decimal-pad"
                  placeholder={amountDigits ? '0.00' : '0'}
                  placeholderTextColor="#b0aaa0"
                  style={styles.amountInput}
                />
                <T language={lang} style={styles.amountCurrency}>
                  {currencyName(settings.currency, lang)}
                </T>
              </View>
            </View>

            {!editing ? (
              <View style={styles.typeRow}>
                <Pressable
                  style={[styles.typeChip, type === 'expense' && styles.typeChipActive]}
                  onPress={() => {
                    setType('expense')
                    setCategoryId('')
                  }}
                >
                  <T language={lang} weight="bold" style={type === 'expense' ? styles.typeTextActive : styles.typeText}>
                    {copy.expense}
                  </T>
                </Pressable>
                <Pressable
                  style={[styles.typeChip, type === 'income' && styles.typeChipActive]}
                  onPress={() => {
                    setType('income')
                    setCategoryId('')
                  }}
                >
                  <T language={lang} weight="bold" style={type === 'income' ? styles.typeTextActive : styles.typeText}>
                    {copy.income}
                  </T>
                </Pressable>
              </View>
            ) : null}

            <T language={lang} style={styles.sectionLabel}>
              {copy.category}
            </T>
            <View style={styles.categoryGrid}>
              {categoryRows.map((row, rowIndex) => {
                const items = lang === 'ar' ? [...row].reverse() : row
                return (
                  <View
                    key={`row-${rowIndex}`}
                    style={[styles.categoryRow, lang === 'ar' ? styles.rowEnd : styles.rowStart]}
                  >
                    {items.map((category) => {
                      const active = selected === category.id
                      return (
                        <Pressable
                          key={category.id}
                          onPress={() => setCategoryId(category.id)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <View style={[styles.chipInner, lang === 'ar' ? styles.chipInnerRtl : null]}>
                            <T language={lang} style={styles.chipEmoji}>
                              {categoryIcon(category)}
                            </T>
                            <T
                              language={lang}
                              weight={active ? 'bold' : 'regular'}
                              style={[styles.chipText, active && styles.chipTextActive]}
                            >
                              {lang === 'ar' ? category.nameAr : category.nameEn}
                            </T>
                          </View>
                        </Pressable>
                      )
                    })}
                  </View>
                )
              })}
            </View>
            <View style={[styles.newCategoryWrap, { direction: 'ltr' }]}>
              <Pressable
                style={[styles.newCategory, lang === 'ar' ? { marginLeft: 'auto' } : { marginRight: 'auto' }]}
                onPress={() => {
                  setCategoryName('')
                  setCategoryIconChoice('📦')
                  setCategoryColor(CATEGORY_COLORS[6])
                  setMoreIcons(false)
                  setCategoryOpen(true)
                }}
              >
                <T language={lang} weight="bold" style={styles.newCategoryText}>
                  + {copy.newCategory}
                </T>
              </Pressable>
            </View>

            <T language={lang} style={styles.sectionLabel}>
              {copy.paymentMethod}
            </T>
            <View style={[styles.payRow, lang === 'ar' ? styles.rowEnd : styles.rowStart]}>
              {(lang === 'ar'
                ? ([
                    ['card', copy.card, '💳'],
                    ['cash', copy.cash, '💵'],
                  ] as const)
                : ([
                    ['cash', copy.cash, '💵'],
                    ['card', copy.card, '💳'],
                  ] as const)
              ).map(([id, label, emoji]) => {
                const active = paymentMethod === id
                return (
                  <Pressable
                    key={id}
                    style={[styles.payChip, active && styles.chipActive]}
                    onPress={() => setPaymentMethod(id)}
                  >
                    <View style={[styles.chipInner, lang === 'ar' ? styles.chipInnerRtl : null]}>
                      <T language={lang} style={styles.chipEmoji}>
                        {emoji}
                      </T>
                      <T language={lang} weight="bold" style={[styles.chipText, active && styles.chipTextActive]}>
                        {label}
                      </T>
                    </View>
                  </Pressable>
                )
              })}
            </View>

            <T language={lang} style={styles.sectionLabel}>
              {copy.details}
            </T>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={copy.details}
              placeholderTextColor={colors.muted}
              style={[
                styles.detailsInput,
                {
                  textAlign: lang === 'ar' ? 'right' : 'left',
                  writingDirection: lang === 'ar' ? 'rtl' : 'ltr',
                  fontFamily: fonts.regular,
                },
              ]}
            />

            <Pressable style={[styles.dateRow, { direction: 'ltr' }]} onPress={() => setShowDate(true)}>
              {lang === 'ar' ? (
                <>
                  <T language={lang} style={styles.dateValue}>
                    {dateLabel}
                  </T>
                  <View style={styles.dateLabelWrap}>
                    <T language={lang} weight="bold">
                      {copy.date}
                    </T>
                    <T language={lang} style={styles.dateIcon}>
                      📅
                    </T>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.dateLabelWrap}>
                    <T language={lang} style={styles.dateIcon}>
                      📅
                    </T>
                    <T language={lang} weight="bold">
                      {copy.date}
                    </T>
                  </View>
                  <T language={lang} style={styles.dateValue}>
                    {dateLabel}
                  </T>
                </>
              )}
            </Pressable>
            {showDate ? (
              <AppDatePicker
                value={new Date(`${date}T12:00:00`)}
                onChange={(selectedDate) => {
                  if (Platform.OS !== 'ios') setShowDate(false)
                  const offset = selectedDate.getTimezoneOffset()
                  const local = new Date(selectedDate.getTime() - offset * 60_000)
                  setDate(local.toISOString().slice(0, 10))
                }}
              />
            ) : null}

            <View style={[styles.repeatRow, { direction: 'ltr' }]}>
              {lang === 'ar' ? (
                <>
                  <Switch
                    value={recurring}
                    onValueChange={setRecurring}
                    trackColor={{ false: '#d9d9d9', true: '#b7e0c2' }}
                    thumbColor={recurring ? colors.green : '#f4f4f4'}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={[styles.dateLabelWrap, { justifyContent: 'flex-end' }]}>
                      <T language={lang} weight="bold">
                        {copy.recurring}
                      </T>
                      <T language={lang} style={styles.dateIcon}>
                        ↻
                      </T>
                    </View>
                    <T language={lang} style={styles.repeatHint}>
                      {copy.recurringHint}
                    </T>
                  </View>
                </>
              ) : (
                <>
                  <View style={{ flex: 1 }}>
                    <View style={styles.dateLabelWrap}>
                      <T language={lang} style={styles.dateIcon}>
                        ↻
                      </T>
                      <T language={lang} weight="bold">
                        {copy.recurring}
                      </T>
                    </View>
                    <T language={lang} style={styles.repeatHint}>
                      {copy.recurringHint}
                    </T>
                  </View>
                  <Switch
                    value={recurring}
                    onValueChange={setRecurring}
                    trackColor={{ false: '#d9d9d9', true: '#b7e0c2' }}
                    thumbColor={recurring ? colors.green : '#f4f4f4'}
                  />
                </>
              )}
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <Pressable style={styles.saveBtn} onPress={save}>
              <T language={lang} weight="extraBold" style={styles.saveText}>
                {saveLabel}
              </T>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
        </Animated.View>
      </View>

      {calcOpen ? (
        <Modal transparent animationType="fade" onRequestClose={() => setCalcOpen(false)}>
          <Pressable style={styles.overlay} onPress={() => setCalcOpen(false)}>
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
              <Pressable style={styles.saveBtn} onPress={() => setCalcOpen(false)}>
                <T language={lang} weight="bold" style={styles.saveText}>
                  {copy.save}
                </T>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}

      {categoryOpen ? (
        <Modal transparent animationType="slide" onRequestClose={() => setCategoryOpen(false)}>
          <View style={styles.categoryBackdrop}>
            <Animated.View
              style={[styles.categorySheet, { paddingBottom: Math.max(insets.bottom, 16) }, categoryDismiss.sheetStyle]}
              {...categoryDismiss.dragHandlers}
            >
              <View>
                <View style={styles.dragZone} {...categoryDismiss.handleHandlers}>
                  <View style={styles.handle} />
                </View>
                <View style={[styles.previewCircle, { backgroundColor: `${categoryColor}33` }]}>
                  <T language={lang} style={styles.previewIcon}>
                    {categoryIconChoice}
                  </T>
                </View>
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 4, paddingBottom: 8 }}
                onScroll={categoryDismiss.onScroll}
                onScrollEndDrag={categoryDismiss.onScrollEndDrag}
                scrollEnabled={categoryDismiss.scrollEnabled}
                scrollEventThrottle={16}
                bounces
                alwaysBounceVertical
              >
              <TextInput
                value={categoryName}
                onChangeText={setCategoryName}
                placeholder={copy.categoryName}
                placeholderTextColor={colors.muted}
                style={[
                  styles.categoryNameInput,
                  {
                    textAlign: lang === 'ar' ? 'right' : 'left',
                    writingDirection: lang === 'ar' ? 'rtl' : 'ltr',
                    fontFamily: fonts.regular,
                  },
                ]}
              />
              <T language={lang} style={styles.sectionLabel}>
                {copy.categoryIcon}
              </T>
              <View style={styles.iconGrid}>
                {(moreIcons ? CATEGORY_ICON_CHOICES : CATEGORY_ICON_CHOICES.slice(0, 18)).map((icon) => {
                  const active = categoryIconChoice === icon
                  return (
                    <Pressable
                      key={icon}
                      onPress={() => setCategoryIconChoice(icon)}
                      style={[styles.iconChoice, active && styles.iconChoiceActive]}
                    >
                      <T language={lang} style={styles.iconChoiceText}>
                        {icon}
                      </T>
                    </Pressable>
                  )
                })}
              </View>
              <Pressable style={styles.moreIconsBtn} onPress={() => setMoreIcons((current) => !current)}>
                <T language={lang} weight="bold" style={styles.moreIconsText}>
                  {moreIcons ? copy.categoryIcon : `+ ${copy.moreIcons}`}
                </T>
              </Pressable>
              <T language={lang} style={styles.sectionLabel}>
                {copy.categoryColor}
              </T>
              <View style={styles.colorGrid}>
                {CATEGORY_COLORS.map((color) => {
                  const active = categoryColor === color
                  return (
                    <Pressable
                      key={color}
                      onPress={() => setCategoryColor(color)}
                      style={[styles.colorChoice, { backgroundColor: color }]}
                    >
                      {active ? (
                        <T language={lang} weight="bold" style={styles.colorCheck}>
                          ✓
                        </T>
                      ) : null}
                    </Pressable>
                  )
                })}
              </View>
              <Pressable
                style={styles.saveBtn}
                onPress={() => {
                  if (!categoryName.trim()) return
                  void addCategory({
                    name: categoryName,
                    type,
                    icon: categoryIconChoice,
                    color: categoryColor,
                  }).then((id) => {
                    setCategoryId(id)
                    setCategoryName('')
                    setCategoryIconChoice('📦')
                    setCategoryColor(CATEGORY_COLORS[6])
                    setMoreIcons(false)
                    setCategoryOpen(false)
                  })
                }}
              >
                <T language={lang} weight="extraBold" style={styles.saveText}>
                  {copy.add}
                </T>
              </Pressable>
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>
      ) : null}
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,20,20,0.28)', justifyContent: 'flex-end' },
  sheet: {
    height: '96%',
    backgroundColor: '#f7f6f2',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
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
  header: {
    direction: 'ltr',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 6,
  },
  closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 22, textAlign: 'center', color: '#222' },
  title: { flex: 1, textAlign: 'center', fontSize: 22, lineHeight: 32 },
  content: { paddingHorizontal: 18, paddingBottom: 24 },
  amountBox: {
    direction: 'ltr',
    marginTop: 8,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    minHeight: 120,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#ece7dc',
  },
  amountBoxFocused: {
    borderColor: '#b7d8c0',
    backgroundColor: '#fcfffd',
  },
  calcBtn: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#f4f1ea',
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
  amountCenter: { alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  amountInput: {
    width: '100%',
    height: 56,
    textAlign: 'center',
    fontSize: 32,
    lineHeight: 48,
    fontFamily: fonts.bold,
    color: '#1d1d1d',
    paddingTop: 6,
    paddingBottom: 4,
    paddingHorizontal: 48,
  },
  amountCurrency: {
    marginTop: 2,
    color: '#9a958c',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  typeRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  typeChip: {
    flex: 1,
    backgroundColor: '#eceae4',
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
  },
  typeChipActive: { backgroundColor: colors.greenSoft },
  typeText: { color: '#6f6a62', textAlign: 'center' },
  typeTextActive: { color: colors.green, textAlign: 'center' },
  sectionLabel: { color: '#9a958c', marginTop: 18, marginBottom: 10, fontSize: 14 },
  categoryGrid: { gap: 8 },
  categoryRow: { flexDirection: 'row', gap: 8 },
  rowStart: { justifyContent: 'flex-start' },
  rowEnd: { justifyContent: 'flex-end' },
  chip: {
    width: '31.5%',
    backgroundColor: '#efeee9',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipInnerRtl: { flexDirection: 'row-reverse' },
  chipActive: { backgroundColor: '#d9f0df' },
  chipEmoji: { fontSize: 15, textAlign: 'center' },
  chipText: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  chipTextActive: { color: '#1f6b38' },
  newCategoryWrap: { marginTop: 10, flexDirection: 'row' },
  newCategory: {
    borderWidth: 1,
    borderColor: '#ddd9d0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f7f6f2',
  },
  newCategoryText: { fontSize: 14 },
  payRow: { flexDirection: 'row', gap: 8 },
  payChip: {
    backgroundColor: '#efeee9',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  detailsInput: {
    backgroundColor: '#eceae4',
    borderRadius: 16,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: colors.ink,
  },
  dateRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateIcon: { fontSize: 18, textAlign: 'center' },
  dateValue: { color: '#8d8d8d' },
  repeatRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  repeatHint: { color: '#9a958c', marginTop: 4, fontSize: 12, lineHeight: 18 },
  footer: { paddingHorizontal: 18, paddingTop: 8, backgroundColor: '#f7f6f2' },
  saveBtn: {
    backgroundColor: '#86d67f',
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveText: { color: '#16351c', textAlign: 'center', fontSize: 17 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20,20,20,0.35)',
    justifyContent: 'center',
    padding: 22,
  },
  calcSheet: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 16,
    gap: 12,
  },
  calcDisplay: { fontSize: 28, lineHeight: 38, textAlign: 'center' },
  calcGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calcKey: {
    width: '22%',
    flexGrow: 1,
    backgroundColor: '#f3f1eb',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  calcKeyText: { textAlign: 'center', fontSize: 18 },
  categoryBackdrop: { flex: 1, backgroundColor: 'rgba(20,20,20,0.28)', justifyContent: 'flex-end' },
  categorySheet: {
    maxHeight: '92%',
    backgroundColor: '#f7f6f2',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 22,
  },
  previewCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  previewIcon: { fontSize: 32, textAlign: 'center' },
  categoryNameInput: {
    backgroundColor: '#eceae4',
    borderRadius: 16,
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.ink,
  },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconChoice: {
    width: '14.8%',
    aspectRatio: 1,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  iconChoiceActive: { borderColor: '#2f9a57', backgroundColor: '#f3fbf5' },
  iconChoiceText: { fontSize: 20, textAlign: 'center' },
  moreIconsBtn: {
    marginTop: 10,
    backgroundColor: '#eceae4',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  moreIconsText: { textAlign: 'center' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  colorChoice: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCheck: { color: '#ffffff', textAlign: 'center', fontSize: 16 },
})
