import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Task } from '@anu/shared';
import { useApp } from '../state/app-state';
import { radius, space, statusColor, statusLabel, type, useTheme } from '../theme';
import { AgentAvatar } from './agent-avatar';

export function TaskCard({ task }: { task: Task }) {
  const { colors } = useTheme();
  const { bootstrap } = useApp();
  const agent = bootstrap?.agents.find(item => item.id === task.agentId);
  const color = statusColor(task.status, colors);
  return <Pressable testID={`task-${task.id}`} accessibilityRole="button" accessibilityLabel={`المهمة ${task.title}`} onPress={() => router.push(`/task/${task.id}`)}
    style={({ pressed, hovered }) => [styles.card, { backgroundColor: hovered ? colors.elevated : colors.surface, borderColor: colors.border, transform: [{ translateY: pressed ? 1 : hovered ? -2 : 0 }] }]}>
    <View style={styles.header}>
      {agent ? <AgentAvatar {...agent} size={44} /> : null}
      <View style={styles.titleWrap}><Text numberOfLines={2} style={[styles.title, { color: colors.ink }]}>{task.title}</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>{agent?.name ?? 'وكيل مؤرشف'} · {relativeDate(task.createdAt)}</Text></View>
      <Ionicons name="chevron-back" size={18} color={colors.muted} />
    </View>
    <View style={styles.footer}>
      <View style={[styles.badge, { backgroundColor: color + '18' }]}><View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={[styles.status, { color }]}>{statusLabel[task.status]}</Text></View>
      <Text numberOfLines={1} style={[styles.step, { color: colors.muted }]}>{task.currentStep}</Text>
    </View>
    {['running', 'queued'].includes(task.status) ? <View style={[styles.track, { backgroundColor: colors.border }]}>
      <View style={[styles.progress, { backgroundColor: color, width: `${Math.max(3, task.progress)}%` }]} />
    </View> : null}
  </Pressable>;
}

export function relativeDate(value: string) {
  const difference = Date.now() - new Date(value).getTime();
  if (difference < 60_000) return 'الآن';
  if (difference < 3_600_000) return `منذ ${Math.floor(difference / 60_000)} د`;
  if (difference < 86_400_000) return `منذ ${Math.floor(difference / 3_600_000)} س`;
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(new Date(value));
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.lg },
  header: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  titleWrap: { flex: 1, gap: space.xs },
  title: { fontSize: type.body, fontWeight: '600', lineHeight: 24, textAlign: 'right', writingDirection: 'rtl' },
  subtitle: { fontSize: type.small, textAlign: 'right', writingDirection: 'rtl' },
  footer: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  badge: { flexDirection: 'row', gap: space.xs, alignItems: 'center', paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: radius.sm },
  dot: { width: 6, height: 6, borderRadius: 3 },
  status: { fontSize: type.small, fontWeight: '600' },
  step: { fontSize: type.small, flex: 1, textAlign: 'left' },
  track: { height: 3, borderRadius: 2, overflow: 'hidden' },
  progress: { height: 3, borderRadius: 2 },
});
