import { useState } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useFonts, Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold } from '@expo-google-fonts/cairo'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { AccountSheet } from './src/screens/AccountSheet'
import { AddSheet } from './src/screens/AddSheet'
import { AssetsScreen } from './src/screens/AssetsScreen'
import { BudgetScreen } from './src/screens/BudgetScreen'
import { HistoryScreen } from './src/screens/HistoryScreen'
import { HomeScreen } from './src/screens/HomeScreen'
import { LockScreen } from './src/screens/LockScreen'
import { MoreScreen } from './src/screens/MoreScreen'
import { ReportsScreen } from './src/screens/ReportsScreen'
import { SetupScreen } from './src/screens/SetupScreen'
import { AppProvider, useApp } from './src/state/AppState'
import { colors } from './src/theme'
import { T } from './src/ui'
import type { Transaction, TxType } from './src/lib/types'

type Tab = 'home' | 'reports' | 'budget' | 'assets' | 'more' | 'history'

type AddPreset = {
  type?: TxType
  categoryId?: string
  note?: string
  transaction?: Transaction
}

function Root() {
  const { ready, locked, settings, copy } = useApp()
  const insets = useSafeAreaInsets()
  const [tab, setTab] = useState<Tab>('home')
  const [adding, setAdding] = useState<AddPreset | null>(null)
  const [accountsOpen, setAccountsOpen] = useState(false)
  const lang = settings.language

  if (!ready) {
    return (
      <View style={styles.boot}>
        <T language={lang} weight="extraBold" style={styles.bootText}>
          {copy.appName}
        </T>
      </View>
    )
  }
  if (!settings.setupDone) return <SetupScreen />
  if (locked) return <LockScreen />

  return (
    <View style={[styles.shell, Platform.OS === 'web' ? styles.webShell : null, { direction: lang === 'ar' ? 'rtl' : 'ltr' }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingHorizontal: 16,
          paddingBottom: (tab === 'home' ? 168 : 108) + insets.bottom,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'home' ? (
          <HomeScreen
            onAdd={(preset) => setAdding(preset ?? {})}
            onEdit={(transaction) => setAdding({ transaction })}
            onOpenMore={() => setTab('more')}
            onOpenAccounts={() => setAccountsOpen(true)}
          />
        ) : null}
        {tab === 'history' ? <HistoryScreen /> : null}
        {tab === 'reports' ? <ReportsScreen /> : null}
        {tab === 'budget' ? <BudgetScreen key={settings.currentAccountId} /> : null}
        {tab === 'assets' ? <AssetsScreen /> : null}
        {tab === 'more' ? <MoreScreen /> : null}
      </ScrollView>

      {tab === 'home' ? (
        <View style={[styles.fabs, { bottom: 78 + insets.bottom }]}>
          <Pressable style={styles.addFab} onPress={() => setAdding({})}>
            <T language={lang} weight="extraBold">
              + {copy.add}
            </T>
          </Pressable>
          <Pressable style={styles.incomeFab} onPress={() => setAdding({ type: 'income', categoryId: 'salary' })}>
            <T language={lang} weight="extraBold" style={styles.incomeFabText}>
              {copy.incomeShort}
            </T>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.nav, { paddingBottom: 10 + insets.bottom }]}>
        {(
          [
            ['home', '🧾', copy.home],
            ['reports', '◔', copy.reports],
            ['budget', '▤', copy.budget],
            ['assets', '🏛', copy.assets],
            ['more', '⋯', copy.more],
          ] as const
        ).map(([id, icon, label]) => {
          const active = tab === id || (id === 'home' && tab === 'history')
          return (
            <Pressable key={id} onPress={() => setTab(id)} style={[styles.navBtn, active && styles.navActive]}>
              <T language={lang} style={styles.navIcon}>
                {icon}
              </T>
              <T language={lang} weight={active ? 'bold' : 'regular'} style={[styles.navLabel, active && styles.navLabelActive]}>
                {label}
              </T>
            </Pressable>
          )
        })}
      </View>

      {accountsOpen ? <AccountSheet onClose={() => setAccountsOpen(false)} /> : null}
      {adding ? (
        <AddSheet
          key={adding.transaction?.id ?? 'new'}
          initialType={adding.type}
          initialCategoryId={adding.categoryId}
          initialNote={adding.note}
          editing={adding.transaction}
          onClose={() => setAdding(null)}
        />
      ) : null}
    </View>
  )
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  })

  if (!fontsLoaded) return <View style={styles.boot} />

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  bootText: { fontSize: 28, textAlign: 'center' },
  shell: { flex: 1, backgroundColor: colors.bg },
  webShell: { width: '100%', maxWidth: 430, alignSelf: 'center' },
  scroll: { flex: 1 },
  fabs: {
    position: 'absolute',
    start: 16,
    gap: 10,
    alignItems: 'flex-start',
  },
  addFab: {
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 14,
    shadowColor: '#3a3428',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  incomeFab: {
    backgroundColor: colors.income,
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 14,
    minWidth: 120,
    alignItems: 'center',
  },
  incomeFabText: { color: '#16351c', textAlign: 'center' },
  nav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: 8,
    paddingHorizontal: 8,
    gap: 2,
  },
  navBtn: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 6, borderRadius: 16 },
  navActive: { backgroundColor: colors.greenSoft },
  navIcon: { fontSize: 18, textAlign: 'center' },
  navLabel: { fontSize: 11, color: '#8d8d8d', textAlign: 'center' },
  navLabelActive: { color: '#1f1f1f' },
})
