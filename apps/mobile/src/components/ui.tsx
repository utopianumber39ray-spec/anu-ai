import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { HoverPressable as Pressable } from './hover-pressable';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, lineHeight, radius, space, type, useTheme } from '../theme';
import { WorkspaceHeader } from './workspace-header';

export function Page({ children, title, subtitle, wide = false, scroll = true, action, header, chrome = true }: {
  children: ReactNode; title: string; subtitle?: string; wide?: boolean; scroll?: boolean; action?: ReactNode; header?: ReactNode; chrome?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const horizontalPadding = width < 480 ? space.lg : width >= 1280 ? space.xxl : space.xl;
  const content = <>
    <View style={styles.heading}><View style={styles.headingText}><Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}</View>{action}</View>
    {children}
  </>;
  return <View style={[styles.page, { backgroundColor: colors.background, paddingTop: chrome ? insets.top : Math.max(insets.top, space.lg) }]}>
    {chrome ? header ?? <WorkspaceHeader /> : null}
    {scroll ? <ScrollView contentContainerStyle={[styles.content, wide && styles.wide, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 64 }]}
      keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{content}</ScrollView>
      : <View style={[styles.content, wide && styles.wide, styles.fill, { paddingHorizontal: horizontalPadding }]}>{content}</View>}
  </View>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  const { colors } = useTheme();
  return <View style={styles.sectionTitle}><Text accessibilityRole="header" style={[styles.section, { color: colors.ink }]}>{children}</Text>{action}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>;
}

export function Button({ label, onPress, icon, variant = 'primary', disabled = false, loading = false, compact = false, selected, testID }: {
  label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; disabled?: boolean; loading?: boolean; compact?: boolean; selected?: boolean; testID?: string;
}) {
  const { colors, reducedMotion } = useTheme();
  const foreground = variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.danger : colors.ink;
  return <Pressable testID={testID} accessibilityRole="button" aria-pressed={selected}
    accessibilityState={{ selected, disabled: disabled || loading, busy: loading }} accessibilityLabel={label} disabled={disabled || loading} onPress={onPress}
    style={({ pressed, hovered }) => [styles.button, compact && styles.compact, {
      backgroundColor: variant === 'primary' ? hovered ? colors.accentHover : colors.accent : variant === 'danger' ? colors.danger + (hovered ? '1A' : '10') : hovered ? colors.accentSoft : variant === 'ghost' ? 'transparent' : colors.surface,
      borderColor: variant === 'ghost' || variant === 'primary' || variant === 'danger' ? 'transparent' : hovered ? colors.muted + '65' : colors.border,
      opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
      transform: [{ translateY: pressed && !reducedMotion ? 1 : 0 }],
    }]}>
    {loading ? <ActivityIndicator color={foreground} size="small" /> : icon ? <Ionicons name={icon} size={18} color={foreground} /> : null}
    <Text style={[styles.buttonText, { color: foreground }]}>{label}</Text>
  </Pressable>;
}

export function IconButton({ icon, label, onPress, disabled = false, testID }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; disabled?: boolean; testID?: string }) {
  const { colors } = useTheme();
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled}
    style={({ pressed, hovered }) => [styles.iconButton, { backgroundColor: hovered || pressed ? colors.accentSoft : 'transparent', opacity: disabled ? 0.4 : pressed ? 0.72 : 1 }]}>
    <Ionicons name={icon} size={21} color={colors.ink} />
  </Pressable>;
}

export function Enter({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const { reducedMotion } = useTheme();
  return <Animated.View entering={reducedMotion ? undefined : FadeInDown.duration(160).delay(delay).withInitialValues({ opacity: 0, transform: [{ translateY: 6 }] })} style={style}>{children}</Animated.View>;
}

export function BackButton() {
  return <IconButton icon="arrow-forward" label="رجوع" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />;
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  const { colors } = useTheme();
  return <View style={styles.state}><View style={[styles.stateIcon, { backgroundColor: colors.danger + '12' }]}><Ionicons name="cloud-offline-outline" size={24} color={colors.danger} /></View>
    <Text style={[styles.stateTitle, { color: colors.ink }]}>تعذر عرض البيانات</Text>
    <Text accessibilityRole="alert" style={[styles.stateText, { color: colors.muted }]}>{message}</Text>
    {retry ? <Button label="أعد المحاولة" onPress={retry} icon="refresh" variant="secondary" /> : null}</View>;
}

export function LoadingState() {
  const { colors } = useTheme();
  return <View accessibilityRole="status" accessibilityLabel="جارٍ تحميل البيانات" style={styles.skeleton}>
    {[64, 88, 76].map((width, index) => <View key={width} style={styles.skeletonRow}><View style={[styles.skeletonAvatar, { backgroundColor: colors.surface }]} />
      <View style={styles.skeletonText}><View style={[styles.skeletonLine, { backgroundColor: colors.surface, width: `${width}%` }]} /><View style={[styles.skeletonLine, styles.skeletonSmall, { backgroundColor: colors.surface, width: `${width - 20}%`, opacity: 0.65 + index * 0.1 }]} /></View></View>)}
  </View>;
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  const { colors } = useTheme();
  return <View style={styles.state}><Text style={[styles.stateTitle, { color: colors.ink }]}>{title}</Text>
    <Text style={[styles.stateText, { color: colors.muted }]}>{detail}</Text>{action}</View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { width: '100%', maxWidth: 840, alignSelf: 'center', paddingVertical: space.xl, gap: space.xl },
  wide: { maxWidth: 1080 },
  fill: { flex: 1 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.lg },
  headingText: { flex: 1, minWidth: 200, gap: space.xs },
  title: { fontFamily: font, fontSize: type.title, lineHeight: lineHeight.title, fontWeight: '500', letterSpacing: 0, textAlign: 'right', writingDirection: 'rtl' },
  subtitle: { fontFamily: font, fontSize: type.body, lineHeight: lineHeight.body, textAlign: 'right', writingDirection: 'rtl' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  section: { fontFamily: font, fontSize: type.lead, lineHeight: lineHeight.lead, fontWeight: '500', textAlign: 'right', writingDirection: 'rtl' },
  card: { borderWidth: 1, borderRadius: radius.md, padding: space.xl },
  button: { minHeight: 48, paddingHorizontal: space.xl, paddingVertical: space.sm, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  compact: { minHeight: 44, paddingHorizontal: space.lg },
  buttonText: { fontFamily: font, fontSize: type.body, lineHeight: 24, fontWeight: '500', textAlign: 'center', writingDirection: 'rtl' },
  iconButton: { width: 44, height: 44, flexShrink: 0, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  state: { alignItems: 'center', justifyContent: 'center', gap: space.md, paddingVertical: space.huge, paddingHorizontal: space.lg, minHeight: 200 },
  stateIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  stateTitle: { fontFamily: font, fontSize: type.lead, lineHeight: lineHeight.lead, fontWeight: '500', textAlign: 'center' },
  stateText: { fontFamily: font, fontSize: type.body, textAlign: 'center', lineHeight: lineHeight.body, maxWidth: 440 },
  skeleton: { gap: space.xl, paddingVertical: space.xl },
  skeletonRow: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  skeletonAvatar: { width: 44, height: 44, borderRadius: 22 },
  skeletonText: { flex: 1, gap: space.sm },
  skeletonLine: { height: 12, borderRadius: 6 },
  skeletonSmall: { height: 10 },
});
