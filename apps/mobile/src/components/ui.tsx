import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, space, type, useTheme } from '../theme';

export function Page({ children, title, subtitle, wide = false, scroll = true }: {
  children: ReactNode; title: string; subtitle?: string; wide?: boolean; scroll?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const content = <>
    <View style={styles.heading}><Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text> : null}</View>
    {children}
  </>;
  return <View style={[styles.page, { backgroundColor: colors.background, paddingTop: Math.max(insets.top, space.xl) }]}>
    {scroll ? <ScrollView contentContainerStyle={[styles.content, wide && styles.wide, { paddingBottom: insets.bottom + 120 }]}
      keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{content}</ScrollView>
      : <View style={[styles.content, wide && styles.wide, styles.fill]}>{content}</View>}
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

export function Button({ label, onPress, icon, variant = 'primary', disabled = false, loading = false, compact = false, testID }: {
  label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; disabled?: boolean; loading?: boolean; compact?: boolean; testID?: string;
}) {
  const { colors } = useTheme();
  const foreground = variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.danger : colors.ink;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} disabled={disabled || loading} onPress={onPress}
    style={({ pressed, hovered }) => [styles.button, compact && styles.compact, {
      backgroundColor: variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger + '18' : colors.surface,
      borderColor: variant === 'ghost' ? 'transparent' : variant === 'danger' ? colors.danger + '50' : colors.border,
      opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
      transform: [{ translateY: pressed ? 1 : hovered ? -1 : 0 }],
    }]}>
    {loading ? <ActivityIndicator color={foreground} size="small" /> : icon ? <Ionicons name={icon} size={18} color={foreground} /> : null}
    <Text style={[styles.buttonText, { color: foreground }]}>{label}</Text>
  </Pressable>;
}

export function IconButton({ icon, label, onPress, disabled = false }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled}
    style={({ pressed, hovered }) => [styles.iconButton, { borderColor: colors.border, backgroundColor: hovered ? colors.accentSoft : colors.surface, opacity: disabled ? 0.4 : pressed ? 0.65 : 1 }]}>
    <Ionicons name={icon} size={20} color={colors.ink} />
  </Pressable>;
}

export function Enter({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const { reducedMotion } = useTheme();
  return <Animated.View entering={reducedMotion ? undefined : FadeInDown.duration(240).delay(delay)} style={style}>{children}</Animated.View>;
}

export function BackButton() {
  return <IconButton icon="arrow-forward" label="رجوع" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />;
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  const { colors } = useTheme();
  return <Card style={styles.state}><Ionicons name="cloud-offline-outline" size={30} color={colors.danger} />
    <Text style={[styles.stateTitle, { color: colors.ink }]}>تعذر عرض البيانات</Text>
    <Text style={[styles.stateText, { color: colors.muted }]}>{message}</Text>
    {retry ? <Button label="أعد المحاولة" onPress={retry} icon="refresh" variant="secondary" /> : null}</Card>;
}

export function LoadingState() {
  const { colors } = useTheme();
  return <View style={styles.loading}><ActivityIndicator size="large" color={colors.accent} /><Text style={{ color: colors.muted }}>نحضّر مساحة عملك…</Text></View>;
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  const { colors } = useTheme();
  return <Card style={styles.state}><Ionicons name="file-tray-outline" size={30} color={colors.muted} />
    <Text style={[styles.stateTitle, { color: colors.ink }]}>{title}</Text>
    <Text style={[styles.stateText, { color: colors.muted }]}>{detail}</Text>{action}</Card>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { width: '100%', maxWidth: 840, alignSelf: 'center', padding: space.xl, gap: space.xl },
  wide: { maxWidth: 1240 },
  fill: { flex: 1 },
  heading: { gap: space.sm, marginBottom: space.sm },
  title: { fontSize: type.title, lineHeight: 42, fontWeight: '700', textAlign: 'right', writingDirection: 'rtl' },
  subtitle: { fontSize: type.body, lineHeight: 26, textAlign: 'right', writingDirection: 'rtl' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  section: { fontSize: type.lead, fontWeight: '700', textAlign: 'right', writingDirection: 'rtl' },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.xl },
  button: { minHeight: 48, paddingHorizontal: space.xl, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  compact: { minHeight: 44, paddingHorizontal: space.lg },
  buttonText: { fontSize: type.body, fontWeight: '600', textAlign: 'center' },
  iconButton: { width: 44, height: 44, borderWidth: 1, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  state: { alignItems: 'center', gap: space.lg, paddingVertical: space.xxl },
  stateTitle: { fontSize: type.lead, fontWeight: '700', textAlign: 'center' },
  stateText: { fontSize: type.body, textAlign: 'center', lineHeight: 26, maxWidth: 520 },
  loading: { flex: 1, minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: space.lg },
});
