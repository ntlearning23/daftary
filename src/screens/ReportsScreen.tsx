import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'
import {
  daysAgoISO,
  inRange,
  monthRange,
  previousMonthRange,
  startOfWeekISO,
  todayISO,
  yearRange,
} from '../lib/format'
import { categoryIcon } from '../lib/types'
import { useApp } from '../state/AppState'
import { colors, shadow } from '../theme'
import { T } from '../ui'
import { PeriodSheet, type PeriodId } from './PeriodSheet'
import type { Transaction } from '../lib/types'

const SLICE_COLORS = ['#8fd48a', '#3f8f4a', '#2f6d38', '#b7e3b2', '#5aa86a', '#1f5a32']

function money(amount: number) {
  return amount.toFixed(2)
}

function monthName(date: string, language: 'ar' | 'en') {
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', { month: 'long' }).format(
    new Date(`${date}T12:00:00`),
  )
}

function niceStep(raw: number) {
  if (raw <= 0) return 100
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const residual = raw / magnitude
  const nice = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10
  return nice * magnitude
}

function lastSevenMonths(payday: number, transactions: Transaction[], language: 'ar' | 'en') {
  const items: Array<{ key: string; label: string; total: number }> = []
  let cursor = new Date()
  for (let index = 0; index < 7; index += 1) {
    const range = monthRange(payday, cursor)
    const total = transactions
      .filter((item) => item.type === 'expense' && inRange(item.date, range.start, range.end))
      .reduce((sum, item) => sum + item.amount, 0)
    items.unshift({ key: range.start, label: monthName(range.start, language), total })
    const previous = new Date(`${range.start}T12:00:00`)
    previous.setDate(previous.getDate() - 1)
    cursor = previous
  }
  return items
}

