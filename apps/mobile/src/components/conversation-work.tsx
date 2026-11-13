import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Agent, Task, TaskDetail } from '@anu/shared';
import { api } from '../lib/api';
import { font, radius, space, statusColor, statusLabel, type, useTheme } from '../theme';
import { AgentAvatar } from './agent-avatar';
import { HoverPressable as Pressable } from './hover-pressable';
import { MarkdownText } from './markdown-text';

export function ConversationWork({ agent, task, onChanged }: { agent: Agent; task: Task & Partial<Pick<TaskDetail, 'artifacts'>>; onChanged: () => Promise<void> }) {
  const { colors } = useTheme();
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState('');
  const active = ['queued', 'running'].includes(task.status);
  const color = statusColor(task.status, colors);
  const statusIcon = task.status === 'completed' ? 'checkmark-circle' : task.status === 'failed' ? 'alert-circle' : task.status === 'cancelled' ? 'stop-circle' : task.status === 'running' ? 'sync' : 'time-outline';
  const artifacts = task.artifacts ?? [];

  async function stop() {
    if (stopping) return;
    setStopping(true);
    setError('');
    try {
      await api.cancelTask(task.id);
      await onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تعذر إيقاف المهمة.');
    } finally {
      setStopping(false);
    }
  }

  return <View style={styles.wrap}>
    <View style={styles.avatar}><AgentAvatar {...agent} size={32} working={active} /></View>
    <View style={[styles.work, { backgroundColor: colors.surface }]}>
      <View style={styles.statusRow}>
        <Ionicons name={statusIcon} size={17} color={color} />
        <Text style={[styles.status, { color }]}>{statusLabel[task.status]}</Text>
        {active ? <Text style={[styles.percent, { color: colors.muted }]}>{task.progress}٪</Text> : null}
      </View>
      <Text style={[styles.step, { color: colors.ink }]}>{stopping ? 'جارٍ إيقاف المهمة…' : active ? task.currentStep : task.status === 'completed' ? 'أنجزت مهمتك.' : task.status === 'cancelled' ? 'توقفت المهمة بناءً على طلبك.' : 'لم أتمكن من إكمال المهمة.'}</Text>
      {active ? <View style={[styles.track, { backgroundColor: colors.border }]}><View style={[styles.progress, { backgroundColor: color, width: `${Math.max(2, task.progress)}%` }]} /></View> : null}
      {task.result ? <View style={[styles.resultBlock, { borderTopColor: colors.border }]}>
        <Text style={[styles.resultLabel, { color: colors.muted }]}>{task.status === 'completed' ? 'النتيجة' : 'الناتج الجزئي'}</Text>
        <MarkdownText testID={`conversation-result-${task.id}`}>{task.result}</MarkdownText>
      </View> : null}
      {task.error ? <Text accessibilityRole="alert" style={[styles.result, { color: colors.danger }]}>{task.error}</Text> : null}
      {artifacts.length ? <View style={[styles.files, { borderTopColor: colors.border }]}>{artifacts.map(file => <View key={file.id} style={styles.fileRow}>
        <Ionicons name="document-text-outline" size={18} color={colors.muted} />
        <Text numberOfLines={1} style={[styles.fileName, { color: colors.ink }]}>{file.name}</Text>
        <Text style={[styles.fileSize, { color: colors.muted }]}>{file.size < 1024 ? `${file.size} بايت` : `${(file.size / 1024).toFixed(1)} ك.ب`}</Text>
      </View>)}</View> : null}
      {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
      <View style={styles.actions}>
        <Pressable testID={`conversation-task-${task.id}`} accessibilityRole="button" accessibilityLabel={`تفاصيل المهمة ${task.title}`} onPress={() => router.push(`/task/${task.id}`)} style={({ hovered, pressed }) => [styles.detail, { backgroundColor: hovered ? colors.accentSoft : 'transparent', opacity: pressed ? 0.65 : 1 }]}>
          <Text style={[styles.detailText, { color: colors.ink }]}>{task.status === 'completed' ? 'النتيجة والملفات' : 'تفاصيل التنفيذ'}</Text>
          <Ionicons name="arrow-back" size={16} color={colors.muted} />
        </Pressable>
        {active ? <Pressable testID={`stop-task-${task.id}`} accessibilityRole="button" accessibilityLabel="إيقاف المهمة" accessibilityState={{ disabled: stopping, busy: stopping }} disabled={stopping} onPress={() => { void stop(); }} style={({ hovered, pressed }) => [styles.stop, { backgroundColor: hovered ? colors.danger + '10' : 'transparent', opacity: stopping ? 0.65 : pressed ? 0.7 : 1 }]}>
          {stopping ? <ActivityIndicator size="small" color={colors.danger} /> : <Ionicons name="stop-outline" size={18} color={colors.danger} />}
          <Text style={[styles.stopText, { color: colors.danger }]}>{stopping ? 'جارٍ الإيقاف' : 'إيقاف'}</Text>
        </Pressable> : null}
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  avatar: { paddingTop: space.xs },
  work: { flex: 1, maxWidth: 660, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  status: { fontFamily: font, fontSize: type.small, fontWeight: '500' },
  percent: { fontFamily: font, fontSize: type.small, marginLeft: 'auto' },
  step: { fontFamily: font, fontSize: type.body, fontWeight: '500', lineHeight: 26, textAlign: 'right', writingDirection: 'rtl' },
  track: { height: space.xs, borderRadius: radius.sm, overflow: 'hidden' },
  progress: { height: space.xs, borderRadius: radius.sm },
  resultBlock: { borderTopWidth: 1, paddingTop: space.md, gap: space.sm },
  resultLabel: { fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  result: { fontFamily: font, fontSize: type.body, lineHeight: 28, textAlign: 'right', writingDirection: 'rtl' },
  files: { borderTopWidth: 1, paddingTop: space.sm, gap: space.xs },
  fileRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fileName: { flex: 1, fontFamily: font, fontSize: type.small, lineHeight: 20, textAlign: 'left', writingDirection: 'ltr' },
  fileSize: { fontFamily: font, fontSize: type.small, lineHeight: 20, writingDirection: 'rtl' },
  error: { fontFamily: font, fontSize: type.small, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl' },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  detail: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderRadius: radius.sm, paddingHorizontal: space.sm },
  detailText: { fontFamily: font, fontSize: type.small, fontWeight: '500' },
  stop: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm, borderRadius: radius.sm },
  stopText: { fontFamily: font, fontSize: type.small, fontWeight: '500' },
});
