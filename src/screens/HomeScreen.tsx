import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { accountIcon, categoryIcon } from '../lib/types'
import {
  currencySymbol,
  daysAgoISO,
  daysUntil,
  formatAmount,
  formatDayHeader,
  inRange,
  previousMonthRange,
  startOfWeekISO,
  todayISO,
  yearRange,
} from '../lib/format'
import { useApp } from '../state/AppState'
import { colors, shadow } from '../theme'
import { confirmDelete, T } from '../ui'
import { BudgetSheet } from './BudgetSheet'
import { PeriodSheet, type PeriodId } from './PeriodSheet'
import type { Transaction, TxType } from '../lib/types'

type QuickAdd = {
  categoryId: string
  note?: string
}

function useCountUp(value: number, duration = 700) {
  const [shown, setShown] = useState(0)
  const shownRef = useRef(0)

  useEffect(() => {
    const start = shownRef.current
    const delta = value - start
    if (delta === 0) {
      setShown(value)
      return
    }
    const started = Date.now()
    let frame = 0
    const tick = () => {
      const progress = Math.min(1, (Date.now() - started) / duration)
      const eased = 1 - (1 - progress) ** 3
      const next = start + delta * eased
      shownRef.current = next
      setShown(next)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [duration, value])

  return shown
}

function CollapsibleDay({ collapsed, children }: { collapsed: boolean; children: ReactNode }) {
  const progress = useRef(new Animated.Value(collapsed ? 0 : 1)).current
  const [height, setHeight] = useState(0)

  useEffect(() => {
    Animated.timing(progress, {
      toValue: collapsed ? 0 : 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [collapsed, progress])

  return (
    <Animated.View
      style={{
        overflow: 'hidden',
        opacity: progress,
        height: height
          ? progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, height],
            })
          : collapsed
            ? 0
            : undefined,
      }}
    >
      <View
        onLayout={(event) => {
          const next = Math.ceil(event.nativeEvent.layout.height)
          if (next > 0 && next !== height) setHeight(next)
        }}
        style={[{ gap: 8 }, height ? { position: 'absolute', width: '100%' } : null]}
      >
        {children}
      </View>
    </Animated.View>
  )
}

function DayChevron({ collapsed }: { collapsed: boolean }) {
  const rotation = useRef(new Animated.Value(collapsed ? 0 : 1)).current

  useEffect(() => {
    Animated.timing(rotation, {
      toValue: collapsed ? 0 : 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start()
  }, [collapsed, rotation])

  return (
    <Animated.View
      style={{
        transform: [
          {
            rotate: rotation.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', '180deg'],
            }),
          },
        ],
      }}
    >
      <T language="ar" style={styles.dayChevron}>
        ⌄
      </T>
    </Animated.View>
  )
}

export function HomeScreen({
  onAdd,
  onEdit,
  onOpenMore,
  onOpenAccounts,
}: {
  onAdd: (preset?: QuickAdd & { type?: TxType }) => void
  onEdit: (transaction: Transaction) => void
  onOpenMore: () => void
  onOpenAccounts: () => void
}) {
  const {
    copy,
    settings,
    account,
    categories,
    remaining,
    balance,
    spent,
    income,
    todaySpent,
    monthTransactions,
    transactions,
    monthEnd,
    removeTransaction,
  } = useApp()

  const [period, setPeriod] = useState<PeriodId>('month')
  const [periodOpen, setPeriodOpen] = useState(false)
  const [customStart, setCustomStart] = useState(todayISO())
  const [customEnd, setCustomEnd] = useState(todayISO())
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({})
  const [budgetOpen, setBudgetOpen] = useState(false)
  const budget = settings.monthlyBudget
  const balanceMode = settings.trackingMode === 'balance'
  const headline = balanceMode ? balance : spent
  const ratio = balanceMode
    ? income + spent > 0
      ? Math.min(spent / Math.max(income, spent), 1)
      : 0
    : budget > 0
      ? Math.min(spent / budget, 1)
      : 0
  const last7Start = daysAgoISO(6)
  const last7 = monthTransactions
    .filter((item) => item.type === 'expense' && item.date >= last7Start && item.date <= todayISO())
    .reduce((sum, item) => sum + item.amount, 0)
  const daysLeft = daysUntil(monthEnd)
  const symbol = currencySymbol(settings.currency, settings.language)
  const lang = settings.language
  const expenseCount = monthTransactions.filter((item) => item.type === 'expense').length
  const animatedSpent = useCountUp(headline)
  const animatedRatio = useCountUp(ratio * 100, 800)
  const lastMonth = previousMonthRange(settings.payday)
  const today = todayISO()

  const visible = useMemo(() => {
    if (period === 'all') return transactions
    if (period === 'month') return monthTransactions
    if (period === 'today') return transactions.filter((item) => item.date === today)
    if (period === 'yesterday') {
      const yesterday = daysAgoISO(1)
      return transactions.filter((item) => item.date === yesterday)
    }
    if (period === 'last7') {
      const start = daysAgoISO(6)
      return transactions.filter((item) => inRange(item.date, start, today))
    }
    if (period === 'last30') {
      const start = daysAgoISO(29)
      return transactions.filter((item) => inRange(item.date, start, today))
    }
    if (period === 'week') {
      const start = startOfWeekISO(lang)
      return transactions.filter((item) => inRange(item.date, start, today))
    }
    if (period === 'lastMonth') {
      return transactions.filter((item) => inRange(item.date, lastMonth.start, lastMonth.end))
    }
    if (period === 'year') {
      const year = yearRange()
      return transactions.filter((item) => inRange(item.date, year.start, year.end))
    }
    return transactions.filter((item) => inRange(item.date, customStart, customEnd))
  }, [
    customEnd,
    customStart,
    lang,
    lastMonth.end,
    lastMonth.start,
    monthTransactions,
    period,
    today,
    transactions,
  ])

  const periodSpent = visible
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0)

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const item of visible) {
      const list = map.get(item.date) ?? []
      list.push(item)
      map.set(item.date, list)
    }
    return [...map.entries()]
  }, [visible])

  const periodLabel =
    period === 'today'
      ? copy.today
      : period === 'yesterday'
        ? copy.yesterday
        : period === 'last7'
          ? copy.last7
          : period === 'last30'
            ? copy.last30
            : period === 'week'
              ? copy.thisWeek
              : period === 'lastMonth'
                ? copy.lastMonth
                : period === 'year'
                  ? copy.thisYear
                  : period === 'all'
                    ? copy.allTime
                    : period === 'custom'
                      ? copy.customRange
                      : copy.thisMonth

  return (
    <View style={styles.page}>
      <View style={styles.topbar}>
        <View style={{ flex: 1 }}>
          <T language={lang} weight="extraBold" style={styles.title}>
            {copy.appName}
          </T>
          <Pressable onPress={onOpenAccounts} style={styles.account}>
            <T language={lang} weight="bold" style={styles.accountText}>
              {accountIcon(account)} {settings.accountName} ⌄
            </T>
          </Pressable>
        </View>
        <Pressable onPress={onOpenMore} style={styles.iconBtn}>
          <T language={lang} style={styles.iconGlyph}>
            ⚙
          </T>
        </Pressable>
      </View>

      <Pressable style={styles.spendCard} onPress={() => setBudgetOpen(true)}>
        <View style={styles.row}>
          <T language={lang} style={styles.muted}>
            {balanceMode ? copy.balanceMode : copy.spent}
          </T>
          <View style={styles.topActions}>
            <View style={styles.countRing}>
              <View
                style={[
                  styles.countFill,
                  {
                    borderColor: colors.green,
                    opacity: 0.25 + Math.min(ratio, 1) * 0.75,
                  },
                ]}
              />
              <T language={lang} weight="bold" style={styles.countText}>
                {expenseCount}
              </T>
            </View>
            <Pressable onPress={() => setBudgetOpen(true)} style={styles.iconBtn}>
              <T language={lang} style={styles.iconGlyph}>
                ✎
              </T>
            </Pressable>
          </View>
        </View>

        <View style={styles.bigAmount}>
          <T language={lang} weight="extraBold" style={styles.bigNumber} numberOfLines={1}>
            {formatAmount(animatedSpent, settings.currency, lang)}
          </T>
          <T language={lang} style={styles.symbol}>
            {symbol}
          </T>
        </View>

        <View style={styles.meter}>
          <View style={[styles.meterFill, { width: `${Math.min(animatedRatio, 100)}%` }]} />
        </View>

        <View style={[styles.row, { marginTop: 14 }]}>
          <T language={lang} weight="bold" style={{ color: remaining < 0 ? colors.danger : colors.green }}>
            {balanceMode ? copy.income : copy.remaining}{' '}
            {formatAmount(balanceMode ? income : remaining, settings.currency, lang)} {symbol}
          </T>
          <T language={lang} style={styles.muted}>
            {balanceMode ? copy.spent : copy.budget}{' '}
            {formatAmount(balanceMode ? spent : budget, settings.currency, lang)} {symbol}
          </T>
        </View>
        {balanceMode ? null : (
          <T language={lang} style={[styles.muted, { marginTop: 6 }]}>
            {copy.daysLeft.replace('{n}', String(daysLeft))}
          </T>
        )}
      </Pressable>

      <View style={styles.miniStats}>
        <View style={styles.miniItem}>
          <T language={lang} style={styles.miniLabel}>
            {copy.today}
          </T>
          <T language={lang} weight="extraBold" style={styles.miniValue}>
            {formatAmount(todaySpent, settings.currency, lang)}
          </T>
        </View>
        <View style={styles.miniItem}>
          <T language={lang} style={styles.miniLabel}>
            {copy.last7}
          </T>
          <T language={lang} weight="extraBold" style={styles.miniValue}>
            {formatAmount(last7, settings.currency, lang)}
          </T>
        </View>
        <View style={styles.miniItem}>
          <T language={lang} style={styles.miniLabel}>
            {copy.operations}
          </T>
          <T language={lang} weight="extraBold" style={styles.miniValue}>
            {monthTransactions.length}
          </T>
        </View>
      </View>

      <T language={lang} style={styles.sectionLabel}>
        {copy.quickAdd}
      </T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
        <Pressable style={styles.quickChip} onPress={() => onAdd({ categoryId: 'food' })}>
          <T language={lang} weight="bold">
            {lang === 'ar' ? 'طعام' : 'Food'} 🍔
          </T>
        </Pressable>
        <Pressable style={styles.quickChip} onPress={() => onAdd({ categoryId: 'transport' })}>
          <T language={lang} weight="bold">
            {lang === 'ar' ? 'مواصلات' : 'Transport'} 🚕
          </T>
        </Pressable>
        <Pressable style={styles.quickChip} onPress={() => onAdd({ categoryId: 'food', note: copy.coffee })}>
          <T language={lang} weight="bold">
            {copy.coffee} ☕
          </T>
        </Pressable>
      </ScrollView>

      <View style={styles.periodRow}>
        <Pressable style={styles.monthChip} onPress={() => setPeriodOpen(true)}>
          <T language={lang} weight="bold" style={styles.monthChipText}>
            📅 {periodLabel} ⌄
          </T>
        </Pressable>
        <T language={lang} style={styles.periodTotal}>
          {formatAmount(periodSpent, settings.currency, lang)} {symbol}
        </T>
        {period !== 'month' ? (
          <Pressable onPress={() => setPeriod('month')} hitSlop={8}>
            <T language={lang} style={styles.clearPeriod}>
              ✕
            </T>
          </Pressable>
        ) : null}
      </View>

      {groups.length === 0 ? (
        <T language={lang} style={styles.empty}>
          {copy.emptyPeriod}
        </T>
      ) : (
        groups.map(([date, items]) => {
          const collapsed = Boolean(collapsedDays[date])
          const dayTotal = items
            .filter((item) => item.type === 'expense')
            .reduce((sum, item) => sum + item.amount, 0)
          const dayLabel =
            date === today ? copy.today : date === daysAgoISO(1) ? copy.yesterday : formatDayHeader(date, lang)
          return (
            <View key={date} style={styles.dayBlock}>
              <Pressable
                style={[styles.dayHead, styles.ltrRow]}
                onPress={() => {
                  setCollapsedDays((current) => ({ ...current, [date]: !current[date] }))
                }}
              >
                {lang === 'ar' ? (
                  <>
                    <T language={lang} weight="bold" style={[styles.dayTotal, styles.alignLeft]}>
                      {formatAmount(dayTotal, settings.currency, lang)}
                    </T>
                    <View style={styles.dayTitleWrap}>
                      <DayChevron collapsed={collapsed} />
                      <T language={lang} weight="bold" style={styles.dayTitle}>
                        {dayLabel}
                      </T>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.dayTitleWrap}>
                      <T language={lang} weight="bold" style={styles.dayTitle}>
                        {dayLabel}
                      </T>
                      <DayChevron collapsed={collapsed} />
                    </View>
                    <T language={lang} weight="bold" style={styles.dayTotal}>
                      {formatAmount(dayTotal, settings.currency, lang)}
                    </T>
                  </>
                )}
              </Pressable>
              <CollapsibleDay collapsed={collapsed}>
                {items.map((item) => {
                  const category = categories.find((entry) => entry.id === item.categoryId)
                  const categoryName = lang === 'ar' ? category?.nameAr : category?.nameEn
                  const amountLabel = `${item.type === 'income' ? '+' : ''}${formatAmount(item.amount, settings.currency, lang)}`
                  const icon = (
                    <View style={[styles.catIcon, { backgroundColor: `${category?.color ?? '#6d6a62'}22` }]}>
                      <T language={lang} style={styles.emoji}>
                        {categoryIcon(category)}
                      </T>
                    </View>
                  )
                  const details = (
                    <View style={[styles.txDetails, lang === 'ar' ? styles.alignEnd : styles.alignStart]}>
                      <T language={lang} weight="bold" style={styles.txName}>
                        {categoryName}
                      </T>
                      {item.note ? (
                        <T language={lang} style={styles.note}>
                          {item.note}
                        </T>
                      ) : null}
                    </View>
                  )
                  const amount = (
                    <T
                      language={lang}
                      weight="bold"
                      style={[styles.amount, { color: colors.green }, lang === 'ar' ? styles.alignLeft : null]}
                    >
                      {amountLabel}
                    </T>
                  )
                  const trash = (
                    <Pressable
                      onPress={() =>
                        confirmDelete(copy.confirmDelete, copy.cancel, copy.delete, () => {
                          void removeTransaction(item.id)
                        })
                      }
                      hitSlop={8}
                      style={styles.trashBtn}
                    >
                      <T language={lang} style={styles.trash}>
                        🗑
                      </T>
                    </Pressable>
                  )
                  return (
                    <Pressable key={item.id} style={[styles.txCard, styles.ltrRow]} onPress={() => onEdit(item)}>
                      {lang === 'ar' ? (
                        <>
                          {trash}
                          {amount}
                          {details}
                          {icon}
                        </>
                      ) : (
                        <>
                          {icon}
                          {details}
                          {amount}
                          {trash}
                        </>
                      )}
                    </Pressable>
                  )
                })}
              </CollapsibleDay>
            </View>
          )
        })
      )}

      {budgetOpen ? <BudgetSheet onClose={() => setBudgetOpen(false)} /> : null}

      {periodOpen ? (
        <PeriodSheet
          value={period}
          customStart={customStart}
          customEnd={customEnd}
          onClose={() => setPeriodOpen(false)}
          onSelect={(next, range) => {
            setPeriod(next)
            if (range) {
              setCustomStart(range.start)
              setCustomEnd(range.end)
            }
          }}
        />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  page: { gap: 14, paddingBottom: 88 },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  title: { fontSize: 28, lineHeight: 38 },
  account: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...shadow,
  },
  accountText: { color: '#5d666e' },
  topActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  iconGlyph: { textAlign: 'center', fontSize: 16 },
  spendCard: {
    backgroundColor: colors.card,
    borderRadius: 28,
    padding: 18,
    overflow: 'visible',
    ...shadow,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  muted: { color: colors.muted },
  countRing: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f7f4',
  },
  countFill: {
    ...StyleSheet.absoluteFill,
    borderRadius: 18,
    borderWidth: 3,
  },
  countText: { fontSize: 12, textAlign: 'center' },
  bigAmount: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 8,
    marginBottom: 14,
    minHeight: 60,
  },
  bigNumber: {
    fontSize: 42,
    lineHeight: 56,
    letterSpacing: -0.6,
    includeFontPadding: false,
    flexShrink: 1,
  },
  symbol: { color: '#777', fontSize: 18, lineHeight: 26, marginBottom: 8 },
  meter: { height: 10, backgroundColor: colors.goldTrack, borderRadius: 999, overflow: 'hidden' },
  meterFill: { height: '100%', backgroundColor: colors.gold, borderRadius: 999 },
  miniStats: {
    backgroundColor: colors.card,
    borderRadius: 28,
    paddingVertical: 18,
    paddingHorizontal: 8,
    flexDirection: 'row',
    ...shadow,
  },
  miniItem: { flex: 1, alignItems: 'center', gap: 6 },
  miniLabel: { color: colors.muted, textAlign: 'center' },
  miniValue: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  sectionLabel: { color: colors.muted, marginTop: 4 },
  quickRow: { gap: 8, paddingVertical: 2 },
  quickChip: {
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...shadow,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 10,
    marginTop: 4,
  },
  monthChip: {
    backgroundColor: colors.greenSoft,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  monthChipText: { color: '#2f6d38' },
  periodTotal: { color: colors.muted },
  clearPeriod: { color: colors.muted, fontSize: 16 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 28, marginBottom: 12 },
  dayBlock: { gap: 8, marginTop: 6 },
  ltrRow: { direction: 'ltr', flexDirection: 'row' },
  alignLeft: { textAlign: 'left' },
  alignStart: { alignItems: 'flex-start' },
  alignEnd: { alignItems: 'flex-end' },
  dayHead: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  dayTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayTitle: { color: '#8a847a', fontSize: 14, lineHeight: 20 },
  dayChevron: { color: '#8a847a', fontSize: 14, lineHeight: 18, textAlign: 'center' },
  dayTotal: { color: '#8a847a', fontSize: 14, lineHeight: 20 },
  txCard: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingVertical: 11,
    paddingHorizontal: 12,
    ...shadow,
  },
  catIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 18, textAlign: 'center' },
  txDetails: { flex: 1 },
  txName: { fontSize: 15, lineHeight: 21 },
  note: { color: colors.muted, marginTop: 1, fontSize: 12, lineHeight: 18 },
  amount: { fontSize: 16, lineHeight: 22 },
  trashBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f6f3ee',
  },
  trash: { fontSize: 13, opacity: 0.75, textAlign: 'center' },
})