export function ReportsScreen() {
  const { copy, settings, categories, transactions, monthTransactions } = useApp()
  const lang = settings.language
  const [period, setPeriod] = useState<PeriodId>('month')
  const [periodOpen, setPeriodOpen] = useState(false)
  const [customStart, setCustomStart] = useState(todayISO())
  const [customEnd, setCustomEnd] = useState(todayISO())
  const today = todayISO()
  const lastMonth = previousMonthRange(settings.payday)

  const visible = useMemo(() => {
    if (period === 'all') return transactions
    if (period === 'month') return monthTransactions
    if (period === 'today') return transactions.filter((item) => item.date === today)
    if (period === 'yesterday') return transactions.filter((item) => item.date === daysAgoISO(1))
    if (period === 'last7') return transactions.filter((item) => inRange(item.date, daysAgoISO(6), today))
    if (period === 'last30') return transactions.filter((item) => inRange(item.date, daysAgoISO(29), today))
    if (period === 'week') return transactions.filter((item) => inRange(item.date, startOfWeekISO(lang), today))
    if (period === 'lastMonth') {
      return transactions.filter((item) => inRange(item.date, lastMonth.start, lastMonth.end))
    }
    if (period === 'year') {
      const year = yearRange()
      return transactions.filter((item) => inRange(item.date, year.start, year.end))
    }
    return transactions.filter((item) => inRange(item.date, customStart, customEnd))
  }, [customEnd, customStart, lang, lastMonth.end, lastMonth.start, monthTransactions, period, today, transactions])

  const expenses = visible.filter((item) => item.type === 'expense')
  const spent = expenses.reduce((sum, item) => sum + item.amount, 0)
  const grouped = categories
    .map((category) => ({
      category,
      total: expenses.filter((item) => item.categoryId === category.id).reduce((sum, item) => sum + item.amount, 0),
    }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total)

  const cashTotal = expenses
    .filter((item) => item.paymentMethod !== 'card')
    .reduce((sum, item) => sum + item.amount, 0)
  const cardTotal = expenses
    .filter((item) => item.paymentMethod === 'card')
    .reduce((sum, item) => sum + item.amount, 0)

  const monthBars = useMemo(
    () => lastSevenMonths(settings.payday, transactions, lang),
    [lang, settings.payday, transactions],
  )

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
      <View style={[styles.header, { direction: 'ltr' }]}>
        {lang === 'ar' ? (
          <>
            <View style={styles.reportChip}>
              <T language={lang} style={styles.reportChipIcon}>
                ⌂
              </T>
              <T language={lang} weight="bold" style={styles.reportChipText}>
                {copy.reportChip}
              </T>
            </View>
            <T language={lang} weight="extraBold" style={styles.title}>
              {copy.reports}
            </T>
          </>
        ) : (
          <>
            <T language={lang} weight="extraBold" style={styles.title}>
              {copy.reports}
            </T>
            <View style={styles.reportChip}>
              <T language={lang} weight="bold" style={styles.reportChipText}>
                {copy.reportChip}
              </T>
              <T language={lang} style={styles.reportChipIcon}>
                ⌂
              </T>
            </View>
          </>
        )}
      </View>

      <Pressable style={styles.periodBar} onPress={() => setPeriodOpen(true)}>
        <View style={[styles.periodInner, { direction: 'ltr' }]}>
          {lang === 'ar' ? (
            <>
              <T language={lang} weight="bold" style={styles.periodChevron}>
                ⌄
              </T>
              <T language={lang} weight="bold" style={styles.periodText}>
                {periodLabel}
              </T>
              <T language={lang} style={styles.periodCalendar}>
                📅
              </T>
            </>
          ) : (
            <>
              <T language={lang} style={styles.periodCalendar}>
                📅
              </T>
              <T language={lang} weight="bold" style={styles.periodText}>
                {periodLabel}
              </T>
              <T language={lang} weight="bold" style={styles.periodChevron}>
                ⌄
              </T>
            </>
          )}
        </View>
      </Pressable>

      <T language={lang} style={styles.sectionLabel}>
        {copy.byCategory}
      </T>
      <View style={styles.chartCard}>
        {grouped.length === 0 ? (
          <T language={lang} style={styles.empty}>
            {copy.noReport}
          </T>
        ) : (
          <DonutChart
            slices={grouped.map((item, index) => ({
              total: item.total,
              color: SLICE_COLORS[index % SLICE_COLORS.length],
              icon: categoryIcon(item.category),
            }))}
            total={spent}
            label={copy.chartTotal}
            language={lang}
            replayKey={`${period}-${spent}-${grouped.map((item) => item.category.id).join('-')}`}
          />
        )}
      </View>

      <T language={lang} style={styles.sectionLabel}>
        {copy.allCategories}
      </T>
      {grouped.map((item, index) => {
        const percent = spent > 0 ? Math.round((item.total / spent) * 100) : 0
        const color = SLICE_COLORS[index % SLICE_COLORS.length]
        return (
          <View key={item.category.id} style={styles.categoryCard}>
            <View style={[styles.categoryTop, { direction: 'ltr' }]}>
              {lang === 'ar' ? (
                <>
                  <View>
                    <T language={lang} weight="bold" style={styles.categoryAmount}>
                      {money(item.total)}
                    </T>
                    <T language={lang} style={styles.percent}>
                      {percent}%
                    </T>
                  </View>
                  <View style={styles.categoryNameWrap}>
                    <T language={lang} weight="bold" style={styles.categoryName}>
                      {item.category.nameAr}
                    </T>
                    <View style={[styles.categoryIcon, { backgroundColor: `${color}33` }]}>
                      <T language={lang} style={styles.categoryEmoji}>
                        {categoryIcon(item.category)}
                      </T>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.categoryNameWrap}>
                    <View style={[styles.categoryIcon, { backgroundColor: `${color}33` }]}>
                      <T language={lang} style={styles.categoryEmoji}>
                        {categoryIcon(item.category)}
                      </T>
                    </View>
                    <T language={lang} weight="bold" style={styles.categoryName}>
                      {item.category.nameEn}
                    </T>
                  </View>
                  <View>
                    <T language={lang} weight="bold" style={[styles.categoryAmount, styles.alignRight]}>
                      {money(item.total)}
                    </T>
                    <T language={lang} style={[styles.percent, styles.alignRight]}>
                      {percent}%
                    </T>
                  </View>
                </>
              )}
            </View>
            <AnimatedMeter percent={percent} color={color} rtl={lang === 'ar'} replayKey={`${period}-${item.category.id}-${percent}`} />
          </View>
        )
      })}

      <T language={lang} style={styles.sectionLabel}>
        {copy.cashOrCard}
      </T>
      <View style={[styles.payRow, { direction: 'ltr' }]}>
        {(lang === 'ar'
          ? ([
              ['card', copy.card, '💳', cardTotal],
              ['cash', copy.cash, '💵', cashTotal],
            ] as const)
          : ([
              ['cash', copy.cash, '💵', cashTotal],
              ['card', copy.card, '💳', cardTotal],
            ] as const)
        ).map(([id, label, icon, total]) => (
          <View key={id} style={styles.payCard}>
            <View style={[styles.payHead, lang === 'ar' ? styles.payHeadRtl : null]}>
              <T language={lang} style={styles.payIcon}>
                {icon}
              </T>
              <T language={lang} style={styles.payLabel}>
                {label}
              </T>
              <T language={lang} style={styles.payChevron}>
                ‹
              </T>
            </View>
            <T language={lang} weight="extraBold" style={styles.payAmount}>
              {money(total)}
            </T>
          </View>
        ))}
      </View>

      <T language={lang} style={styles.sectionLabel}>
        {copy.previousCompare}
      </T>
      <MonthBars bars={monthBars} language={lang} />

      {periodOpen ? (
        <PeriodSheet
          value={period}
          customStart={customStart}
          customEnd={customEnd}
          onClose={() => setPeriodOpen(false)}
          onSelect={(next, nextRange) => {
            setPeriod(next)
            if (nextRange) {
              setCustomStart(nextRange.start)
              setCustomEnd(nextRange.end)
            }
          }}
        />
      ) : null}
    </View>
  )
}

