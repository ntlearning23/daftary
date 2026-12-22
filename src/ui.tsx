import { useRef, useState, type ReactNode } from 'react'
import {
  Alert,
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { Picker } from '@react-native-picker/picker'
import { colors, fonts, shadow } from './theme'
import type { Language } from './lib/types'

export function T({
  children,
  style,
  weight = 'regular',
  language = 'ar',
  numberOfLines,
}: {
  children: ReactNode
  style?: StyleProp<TextStyle>
  weight?: keyof typeof fonts
  language?: Language
  numberOfLines?: number
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontFamily: fonts[weight],
          color: colors.ink,
          fontSize: 15,
          textAlign: language === 'ar' ? 'right' : 'left',
          writingDirection: language === 'ar' ? 'rtl' : 'ltr',
        },
        style,
      ]}
    >
      {children}
    </Text>
  )
}

export function Field({
  label,
  language,
  children,
}: {
  label: string
  language: Language
  children: ReactNode
}) {
  return (
    <View style={styles.field}>
      <T language={language} weight="semibold" style={styles.label}>
        {label}
      </T>
      {children}
    </View>
  )
}

export function Input(props: TextInputProps & { language?: Language }) {
  const { language = 'ar', style, ...rest } = props
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...rest}
      style={[
        styles.input,
        {
          textAlign: language === 'ar' ? 'right' : 'left',
          writingDirection: language === 'ar' ? 'rtl' : 'ltr',
        },
        style,
      ]}
    />
  )
}

export function Select({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (value: string) => void
  options: readonly string[]
}) {
  return (
    <View style={styles.pickerWrap}>
      <Picker selectedValue={value} onValueChange={(item) => onChange(String(item))}>
        {options.map((item) => (
          <Picker.Item key={item} label={item} value={item} />
        ))}
      </Picker>
    </View>
  )
}

export function Segmented({
  options,
  value,
  onChange,
  language,
}: {
  options: Array<{ id: string; label: string }>
  value: string
  onChange: (id: string) => void
  language: Language
}) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const active = option.id === value
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <T
              language={language}
              weight={active ? 'bold' : 'regular'}
              style={[styles.segmentText, active && styles.segmentTextActive]}
            >
              {option.label}
            </T>
          </Pressable>
        )
      })}
    </View>
  )
}

export function PrimaryButton({
  label,
  onPress,
  language,
}: {
  label: string
  onPress: () => void
  language: Language
}) {
  return (
    <Pressable onPress={onPress} style={styles.primary}>
      <T language={language} weight="bold" style={styles.primaryText}>
        {label}
      </T>
    </Pressable>
  )
}

export function GhostButton({
  label,
  onPress,
  language,
}: {
  label: string
  onPress: () => void
  language: Language
}) {
  return (
    <Pressable onPress={onPress} style={styles.ghost}>
      <T language={language} weight="bold" style={styles.ghostText}>
        {label}
      </T>
    </Pressable>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function useSwipeDownDismiss(onClose: () => void) {
  const translateY = useRef(new Animated.Value(0)).current
  const onCloseRef = useRef(onClose)
  const scrollY = useRef(0)
  const dragging = useRef(false)
  const closing = useRef(false)
  const [scrollEnabled, setScrollEnabled] = useState(true)
  onCloseRef.current = onClose

  const atTop = () => scrollY.current <= 2
  const downward = (dy: number, dx: number) => dy > 4 && dy > Math.abs(dx)

  const resetSheet = () => {
    dragging.current = false
    setScrollEnabled(true)
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: Platform.OS !== 'web',
      bounciness: 0,
    }).start()
  }

  const finishDrag = (dy: number, vy: number) => {
    if (closing.current) return
    if (dy > 56 || vy > 0.85) {
      closing.current = true
      dragging.current = false
      Animated.timing(translateY, {
        toValue: 820,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => {
        translateY.setValue(0)
        closing.current = false
        setScrollEnabled(true)
        onCloseRef.current()
      })
      return
    }
    resetSheet()
  }

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => atTop() && downward(gesture.dy, gesture.dx),
      onMoveShouldSetPanResponderCapture: (_, gesture) => atTop() && downward(gesture.dy, gesture.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragging.current = true
        setScrollEnabled(false)
      },
      onPanResponderMove: (_, gesture) => {
        translateY.setValue(Math.max(0, gesture.dy))
      },
      onPanResponderRelease: (_, gesture) => finishDrag(gesture.dy, gesture.vy),
      onPanResponderTerminate: () => resetSheet(),
    }),
  ).current

  const handlePan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragging.current = true
        setScrollEnabled(false)
      },
      onPanResponderMove: (_, gesture) => {
        translateY.setValue(Math.max(0, gesture.dy))
      },
      onPanResponderRelease: (_, gesture) => finishDrag(gesture.dy, gesture.vy),
      onPanResponderTerminate: () => resetSheet(),
    }),
  ).current

  return {
    sheetStyle: { transform: [{ translateY }] },
    dragHandlers: pan.panHandlers,
    handleHandlers: handlePan.panHandlers,
    scrollEnabled,
    onScroll: (event: { nativeEvent: { contentOffset: { y: number } } }) => {
      const y = event.nativeEvent.contentOffset.y
      if (dragging.current || closing.current) return
      if (y < 0) {
        scrollY.current = 0
        translateY.setValue(-y)
        return
      }
      scrollY.current = y
      if (y > 2) translateY.setValue(0)
    },
    onScrollEndDrag: (event: {
      nativeEvent: { contentOffset: { y: number }; velocity?: { y: number } }
    }) => {
      if (dragging.current || closing.current) return
      const pulled = Math.max(0, -event.nativeEvent.contentOffset.y)
      const velocity = event.nativeEvent.velocity?.y ?? 0
      if (pulled > 56 || (pulled > 24 && velocity < -0.8)) {
        finishDrag(pulled, 1)
        return
      }
      if (pulled > 0) resetSheet()
    },
  }
}

export function confirmDelete(message: string, cancel: string, del: string, onYes: () => void) {
  Alert.alert(message, undefined, [
    { text: cancel, style: 'cancel' },
    { text: del, style: 'destructive', onPress: onYes },
  ])
}

const styles = StyleSheet.create({
  field: { gap: 8, marginTop: 16 },
  label: { color: colors.muted, fontSize: 14 },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.ink,
  },
  pickerWrap: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#ececec',
    padding: 4,
    borderRadius: 16,
    gap: 6,
  },
  segment: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.card },
  segmentText: { color: colors.muted, textAlign: 'center' },
  segmentTextActive: { color: colors.ink },
  primary: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: { color: '#fff', textAlign: 'center' },
  ghost: {
    backgroundColor: colors.greenSoft,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    flex: 1,
  },
  ghostText: { color: '#245c2c', textAlign: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 28,
    padding: 18,
    ...shadow,
  },
})
