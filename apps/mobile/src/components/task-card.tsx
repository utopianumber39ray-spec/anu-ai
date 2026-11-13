import { StyleSheet, Text, View } from 'react-native';
import { HoverPressable as Pressable } from './hover-pressable';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Task } from '@anu/shared';
import { useApp } from '../state/app-state';
import { font, radius, space, statusColor, statusLabel, type, useTheme } from '../theme';
import { AgentAvatar } from './agent-avatar';

export function TaskCard({ task }: { task: Task }) {
  const { colors } = useTheme();
  const { bootstrap } = useApp();
  const agent = bootstrap?.agents.find(item => item.id === task.agentId);
  const color = statusColor(task.status, colors);
  const active = ['running', 'queued'].includes(task.status);
  const summary = (task.result || (task.status === 'failed' ? task.error : task.currentStep))
    ?.replace(/^\s{0,3}(?:#{1,3}\s+|[-*+]\s+|\d+[.)]\s+)/gm, '')
    .replace(/\*\*([^*]+)\*\*|`([^`]+)`/g, '$1$2');
  return <Pressable testID={`task-${task.id}`} accessibilityRole="button"
    accessibilityLabel={`المهمة ${task.title}، ${agent?.name ?? 'وكيل مؤرشف'}، ${statusLabel[task.status]}${active ? `، التقدم ${task.progress}٪` : ''}`}
    onPress={() => router.push(`/task/${task.id}`)} style={({ pressed, hovered }) => [styles.card, {
      backgroundColor: hovered ? colors.surface : 'transparent', borderBottomColor: colors.border, opacity: pressed ? 0.65 : 1,
    }]}>
    {agent ? <AgentAvatar {...agent} size={44} working={active} /> : <View style={styles.archive}><Ionicons name="archive-outline" size={23} color={colors.muted} /></View>}
    <View style={styles.content}>
      <Text numberOfLines={2} style={[styles.title, { color: colors.ink }]}>{task.title}</Text>
      <View style={styles.meta}>
        <Text numberOfLines={1} style={[styles.agentName, { color: colors.muted }]}>{agent?.name ?? 'وكيل مؤرشف'}</Text>
        <Text style={[styles.metaSeparator, { color: colors.muted }]}>·</Text>
        <Text style={[styles.date, { color: colors.muted }]}>{relativeDate(task.createdAt)}</Text>
      </View>
      {summary ? <Text numberOfLines={active ? 1 : 2} style={[styles.summary, { color: task.status === 'failed' ? colors.danger : colors.muted }]}>{summary}</Text> : null}
      <View style={styles.footer}>
        <View style={styles.statusRow}><View style={[styles.dot, { backgroundColor: color }]} /><Text style={[styles.status, { color }]}>{statusLabel[task.status]}</Text></View>
        {active ? <View style={styles.progressGroup}>
          <View accessibilityRole="progressbar" accessibilityLabel={`تقدم المهمة ${task.progress}٪`} accessibilityValue={{ min: 0, max: 100, now: task.progress }}
            style={[styles.track, { backgroundColor: colors.border }]}><View style={[styles.progress, { backgroundColor: color, width: `${Math.min(100, Math.max(0, task.progress))}%` }]} /></View>
          <Text style={[styles.percent, { color: colors.muted }]}>{task.progress}٪</Text>
        </View> : null}
      </View>
    </View>
    <Ionicons name="chevron-back" size={18} color={colors.muted} />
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
  card: { borderBottomWidth: 1, paddingVertical: space.lg, paddingHorizontal: space.sm, gap: space.md, flexDirection: 'row', alignItems: 'flex-start', borderRadius: radius.sm },
  archive: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, minWidth: 0, gap: space.xs },
  title: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 25, textAlign: 'right', writingDirection: 'rtl' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minWidth: 0 },
  agentName: { flexShrink: 1, minWidth: 0, fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  metaSeparator: { fontFamily: font, fontSize: type.small },
  date: { flexShrink: 0, fontFamily: font, fontSize: type.small, lineHeight: 20 },
  summary: { fontFamily: font, fontSize: 14, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
  footer: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center', minHeight: 20, marginTop: space.xs },
  statusRow: { flexDirection: 'row', gap: space.xs, alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  status: { fontFamily: font, fontSize: type.small, fontWeight: '500' },
  progressGroup: { flex: 1, flexBasis: 120, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  track: { height: 3, flex: 1, minWidth: 40, maxWidth: 180, borderRadius: 2, overflow: 'hidden' },
  progress: { height: 3, borderRadius: 2 },
  percent: { fontFamily: font, fontSize: type.small, lineHeight: 20 },
});