function DonutChart({
  slices,
  total,
  label,
  language,
  replayKey,
}: {
  slices: Array<{ total: number; color: string; icon: string }>
  total: number
  label: string
  language: 'ar' | 'en'
  replayKey: string
}) {
  const size = 248
  const stroke = 46
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const gap = slices.length > 1 ? 3 : 0
  const draw = useRef(new Animated.Value(0)).current
  const [progress, setProgress] = useState(0)
  let offset = 0

  useEffect(() => {
    draw.setValue(0)
    setProgress(0)
    const listener = draw.addListener(({ value }) => setProgress(value))
    Animated.timing(draw, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
    return () => draw.removeListener(listener)
  }, [draw, replayKey])

  return (
    <View style={styles.donutWrap}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          {slices.map((slice, index) => {
            const raw = total > 0 ? (slice.total / total) * circumference * progress : 0
            const length = Math.max(0, raw - gap * progress)
            const circle = (
              <Circle
                key={`${slice.icon}-${index}`}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={slice.color}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            )
            offset += (total > 0 ? (slice.total / total) * circumference : 0) * progress
            return circle
          })}
        </G>
      </Svg>
      <View style={styles.donutCenter}>
        <T language={language} style={styles.donutLabel}>
          {label}
        </T>
        <T language={language} weight="extraBold" style={styles.donutTotal}>
          {money(total)}
        </T>
      </View>
      {slices.map((slice, index) => {
        const before = slices.slice(0, index).reduce((sum, item) => sum + item.total, 0)
        const mid = total > 0 ? ((before + slice.total / 2) / total) * 360 - 90 : 0
        const rad = (mid * Math.PI) / 180
        const iconRadius = radius
        const left = size / 2 + Math.cos(rad) * iconRadius - 13
        const top = size / 2 + Math.sin(rad) * iconRadius - 13
        return (
          <View key={`icon-${index}`} style={[styles.donutIcon, { left, top, opacity: progress }]}>
            <T language={language} style={styles.donutEmoji}>
              {slice.icon}
            </T>
          </View>
        )
      })}
    </View>
  )
}

function AnimatedMeter({
  percent,
  color,
  rtl,
  replayKey,
}: {
  percent: number
  color: string
  rtl: boolean
  replayKey: string
}) {
  const width = useRef(new Animated.Value(0)).current

  useEffect(() => {
    width.setValue(0)
    Animated.timing(width, {
      toValue: percent,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [percent, replayKey, width])

  return (
    <View style={[styles.meter, { direction: 'ltr' }]}>
      <Animated.View
        style={[
          styles.meterFill,
          {
            width: width.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%'],
            }),
            backgroundColor: color,
            alignSelf: rtl ? 'flex-end' : 'flex-start',
          },
        ]}
      />
    </View>
  )
}

function MonthBars({
  bars,
  language,
}: {
  bars: Array<{ key: string; label: string; total: number }>
  language: 'ar' | 'en'
}) {
  const plotHeight = 168
  const maxValue = Math.max(...bars.map((item) => item.total), 0)
  const step = niceStep(maxValue / 3)
  const top = Math.max(step * 3, 300)
  const ticks = [top, (top * 2) / 3, top / 3, 0]
  const grows = useRef(bars.map(() => new Animated.Value(0))).current
  const replayKey = bars.map((item) => `${item.key}:${item.total}`).join('|')

  useEffect(() => {
    grows.forEach((value) => value.setValue(0))
    Animated.stagger(
      70,
      grows.map((value) =>
        Animated.timing(value, {
          toValue: 1,
          duration: 720,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
      ),
    ).start()
  }, [grows, replayKey])

  return (
    <View style={styles.compareCard}>
      <View style={[styles.chartRow, { direction: 'ltr' }]}>
        <View style={styles.yAxis}>
          {ticks.map((tick) => (
            <T key={tick} language={language} style={styles.yTick}>
              {money(tick)}
            </T>
          ))}
        </View>
        <View style={styles.plotWrap}>
          <View style={[styles.plot, { height: plotHeight }]}>
            {ticks.map((tick) => (
              <View
                key={`grid-${tick}`}
                style={[styles.gridLine, { top: plotHeight - (tick / top) * plotHeight }]}
              />
            ))}
            <View style={styles.barRow}>
              {bars.map((bar, index) => {
                const height = top > 0 ? (bar.total / top) * plotHeight : 0
                return (
                  <View key={bar.key} style={styles.barSlot}>
                    <Animated.View
                      style={[
                        styles.bar,
                        {
                          height: grows[index].interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, Math.max(height, bar.total > 0 ? 8 : 0)],
                          }),
                        },
                      ]}
                    />
                  </View>
                )
              })}
            </View>
          </View>
          <View style={styles.monthRow}>
            {bars.map((bar) => (
              <T key={`${bar.key}-label`} language={language} style={styles.monthLabel} numberOfLines={1}>
                {bar.label}
              </T>
            ))}
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { gap: 10, paddingBottom: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: { fontSize: 30, lineHeight: 40 },
  reportChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reportChipIcon: { fontSize: 16, color: '#3f8f4a', textAlign: 'center' },
  reportChipText: { color: '#3f8f4a', fontSize: 16 },
  periodBar: {
    backgroundColor: '#e7f4e4',
    borderRadius: 18,
    paddingVertical: 13,
    alignItems: 'center',
  },
  periodInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  periodCalendar: { fontSize: 15, textAlign: 'center' },
  periodText: { color: '#2f6d38', textAlign: 'center', fontSize: 16 },
  periodChevron: { color: '#2f6d38', fontSize: 16, textAlign: 'center' },
  sectionLabel: { color: '#9a958c', marginTop: 8, fontSize: 14 },
  chartCard: {
    backgroundColor: colors.card,
    borderRadius: 28,
    minHeight: 292,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    ...shadow,
  },
  empty: { color: colors.muted, textAlign: 'center' },
  donutWrap: { width: 248, height: 248, alignItems: 'center', justifyContent: 'center' },
  donutCenter: { position: 'absolute', alignItems: 'center' },
  donutLabel: { color: '#9a958c', textAlign: 'center', fontSize: 14 },
  donutTotal: { fontSize: 30, lineHeight: 40, textAlign: 'center' },
  donutIcon: {
    position: 'absolute',
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutEmoji: { fontSize: 16, textAlign: 'center' },
  categoryCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
    ...shadow,
  },
  categoryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryNameWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryEmoji: { fontSize: 20, textAlign: 'center' },
  categoryName: { fontSize: 17 },
  categoryAmount: { fontSize: 16, textAlign: 'left' },
  percent: { color: '#9a958c', fontSize: 13, textAlign: 'left' },
  alignRight: { textAlign: 'right' },
  meter: { height: 7, backgroundColor: '#eceae4', borderRadius: 999, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 999 },
  payRow: { flexDirection: 'row', gap: 10 },
  payCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 12,
    ...shadow,
  },
  payHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  payHeadRtl: { flexDirection: 'row-reverse' },
  payIcon: { fontSize: 16, textAlign: 'center' },
  payLabel: { color: '#6f6a62', fontSize: 14 },
  payChevron: { color: '#b0aaa0', fontSize: 18 },
  payAmount: { fontSize: 22, lineHeight: 30, textAlign: 'center' },
  compareCard: {
    backgroundColor: colors.card,
    borderRadius: 28,
    paddingHorizontal: 12,
    paddingTop: 18,
    paddingBottom: 14,
    ...shadow,
  },
  chartRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  yAxis: {
    width: 52,
    height: 168,
    justifyContent: 'space-between',
    paddingBottom: 0,
  },
  yTick: { color: '#c2bdb4', fontSize: 11, lineHeight: 14, textAlign: 'left' },
  plotWrap: { flex: 1 },
  plot: { position: 'relative', justifyContent: 'flex-end' },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#ece7dc',
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: '100%',
  },
  barSlot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  bar: {
    width: 22,
    backgroundColor: '#2f6d38',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  monthRow: { flexDirection: 'row', marginTop: 8 },
  monthLabel: { flex: 1, color: '#9a958c', fontSize: 10, lineHeight: 14, textAlign: 'center' },
})
